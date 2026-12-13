import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Move,
  Pause,
  Play,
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
  SfxEvent,
  StickerOverlay,
  STYLE_MODES,
  TargetPlatform,
  TextOverlay,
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
}

export const VideoPreviewStage: React.FC<VideoPreviewStageProps> = ({
  clips,
  platform,
  quality,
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
  onSplitAtPlayhead
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const playedSfxIdsRef = useRef<Set<string>>(new Set());
  const prevPlayheadRef = useRef<number>(0);

  const bgImageElRef = useRef<HTMLImageElement | null>(null);
  const imageMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const videoOverlayElMapRef = useRef<Map<string, HTMLVideoElement>>(new Map());
  const dragTargetRef = useRef<StageSelectedItem | null>(null);
  const dragStartPointerRef = useRef<{ nx: number; ny: number }>({ nx: 0.5, ny: 0.5 });
  const dragStartOriginRef = useRef<{ ox: number; oy: number }>({ ox: 0, oy: 0 });
  const didDragMoveRef = useRef(false);

  const [selectedItem, setSelectedItem] = useState<StageSelectedItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewMuted, setPreviewMuted] = useState(false);

  const spec = PLATFORM_SPECS[platform];
  const styleMeta = STYLE_MODES.find((s) => s.id === styleMode) || STYLE_MODES[0];

  const totalDuration = useMemo(
    () => clips.reduce((sum, c) => sum + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed), 0),
    [clips]
  );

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

  // Preload all PNG / photo assets (imageOverlays, custom frame PNG, logo, watermark, side overlays)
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
        el.load();
        map.set(vOv.id, el);
      }
    }
  }, [videoOverlays]);

  // Sync secondary overlay video elements with playback & playhead
  useEffect(() => {
    const map = videoOverlayElMapRef.current;
    for (const vOv of videoOverlays) {
      const el = map.get(vOv.id);
      if (!el) continue;
      el.muted = previewMuted || vOv.muted;
      const inWindow = playheadSec >= vOv.startSec && playheadSec <= vOv.endSec;
      if (isPlaying && inWindow) {
        if (el.paused) el.play().catch(() => undefined);
      } else {
        if (!el.paused) el.pause();
        if (inWindow && vOv.durationSec > 0 && el.readyState >= 1) {
          const targetT = (playheadSec - vOv.startSec) % vOv.durationSec;
          if (Math.abs(el.currentTime - targetT) > 0.12) {
            el.currentTime = Math.max(0, targetT);
          }
        }
      }
    }
  }, [videoOverlays, isPlaying, playheadSec, previewMuted]);

  const activeSegment = useMemo(() => {
    let cursor = 0;
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i];
      const dur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
      if (playheadSec <= cursor + dur || i === clips.length - 1) {
        const localElapsed = Math.max(0, Math.min(dur, playheadSec - cursor));
        const sourceTime = clip.trimStart + localElapsed * clip.speed;
        return { clip, index: i, cursorStart: cursor, effectiveDur: dur, localElapsed, sourceTime };
      }
      cursor += dur;
    }
    return null;
  }, [clips, playheadSec]);

  useEffect(() => {
    if (playheadSec < prevPlayheadRef.current - 0.1 || playheadSec <= 0.05) {
      playedSfxIdsRef.current.clear();
    }
    prevPlayheadRef.current = playheadSec;
  }, [playheadSec]);

  useEffect(() => {
    if (!isPlaying || previewMuted || sfxEvents.length === 0) return;

    for (const sfx of sfxEvents) {
      if (
        !playedSfxIdsRef.current.has(sfx.id) &&
        playheadSec >= sfx.atSec &&
        playheadSec <= sfx.atSec + 0.35
      ) {
        playedSfxIdsRef.current.add(sfx.id);
        try {
          if (!previewAudioCtxRef.current) {
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            previewAudioCtxRef.current = new AudioCtx();
          }
          const ctx = previewAudioCtxRef.current;
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => undefined);
          }
          playSfxNow(ctx, sfx.type, sfx.volume);
        } catch {
          // ignore
        }
      }
    }
  }, [isPlaying, playheadSec, previewMuted, sfxEvents]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSegment) return;

    const { clip, sourceTime } = activeSegment;
    if (video.dataset.clipId !== clip.id) {
      video.dataset.clipId = clip.id;
      video.src = clip.url;
      video.load();
    }
    video.playbackRate = clip.speed;
    video.muted = previewMuted || clip.muted;
    video.volume = previewMuted || clip.muted ? 0 : clip.volume;

    if (!isPlaying && Math.abs(video.currentTime - sourceTime) > 0.08) {
      video.currentTime = Math.min(clip.durationSec - 0.03, Math.max(0, sourceTime));
    }
  }, [activeSegment, isPlaying, previewMuted]);

  useEffect(() => {
    const audio = musicAudioRef.current;
    if (!audio) return;
    if (!music) {
      audio.pause();
      audio.removeAttribute('src');
      return;
    }
    if (audio.dataset.musicId !== music.id) {
      audio.dataset.musicId = music.id;
      audio.src = music.url;
      audio.load();
    }
    const activeCaption = captions.some((c) => playheadSec >= c.startSec && playheadSec <= c.endSec);
    const effectiveVol = computeAutoDuckGain(
      music.volume,
      Boolean(enhancements.autoDucking),
      playheadSec,
      Boolean(activeSegment?.clip.muted),
      activeCaption
    );
    audio.volume = previewMuted ? 0 : Math.min(1, Math.max(0, effectiveVol));
    if (isPlaying) {
      audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [music, isPlaying, previewMuted, playheadSec, captions, enhancements.autoDucking, activeSegment]);

  // Render Canvas Loop
  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const cw = canvas.width;
        const ch = canvas.height;
        if (ctx) {
          drawTemplateBackground(ctx, video, cw, ch, background, bgImageElRef.current);

          if (activeSegment && video && video.readyState >= 2) {
            drawEnhancedFrame(
              ctx,
              video,
              activeSegment.clip,
              cw,
              ch,
              cropToFill,
              enhancements,
              activeSegment.localElapsed,
              activeSegment.effectiveDur,
              playheadSec,
              background,
              selectedItem?.kind === 'videoBox'
            );
          } else if (!activeSegment) {
            const box = getVideoBoxRect(cw, ch, background);
            ctx.save();
            ctx.fillStyle = 'rgba(15, 20, 32, 0.86)';
            ctx.strokeStyle = selectedItem?.kind === 'videoBox' ? '#ff5e3a' : 'rgba(123, 136, 255, 0.5)';
            ctx.lineWidth = selectedItem?.kind === 'videoBox' ? 4 : 2;
            ctx.setLineDash([10, 8]);
            ctx.fillRect(box.boxX, box.boxY, box.boxW, box.boxH);
            ctx.strokeRect(box.boxX, box.boxY, box.boxW, box.boxH);
            ctx.setLineDash([]);
            ctx.fillStyle = '#9aa5be';
            ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Video Area (Drag or Upload Clip)', box.boxX + box.boxW / 2, box.boxY + box.boxH / 2);
            ctx.restore();
          }

          drawVideoOverlays(
            ctx,
            cw,
            ch,
            playheadSec,
            videoOverlays,
            videoOverlayElMapRef.current
          );

          drawImageOverlays(ctx, cw, ch, playheadSec, imageOverlays, imageMapRef.current);

          drawFrameSystem(ctx, cw, ch, playheadSec, frame, imageMapRef.current, customFonts);

          drawMotionGraphics(ctx, cw, ch, playheadSec, motionGraphics);

          drawOverlaysCaptionsAndBar(
            ctx,
            cw,
            ch,
            playheadSec,
            totalDuration,
            overlays,
            stickers,
            captions,
            burnCaptions,
            enhancements.viralProgressBar,
            frame.bottomBanner.enabled,
            selectedOverlayId,
            captionStyle,
            customFonts
          );
        }
      }

      if (isPlaying && totalDuration > 0) {
        const next = playheadSec + dt;
        if (next >= totalDuration) {
          playedSfxIdsRef.current.clear();
          onPlayheadChange(0);
          setIsPlaying(false);
        } else {
          onPlayheadChange(next);
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeSegment,
    background,
    burnCaptions,
    captions,
    captionStyle,
    cropToFill,
    customFonts,
    enhancements,
    frame,
    imageOverlays,
    isPlaying,
    motionGraphics,
    onPlayheadChange,
    overlays,
    playheadSec,
    selectedItem,
    selectedOverlayId,
    stickers,
    totalDuration,
    videoOverlays
  ]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeSegment) return;
    if (isPlaying) {
      if (Math.abs(video.currentTime - activeSegment.sourceTime) > 0.35) {
        video.currentTime = Math.min(activeSegment.clip.durationSec - 0.03, activeSegment.sourceTime);
      }
      if (video.paused) {
        video.play().catch(() => undefined);
      }
    } else if (!video.paused) {
      video.pause();
    }
  }, [isPlaying, activeSegment]);

  const getNormalizedPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { nx, ny };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { nx, ny } = getNormalizedPointer(e);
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
      if (playheadSec < ov.startSec || playheadSec > ov.endSec) continue;
      if (Math.abs(nx - ov.x) < 0.24 && Math.abs(ny - ov.y) < 0.08) {
        onSelectOverlay(ov.id);
        pick({ kind: 'text', id: ov.id });
        return;
      }
    }

    for (let i = imageOverlays.length - 1; i >= 0; i--) {
      const img = imageOverlays[i];
      if (playheadSec < img.startSec || playheadSec > img.endSec) continue;
      if (Math.abs(nx - img.x) < Math.max(0.12, img.scale * 0.55) && Math.abs(ny - img.y) < 0.14) {
        pick({ kind: 'image', id: img.id });
        return;
      }
    }

    for (let i = videoOverlays.length - 1; i >= 0; i--) {
      const vOv = videoOverlays[i];
      if (playheadSec < vOv.startSec || playheadSec > vOv.endSec) continue;
      if (Math.abs(nx - vOv.x) < Math.max(0.12, vOv.scale * 0.55) && Math.abs(ny - vOv.y) < 0.14) {
        pick({ kind: 'videoOverlay', id: vOv.id });
        return;
      }
    }

    for (let i = stickers.length - 1; i >= 0; i--) {
      const st = stickers[i];
      if (playheadSec < st.startSec || playheadSec > st.endSec) continue;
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

    // Left / Right side overlay badges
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

    // Top / Bottom Banners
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

    // Main Video Area Box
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

    if (target.kind === 'text') {
      onMoveTextOverlay(target.id, nx, ny);
    } else if (target.kind === 'videoOverlay') {
      onMoveVideoOverlay(target.id, nx, ny);
    } else if (target.kind === 'image') {
      onMoveImageOverlay(target.id, nx, ny);
    } else if (target.kind === 'sticker') {
      onMoveSticker(target.id, nx, ny);
    } else if (target.kind === 'logo') {
      onMoveLogo(nx, ny);
    } else if (target.kind === 'watermark') {
      onMoveWatermark(nx, ny);
    } else if (target.kind === 'leftOverlay') {
      onMoveSideOverlay('left', nx, ny);
    } else if (target.kind === 'rightOverlay') {
      onMoveSideOverlay('right', nx, ny);
    } else if (target.kind === 'topBanner') {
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

  const previewW = platform === 'youtube' ? 640 : 420;
  const previewH = Math.round(previewW / spec.aspectRatio);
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
    <div
      className="panel-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        height: '100%',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge" style={{ color: '#ff8a6b', background: 'var(--coral-soft)' }}>
            {spec.shortLabel} · {spec.ratioLabel}
          </span>
          <span className="badge" style={{ color: styleMeta.accent }}>
            {styleMeta.label}
          </span>
          {activeVersionName && (
            <span className="badge" style={{ color: '#c4cbff', background: 'var(--indigo-soft)' }}>
              {activeVersionName}
            </span>
          )}
          <span className="badge">{resLabel}</span>
        </div>
        <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {formatTime(playheadSec, true)} / {formatTime(totalDuration, true)}
        </span>
      </div>

      {/* Aspect-ratio Stage */}
      <div
        style={{
          background: '#06070a',
          borderRadius: 12,
          padding: 7,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
          flex: 1,
          minHeight: 0
        }}
      >
        <div
          style={{
            position: 'relative',
            aspectRatio: `${spec.aspectRatio}`,
            maxHeight: platform === 'youtube' ? 190 : 250,
            maxWidth: '100%',
            width: platform === 'youtube' ? '100%' : 'auto',
            height: platform === 'youtube' ? 'auto' : 242,
            borderRadius: 10,
            overflow: 'hidden',
            background: '#000',
            border: '1px solid var(--border)',
            cursor: 'grab'
          }}
        >
          <canvas
            ref={canvasRef}
            width={previewW}
            height={previewH}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              objectFit: 'contain',
              touchAction: 'none'
            }}
          />
          <video ref={videoRef} playsInline style={{ display: 'none' }} />
          <audio ref={musicAudioRef} loop style={{ display: 'none' }} />
        </div>

        {/* Free Drag + Quick Resize Bar for Any Selected Element */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap', minHeight: 26 }}>
          {selectedLabel ? (
            <>
              <span className="badge" style={{ color: 'var(--cyan)', background: 'var(--surface-2)', fontSize: 10 }}>
                <Move size={10} /> {selectedLabel} (Drag to Move)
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
            </>
          ) : (
            <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Move size={11} style={{ color: 'var(--cyan)' }} />
              Tap &amp; drag Video, Banners, Logo, Text, or PNGs to move &amp; resize
            </span>
          )}
        </div>
      </div>

      {/* Energy / Highlight Strip */}
      {energyCurve.length > 0 && totalDuration > 0 && (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 16, padding: '2px 4px', background: 'var(--surface-2)', borderRadius: 7 }}>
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

      {/* Click-to-Seek Bar (Zero Slider) */}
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

      {/* Playback Controls */}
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
            style={{ padding: '6px 9px', minHeight: 36 }}
          >
            <SkipBack size={15} />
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
            style={{ padding: '6px 8px', minHeight: 36, fontSize: 11 }}
          >
            <ChevronLeft size={14} /> 1s
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={clips.length === 0}
            onClick={() => setIsPlaying((p) => !p)}
            style={{ minWidth: 84, minHeight: 36, padding: '6px 12px' }}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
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
            style={{ padding: '6px 8px', minHeight: 36, fontSize: 11 }}
          >
            1s <ChevronRight size={14} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setPreviewMuted((m) => !m)}
            aria-label={previewMuted ? 'Unmute preview' : 'Mute preview'}
            style={{ padding: '6px 9px', minHeight: 36 }}
          >
            {previewMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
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
          title="Cut & split clip at current playhead"
          style={{ minHeight: 36, padding: '6px 11px' }}
        >
          <Scissors size={14} />
          Split
        </button>
      </div>
    </div>
  );
};
