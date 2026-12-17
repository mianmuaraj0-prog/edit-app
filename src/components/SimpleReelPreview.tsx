import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Maximize2,
  Minimize2,
  Minus,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Upload,
  Volume2,
  VolumeX
} from 'lucide-react';
import {
  drawEnhancedFrame,
  drawFrameSystem,
  drawOverlaysCaptionsAndBar,
  drawTemplateBackground,
  getJacketBoxRect,
  getVideoBoxRect
} from '../engine/canvasRenderer';
import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  FrameSystemConfig,
  HeadlineBannerConfig,
  ProgressBarConfig,
  VideoClip
} from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';

interface SimpleReelPreviewProps {
  clip: VideoClip | null;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  captionStyle: CaptionStyleConfig;
  progressBar: ProgressBarConfig;
  captions: CaptionSegment[];
  showCaptions: boolean;
  cropToFill: boolean;
  isAiBusy: boolean;
  aiStatusText: string;
  onToggleCropToFill: () => void;
  onUploadClick: () => void;
  onSelectJacketSection: (section: 'top' | 'bottom') => void;
  onUpdateBanner: (section: 'top' | 'bottom', patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void;
  onResetVideoArea: () => void;
  onVideoMetadataLoaded: (clipId: string, durationSec: number, width: number, height: number) => void;
  onVideoError: (clipId: string, message: string) => void;
}

const PREVIEW_W = 450;
const PREVIEW_H = 800;

const BASE_ENHANCEMENTS: AiEnhancementSettings = {
  autoCutSilence: false,
  autoColorGrade: true,
  autoAudioCleanup: false,
  noiseReduction: false,
  voiceIsolation: false,
  autoDucking: false,
  autoFaceFocus: true,
  motionBlur: false,
  shakeEffect: false,
  flashEffect: false,
  viralProgressBar: false,
  particles: 'none',
  zoomEffect: 'none'
};

type DragMode = 'none' | 'resize-top' | 'resize-bottom' | 'move-top' | 'move-bottom' | 'move-video';

interface DragSession {
  mode: DragMode;
  startX: number;
  startY: number;
  moved: boolean;
  initHeightRatio: number;
  initOffsetY: number;
  initVideoOffsetX: number;
  initVideoOffsetY: number;
}

export const SimpleReelPreview: React.FC<SimpleReelPreviewProps> = ({
  clip,
  frame,
  background,
  captionStyle,
  progressBar,
  captions,
  showCaptions,
  cropToFill,
  isAiBusy,
  aiStatusText,
  onToggleCropToFill,
  onUploadClick,
  onSelectJacketSection,
  onUpdateBanner,
  onUpdateBackground,
  onResetVideoArea,
  onVideoMetadataLoaded,
  onVideoError
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imageMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragRef = useRef<DragSession | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [videoStatus, setVideoStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [hoverZone, setHoverZone] = useState<DragMode>('none');
  const [imageLoadTick, setImageLoadTick] = useState(0);

  const playheadRef = useRef(0);
  const isPlayingRef = useRef(false);
  const isMutedRef = useRef(false);
  const volumeRef = useRef(1);
  const scrubbingRef = useRef(false);
  const playStartedAtMsRef = useRef(0);

  const clipDuration = clip
    ? getEffectiveClipDuration(clip.trimStart, Math.max(clip.trimEnd, clip.durationSec), clip.speed)
    : 0;

  const latestPropsRef = useRef({
    clip,
    frame,
    background,
    captionStyle,
    progressBar,
    captions,
    showCaptions,
    cropToFill,
    clipDuration,
    hoverZone
  });
  latestPropsRef.current = {
    clip,
    frame,
    background,
    captionStyle,
    progressBar,
    captions,
    showCaptions,
    cropToFill,
    clipDuration,
    hoverZone
  };

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isMutedRef.current = isMuted;
    volumeRef.current = volume;
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
      videoRef.current.volume = Math.max(0, Math.min(1, volume));
    }
  }, [isMuted, volume]);

  // Preload jacket background images and PNG overlays without interrupting video playback
  const bannerUrls = [
    frame.topBanner.bgImageUrl,
    frame.topBanner.overlayImageUrl,
    frame.bottomBanner.bgImageUrl,
    frame.bottomBanner.overlayImageUrl,
    background.imageUrl,
    frame.customFrameUrl
  ].filter((u): u is string => Boolean(u));

  const bannerUrlsKey = bannerUrls.join('|');
  useEffect(() => {
    let cancelled = false;
    bannerUrls.forEach((url) => {
      if (imageMapRef.current.has(url)) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) {
          imageMapRef.current.set(url, img);
          setImageLoadTick((n) => n + 1);
        }
      };
      img.src = url;
    });
    return () => {
      cancelled = true;
    };
  }, [bannerUrlsKey]);

  const drawSingleFrame = useCallback((tSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const {
      clip: activeClip,
      frame: activeFrame,
      background: activeBg,
      captionStyle: activeCapStyle,
      progressBar: activeBar,
      captions: activeCaptions,
      showCaptions: activeShowCaps,
      cropToFill: activeCrop,
      clipDuration: activeDur,
      hoverZone: activeHover
    } = latestPropsRef.current;

    const vid = videoRef.current;
    const bgImg = activeBg.imageUrl ? imageMapRef.current.get(activeBg.imageUrl) || null : null;
    drawTemplateBackground(ctx, vid, PREVIEW_W, PREVIEW_H, activeBg, bgImg);

    const hasDecodableVideo = Boolean(
      activeClip && vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0
    );

    if (activeClip && vid && hasDecodableVideo) {
      drawEnhancedFrame(
        ctx,
        vid,
        activeClip,
        PREVIEW_W,
        PREVIEW_H,
        activeCrop,
        BASE_ENHANCEMENTS,
        tSec,
        Math.max(0.25, activeDur),
        tSec,
        activeBg,
        activeHover === 'move-video',
        null,
        activeFrame
      );
    } else {
      const box = getVideoBoxRect(PREVIEW_W, PREVIEW_H, activeBg, activeFrame);
      ctx.save();
      ctx.fillStyle = '#0d111a';
      ctx.fillRect(box.boxX, box.boxY, box.boxW, box.boxH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(box.boxX + 12, box.boxY + 12, box.boxW - 24, box.boxH - 24);
      ctx.setLineDash([]);
      ctx.fillStyle = '#9aa5be';
      ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        activeClip ? 'Loading Video Preview...' : 'Tap Upload Video to Start',
        PREVIEW_W / 2,
        box.boxY + box.boxH / 2 - 14
      );
      ctx.fillStyle = '#64748b';
      ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('MP4 • MOV • WebM (9:16 Reel)', PREVIEW_W / 2, box.boxY + box.boxH / 2 + 16);
      ctx.restore();
    }

    const entranceProgress = isPlayingRef.current
      ? Math.min(1, Math.max(0, (performance.now() - playStartedAtMsRef.current) / 600))
      : 1;
    drawFrameSystem(ctx, PREVIEW_W, PREVIEW_H, tSec, activeFrame, imageMapRef.current, [], entranceProgress);

    const previewBarRatio = !isPlayingRef.current && tSec < 0.04 ? 0.38 : undefined;
    drawOverlaysCaptionsAndBar(
      ctx,
      PREVIEW_W,
      PREVIEW_H,
      tSec,
      Math.max(1, activeDur),
      [],
      [],
      activeCaptions,
      activeShowCaps,
      activeBar.enabled,
      activeFrame.bottomBanner.enabled,
      null,
      activeCapStyle,
      [],
      activeBar,
      previewBarRatio,
      activeFrame
    );

    // Subtle visual resize handles on Top & Bottom Jacket inner borders
    if (activeFrame.topBanner.enabled) {
      const topRect = getJacketBoxRect(PREVIEW_W, PREVIEW_H, activeFrame.topBanner, 'top');
      const isHighlighted = activeHover === 'resize-top' || activeHover === 'move-top';
      ctx.save();
      ctx.fillStyle = isHighlighted ? '#2ad4e8' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.roundRect(PREVIEW_W / 2 - 28, topRect.boxY + topRect.boxH - 6, 56, 4, 99);
      ctx.fill();
      if (activeHover === 'resize-top') {
        ctx.strokeStyle = '#2ad4e8';
        ctx.lineWidth = 2;
        ctx.strokeRect(topRect.boxX + 1, topRect.boxY + 1, topRect.boxW - 2, topRect.boxH - 2);
      }
      ctx.restore();
    }

    if (activeFrame.bottomBanner.enabled) {
      const botRect = getJacketBoxRect(PREVIEW_W, PREVIEW_H, activeFrame.bottomBanner, 'bottom');
      const isHighlighted = activeHover === 'resize-bottom' || activeHover === 'move-bottom';
      ctx.save();
      ctx.fillStyle = isHighlighted ? '#2ad4e8' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.roundRect(PREVIEW_W / 2 - 28, botRect.boxY + 2, 56, 4, 99);
      ctx.fill();
      if (activeHover === 'resize-bottom') {
        ctx.strokeStyle = '#2ad4e8';
        ctx.lineWidth = 2;
        ctx.strokeRect(botRect.boxX + 1, botRect.boxY + 1, botRect.boxW - 2, botRect.boxH - 2);
      }
      ctx.restore();
    }
  }, []);

  // Load new source URL onto persistent DOM <video> ONLY when clip.url changes
  useEffect(() => {
    const vid = videoRef.current;
    setIsPlaying(false);
    playheadRef.current = 0;
    setPlayheadSec(0);
    setVideoError(null);

    if (!vid) return;

    if (!clip?.url) {
      setVideoStatus('idle');
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      drawSingleFrame(0);
      return;
    }

    setVideoStatus('loading');
    if (vid.getAttribute('src') !== clip.url) {
      vid.src = clip.url;
    }
    vid.muted = isMutedRef.current;
    vid.volume = volumeRef.current;
    vid.playbackRate = clip.speed || 1;
    vid.load();
    drawSingleFrame(0);
  }, [clip?.id, clip?.url, drawSingleFrame]);

  // Redraw immediately when paused and any visual control changes
  useEffect(() => {
    if (!isPlaying) {
      drawSingleFrame(playheadRef.current);
    }
  }, [
    isPlaying,
    frame,
    background,
    captionStyle,
    progressBar,
    captions,
    showCaptions,
    cropToFill,
    clip?.durationSec,
    clip?.trimStart,
    clip?.trimEnd,
    hoverZone,
    imageLoadTick,
    videoStatus,
    drawSingleFrame
  ]);

  // Playback loop: ONLY depends on [isPlaying, clip?.url] so editing jackets/text NEVER restarts playback!
  useEffect(() => {
    const vid = videoRef.current;
    if (!isPlaying || !clip?.url || !vid) {
      if (vid && !vid.paused) vid.pause();
      return;
    }

    playStartedAtMsRef.current = performance.now();
    const active = latestPropsRef.current.clip;
    if (!active) return;

    const speed = Math.max(0.25, active.speed || 1);
    const targetSrc = Math.max(0, active.trimStart + playheadRef.current * speed);
    if (Number.isFinite(vid.duration) && vid.duration > 0) {
      const clampedSrc = Math.min(Math.max(0, vid.duration - 0.05), targetSrc);
      if (Math.abs(vid.currentTime - clampedSrc) > 0.28) {
        vid.currentTime = clampedSrc;
      }
    }
    vid.playbackRate = speed;
    vid.muted = isMutedRef.current;
    vid.volume = volumeRef.current;

    vid.play().catch(() => {
      // Fallback: if browser blocks unmuted play(), try muted once
      if (!vid.muted) {
        vid.muted = true;
        setIsMuted(true);
        vid.play().catch(() => {
          setIsPlaying(false);
        });
      } else {
        setIsPlaying(false);
      }
    });

    let rafId = 0;
    let lastUiSync = performance.now();

    const tick = (now: number) => {
      if (!isPlayingRef.current || !vid) return;

      const curClip = latestPropsRef.current.clip;
      if (!curClip) {
        setIsPlaying(false);
        return;
      }

      const trimEnd =
        curClip.trimEnd > 0.05
          ? curClip.trimEnd
          : Number.isFinite(vid.duration) && vid.duration > 0
          ? vid.duration
          : 9999;

      const curSpeed = Math.max(0.25, curClip.speed || 1);
      const localElapsed = Math.max(0, (vid.currentTime - curClip.trimStart) / curSpeed);

      if ((trimEnd < 9000 && vid.currentTime >= trimEnd - 0.04) || vid.ended) {
        vid.pause();
        vid.currentTime = curClip.trimStart;
        playheadRef.current = 0;
        setPlayheadSec(0);
        setIsPlaying(false);
        drawSingleFrame(0);
        return;
      }

      playheadRef.current = localElapsed;
      drawSingleFrame(localElapsed);

      if (now - lastUiSync > 70) {
        lastUiSync = now;
        setPlayheadSec(Number(localElapsed.toFixed(2)));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      vid.pause();
    };
  }, [isPlaying, clip?.url, drawSingleFrame]);

  // Persistent DOM <video> event listeners
  const handleLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid || !clip) return;
    const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 0;
    onVideoMetadataLoaded(clip.id, dur, vid.videoWidth || 0, vid.videoHeight || 0);
  };

  const handleLoadedData = () => {
    const vid = videoRef.current;
    if (!vid || !clip) return;
    if (vid.videoWidth === 0 || vid.videoHeight === 0) {
      const msg = `Cannot display video frames from "${clip.name}". Try an H.264 MP4 or WebM file.`;
      setVideoError(msg);
      setVideoStatus('error');
      onVideoError(clip.id, msg);
      return;
    }
    setVideoError(null);
    setVideoStatus('ready');
    const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : clip.durationSec;
    onVideoMetadataLoaded(clip.id, dur, vid.videoWidth, vid.videoHeight);
    drawSingleFrame(playheadRef.current);
  };

  const handleCanPlay = () => {
    const vid = videoRef.current;
    if (!vid || !clip) return;
    if (vid.videoWidth > 0 && vid.videoHeight > 0) {
      setVideoError(null);
      setVideoStatus('ready');
      drawSingleFrame(playheadRef.current);
    }
  };

  const handleSeeked = () => {
    drawSingleFrame(playheadRef.current);
  };

  const handleVideoElementError = () => {
    const vid = videoRef.current;
    if (!clip) return;
    const code = vid?.error?.code;
    const msg =
      code === 4
        ? `Unsupported video format or codec in "${clip.name}". Please upload an MP4 (H.264) or WebM video.`
        : code === 3
        ? `Error decoding "${clip.name}". The file may use an unsupported codec.`
        : `Could not load "${clip.name}". Please try another MP4, MOV, or WebM video.`;
    setVideoError(msg);
    setVideoStatus('error');
    setIsPlaying(false);
    onVideoError(clip.id, msg);
  };

  const togglePlay = () => {
    if (!clip) {
      onUploadClick();
      return;
    }
    if (videoStatus === 'error') return;
    setIsPlaying((p) => !p);
  };

  const handleReplay = () => {
    if (!clip || !videoRef.current) return;
    videoRef.current.currentTime = clip.trimStart;
    playheadRef.current = 0;
    setPlayheadSec(0);
    playStartedAtMsRef.current = performance.now();
    setIsPlaying(true);
  };

  const seekToClientX = (clientX: number, trackEl: HTMLDivElement) => {
    const vid = videoRef.current;
    if (!clip || !vid || clipDuration <= 0) return;
    const rect = trackEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const nextLocal = ratio * clipDuration;
    playheadRef.current = nextLocal;
    setPlayheadSec(nextLocal);
    const maxSrcTime = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration - 0.04 : clipDuration;
    vid.currentTime = Math.max(0, Math.min(maxSrcTime, clip.trimStart + nextLocal * (clip.speed || 1)));
    drawSingleFrame(nextLocal);
  };

  const hitTestCanvasZone = (cx: number, cy: number): DragMode => {
    const topEnabled = frame.topBanner.enabled;
    const botEnabled = frame.bottomBanner.enabled;
    const topRect = topEnabled ? getJacketBoxRect(PREVIEW_W, PREVIEW_H, frame.topBanner, 'top') : null;
    const botRect = botEnabled ? getJacketBoxRect(PREVIEW_W, PREVIEW_H, frame.bottomBanner, 'bottom') : null;

    if (topRect && Math.abs(cy - (topRect.boxY + topRect.boxH)) <= 16) {
      return 'resize-top';
    }
    if (botRect && Math.abs(cy - botRect.boxY) <= 16) {
      return 'resize-bottom';
    }
    if (topRect && cy >= topRect.boxY && cy <= topRect.boxY + topRect.boxH) {
      return 'move-top';
    }
    if (botRect && cy >= botRect.boxY && cy <= botRect.boxY + botRect.boxH) {
      return 'move-bottom';
    }
    return 'move-video';
  };

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      cx: ((e.clientX - rect.left) / Math.max(1, rect.width)) * PREVIEW_W,
      cy: ((e.clientY - rect.top) / Math.max(1, rect.height)) * PREVIEW_H
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { cx, cy } = toCanvasCoords(e);
    const mode = hitTestCanvasZone(cx, cy);
    e.currentTarget.setPointerCapture(e.pointerId);

    const initHeightRatio =
      mode === 'resize-top' || mode === 'move-top'
        ? frame.topBanner.heightRatio ?? 0.175
        : frame.bottomBanner.heightRatio ?? 0.175;
    const initOffsetY =
      mode === 'resize-top' || mode === 'move-top'
        ? frame.topBanner.offsetY ?? 0
        : frame.bottomBanner.offsetY ?? 0;

    dragRef.current = {
      mode,
      startX: cx,
      startY: cy,
      moved: false,
      initHeightRatio,
      initOffsetY,
      initVideoOffsetX: background.videoOffsetX || 0,
      initVideoOffsetY: background.videoOffsetY || 0
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { cx, cy } = toCanvasCoords(e);
    const drag = dragRef.current;

    if (!drag) {
      setHoverZone(hitTestCanvasZone(cx, cy));
      return;
    }

    const dx = cx - drag.startX;
    const dy = cy - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    if (drag.mode === 'resize-top') {
      const nextRatio = Math.max(0.08, Math.min(0.38, drag.initHeightRatio + dy / PREVIEW_H));
      onUpdateBanner('top', { heightRatio: Number(nextRatio.toFixed(3)) });
    } else if (drag.mode === 'resize-bottom') {
      const nextRatio = Math.max(0.08, Math.min(0.38, drag.initHeightRatio - dy / PREVIEW_H));
      onUpdateBanner('bottom', { heightRatio: Number(nextRatio.toFixed(3)) });
    } else if (drag.mode === 'move-top') {
      const nextOffset = Math.max(-0.08, Math.min(0.25, drag.initOffsetY + dy / PREVIEW_H));
      onUpdateBanner('top', { offsetY: Number(nextOffset.toFixed(3)) });
    } else if (drag.mode === 'move-bottom') {
      const nextOffset = Math.max(-0.25, Math.min(0.08, drag.initOffsetY + dy / PREVIEW_H));
      onUpdateBanner('bottom', { offsetY: Number(nextOffset.toFixed(3)) });
    } else if (drag.mode === 'move-video') {
      const nextX = Math.max(-0.4, Math.min(0.4, drag.initVideoOffsetX + dx / PREVIEW_W));
      const nextY = Math.max(-0.4, Math.min(0.4, drag.initVideoOffsetY + dy / PREVIEW_H));
      onUpdateBackground({
        videoOffsetX: Number(nextX.toFixed(3)),
        videoOffsetY: Number(nextY.toFixed(3))
      });
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (!drag) return;

    if (!drag.moved) {
      if (drag.mode === 'move-top' || drag.mode === 'resize-top') {
        onSelectJacketSection('top');
      } else if (drag.mode === 'move-bottom' || drag.mode === 'resize-bottom') {
        onSelectJacketSection('bottom');
      } else {
        togglePlay();
      }
    }
  };

  const canvasCursor =
    hoverZone === 'resize-top' || hoverZone === 'resize-bottom'
      ? 'ns-resize'
      : hoverZone === 'move-top' || hoverZone === 'move-bottom' || hoverZone === 'move-video'
      ? 'grab'
      : 'pointer';

  return (
    <div className="reel-stage-card">
      <div className="reel-stage-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
          <span
            className="badge"
            style={{ color: '#fff', background: 'rgba(255,94,58,0.2)', borderColor: 'rgba(255,94,58,0.4)', flexShrink: 0 }}
          >
            9:16
          </span>
          <span
            style={{
              fontSize: 12,
              color: clip ? 'var(--text)' : 'var(--text-muted)',
              fontWeight: clip ? 600 : 400,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
            title={clip?.name || ''}
          >
            {clip ? clip.name : 'Upload MP4, MOV, or WebM'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {clip && clip.width > 0 && (
            <span className="badge" title="Video dimensions">
              {clip.width}×{clip.height}
            </span>
          )}
          <button
            type="button"
            className="chip"
            style={{ minHeight: 36 }}
            onClick={onToggleCropToFill}
            title="Switch between filling the center box or fitting full frame"
          >
            {cropToFill ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
            {cropToFill ? 'Fill' : 'Fit'}
          </button>
        </div>
      </div>

      <div className="reel-canvas-viewport">
        <div className="reel-canvas-frame">
          {/* Persistent hidden DOM video element kept mounted so editing never restarts decoding */}
          <video
            ref={videoRef}
            playsInline
            preload="auto"
            onLoadedMetadata={handleLoadedMetadata}
            onLoadedData={handleLoadedData}
            onCanPlay={handleCanPlay}
            onSeeked={handleSeeked}
            onTimeUpdate={() => {
              if (!isPlayingRef.current && videoRef.current) {
                drawSingleFrame(playheadRef.current);
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              playheadRef.current = 0;
              setPlayheadSec(0);
              drawSingleFrame(0);
            }}
            onError={handleVideoElementError}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0.001,
              pointerEvents: 'none'
            }}
          />

          <canvas
            ref={canvasRef}
            width={PREVIEW_W}
            height={PREVIEW_H}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={() => {
              if (!dragRef.current) setHoverZone('none');
            }}
            style={{ cursor: canvasCursor, touchAction: 'none' }}
            className="reel-canvas-el"
          />

          {!clip && (
            <button
              type="button"
              className="reel-empty-cta"
              onClick={onUploadClick}
            >
              <Upload size={18} />
              Upload Video
            </button>
          )}

          {videoError && (
            <div className="reel-error-overlay" role="alert">
              <AlertTriangle size={22} style={{ color: 'var(--crimson)' }} />
              <div style={{ fontSize: 13, fontWeight: 700 }}>Video Format Error</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>{videoError}</div>
              <button type="button" className="btn btn-primary" onClick={onUploadClick}>
                <Upload size={14} /> Try Another Video
              </button>
            </div>
          )}

          {isAiBusy && !videoError && (
            <div className="reel-ai-pill">
              <Sparkles size={13} />
              <span>{aiStatusText || 'Generating Auto Captions...'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Play, Pause, Restart, Seek & Volume Bar */}
      <div className="reel-transport">
        <button
          type="button"
          className="stepper-btn"
          style={{ width: 48, height: 48 }}
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause size={18} /> : <Play size={18} />}
        </button>

        <button
          type="button"
          className="stepper-btn"
          style={{ width: 48, height: 48 }}
          onClick={handleReplay}
          disabled={!clip || videoStatus === 'error'}
          aria-label="Restart"
        >
          <RotateCcw size={16} />
        </button>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 5, minWidth: 90 }}>
          <div
            className="seek-bar-track"
            onPointerDown={(e) => {
              if (!clip || clipDuration <= 0) return;
              scrubbingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              seekToClientX(e.clientX, e.currentTarget);
            }}
            onPointerMove={(e) => {
              if (!scrubbingRef.current) return;
              seekToClientX(e.clientX, e.currentTarget);
            }}
            onPointerUp={(e) => {
              scrubbingRef.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            role="slider"
            aria-label="Seek video"
            aria-valuemin={0}
            aria-valuemax={Math.round(clipDuration)}
            aria-valuenow={Math.round(playheadSec)}
          >
            <div
              className="seek-bar-fill"
              style={{
                width: `${clipDuration > 0 ? Math.min(100, (playheadSec / clipDuration) * 100) : 0}%`
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
            <span className="font-mono">{formatTime(playheadSec, true)}</span>
            <span>Drag jacket edges to resize</span>
            <span className="font-mono">{formatTime(clipDuration, true)}</span>
          </div>
        </div>

        <button
          type="button"
          className="stepper-btn"
          style={{ width: 48, height: 48 }}
          onClick={() => setIsMuted((m) => !m)}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>

      {/* Volume & Center Video Area Quick Controls */}
      <div className="video-area-mini-panel">
        <div className="video-area-row">
          <span className="mini-label">Volume</span>
          <div className="wrap-row" style={{ gap: 5 }}>
            <button
              type="button"
              className="stepper-btn"
              onClick={() => {
                const next = Math.max(0, Number((volume - 0.25).toFixed(2)));
                setVolume(next);
                setIsMuted(next === 0);
              }}
              aria-label="Decrease volume"
            >
              <Minus size={14} />
            </button>
            <span className="font-mono" style={{ fontSize: 12, minWidth: 38, textAlign: 'center' }}>
              {isMuted ? '0%' : `${Math.round(volume * 100)}%`}
            </span>
            <button
              type="button"
              className="stepper-btn"
              onClick={() => {
                const next = Math.min(1, Number((volume + 0.25).toFixed(2)));
                setVolume(next);
                if (next > 0) setIsMuted(false);
              }}
              aria-label="Increase volume"
            >
              <Plus size={14} />
            </button>
          </div>

          <span className="mini-label" style={{ marginLeft: 'auto' }}>Zoom</span>
          <div className="wrap-row" style={{ gap: 5 }}>
            <button
              type="button"
              className="stepper-btn"
              onClick={() =>
                onUpdateBackground({
                  videoZoom: Math.max(1, Number(((background.videoZoom ?? 1) - 0.15).toFixed(2)))
                })
              }
              aria-label="Zoom out video"
            >
              <Minus size={14} />
            </button>
            <span className="font-mono" style={{ fontSize: 12, minWidth: 36, textAlign: 'center' }}>
              {(background.videoZoom ?? 1).toFixed(1)}×
            </span>
            <button
              type="button"
              className="stepper-btn"
              onClick={() =>
                onUpdateBackground({
                  videoZoom: Math.min(2.5, Number(((background.videoZoom ?? 1) + 0.15).toFixed(2)))
                })
              }
              aria-label="Zoom in video"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>

        <div className="video-area-row">
          <span className="mini-label">Video Size</span>
          <div className="wrap-row" style={{ gap: 5 }}>
            <button
              type="button"
              className="stepper-btn"
              onClick={() =>
                onUpdateBackground({
                  videoScale: Math.max(0.5, Number((background.videoScale - 0.08).toFixed(2))),
                  videoHeightScale: Math.max(0.5, Number(((background.videoHeightScale ?? 1) - 0.08).toFixed(2)))
                })
              }
              aria-label="Shrink video area"
            >
              <Minus size={14} />
            </button>
            <span className="font-mono" style={{ fontSize: 12, minWidth: 38, textAlign: 'center' }}>
              {Math.round(background.videoScale * 100)}%
            </span>
            <button
              type="button"
              className="stepper-btn"
              onClick={() =>
                onUpdateBackground({
                  videoScale: Math.min(1, Number((background.videoScale + 0.08).toFixed(2))),
                  videoHeightScale: Math.min(1, Number(((background.videoHeightScale ?? 1) + 0.08).toFixed(2)))
                })
              }
              aria-label="Expand video area"
            >
              <Plus size={14} />
            </button>
          </div>

          <span className="mini-label" style={{ marginLeft: 'auto' }}>
            <Move size={12} style={{ verticalAlign: '-2px', marginRight: 3 }} />
            Move Y
          </span>
          <div className="wrap-row" style={{ gap: 5 }}>
            <button
              type="button"
              className="stepper-btn"
              onClick={() =>
                onUpdateBackground({
                  videoOffsetY: Math.max(-0.35, Number((background.videoOffsetY - 0.03).toFixed(2)))
                })
              }
              aria-label="Move video up"
            >
              ↑
            </button>
            <button
              type="button"
              className="stepper-btn"
              onClick={() =>
                onUpdateBackground({
                  videoOffsetY: Math.min(0.35, Number((background.videoOffsetY + 0.03).toFixed(2)))
                })
              }
              aria-label="Move video down"
            >
              ↓
            </button>
            <button
              type="button"
              className="chip"
              style={{ minHeight: 36 }}
              onClick={onResetVideoArea}
              title="Reset center video position and size"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
