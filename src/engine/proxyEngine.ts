import { PLATFORM_SPECS, ProxyQuality, SpeedRampPreset, TargetPlatform, VideoClip } from '../types/editor';

// Hardware-accelerated preloaded video element cache (keyed by blob URL)
const videoCache = new Map<string, HTMLVideoElement>();
const stripCache = new Map<string, string[]>();
const stripPromiseCache = new Map<string, Promise<string[]>>();

export function getProxyPreviewDimensions(
  platform: TargetPlatform,
  proxyQuality: ProxyQuality = '360p'
): { width: number; height: number; label: string } {
  const spec = PLATFORM_SPECS[platform];
  const baseShortEdge = proxyQuality === '720p' ? 540 : proxyQuality === '480p' ? 420 : 320;
  if (platform === 'youtube') {
    const width = Math.round(baseShortEdge * spec.aspectRatio);
    return { width, height: baseShortEdge, label: `${proxyQuality} Proxy` };
  }
  const height = Math.round(baseShortEdge / spec.aspectRatio);
  return { width: baseShortEdge, height, label: `${proxyQuality} Proxy` };
}

export function getOrPreloadCachedVideo(url: string): HTMLVideoElement {
  const existing = videoCache.get(url);
  if (existing) return existing;

  const video = document.createElement('video');
  video.src = url;
  video.preload = 'auto';
  video.playsInline = true;
  video.muted = true;
  video.crossOrigin = 'anonymous';
  video.load();
  videoCache.set(url, video);
  return video;
}

export function warmClipVideoPool(clips: VideoClip[]) {
  // Keep pool bounded to avoid excessive decoder allocation while keeping active clips ready
  const activeUrls = new Set(clips.map((c) => c.url));
  for (const [url, el] of videoCache.entries()) {
    if (!activeUrls.has(url) && videoCache.size > 16) {
      el.pause();
      el.removeAttribute('src');
      videoCache.delete(url);
    }
  }
  clips.slice(0, 14).forEach((clip) => {
    getOrPreloadCachedVideo(clip.url);
  });
}

export function getCachedThumbStrip(clip: VideoClip): string[] {
  return stripCache.get(clip.url) || [clip.thumbnailUrl];
}

export async function generateCachedThumbStrip(
  clip: VideoClip,
  framesCount = 4
): Promise<string[]> {
  const cached = stripCache.get(clip.url);
  if (cached && cached.length >= framesCount) return cached;

  const inflight = stripPromiseCache.get(clip.url);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      const video = document.createElement('video');
      video.src = clip.url;
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';

      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 600);
        video.onloadedmetadata = () => {
          clearTimeout(timer);
          resolve();
        };
        video.onerror = () => {
          clearTimeout(timer);
          reject(new Error('thumb error'));
        };
      });

      const canvas = document.createElement('canvas');
      canvas.width = 96;
      canvas.height = 54;
      const ctx = canvas.getContext('2d');
      if (!ctx) return [clip.thumbnailUrl];

      const thumbs: string[] = [];
      const dur = Math.max(0.5, clip.durationSec);
      for (let i = 0; i < framesCount; i++) {
        const target = Math.min(dur - 0.05, (dur * (i + 0.5)) / framesCount);
        await new Promise<void>((resolve) => {
          const t = setTimeout(resolve, 300);
          video.onseeked = () => {
            clearTimeout(t);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            thumbs.push(canvas.toDataURL('image/jpeg', 0.65));
            resolve();
          };
          video.currentTime = Math.max(0, target);
        });
      }
      const finalThumbs = thumbs.length > 0 ? thumbs : [clip.thumbnailUrl];
      stripCache.set(clip.url, finalThumbs);
      return finalThumbs;
    } catch {
      return [clip.thumbnailUrl];
    } finally {
      stripPromiseCache.delete(clip.url);
    }
  })();

  stripPromiseCache.set(clip.url, task);
  return task;
}

export function computeSpeedRampRate(
  baseSpeed: number,
  ramp: SpeedRampPreset | undefined,
  clipProgress: number
): number {
  const p = Math.min(1, Math.max(0, clipProgress));
  let mult = 1;
  switch (ramp) {
    case 'hero_ramp':
      // Smooth slow-in -> fast rush mid -> slow dramatic landing
      mult = p < 0.25 ? 0.65 : p < 0.72 ? 1.65 : 0.75;
      break;
    case 'flash_burst':
      mult = p < 0.35 ? 2.0 : 0.75;
      break;
    case 'slow_mo':
      mult = 0.55;
      break;
    case 'fast_cut':
      mult = 1.5;
      break;
    case 'none':
    default:
      mult = 1;
      break;
  }
  return Math.max(0.35, Math.min(2.8, Number((baseSpeed * mult).toFixed(2))));
}
