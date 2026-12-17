import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  CustomFontAsset,
  ExportQuality,
  ExportResult,
  FrameSystemConfig,
  ImageOverlay,
  MotionGraphicItem,
  MusicTrack,
  PLATFORM_SPECS,
  ProgressBarConfig,
  SfxEvent,
  StickerOverlay,
  TargetPlatform,
  TextOverlay,
  VideoClip,
  VideoOverlayClip
} from '../types/editor';
import { getEffectiveClipDuration } from '../utils/formatters';
import { computeAutoDuckGain, connectVoiceCleanupChain, playSfxNow } from './audioEngine';
import {
  drawEnhancedFrame,
  drawFrameSystem,
  drawImageOverlays,
  drawMotionGraphics,
  drawOverlaysCaptionsAndBar,
  drawTemplateBackground,
  drawVideoOverlays
} from './canvasRenderer';

export interface ExportOptions {
  clips: VideoClip[];
  platform: TargetPlatform;
  quality: ExportQuality;
  cropToFill: boolean;
  enhancements: AiEnhancementSettings;
  background: BackgroundConfig;
  frame: FrameSystemConfig;
  overlays: TextOverlay[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  motionGraphics: MotionGraphicItem[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  captionStyle?: CaptionStyleConfig;
  progressBar?: ProgressBarConfig;
  customFonts?: CustomFontAsset[];
  burnCaptions: boolean;
  sfxEvents: SfxEvent[];
  music: MusicTrack | null;
  onProgress: (percent: number, stage: string) => void;
  signal: AbortSignal;
}

function loadImageElement(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function exportTimelineVideo(opts: ExportOptions): Promise<ExportResult> {
  const {
    clips,
    platform,
    quality,
    cropToFill,
    enhancements,
    background,
    frame,
    overlays,
    videoOverlays,
    imageOverlays,
    motionGraphics,
    stickers,
    captions,
    captionStyle,
    progressBar,
    customFonts,
    burnCaptions,
    sfxEvents,
    music,
    onProgress,
    signal
  } = opts;

  if (clips.length === 0) {
    throw new Error('Upload at least one video clip before exporting.');
  }

  const spec = PLATFORM_SPECS[platform];
  const renderW =
    quality === '4k'
      ? spec.width4k
      : quality === 'qhd'
      ? spec.widthQhd
      : quality === 'fhd'
      ? spec.widthFhd
      : spec.widthHd;
  const renderH =
    quality === '4k'
      ? spec.height4k
      : quality === 'qhd'
      ? spec.heightQhd
      : quality === 'fhd'
      ? spec.heightFhd
      : spec.heightHd;

  const canvas = document.createElement('canvas');
  canvas.width = renderW;
  canvas.height = renderH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');

  // Preload all image assets (background, custom frame PNG, logo, side badges, PNG overlays)
  const bgImageEl = background.imageUrl ? await loadImageElement(background.imageUrl) : null;
  const imageMap = new Map<string, HTMLImageElement>();
  const urlsToPreload = [
    ...imageOverlays.map((ov) => ov.url),
    frame.customFrameUrl,
    frame.topBanner.bgImageUrl,
    frame.topBanner.overlayImageUrl,
    frame.bottomBanner.bgImageUrl,
    frame.bottomBanner.overlayImageUrl,
    frame.logoArea.imageUrl,
    frame.watermark.imageUrl,
    frame.leftOverlay.imageUrl,
    frame.rightOverlay.imageUrl
  ].filter((u): u is string => Boolean(u));

  await Promise.all(
    urlsToPreload.map(async (url) => {
      if (!imageMap.has(url)) {
        const loaded = await loadImageElement(url);
        if (loaded) imageMap.set(url, loaded);
      }
    })
  );

  // Preload secondary video overlay elements
  const videoOverlayElMap = new Map<string, HTMLVideoElement>();
  await Promise.all(
    videoOverlays.map(async (vOv) => {
      const el = document.createElement('video');
      el.src = vOv.url;
      el.playsInline = true;
      el.muted = true;
      el.loop = true;
      await new Promise<void>((res) => {
        el.onloadedmetadata = () => res();
        el.onerror = () => res();
      });
      videoOverlayElMap.set(vOv.id, el);
    })
  );

  const totalDurationSec = clips.reduce(
    (sum, c) => sum + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed),
    0
  );

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const audioDest = audioCtx.createMediaStreamDestination();

  let musicEl: HTMLAudioElement | null = null;
  let musicGain: GainNode | null = null;
  if (music) {
    musicEl = new Audio(music.url);
    musicEl.loop = true;
    musicEl.crossOrigin = 'anonymous';
    musicEl.currentTime = music.startOffsetSec;
    const musicSource = audioCtx.createMediaElementSource(musicEl);
    musicGain = audioCtx.createGain();
    musicGain.gain.value = music.volume;
    musicSource.connect(musicGain);
    musicGain.connect(audioDest);
  }

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks()
  ]);

  const preferredMimes = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];
  const mimeType = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const videoBitsPerSecond =
    quality === '4k'
      ? 14_000_000
      : quality === 'qhd'
      ? 10_000_000
      : quality === 'fhd'
      ? 6_000_000
      : 3_000_000;

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('MediaRecorder encoding failed.'));
  });

  recorder.start(250);
  if (musicEl) {
    await musicEl.play().catch(() => undefined);
  }

  const triggeredSfx = new Set<string>();
  let elapsedGlobal = 0;

  try {
    for (let idx = 0; idx < clips.length; idx++) {
      if (signal.aborted) throw new Error('Export cancelled.');
      const clip = clips[idx];
      const clipEffectiveDur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);

      const videoEl = document.createElement('video');
      videoEl.src = clip.url;
      videoEl.playsInline = true;
      videoEl.muted = clip.muted;
      videoEl.volume = clip.muted ? 0 : clip.volume;
      videoEl.playbackRate = clip.speed;

      try {
        const srcNode = audioCtx.createMediaElementSource(videoEl);
        connectVoiceCleanupChain(
          audioCtx,
          srcNode,
          audioDest,
          {
            noiseReduction: enhancements.noiseReduction ?? enhancements.autoAudioCleanup,
            voiceEnhancement: enhancements.autoAudioCleanup,
            voiceIsolation: Boolean(enhancements.voiceIsolation)
          },
          clip.muted ? 0 : clip.volume
        );
      } catch {
        // Fallback
      }

      await audioCtx.resume().catch(() => undefined);

      await new Promise<void>((resolve, reject) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutId);
          resolve();
        };
        const timeoutId = setTimeout(() => {
          if (videoEl.readyState >= 1) done();
        }, 4000);

        videoEl.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutId);
          reject(new Error(`Failed to decode ${clip.name}`));
        };
        videoEl.onloadedmetadata = () => {
          if (clip.trimStart > 0.02) {
            videoEl.onseeked = done;
            videoEl.currentTime = clip.trimStart;
          } else if (videoEl.readyState >= 2) {
            done();
          } else {
            videoEl.oncanplay = done;
          }
        };
        videoEl.onloadeddata = () => {
          if (clip.trimStart <= 0.02) done();
        };
      });

      await videoEl.play().catch(() => undefined);

      await new Promise<void>((resolve) => {
        let rafId = 0;
        const finishClip = () => {
          cancelAnimationFrame(rafId);
          videoEl.pause();
          resolve();
        };

        const renderStep = () => {
          if (signal.aborted) {
            finishClip();
            return;
          }

          const currentPos = videoEl.currentTime;
          if (currentPos >= clip.trimEnd - 0.03 || videoEl.ended) {
            finishClip();
            return;
          }

          const localElapsed = Math.max(0, (currentPos - clip.trimStart) / clip.speed);
          const globalTime = elapsedGlobal + localElapsed;

          // Sync secondary video overlays
          for (const vOv of videoOverlays) {
            const ovEl = videoOverlayElMap.get(vOv.id);
            if (!ovEl) continue;
            if (globalTime >= vOv.startSec && globalTime <= vOv.endSec) {
              if (ovEl.paused) ovEl.play().catch(() => undefined);
            } else if (!ovEl.paused) {
              ovEl.pause();
            }
          }

          for (const sfx of sfxEvents) {
            if (!triggeredSfx.has(sfx.id) && globalTime >= sfx.atSec) {
              triggeredSfx.add(sfx.id);
              playSfxNow(audioCtx, sfx.type, sfx.volume, audioDest);
            }
          }

          if (music && musicGain) {
            const hasSpeech = captions.some((c) => globalTime >= c.startSec && globalTime <= c.endSec);
            const targetGain = computeAutoDuckGain(
              music.volume,
              Boolean(enhancements.autoDucking),
              globalTime,
              clip.muted,
              hasSpeech
            );
            musicGain.gain.setTargetAtTime(targetGain, audioCtx.currentTime, 0.08);
          }

          drawTemplateBackground(ctx, videoEl, renderW, renderH, background, bgImageEl);

          drawEnhancedFrame(
            ctx,
            videoEl,
            clip,
            renderW,
            renderH,
            cropToFill,
            enhancements,
            localElapsed,
            clipEffectiveDur,
            globalTime,
            background,
            false,
            null,
            frame
          );

          drawVideoOverlays(ctx, renderW, renderH, globalTime, videoOverlays, videoOverlayElMap);

          drawImageOverlays(ctx, renderW, renderH, globalTime, imageOverlays, imageMap);

          const entranceProgress = Math.min(1, Math.max(0, globalTime / 0.6));
          drawFrameSystem(ctx, renderW, renderH, globalTime, frame, imageMap, customFonts, entranceProgress);

          drawMotionGraphics(ctx, renderW, renderH, globalTime, motionGraphics);

          drawOverlaysCaptionsAndBar(
            ctx,
            renderW,
            renderH,
            globalTime,
            totalDurationSec,
            overlays,
            stickers,
            captions,
            burnCaptions,
            enhancements.viralProgressBar,
            frame.bottomBanner.enabled,
            null,
            captionStyle,
            customFonts,
            progressBar,
            undefined,
            frame
          );

          const pct = Math.min(99, Math.round((globalTime / Math.max(0.1, totalDurationSec)) * 100));
          onProgress(pct, `Rendering ${quality.toUpperCase()} · clip ${idx + 1}/${clips.length} (${pct}%)`);

          rafId = requestAnimationFrame(renderStep);
        };

        rafId = requestAnimationFrame(renderStep);
      });

      elapsedGlobal += clipEffectiveDur;
    }
  } finally {
    if (musicEl) musicEl.pause();
    videoOverlayElMap.forEach((v) => v.pause());
    if (recorder.state !== 'inactive') recorder.stop();
    combinedStream.getTracks().forEach((t) => t.stop());
    await audioCtx.close().catch(() => undefined);
  }

  if (signal.aborted) {
    throw new Error('Export cancelled.');
  }

  const blob = await stopPromise;
  const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
  onProgress(100, 'Finalizing video file...');

  return {
    blobUrl: URL.createObjectURL(blob),
    fileName: `ClipCraft_${spec.shortLabel}_${quality.toUpperCase()}_${Date.now()}.${ext}`,
    mimeType,
    sizeBytes: blob.size,
    durationSec: totalDurationSec,
    width: renderW,
    height: renderH
  };
}
