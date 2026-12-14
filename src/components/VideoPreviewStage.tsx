import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crop,
  Frame,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ScanFace,
  Scissors,
  SkipBack,
  Volume2,
  VolumeX
} from 'lucide-react';
import { computeAutoDuckGain, playSfxNow } from '../engine/audioEngine';
import {
  drawEnhancedFrame,
  drawFrameSystem,
  drawImageOverlays,
  drawMotionGraphics,
  drawOverlaysCaptionsAndBar,
  drawTemplateBackground,
  drawVideoOverlays,
  getVideoBoxRect
} from '../engine/canvasRenderer';
import {
  computeSpeedRampRate,
  getOrPreloadCachedVideo,
  getProxyPreviewDimensions,
  warmClipVideoPool
} from '../engine/proxyEngine';
import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  CustomFontAsset,
  EditorStyleMode,
  EnergyPoint,
  ExportQuality,
  FrameSystemConfig,
  ImageOverlay,
  MotionGraphicItem,
  MusicTrack,
  PLATFORM_SPECS,
  ProxyQuality,
  SfxEvent,
  StickerOverlay,
  STYLE_MODES,
  TargetPlatform,
  TextOverlay,
  TimelineToolMode,
  VideoClip,
  VideoOverlayClip
} from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';

export type StageSelectedItem =
  | { kind: 'videoBox' }
  | { kind: 'topBanner' }
  | { kind: 'bottomBanner' }
  | { kind: 'leftOverlay' }
  | { kind: 'rightOverlay' }
  | { kind: 'logo' }
  | { kind: 'watermark' }
  | { kind: 'text'; id: string }
  | { kind: 'videoOverlay'; id: string }
  | { kind: 'image'; id: string }
  | { kind: 'sticker'; id: string };

interface VideoPreviewStageProps {
  clips: VideoClip[];
  platform: TargetPlatform;
  quality: ExportQuality;
  proxyQuality?: ProxyQuality;
  activeTool?: TimelineToolMode;
  styleMode: EditorStyleMode;
  activeVersionName?: string;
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
  captionStyle: CaptionStyleConfig;
  customFonts: CustomFontAsset[];
  burnCaptions: boolean;
  sfxEvents: SfxEvent[];
  music: MusicTrack | null;
  energyCurve: EnergyPoint[];
  playheadSec: number;
  selectedOverlayId: string | null;
  selectedStageItem?: StageSelectedItem | null;
  onSelectStageItem?: (item: StageSelectedItem | null) => void;
  onRotateStageItem?: (item: StageSelectedItem, deltaDeg: number) => void;
  onSelectOverlay: (id: string | null) => void;
  onMoveTextOverlay: (id: string, x: number, y: number) => void;
  onResizeTextOverlay: (id: string, delta: number) => void;
  onMoveVideoOverlay: (id: string, x: number, y: number) => void;
  onResizeVideoOverlay: (id: string, delta: number) => void;
  onMoveImageOverlay: (id: string, x: number, y: number) => void;
  onResizeImageOverlay: (id: string, delta: number) => void;
  onMoveSticker: (id: string, x: number, y: number) => void;
  onResizeSticker: (id: string, delta: number) => void;
  onMoveLogo: (x: number, y: number) => void;
  onResizeLogo: (delta: number) => void;
  onMoveWatermark: (x: number, y: number) => void;
  onResizeWatermark: (delta: number) => void;
  onMoveSideOverlay: (side: 'left' | 'right', x: number, y: number) => void;
  onResizeSideOverlay: (side: 'left' | 'right', delta: number) => void;
  onMoveBanner: (pos: 'top' | 'bottom', offsetY: number) => void;
  onResizeBanner: (pos: 'top' | 'bottom', delta: number) => void;
  onMoveVideoArea: (offsetX: number, offsetY: number) => void;
  onResizeVideoArea: (delta: number) => void;
  onPlayheadChange: (sec: number) => void;
  onSplitAtPlayhead: () => void;
  onToggleCropToFill?: () => void;
  onAutoReframe?: () => void;
  onOpenFrameDesigner?: () => void;
}

export const VideoPreviewStage: React.FC<VideoPreviewStageProps> = ({
  clips,
  platform,
  quality,
  proxyQuality = '360p',
  activeTool = 'select',
  styleMode,
  activeVersionName,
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
  customFonts,
  burnCaptions,
  sfxEvents,
  music,
  energyCurve,
  playheadSec,
  selectedOverlayId,
  selectedStageItem,
  onSelectStageItem,
  onRotateStageItem,
  onSelectOverlay,
  onMoveTextOverlay,
  onResizeTextOverlay,
  onMoveVideoOverlay,
  onResizeVideoOverlay,
  onMoveImageOverlay,
  onResizeImageOverlay,
  onMoveSticker,
  onResizeSticker,
  onMoveLogo,
  onResizeLogo,
  onMoveWatermark,
  onResizeWatermark,
  onMoveSideOverlay,
  onResizeSideOverlay,
  onMoveBanner,
  onResizeBanner,
  onMoveVideoArea,
  onResizeVideoArea,
  onPlayheadChange,
  onSplitAtPlayhead,
  onToggleCropToFill,
  onAutoReframe,
  onOpenFrameDesigner
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const playedSfxIdsRef = useRef<Set<string>>(new Set());
  const activeVideoUrlRef = useRef<string | null>(null);

  const bgImageElRef = useRef<HTMLImageElement | null>(null);
  const imageMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoOverlayElMapRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const dragTargetRef = useRef<StageSelectedItem | null>(null);
  const dragStartPointerRef = useRef<{ nx: number; ny: number }>({ nx: 0.5, ny: 0.5 });
  const dragStartOriginRef = useRef<{ ox: number; oy: number }>({ ox: 0, oy: 0 });
  const didDragMoveRef = useRef(false);

  const [internalSelectedItem, setInternalSelectedItem] = useState<StageSelectedItem | null>(null);
  const selectedItem = selectedStageItem !== undefined ? selectedStageItem : internalSelectedItem;
  const setSelectedItem = (item: StageSelectedItem | null) => {
    setInternalSelectedItem(item);
    onSelectStageItem?.(item);
  };

  const [isPlaying, setIsPlaying] = useState(false);
  const [previewMuted, setPreviewMuted] = useState(false);

  // Ref-decoupled playback state for zero-stutter 60fps canvas rendering
  const localPlayheadRef = useRef<number>(playheadSec);
  const lastEmittedPlayheadRef = useRef<number>(playheadSec);
  const lastReactSyncTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const previewMutedRef = useRef<boolean>(previewMuted);
  const selectedItemRef = useRef<StageSelectedItem | null>(selectedItem);

  isPlayingRef.current = isPlaying;
  previewMutedRef.current = previewMuted;
  selectedItemRef.current = selectedItem;

  const spec = PLATFORM_SPECS[platform];
  const styleMeta = STYLE_MODES.find((s) => s.id === styleMode) || STYLE_MODES[0];
  const proxyDims = useMemo(
    () => getProxyPreviewDimensions(platform, proxyQuality),
    [platform, proxyQuality]
  );

  const totalDuration = useMemo(
    () => clips.reduce((sum, c) => sum + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed), 0),
    [clips]
  );

  // Store latest render props in a single ref so the RAF loop never restarts on state changes
  const latestRef = useRef({
    clips,
    totalDuration,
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
    customFonts,
    burnCaptions,
    sfxEvents,
    music,
    selectedOverlayId,
    onPlayheadChange
  });
  latestRef.current = {
    clips,
    totalDuration,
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
    customFonts,
    burnCaptions,
    sfxEvents,
    music,
    selectedOverlayId,
    onPlayheadChange
  };

  // Sync external playhead changes (seek bar, timeline click, split) into local RAF clock
  useEffect(() => {
    if (Math.abs(playheadSec - lastEmittedPlayheadRef.current) > 0.001) {
      localPlayheadRef.current = playheadSec;
      lastEmittedPlayheadRef.current = playheadSec;
      if (playheadSec <= 0.05) {
        playedSfxIdsRef.current.clear();
      }
    }
  }, [playheadSec]);

  // Warm hardware-decoded <video> proxy cache whenever clips change
  useEffect(() => {
    warmClipVideoPool(clips);
    if (clips.length === 0 && activeVideoUrlRef.current) {
      const prevEl = getOrPreloadCachedVideo(activeVideoUrlRef.current);
      prevEl.pause();
      activeVideoUrlRef.current = null;
    }
  }, [clips]);

  // Pause active video immediately when playback stops
  useEffect(() => {
    if (!isPlaying && activeVideoUrlRef.current) {
      const el = getOrPreloadCachedVideo(activeVideoUrlRef.current);
      if (!el.paused) el.pause();
    }
    if (!isPlaying) {
      const rounded = Number(localPlayheadRef.current.toFixed(2));
      if (Math.abs(rounded - lastEmittedPlayheadRef.current) > 0.01) {
        lastEmittedPlayheadRef.current = rounded;
        onPlayheadChange(rounded);
      }
    }
  }, [isPlaying, onPlayheadChange]);

  // Preload custom background image
  useEffect(() => {
    if (!background.imageUrl) {
      bgImageElRef.current = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = background.imageUrl;
    img.onload = () => {
      bgImageElRef.current = img;
    };
  }, [background.imageUrl]);

  // Preload all PNG / photo assets
  useEffect(() => {
    const urls = [
      ...imageOverlays.map((ov) => ov.url),
      frame.customFrameUrl,
      frame.logoArea.imageUrl,
      frame.watermark.imageUrl,
      frame.leftOverlay.imageUrl,
      frame.rightOverlay.imageUrl
    ].filter((u): u is string => Boolean(u));

    for (const url of urls) {
      if (!imageMapRef.current.has(url)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = url;
        imageMapRef.current.set(url, img);
      }
    }
  }, [
    imageOverlays,
    frame.customFrameUrl,
    frame.logoArea.imageUrl,
    frame.watermark.imageUrl,
    frame.leftOverlay.imageUrl,
    frame.rightOverlay.imageUrl
  ]);

  // Maintain secondary <video> element pool for PiP / Green Screen Video Overlays
  useEffect(() => {
    const map = videoOverlayElMapRef.current;
    const activeIds = new Set(videoOverlays.map((v) => v.id));

    for (const [id, el] of map.entries()) {
      if (!activeIds.has(id)) {
        el.pause();
        el.removeAttribute('src');
        map.delete(id);
      }
    }

    for (const vOv of videoOverlays) {
      if (!map.has(vOv.id)) {
        const el = document.createElement('video');
        el.src = vOv.url;
        el.playsInline = true;
        el.loop = true;
        el.muted = true;
        el.preload = 'auto';
        el.load();
        map.set(vOv.id, el);
      }
    }
  }, [videoOverlays]);

  // Keep music audio source updated
  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio) return;
    if (!music) {
      audio.pause();
      audio.removeAttribute('src');
      delete audio.dataset.musicId;
      return;
    }
    if (audio.dataset.musicId !== music.id) {
      audio.dataset.musicId = music.id;
      audio.src = music.url;
      audio.load();
    }
  }, [music]);

  // Single-mount GPU-accelerated 60fps render & playback engine (zero React re-render stutter)
  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();

    const findSegmentAt = (list: VideoClip[], t: number) => {
      let cursor = 0;
      for (let i = 0; i < list.length; i++) {
        const clip = list[i];
        const dur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
        if (t <= cursor + dur || i === list.length - 1) {
          const localElapsed = Math.max(0, Math.min(dur, t - cursor));
          const sourceTime = clip.trimStart + localElapsed * clip.speed;
          return { clip, index: i, cursorStart: cursor, effectiveDur: dur, localElapsed, sourceTime };
        }
        cursor += dur;
      }
      return null;
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.08, Math.max(0, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const s = latestRef.current;
      const playing = isPlayingRef.current;
      const muted = previewMutedRef.current;

      if (playing && s.totalDuration > 0) {
        const nextT = localPlayheadRef.current + dt;
        if (nextT >= s.totalDuration) {
          localPlayheadRef.current = 0;
          lastEmittedPlayheadRef.current = 0;
          playedSfxIdsRef.current.clear();
          setIsPlaying(false);
          s.onPlayheadChange(0);
        } else {
          localPlayheadRef.current = nextT;
          // Throttle React timeline/UI updates to ~13fps while canvas renders at full 60fps
          if (now - lastReactSyncTimeRef.current >= 75) {
            lastReactSyncTimeRef.current = now;
            const rounded = Number(nextT.toFixed(2));
            lastEmittedPlayheadRef.current = rounded;
            s.onPlayheadChange(rounded);
          }
        }
      }

      const t = localPlayheadRef.current;
      const seg = findSegmentAt(s.clips, t);

      // Sync cached proxy <video> element for active clip
      let activeVideo: HTMLVideoElement | null = null;
      if (seg) {
        activeVideo = getOrPreloadCachedVideo(seg.clip.url);
        if (activeVideoUrlRef.current && activeVideoUrlRef.current !== seg.clip.url) {
          const prevEl = getOrPreloadCachedVideo(activeVideoUrlRef.current);
          if (!prevEl.paused) prevEl.pause();
        }
        activeVideoUrlRef.current = seg.clip.url;

        const clipProg = seg.effectiveDur > 0 ? seg.localElapsed / seg.effectiveDur : 0;
        const rate = computeSpeedRampRate(seg.clip.speed, seg.clip.speedRamp, clipProg);
        if (Math.abs(activeVideo.playbackRate - rate) > 0.05) {
          activeVideo.playbackRate = rate;
        }

        const shouldMute = muted || seg.clip.muted;
        activeVideo.muted = shouldMute;
        activeVideo.volume = shouldMute ? 0 : Math.min(1, Math.max(0, seg.clip.volume));

        const targetSrcTime = Math.min(Math.max(0, seg.clip.durationSec - 0.03), seg.sourceTime);
        if (playing) {
          if (Math.abs(activeVideo.currentTime - targetSrcTime) > 0.38) {
            activeVideo.currentTime = targetSrcTime;
          }
          if (activeVideo.paused && activeVideo.readyState >= 2) {
            activeVideo.play().catch(() => undefined);
          }
        } else {
          if (!activeVideo.paused) activeVideo.pause();
          if (activeVideo.readyState >= 1 && Math.abs(activeVideo.currentTime - targetSrcTime) > 0.06) {
            activeVideo.currentTime = targetSrcTime;
          }
        }
      }

      // Sync secondary PiP / Green Screen video overlays
      const vOvMap = videoOverlayElMapRef.current;
      for (const vOv of s.videoOverlays) {
        const el = vOvMap.get(vOv.id);
        if (!el) continue;
        el.muted = muted || vOv.muted;
        const inWin = t >= vOv.startSec && t <= vOv.endSec;
        if (playing && inWin) {
          if (el.paused && el.readyState >= 2) el.play().catch(() => undefined);
        } else {
          if (!el.paused) el.pause();
          if (inWin && vOv.durationSec > 0 && el.readyState >= 1) {
            const ovT = (t - vOv.startSec) % vOv.durationSec;
            if (Math.abs(el.currentTime - ovT) > 0.14) el.currentTime = Math.max(0, ovT);
          }
        }
      }

      // Sync background music + auto-ducking
      const audio = musicAudioRef.current;
      if (audio && s.music) {
        const activeCap = s.captions.some((c) => t >= c.startSec && t <= c.endSec);
        const vol = computeAutoDuckGain(
          s.music.volume,
          Boolean(s.enhancements.autoDucking),
          t,
          Boolean(seg?.clip.muted),
          activeCap
        );
        audio.volume = muted ? 0 : Math.min(1, Math.max(0, vol));
        const targetRate = Math.max(0.65, Math.min(1.4, s.music.playbackRate || 1));
        if (Math.abs(audio.playbackRate - targetRate) > 0.03) {
          audio.playbackRate = targetRate;
        }
        if (playing) {
          if (audio.paused) audio.play().catch(() => undefined);
        } else if (!audio.paused) {
          audio.pause();
        }
      }

      // Trigger SFX at exact timeline time
      if (playing && !muted && s.sfxEvents.length > 0) {
        for (const sfx of s.sfxEvents) {
          if (!playedSfxIdsRef.current.has(sfx.id) && t >= sfx.atSec && t <= sfx.atSec + 0.3) {
            playedSfxIdsRef.current.add(sfx.id);
            try {
              if (!previewAudioCtxRef.current) {
                const AudioCtx =
                  window.AudioContext ||
                  (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                previewAudioCtxRef.current = new AudioCtx();
              }
              const actx = previewAudioCtxRef.current;
              if (actx.state === 'suspended') actx.resume().catch(() => undefined);
              playSfxNow(actx, sfx.type, sfx.volume);
            } catch {
              // ignore
            }
          }
        }
      }

      // Draw GPU-accelerated proxy canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx =
          canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d');
        if (ctx) {
          const cw = canvas.width;
          const ch = canvas.height;

          drawTemplateBackground(ctx, activeVideo, cw, ch, s.background, bgImageElRef.current);

          if (seg && activeVideo && activeVideo.readyState >= 2) {
            drawEnhancedFrame(
              ctx,
              activeVideo,
              seg.clip,
              cw,
              ch,
              s.cropToFill,
              s.enhancements,
              seg.localElapsed,
              seg.effectiveDur,
              t,
              s.background,
              selectedItemRef.current?.kind === 'videoBox'
            );
          } else if (!seg) {
            const box = getVideoBoxRect(cw, ch, s.background);
            ctx.save();
            ctx.fillStyle = 'rgba(15, 20, 32, 0.86)';
            ctx.strokeStyle =
              selectedItemRef.current?.kind === 'videoBox' ? '#ff5e3a' : 'rgba(123, 136, 255, 0.5)';
            ctx.lineWidth = selectedItemRef.current?.kind === 'videoBox' ? 3 : 2;
            ctx.setLineDash([8, 6]);
            ctx.fillRect(box.boxX, box.boxY, box.boxW, box.boxH);
            ctx.strokeRect(box.boxX, box.boxY, box.boxW, box.boxH);
            ctx.setLineDash([]);
            ctx.fillStyle = '#9aa5be';
            ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Upload or Drag Clips Here', box.boxX + box.boxW / 2, box.boxY + box.boxH / 2);
            ctx.restore();
          }

          drawVideoOverlays(ctx, cw, ch, t, s.videoOverlays, vOvMap);
          drawImageOverlays(ctx, cw, ch, t, s.imageOverlays, imageMapRef.current);
          drawFrameSystem(ctx, cw, ch, t, s.frame, imageMapRef.current, s.customFonts);
          drawMotionGraphics(ctx, cw, ch, t, s.motionGraphics);
          drawOverlaysCaptionsAndBar(
            ctx,
            cw,
            ch,
            t,
            s.totalDuration,
            s.overlays,
            s.stickers,
            s.captions,
            s.burnCaptions,
            s.enhancements.viralProgressBar,
            s.frame.bottomBanner.enabled,
            s.selectedOverlayId,
            s.captionStyle,
            s.customFonts
          );
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const getNormalizedPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { nx, ny };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { nx, ny } = getNormalizedPointer(e);
    const t = localPlayheadRef.current;
    didDragMoveRef.current = false;
    dragStartPointerRef.current = { nx, ny };

    const pick = (item: StageSelectedItem, ox = 0, oy = 0) => {
      dragTargetRef.current = item;
      dragStartOriginRef.current = { ox, oy };
      setSelectedItem(item);
      e.currentTarget.setPointerCapture(e.pointerId);
    };

    for (let i = overlays.length - 1; i >= 0; i--) {
      const ov = overlays[i];
      if (t < ov.startSec || t > ov.endSec) continue;
      if (Math.abs(nx - ov.x) < 0.24 && Math.abs(ny - ov.y) < 0.08) {
        onSelectOverlay(ov.id);
        pick({ kind: 'text', id: ov.id });
        return;
      }
    }

    for (let i = imageOverlays.length - 1; i >= 0; i--) {
      const img = imageOverlays[i];
      if (t < img.startSec || t > img.endSec) continue;
      if (Math.abs(nx - img.x) < Math.max(0.12, img.scale * 0.55) && Math.abs(ny - img.y) < 0.14) {
        pick({ kind: 'image', id: img.id });
        return;
      }
    }

    for (let i = videoOverlays.length - 1; i >= 0; i--) {
      const vOv = videoOverlays[i];
      if (t < vOv.startSec || t > vOv.endSec) continue;
      if (Math.abs(nx - vOv.x) < Math.max(0.12, vOv.scale * 0.55) && Math.abs(ny - vOv.y) < 0.14) {
        pick({ kind: 'videoOverlay', id: vOv.id });
        return;
      }
    }

    for (let i = stickers.length - 1; i >= 0; i--) {
      const st = stickers[i];
      if (t < st.startSec || t > st.endSec) continue;
      if (Math.abs(nx - st.x) < 0.1 && Math.abs(ny - st.y) < 0.08) {
        pick({ kind: 'sticker', id: st.id });
        return;
      }
    }

    if (
      frame.logoArea.enabled &&
      Math.abs(nx - frame.logoArea.x) < 0.12 &&
      Math.abs(ny - frame.logoArea.y) < 0.08
    ) {
      pick({ kind: 'logo' });
      return;
    }

    if (
      frame.watermark.enabled &&
      Math.abs(nx - frame.watermark.x) < 0.18 &&
      Math.abs(ny - frame.watermark.y) < 0.07
    ) {
      pick({ kind: 'watermark' });
      return;
    }

    if (
      frame.leftOverlay.enabled &&
      Math.abs(nx - (frame.leftOverlay.x ?? 0.16)) < 0.16 &&
      Math.abs(ny - frame.leftOverlay.y) < 0.08
    ) {
      pick({ kind: 'leftOverlay' });
      return;
    }
    if (
      frame.rightOverlay.enabled &&
      Math.abs(nx - (frame.rightOverlay.x ?? 0.84)) < 0.16 &&
      Math.abs(ny - frame.rightOverlay.y) < 0.08
    ) {
      pick({ kind: 'rightOverlay' });
      return;
    }

    const topCenterY = 0.09 + (frame.topBanner.offsetY ?? 0);
    if (frame.topBanner.enabled && Math.abs(ny - topCenterY) < 0.09) {
      pick({ kind: 'topBanner' }, 0, frame.topBanner.offsetY ?? 0);
      return;
    }
    const bottomCenterY = 0.91 + (frame.bottomBanner.offsetY ?? 0);
    if (frame.bottomBanner.enabled && Math.abs(ny - bottomCenterY) < 0.09) {
      pick({ kind: 'bottomBanner' }, 0, frame.bottomBanner.offsetY ?? 0);
      return;
    }

    const rect = getVideoBoxRect(1, 1, background);
    if (
      nx >= rect.boxX &&
      nx <= rect.boxX + rect.boxW &&
      ny >= rect.boxY &&
      ny <= rect.boxY + rect.boxH
    ) {
      onSelectOverlay(null);
      pick({ kind: 'videoBox' }, background.videoOffsetX || 0, background.videoOffsetY);
      return;
    }

    onSelectOverlay(null);
    setSelectedItem(null);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const target = dragTargetRef.current;
    if (!target) return;
    const { nx, ny } = getNormalizedPointer(e);
    const dx = nx - dragStartPointerRef.current.nx;
    const dy = ny - dragStartPointerRef.current.ny;
    if (Math.abs(dx) > 0.008 || Math.abs(dy) > 0.008) {
      didDragMoveRef.current = true;
    }

    if (target.kind === 'text') onMoveTextOverlay(target.id, nx, ny);
    else if (target.kind === 'videoOverlay') onMoveVideoOverlay(target.id, nx, ny);
    else if (target.kind === 'image') onMoveImageOverlay(target.id, nx, ny);
    else if (target.kind === 'sticker') onMoveSticker(target.id, nx, ny);
    else if (target.kind === 'logo') onMoveLogo(nx, ny);
    else if (target.kind === 'watermark') onMoveWatermark(nx, ny);
    else if (target.kind === 'leftOverlay') onMoveSideOverlay('left', nx, ny);
    else if (target.kind === 'rightOverlay') onMoveSideOverlay('right', nx, ny);
    else if (target.kind === 'topBanner') {
      const nextY = Math.max(-0.04, Math.min(0.25, dragStartOriginRef.current.oy + dy));
      onMoveBanner('top', Number(nextY.toFixed(3)));
    } else if (target.kind === 'bottomBanner') {
      const nextY = Math.max(-0.25, Math.min(0.04, dragStartOriginRef.current.oy + dy));
      onMoveBanner('bottom', Number(nextY.toFixed(3)));
    } else if (target.kind === 'videoBox' && didDragMoveRef.current) {
      const nextOx = Math.max(-0.35, Math.min(0.35, dragStartOriginRef.current.ox + dx));
      const nextOy = Math.max(-0.35, Math.min(0.35, dragStartOriginRef.current.oy + dy));
      onMoveVideoArea(Number(nextOx.toFixed(3)), Number(nextOy.toFixed(3)));
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const target = dragTargetRef.current;
    dragTargetRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if ((!target || target.kind === 'videoBox') && !didDragMoveRef.current && clips.length > 0) {
      setIsPlaying((p) => !p);
    }
  };

  const handleResizeSelected = (dir: -1 | 1) => {
    if (!selectedItem) return;
    if (selectedItem.kind === 'videoBox') onResizeVideoArea(dir * 0.05);
    else if (selectedItem.kind === 'topBanner') onResizeBanner('top', dir);
    else if (selectedItem.kind === 'bottomBanner') onResizeBanner('bottom', dir);
    else if (selectedItem.kind === 'leftOverlay') onResizeSideOverlay('left', dir * 0.15);
    else if (selectedItem.kind === 'rightOverlay') onResizeSideOverlay('right', dir * 0.15);
    else if (selectedItem.kind === 'logo') onResizeLogo(dir * 6);
    else if (selectedItem.kind === 'watermark') onResizeWatermark(dir * 2);
    else if (selectedItem.kind === 'text') onResizeTextOverlay(selectedItem.id, dir * 3);
    else if (selectedItem.kind === 'image') onResizeImageOverlay(selectedItem.id, dir * 0.05);
    else if (selectedItem.kind === 'videoOverlay') onResizeVideoOverlay(selectedItem.id, dir * 0.05);
    else if (selectedItem.kind === 'sticker') onResizeSticker(selectedItem.id, dir * 6);
  };

  const selectedLabel =
    selectedItem?.kind === 'videoBox'
      ? 'Main Video Box'
      : selectedItem?.kind === 'topBanner'
      ? 'Top Banner'
      : selectedItem?.kind === 'bottomBanner'
      ? 'Bottom Banner'
      : selectedItem?.kind === 'leftOverlay'
      ? 'Left Overlay'
      : selectedItem?.kind === 'rightOverlay'
      ? 'Right Overlay'
      : selectedItem?.kind === 'logo'
      ? 'Logo'
      : selectedItem?.kind === 'watermark'
      ? 'Watermark'
      : selectedItem?.kind === 'text'
      ? 'Text'
      : selectedItem?.kind === 'image'
      ? 'Image / PNG'
      : selectedItem?.kind === 'videoOverlay'
      ? 'Video Layer'
      : selectedItem?.kind === 'sticker'
      ? 'Sticker'
      : null;

  const resLabel =
    quality === '4k'
      ? `${spec.width4k}×${spec.height4k}`
      : quality === 'qhd'
      ? `${spec.widthQhd}×${spec.heightQhd}`
      : quality === 'fhd'
      ? `${spec.widthFhd}×${spec.heightFhd}`
      : `${spec.widthHd}×${spec.heightHd}`;

  const progressPct = totalDuration > 0 ? Math.min(100, Math.max(0, (playheadSec / totalDuration) * 100)) : 0;

  return (
    <div className="pro-stage-card">
      {/* Stage Top Info Strip */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge" style={{ color: '#ff8a6b', background: 'var(--coral-soft)' }}>
            {spec.shortLabel} · {spec.ratioLabel}
          </span>
          <span className="badge" style={{ color: styleMeta.accent }}>
            {styleMeta.label}
          </span>
          <span className="badge safe" title="Low-resolution proxy during editing for smooth 60fps playback">
            {proxyDims.label}
          </span>
          <span className="badge" title="Final Export Resolution">
            Export {resLabel}
          </span>
          {activeVersionName && (
            <span className="badge" style={{ color: '#c4cbff', background: 'var(--indigo-soft)' }}>
              {activeVersionName}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onOpenFrameDesigner && (
            <button
              type="button"
              className="chip indigo"
              onClick={onOpenFrameDesigner}
              style={{ minHeight: 28, padding: '2px 9px', fontSize: 11 }}
              title="Open draggable Frame / Jacket Designer window"
            >
              <Frame size={12} /> Frame Designer
            </button>
          )}
          <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {formatTime(playheadSec, true)} / {formatTime(totalDuration, true)}
          </span>
        </div>
      </div>

      {/* Crop & Reframe Bar when Crop Tool is Active */}
      {activeTool === 'crop' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 6,
            padding: '5px 10px',
            borderRadius: 10,
            background: 'rgba(123, 136, 255, 0.14)',
            border: '1px solid var(--indigo)'
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: '#d9ddff', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Crop size={13} /> Crop &amp; Reframe Mode — Drag video box on canvas
          </span>
          <div className="wrap-row" style={{ gap: 5 }}>
            {onToggleCropToFill && (
              <button
                type="button"
                className={`chip ${cropToFill ? 'active' : ''}`}
                onClick={onToggleCropToFill}
                style={{ minHeight: 26, padding: '2px 9px', fontSize: 11 }}
              >
                {cropToFill ? 'Fill Frame' : 'Fit Whole Video'}
              </button>
            )}
            <button
              type="button"
              className="chip"
              onClick={() => onResizeVideoArea(-0.05)}
              style={{ minHeight: 26, padding: '2px 8px', fontSize: 11 }}
            >
              Zoom -
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => onResizeVideoArea(0.05)}
              style={{ minHeight: 26, padding: '2px 8px', fontSize: 11 }}
            >
              Zoom +
            </button>
            {onAutoReframe && (
              <button
                type="button"
                className="chip indigo active"
                onClick={onAutoReframe}
                style={{ minHeight: 26, padding: '2px 9px', fontSize: 11 }}
              >
                <ScanFace size={12} /> Auto Reframe Speaker
              </button>
            )}
          </div>
        </div>
      )}

      {/* Large GPU-Accelerated Center Preview Viewport */}
      <div className="pro-stage-viewport">
        <div
          className="pro-stage-canvas-wrap"
          style={{
            aspectRatio: `${spec.aspectRatio}`,
            width: platform === 'youtube' ? '100%' : 'auto',
            height: platform === 'youtube' ? 'auto' : '100%',
            maxWidth: '100%',
            maxHeight: '100%'
          }}
        >
          <canvas
            ref={canvasRef}
            width={proxyDims.width}
            height={proxyDims.height}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              objectFit: 'contain',
              touchAction: 'none',
              willChange: 'transform',
              transform: 'translateZ(0)'
            }}
          />
          <audio ref={musicAudioRef} loop style={{ display: 'none' }} />
        </div>
      </div>

      {/* Selected Element Quick Resize + Drag Hint */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap', minHeight: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {selectedLabel ? (
            <>
              <span className="badge" style={{ color: 'var(--cyan)', background: 'var(--surface-2)', fontSize: 10 }}>
                <Move size={10} /> {selectedLabel} (Drag on Canvas)
              </span>
              <button
                type="button"
                className="chip"
                onClick={() => handleResizeSelected(-1)}
                style={{ minHeight: 24, padding: '2px 8px', fontSize: 11 }}
              >
                <Minimize2 size={10} /> Smaller
              </button>
              <button
                type="button"
                className="chip indigo"
                onClick={() => handleResizeSelected(1)}
                style={{ minHeight: 24, padding: '2px 8px', fontSize: 11 }}
              >
                <Maximize2 size={10} /> Bigger
              </button>
              {onRotateStageItem && selectedItem && (
                <>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => onRotateStageItem(selectedItem, -15)}
                    style={{ minHeight: 24, padding: '2px 7px', fontSize: 11 }}
                    title="Rotate left 15°"
                  >
                    <RotateCcw size={10} /> -15°
                  </button>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => onRotateStageItem(selectedItem, 15)}
                    style={{ minHeight: 24, padding: '2px 7px', fontSize: 11 }}
                    title="Rotate right 15°"
                  >
                    <RotateCw size={10} /> +15°
                  </button>
                </>
              )}
            </>
          ) : (
            <span style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Move size={11} style={{ color: 'var(--cyan)' }} />
              Click, drag, resize or rotate Video, Banners, Logo, Text, or PNGs in preview
            </span>
          )}
        </div>

        {/* Energy Curve Mini Strip */}
        {energyCurve.length > 0 && totalDuration > 0 && (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 14, width: 140, padding: '1px 4px', background: 'var(--surface-2)', borderRadius: 6 }}>
            {energyCurve.map((pt, idx) => (
              <button
                key={idx}
                type="button"
                title={`Energy ${pt.combinedScore}% at ${formatTime(pt.timeSec)}`}
                onClick={() => onPlayheadChange(pt.timeSec)}
                style={{
                  flex: 1,
                  height: `${Math.max(18, pt.combinedScore)}%`,
                  border: 'none',
                  borderRadius: 2,
                  cursor: 'pointer',
                  background:
                    pt.combinedScore >= 70
                      ? 'var(--coral)'
                      : pt.combinedScore >= 45
                      ? 'var(--indigo)'
                      : 'var(--surface-3)'
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Click-to-Seek Bar + Transport Row */}
      <div
        className="seek-bar-track"
        role="button"
        tabIndex={0}
        aria-label="Click anywhere on bar to jump playhead"
        onClick={(e) => {
          if (totalDuration <= 0) return;
          setIsPlaying(false);
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
          onPlayheadChange(Number((ratio * totalDuration).toFixed(2)));
        }}
      >
        <div className="seek-bar-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setIsPlaying(false);
              playedSfxIdsRef.current.clear();
              onPlayheadChange(0);
            }}
            aria-label="Restart playback"
            style={{ padding: '5px 8px', minHeight: 34 }}
          >
            <SkipBack size={14} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={clips.length === 0}
            onClick={() => {
              setIsPlaying(false);
              onPlayheadChange(Math.max(0, Number((playheadSec - 1).toFixed(2))));
            }}
            title="Back 1 second"
            style={{ padding: '5px 8px', minHeight: 34, fontSize: 11 }}
          >
            <ChevronLeft size={13} /> 1s
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={clips.length === 0}
            onClick={() => setIsPlaying((p) => !p)}
            style={{ minWidth: 82, minHeight: 34, padding: '5px 12px' }}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={clips.length === 0}
            onClick={() => {
              setIsPlaying(false);
              onPlayheadChange(Math.min(totalDuration, Number((playheadSec + 1).toFixed(2))));
            }}
            title="Forward 1 second"
            style={{ padding: '5px 8px', minHeight: 34, fontSize: 11 }}
          >
            1s <ChevronRight size={13} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setPreviewMuted((m) => !m)}
            aria-label={previewMuted ? 'Unmute preview' : 'Mute preview'}
            style={{ padding: '5px 8px', minHeight: 34 }}
          >
            {previewMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost"
          disabled={clips.length === 0}
          onClick={() => {
            setIsPlaying(false);
            onSplitAtPlayhead();
          }}
          title="Split clip at current playhead (Ctrl+K)"
          style={{ minHeight: 34, padding: '5px 10px', fontSize: 12 }}
        >
          <Scissors size={13} />
          Split (Ctrl+K)
        </button>
      </div>
    </div>
  );
};
