import { EnergyPoint, VideoClip } from '../types/editor';
import { analyzeFileAudioEnergy } from './audioEngine';

export async function inspectUploadedVideo(file: File): Promise<VideoClip> {
  const url = URL.createObjectURL(file);

  const meta = await new Promise<{ duration: number; width: number; height: number; thumb: string }>(
    (resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;
      video.src = url;

      const cleanup = () => {
        video.onloadedmetadata = null;
        video.onseeked = null;
        video.onerror = null;
      };

      video.onerror = () => {
        cleanup();
        reject(new Error(`Unable to read video file "${file.name}".`));
      };

      video.onloadedmetadata = () => {
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5;
        const targetSeek = Math.min(duration * 0.25, 1.5);
        video.currentTime = targetSeek;
      };

      video.onseeked = () => {
        const w = video.videoWidth || 1080;
        const h = video.videoHeight || 1920;
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 360 / Math.max(w, h));
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
        const thumb = canvas.toDataURL('image/jpeg', 0.8);
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5;
        cleanup();
        resolve({ duration, width: w, height: h, thumb });
      };
    }
  );

  return {
    id: crypto.randomUUID(),
    name: file.name,
    file,
    url,
    durationSec: meta.duration,
    width: meta.width,
    height: meta.height,
    thumbnailUrl: meta.thumb,
    trimStart: 0,
    trimEnd: meta.duration,
    speed: 1,
    volume: 1,
    muted: false,
    filter: 'natural',
    transitionIn: 'crossfade',
    transitionDuration: 0.45
  };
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
