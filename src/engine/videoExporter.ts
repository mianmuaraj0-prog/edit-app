import {
  CaptionSegment,
  ExportResult,
  MusicTrack,
  PLATFORM_SPECS,
  TargetPlatform,
  TextOverlay,
  VideoClip
} from '../types/editor';
import { getEffectiveClipDuration } from '../utils/formatters';
import { drawTextOverlaysAndCaptions, drawTransitionEffect } from './canvasRenderer';

export interface ExportOptions {
  clips: VideoClip[];
  platform: TargetPlatform;
  highQuality: boolean;
  cropToFill: boolean;
  overlays: TextOverlay[];
  captions: CaptionSegment[];
  burnCaptions: boolean;
  music: MusicTrack | null;
  onProgress: (percent: number, stage: string) => void;
  signal: AbortSignal;
}

export async function exportTimelineVideo(opts: ExportOptions): Promise<ExportResult> {
  const {
    clips,
    platform,
    highQuality,
    cropToFill,
    overlays,
    captions,
    burnCaptions,
    music,
    onProgress,
    signal
  } = opts;

  if (clips.length === 0) {
    throw new Error('Add at least one video clip before exporting.');
  }

  const spec = PLATFORM_SPECS[platform];
  const width = highQuality ? spec.widthHd : spec.widthFast;
  const height = highQuality ? spec.heightHd : spec.heightFast;

  // Cap canvas dimensions slightly on mobile devices to prevent encoder stalls while keeping exact ratio
  const scaleDown = Math.min(1, 1280 / Math.max(width, height));
  const renderW = Math.round((width * scaleDown) / 2) * 2;
  const renderH = Math.round((height * scaleDown) / 2) * 2;

  const canvas = document.createElement('canvas');
  canvas.width = renderW;
  canvas.height = renderH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');

  const totalDurationSec = clips.reduce(
    (sum, c) => sum + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed),
    0
  );

  // Set up Web Audio mixing destination
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const audioDest = audioCtx.createMediaStreamDestination();

  // Optional background music playback
  let musicEl: HTMLAudioElement | null = null;
  if (music) {
    musicEl = new Audio(music.url);
    musicEl.loop = true;
    musicEl.crossOrigin = 'anonymous';
    musicEl.currentTime = music.startOffsetSec;
    const musicSource = audioCtx.createMediaElementSource(musicEl);
    const musicGain = audioCtx.createGain();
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

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: highQuality ? 5_000_000 : 2_800_000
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

      // Connect clip audio to recorder mix when unmuted
      let clipGain: GainNode | null = null;
      try {
        const srcNode = audioCtx.createMediaElementSource(videoEl);
        clipGain = audioCtx.createGain();
        clipGain.gain.value = clip.muted ? 0 : clip.volume;
        srcNode.connect(clipGain);
        clipGain.connect(audioDest);
      } catch {
        // Fallback if browser restricts media element audio routing
      }

      await new Promise<void>((resolve, reject) => {
        videoEl.onloadedmetadata = () => {
          videoEl.currentTime = clip.trimStart;
        };
        videoEl.onseeked = () => resolve();
        videoEl.onerror = () => reject(new Error(`Failed to decode ${clip.name}`));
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

          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, renderW, renderH);

          const transDur = Math.min(clip.transitionDuration, clipEffectiveDur * 0.6);
          const transProgress =
            clip.transitionIn === 'none' || transDur <= 0
              ? 1
              : Math.min(1, localElapsed / transDur);

          drawTransitionEffect(
            ctx,
            videoEl,
            renderW,
            renderH,
            cropToFill,
            clip.filter,
            clip.transitionIn,
            transProgress
          );

          drawTextOverlaysAndCaptions(
            ctx,
            renderW,
            renderH,
            globalTime,
            overlays,
            captions,
            burnCaptions
          );

          const pct = Math.min(99, Math.round((globalTime / Math.max(0.1, totalDurationSec)) * 100));
          onProgress(pct, `Rendering clip ${idx + 1}/${clips.length} (${pct}%)`);

          rafId = requestAnimationFrame(renderStep);
        };

        rafId = requestAnimationFrame(renderStep);
      });

      elapsedGlobal += clipEffectiveDur;
    }
  } finally {
    if (musicEl) {
      musicEl.pause();
    }
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }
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
    fileName: `ClipCraft_${spec.shortLabel}_${Date.now()}.${ext}`,
    mimeType,
    sizeBytes: blob.size,
    durationSec: totalDurationSec,
    width: renderW,
    height: renderH
  };
}
