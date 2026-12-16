import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Sparkles, Upload, Volume2, VolumeX } from 'lucide-react';
import {
  drawEnhancedFrame,
  drawFrameSystem,
  drawOverlaysCaptionsAndBar,
  drawTemplateBackground,
  getVideoBoxRect
} from '../engine/canvasRenderer';
import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  FrameSystemConfig,
  VideoClip
} from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';

interface SimpleReelPreviewProps {
  clip: VideoClip | null;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  captionStyle: CaptionStyleConfig;
  captions: CaptionSegment[];
  showCaptions: boolean;
  cropToFill: boolean;
  isAiBusy: boolean;
  aiStatusText: string;
  onToggleCropToFill: () => void;
  onUploadClick: () => void;
  onSelectJacketSection: (section: 'top' | 'bottom') => void;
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

export const SimpleReelPreview: React.FC<SimpleReelPreviewProps> = ({
  clip,
  frame,
  background,
  captionStyle,
  captions,
  showCaptions,
  cropToFill,
  isAiBusy,
  aiStatusText,
  onToggleCropToFill,
  onUploadClick,
  onSelectJacketSection
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [videoReadyTick, setVideoReadyTick] = useState(0);

  const playheadRef = useRef(0);
  const isPlayingRef = useRef(false);
  const isMutedRef = useRef(false);
  const clipDuration = clip ? getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed) : 0;

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Reset playhead and preload hidden <video> when clip changes
  useEffect(() => {
    setIsPlaying(false);
    playheadRef.current = 0;
    setPlayheadSec(0);

    const prev = videoRef.current;
    if (prev) {
      prev.pause();
      prev.src = '';
      videoRef.current = null;
    }

    if (!clip) {
      setVideoReadyTick((v) => v + 1);
      return;
    }

    const vid = document.createElement('video');
    vid.src = clip.url;
    vid.playsInline = true;
    vid.preload = 'auto';
    vid.muted = isMutedRef.current;
    vid.onloadeddata = () => {
      vid.currentTime = Math.min(clip.durationSec - 0.05, clip.trimStart);
      setVideoReadyTick((v) => v + 1);
    };
    vid.onseeked = () => {
      setVideoReadyTick((v) => v + 1);
    };
    videoRef.current = vid;

    return () => {
      vid.pause();
      vid.src = '';
    };
  }, [clip?.id, clip?.url]);

  const drawSingleFrame = (tSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const vid = videoRef.current;
    drawTemplateBackground(ctx, vid, PREVIEW_W, PREVIEW_H, background, null);

    if (clip && vid && vid.readyState >= 2) {
      drawEnhancedFrame(
        ctx,
        vid,
        clip,
        PREVIEW_W,
        PREVIEW_H,
        cropToFill,
        BASE_ENHANCEMENTS,
        tSec,
        Math.max(0.25, clipDuration),
        tSec,
        background,
        false
      );
    } else {
      const box = getVideoBoxRect(PREVIEW_W, PREVIEW_H, background);
      ctx.save();
      ctx.fillStyle = '#0d111a';
      ctx.fillRect(box.boxX, box.boxY, box.boxW, box.boxH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(box.boxX + 14, box.boxY + 14, box.boxW - 28, box.boxH - 28);
      ctx.setLineDash([]);
      ctx.fillStyle = '#9aa5be';
      ctx.font = '600 19px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Tap Upload Video to Start', PREVIEW_W / 2, box.boxY + box.boxH / 2 - 12);
      ctx.fillStyle = '#64748b';
      ctx.font = '500 13px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Fixed 9:16 Jacket Layout', PREVIEW_W / 2, box.boxY + box.boxH / 2 + 16);
      ctx.restore();
    }

    drawFrameSystem(ctx, PREVIEW_W, PREVIEW_H, tSec, frame, new Map(), []);
    drawOverlaysCaptionsAndBar(
      ctx,
      PREVIEW_W,
      PREVIEW_H,
      tSec,
      Math.max(1, clipDuration),
      [],
      [],
      captions,
      showCaptions,
      false,
      frame.bottomBanner.enabled,
      null,
      captionStyle,
      []
    );
  };

  // On-demand redraw when paused (zero idle RAF loop!)
  useEffect(() => {
    if (!isPlaying) {
      drawSingleFrame(playheadRef.current);
    }
  });

  // Smooth RAF loop only while playing
  useEffect(() => {
    if (!isPlaying || !clip) return;
    const vid = videoRef.current;
    if (!vid) return;

    const targetSrc = Math.min(clip.durationSec - 0.05, clip.trimStart + playheadRef.current * clip.speed);
    if (Math.abs(vid.currentTime - targetSrc) > 0.25) {
      vid.currentTime = Math.max(0, targetSrc);
    }
    vid.playbackRate = clip.speed;
    vid.muted = isMutedRef.current;
    vid.play().catch(() => undefined);

    let rafId = 0;
    let lastUiSync = performance.now();

    const tick = (now: number) => {
      if (!isPlayingRef.current || !vid) return;

      const localElapsed = Math.max(0, (vid.currentTime - clip.trimStart) / Math.max(0.25, clip.speed));
      if (vid.currentTime >= clip.trimEnd - 0.04 || vid.ended) {
        vid.pause();
        vid.currentTime = clip.trimStart;
        playheadRef.current = 0;
        setPlayheadSec(0);
        setIsPlaying(false);
        return;
      }

      playheadRef.current = localElapsed;
      drawSingleFrame(localElapsed);

      if (now - lastUiSync > 90) {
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
  }, [isPlaying, clip, background, frame, captionStyle, captions, showCaptions, cropToFill, videoReadyTick]);

  const togglePlay = () => {
    if (!clip) {
      onUploadClick();
      return;
    }
    setIsPlaying((p) => !p);
  };

  const handleReplay = () => {
    if (!clip || !videoRef.current) return;
    videoRef.current.currentTime = clip.trimStart;
    playheadRef.current = 0;
    setPlayheadSec(0);
    setIsPlaying(true);
  };

  const handleSeekBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!clip || !videoRef.current || clipDuration <= 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const nextLocal = ratio * clipDuration;
    playheadRef.current = nextLocal;
    setPlayheadSec(nextLocal);
    videoRef.current.currentTime = Math.min(
      clip.durationSec - 0.05,
      clip.trimStart + nextLocal * clip.speed
    );
    drawSingleFrame(nextLocal);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    if (relY <= 0.18) {
      onSelectJacketSection('top');
    } else if (relY >= 0.82) {
      onSelectJacketSection('bottom');
    } else {
      togglePlay();
    }
  };

  return (
    <div className="reel-stage-card">
      <div className="reel-stage-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge" style={{ color: '#fff', background: 'rgba(255,94,58,0.2)', borderColor: 'rgba(255,94,58,0.4)' }}>
            9:16 Reel
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {clip ? clip.name : 'Top Jacket + Center Video + Bottom Jacket'}
          </span>
        </div>

        <button
          type="button"
          className="chip"
          onClick={onToggleCropToFill}
          title="Switch between filling the center box or showing full frame"
        >
          {cropToFill ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
          {cropToFill ? 'Fill' : 'Fit'}
        </button>
      </div>

      <div className="reel-canvas-viewport">
        <div className="reel-canvas-frame">
          <canvas
            ref={canvasRef}
            width={PREVIEW_W}
            height={PREVIEW_H}
            onClick={handleCanvasClick}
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

          {isAiBusy && (
            <div className="reel-ai-pill">
              <Sparkles size={13} />
              <span>{aiStatusText || 'Generating AI Headlines & Captions...'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Simple Lightweight Transport Bar */}
      <div className="reel-transport">
        <button
          type="button"
          className="stepper-btn"
          style={{ width: 42, height: 42 }}
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? <Pause size={16} /> : <Play size={16} />}
        </button>

        <button
          type="button"
          className="stepper-btn"
          style={{ width: 42, height: 42 }}
          onClick={handleReplay}
          disabled={!clip}
          aria-label="Restart"
        >
          <RotateCcw size={15} />
        </button>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div className="seek-bar-track" onClick={handleSeekBarClick} role="presentation">
            <div
              className="seek-bar-fill"
              style={{
                width: `${clipDuration > 0 ? Math.min(100, (playheadSec / clipDuration) * 100) : 0}%`
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
            <span className="font-mono">{formatTime(playheadSec, true)}</span>
            <span>Tap Top or Bottom Jacket to edit</span>
            <span className="font-mono">{formatTime(clipDuration, true)}</span>
          </div>
        </div>

        <button
          type="button"
          className="stepper-btn"
          style={{ width: 42, height: 42 }}
          onClick={() => setIsMuted((m) => !m)}
          aria-label={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
    </div>
  );
};
