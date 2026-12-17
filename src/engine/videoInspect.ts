import { EnergyPoint, HeadlineBannerConfig, SceneSegment, VideoClip } from '../types/editor';
import { analyzeFileAudioEnergy } from './audioEngine';
import { hasRtlChars } from './canvasRenderer';

export function isSupportedVideoFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  if (mime.startsWith('video/')) return true;
  return /\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name);
}

export function createFastInitialClip(file: File, objectUrl: string): VideoClip {
  return {
    id: crypto.randomUUID(),
    name: file.name,
    file,
    url: objectUrl,
    durationSec: 0,
    width: 0,
    height: 0,
    thumbnailUrl: '',
    trimStart: 0,
    trimEnd: 0,
    speed: 1,
    volume: 1,
    muted: false,
    filter: 'natural',
    transitionIn: 'none',
    transitionDuration: 0,
    focusX: 0.5,
    focusY: 0.5,
    brightnessBoost: 1,
    contrastBoost: 1,
    saturationBoost: 1,
    chromaKey: {
      enabled: false,
      keyColor: 'green',
      customHex: '#00d700',
      similarity: 0.34,
      smoothness: 0.08
    }
  };
}

export async function inspectUploadedVideo(file: File): Promise<VideoClip> {
  if (!isSupportedVideoFile(file)) {
    throw new Error(`Unsupported file "${file.name}". Please upload an MP4, MOV, or WebM video.`);
  }

  const url = URL.createObjectURL(file);
  const meta = await new Promise<{ duration: number; width: number; height: number; thumb: string }>(
    (resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'auto';
      video.muted = true;
      video.playsInline = true;
      let settled = false;

      const cleanup = () => {
        video.onloadedmetadata = null;
        video.onloadeddata = null;
        video.oncanplay = null;
        video.onerror = null;
        video.removeAttribute('src');
        video.load();
      };

      const fail = (msg: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        cleanup();
        reject(new Error(msg));
      };

      const finish = () => {
        if (settled) return;
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!w || !h) {
          fail(
            `This browser cannot decode the video codec inside "${file.name}". Please try an H.264 MP4 or WebM file.`
          );
          return;
        }
        settled = true;
        clearTimeout(timeoutId);
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5;
        let thumb = '';
        try {
          const canvas = document.createElement('canvas');
          const scale = Math.min(1, 360 / Math.max(w, h));
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            thumb = canvas.toDataURL('image/jpeg', 0.75);
          }
        } catch {
          // ignore thumbnail capture errors
        }
        cleanup();
        resolve({ duration, width: w, height: h, thumb });
      };

      const timeoutId = setTimeout(() => {
        if (video.videoWidth > 0 && video.videoHeight > 0) {
          finish();
        } else {
          fail(`Timed out loading "${file.name}". Please check the file format (MP4, MOV, or WebM).`);
        }
      }, 6000);

      video.onerror = () => {
        fail(`Unsupported or corrupted video "${file.name}". Try H.264 MP4 or WebM.`);
      };

      video.onloadeddata = () => {
        if (video.readyState >= 2) finish();
      };

      video.oncanplay = () => {
        finish();
      };

      video.onloadedmetadata = () => {
        if (video.readyState >= 2 && video.videoWidth > 0) {
          finish();
        }
      };

      video.src = url;
    }
  );

  return {
    ...createFastInitialClip(file, url),
    durationSec: meta.duration,
    width: meta.width,
    height: meta.height,
    thumbnailUrl: meta.thumb,
    trimEnd: meta.duration
  };
}

/**
 * Real frame luminance & skin/speaker salience detector:
 * Computes automatic brightness/contrast/saturation corrections AND speaker focal anchor
 * tuned for balanced cinematic dynamic range.
 */
export async function analyzeFrameColorAndFocus(clip: VideoClip): Promise<{
  focusX: number;
  focusY: number;
  brightnessBoost: number;
  contrastBoost: number;
  saturationBoost: number;
}> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.src = clip.url;

  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject();
    });

    const w = 96;
    const h = 96;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('no ctx');

    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 400);
      video.onseeked = () => {
        clearTimeout(timer);
        resolve();
      };
      video.currentTime = Math.min(clip.durationSec - 0.05, (clip.trimStart + clip.trimEnd) * 0.5);
    });

    ctx.drawImage(video, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    let lumSum = 0;
    let lumSqSum = 0;
    let satSum = 0;
    let skinWeightSum = 0;
    let weightedX = 0;
    let weightedY = 0;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        lumSum += lum;
        lumSqSum += lum * lum;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        satSum += maxC > 0 ? (maxC - minC) / maxC : 0;

        // Skin-tone / speaker face salience weighting
        const isSkin = r > 90 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 12;
        const weight = isSkin ? 3.2 : lum > 95 ? 0.5 : 0.15;
        skinWeightSum += weight;
        weightedX += (x / w) * weight;
        weightedY += (y / h) * weight;
      }
    }

    const totalPx = w * h;
    const avgLum = lumSum / totalPx;
    const stdLum = Math.sqrt(Math.max(0, lumSqSum / totalPx - avgLum * avgLum));
    const avgSat = satSum / totalPx;

    // Cinematic brightness balancing: lift dim scenes gently, tame overly bright scenes
    const brightnessBoost =
      avgLum < 72 ? 1.18 : avgLum < 98 ? 1.10 : avgLum > 188 ? 0.94 : avgLum > 155 ? 1.0 : 1.05;

    // Cinematic contrast: boost flat/low-contrast footage while keeping deep shadows clean
    const contrastBoost =
      stdLum < 36 ? 1.22 : stdLum < 52 ? 1.15 : stdLum > 78 ? 1.04 : 1.10;

    // Rich cinematic saturation without oversaturating already-vivid frames
    const saturationBoost = avgSat < 0.24 ? 1.18 : avgSat > 0.55 ? 1.04 : 1.12;

    const focusX = skinWeightSum > 0 ? Math.max(0.25, Math.min(0.75, weightedX / skinWeightSum)) : 0.5;
    const focusY = skinWeightSum > 0 ? Math.max(0.2, Math.min(0.65, weightedY / skinWeightSum)) : 0.42;

    return { focusX, focusY, brightnessBoost, contrastBoost, saturationBoost };
  } catch {
    return {
      focusX: 0.5,
      focusY: 0.42,
      brightnessBoost: 1.05,
      contrastBoost: 1.12,
      saturationBoost: 1.12
    };
  }
}

export async function generateAutoThumbnail(
  clip: VideoClip,
  title: string,
  accentColor: string,
  badgeText: string,
  urduHeadline?: string,
  bannerStyle?: HeadlineBannerConfig
): Promise<string | null> {
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = clip.url;

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject();
    });

    await new Promise<void>((resolve) => {
      const t = setTimeout(resolve, 450);
      video.onseeked = () => {
        clearTimeout(t);
        resolve();
      };
      video.currentTime = Math.min(
        clip.durationSec - 0.05,
        clip.trimStart + (clip.trimEnd - clip.trimStart) * 0.45
      );
    });

    const cw = 960;
    const ch = 540;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const vw = video.videoWidth || cw;
    const vh = video.videoHeight || ch;
    const scale = Math.max(cw / vw, ch / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    ctx.filter = 'contrast(1.16) saturate(1.22)';
    ctx.drawImage(video, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    ctx.filter = 'none';

    // Template-styled gradient overlay
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, 'rgba(11,13,18,0.22)');
    grad.addColorStop(1, 'rgba(11,13,18,0.94)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Top-right badge pill
    const badgeCol = bannerStyle?.accentColor || accentColor;
    ctx.fillStyle = badgeCol;
    ctx.beginPath();
    ctx.roundRect(40, ch - 195, 230, 38, 99);
    ctx.fill();
    ctx.fillStyle = '#090b10';
    ctx.font = '700 18px "Space Grotesk", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText.toUpperCase().slice(0, 22), 58, ch - 176);

    // Urdu / Arabic headline strap if available
    if (urduHeadline) {
      const rtl = hasRtlChars(urduHeadline);
      ctx.save();
      ctx.fillStyle = bannerStyle?.textColor || '#fde68a';
      ctx.font = `700 32px ${rtl ? '"Noto Nastaliq Urdu", "Amiri", serif' : '"Space Grotesk", sans-serif'}`;
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 10;
      ctx.fillText(urduHeadline.slice(0, 44), rtl ? cw - 40 : 40, ch - 122);
      ctx.restore();
    }

    // Bold English headline
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 38px "Space Grotesk", sans-serif';
    ctx.fillText(title.slice(0, 42), 40, ch - 58);

    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return clip.thumbnailUrl || null;
  }
}

export async function extractClipKeyframesBase64(
  clip: VideoClip,
  count = 3
): Promise<string[]> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.src = clip.url;

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Failed to load clip for frame capture'));
  });

  const frames: string[] = [];
  const canvas = document.createElement('canvas');
  const maxEdge = 448;
  const scale = Math.min(1, maxEdge / Math.max(video.videoWidth || 640, video.videoHeight || 640));
  canvas.width = Math.max(1, Math.round((video.videoWidth || 640) * scale));
  canvas.height = Math.max(1, Math.round((video.videoHeight || 640) * scale));
  const ctx = canvas.getContext('2d');

  const span = Math.max(0.4, clip.trimEnd - clip.trimStart);
  for (let i = 0; i < count; i++) {
    const t = clip.trimStart + span * ((i + 0.5) / count);
    await new Promise<void>((resolve) => {
      video.onseeked = () => {
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          frames.push(dataUrl.split(',')[1] || '');
        }
        resolve();
      };
      video.currentTime = Math.min(clip.durationSec - 0.05, Math.max(0, t));
    });
  }
  return frames.filter(Boolean);
}

export async function analyzeClipMotionAndAudio(
  clip: VideoClip,
  samplesPerClip = 14
): Promise<EnergyPoint[]> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.src = clip.url;

  await new Promise<void>((resolve) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => resolve();
  });

  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 54;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const audioCurve = await analyzeFileAudioEnergy(clip.file, samplesPerClip);
  const points: EnergyPoint[] = [];
  let prevPixels: Uint8ClampedArray | null = null;

  const span = Math.max(0.5, clip.trimEnd - clip.trimStart);
  for (let i = 0; i < samplesPerClip; i++) {
    const t = clip.trimStart + (span * i) / Math.max(1, samplesPerClip - 1);
    let motionScore = 35;

    if (ctx && video.readyState >= 1) {
      await new Promise<void>((resolve) => {
        const timeout = setTimeout(resolve, 350);
        video.onseeked = () => {
          clearTimeout(timeout);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          if (prevPixels) {
            let diff = 0;
            for (let p = 0; p < frame.length; p += 16) {
              diff +=
                Math.abs(frame[p] - prevPixels[p]) +
                Math.abs(frame[p + 1] - prevPixels[p + 1]) +
                Math.abs(frame[p + 2] - prevPixels[p + 2]);
            }
            const avgDiff = diff / (frame.length / 16) / 3;
            motionScore = Math.min(100, Math.round(avgDiff * 2.2));
          }
          prevPixels = new Uint8ClampedArray(frame);
          resolve();
        };
        video.currentTime = Math.min(clip.durationSec - 0.04, Math.max(0, t));
      });
    }

    const audioScore = audioCurve[i] ?? 25;
    const combinedScore = Math.round(motionScore * 0.55 + audioScore * 0.45);
    points.push({
      timeSec: t,
      motionScore,
      audioScore,
      combinedScore
    });
  }

  return points;
}

/**
 * AI Scene Detection: finds visual/audio scene transition points across clips.
 */
export function detectScenesFromEnergy(
  clips: VideoClip[],
  energyCurve: EnergyPoint[]
): SceneSegment[] {
  const scenes: SceneSegment[] = [];
  if (clips.length === 0) return scenes;

  scenes.push({
    id: crypto.randomUUID(),
    clipName: clips[0].name,
    timeSec: 0,
    intensity: energyCurve[0]?.combinedScore ?? 65,
    description: 'Opening hook & speaker intro'
  });

  for (let i = 1; i < energyCurve.length; i++) {
    const prev = energyCurve[i - 1];
    const curr = energyCurve[i];
    const delta = Math.abs(curr.motionScore - prev.motionScore);
    if (delta >= 22 || curr.combinedScore >= 72) {
      const last = scenes[scenes.length - 1];
      if (!last || curr.timeSec - last.timeSec >= 2.0) {
        scenes.push({
          id: crypto.randomUUID(),
          clipName: clips[0].name,
          timeSec: Number(curr.timeSec.toFixed(1)),
          intensity: curr.combinedScore,
          description:
            delta >= 22
              ? `Scene shift (${delta}% visual change)`
              : `Key speech/action peak (${curr.combinedScore}%)`
        });
      }
    }
  }

  return scenes.slice(0, 8);
}
