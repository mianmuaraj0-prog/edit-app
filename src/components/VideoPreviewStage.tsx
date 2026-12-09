import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Scissors, SkipBack, Volume2, VolumeX } from 'lucide-react';
import { playSfxNow } from '../engine/audioEngine';
import { drawEnhancedFrame, drawOverlaysCaptionsAndBar } from '../engine/canvasRenderer';
import {
  AiEnhancementSettings,
  CaptionSegment,
  EditorStyleMode,
  EnergyPoint,
  MusicTrack,
  PLATFORM_SPECS,
  SfxEvent,
  StickerOverlay,
  STYLE_MODES,
  TargetPlatform,
  TextOverlay,
  VideoClip
} from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';

interface VideoPreviewStageProps {
  clips: VideoClip[];
  platform: TargetPlatform;
  styleMode: EditorStyleMode;
  activeVersionName?: string;
  cropToFill: boolean;
  highQuality: boolean;
  enhancements: AiEnhancementSettings;
  overlays: TextOverlay[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  burnCaptions: boolean;
  sfxEvents: SfxEvent[];
  music: MusicTrack | null;
  energyCurve: EnergyPoint[];
  playheadSec: number;
  onPlayheadChange: (sec: number) => void;
  onSplitAtPlayhead: () => void;
}

export const VideoPreviewStage: React.FC<VideoPreviewStageProps> = ({
  clips,
  platform,
  styleMode,
  activeVersionName,
  cropToFill,
  highQuality,
  enhancements,
  overlays,
  stickers,
  captions,
  burnCaptions,
  sfxEvents,
  music,
  energyCurve,
  playheadSec,
  onPlayheadChange,
  onSplitAtPlayhead
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewAudioCtxRef = useRef<AudioContext | null>(null);
  const playedSfxIdsRef = useRef<Set<string>>(new Set());
  const prevPlayheadRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [previewMuted, setPreviewMuted] = useState(false);

  const spec = PLATFORM_SPECS[platform];
  const styleMeta = STYLE_MODES.find((s) => s.id === styleMode) || STYLE_MODES[0];

  const totalDuration = useMemo(
    () => clips.reduce((sum, c) => sum + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed), 0),
    [clips]
  );

  // Map global playhead time -> active clip + local offset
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

  // Reset triggered SFX when scrubbing backwards or restarting
  useEffect(() => {
    if (playheadSec < prevPlayheadRef.current - 0.1 || playheadSec <= 0.05) {
      playedSfxIdsRef.current.clear();
    }
    prevPlayheadRef.current = playheadSec;
  }, [playheadSec]);

  // Trigger Web Audio SFX during preview playback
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
          // Ignore if browser blocks audio context prior to user gesture
        }
      }
    }
  }, [isPlaying, playheadSec, previewMuted, sfxEvents]);

  // Sync hidden video element source & playback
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

  // Sync background music preview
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
    audio.volume = previewMuted ? 0 : music.volume;
    if (isPlaying) {
      audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [music, isPlaying, previewMuted]);

  // Render Canvas loop
  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (canvas && activeSegment) {
        const ctx = canvas.getContext('2d');
        const cw = canvas.width;
        const ch = canvas.height;
        if (ctx) {
          ctx.fillStyle = '#050608';
          ctx.fillRect(0, 0, cw, ch);

          if (video && video.readyState >= 2) {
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
              playheadSec
            );
          }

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
            enhancements.viralProgressBar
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
    burnCaptions,
    captions,
    cropToFill,
    enhancements,
    isPlaying,
    onPlayheadChange,
    overlays,
    playheadSec,
    stickers,
    totalDuration
  ]);

  // Drive video element playback while playing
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

  const previewW = platform === 'youtube' ? 640 : 420;
  const previewH = Math.round(previewW / spec.aspectRatio);

  return (
    <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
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
          <span className="badge">
            {highQuality ? `${spec.widthHd}×${spec.heightHd}` : `${spec.widthFast}×${spec.heightFast}`}
          </span>
        </div>
        <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {formatTime(playheadSec, true)} / {formatTime(totalDuration, true)}
        </span>
      </div>

      {/* Aspect-ratio Stage */}
      <div
        style={{
          background: '#06070a',
          borderRadius: 14,
          padding: 10,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        <div
          style={{
            position: 'relative',
            aspectRatio: `${spec.aspectRatio}`,
            maxHeight: platform === 'youtube' ? 250 : 330,
            maxWidth: '100%',
            width: platform === 'youtube' ? '100%' : 'auto',
            height: platform === 'youtube' ? 'auto' : 310,
            borderRadius: 10,
            overflow: 'hidden',
            background: '#000',
            border: '1px solid var(--border)',
            cursor: clips.length > 0 ? 'pointer' : 'default'
          }}
          onClick={() => clips.length > 0 && setIsPlaying((p) => !p)}
        >
          <canvas
            ref={canvasRef}
            width={previewW}
            height={previewH}
            style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain' }}
          />
          <video ref={videoRef} playsInline style={{ display: 'none' }} />
          <audio ref={musicAudioRef} loop style={{ display: 'none' }} />
        </div>
      </div>

      {/* Energy / Highlight Strip */}
      {energyCurve.length > 0 && totalDuration > 0 && (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 26, padding: '2px 4px', background: 'var(--surface-2)', borderRadius: 8 }}>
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
                borderRadius: 3,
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

      {/* Scrubber */}
      <input
        type="range"
        min={0}
        max={Math.max(0.1, totalDuration)}
        step={0.05}
        value={Math.min(playheadSec, totalDuration)}
        onChange={(e) => {
          setIsPlaying(false);
          onPlayheadChange(parseFloat(e.target.value));
        }}
        aria-label="Timeline playhead scrubber"
      />

      {/* Playback Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              setIsPlaying(false);
              playedSfxIdsRef.current.clear();
              onPlayheadChange(0);
            }}
            aria-label="Restart playback"
            style={{ padding: '8px 10px' }}
          >
            <SkipBack size={16} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={clips.length === 0}
            onClick={() => setIsPlaying((p) => !p)}
            style={{ minWidth: 96 }}
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setPreviewMuted((m) => !m)}
            aria-label={previewMuted ? 'Unmute preview' : 'Mute preview'}
            style={{ padding: '8px 10px' }}
          >
            {previewMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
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
        >
          <Scissors size={15} />
          Split Clip
        </button>
      </div>
    </div>
  );
};
