import React from 'react';
import { Captions, Film, Layers, Music, Sparkles } from 'lucide-react';
import {
  CaptionSegment,
  ImageOverlay,
  MotionGraphicItem,
  MusicTrack,
  SfxEvent,
  TextOverlay,
  VideoClip,
  VideoOverlayClip
} from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';

interface MultiTrackTimelineProps {
  clips: VideoClip[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  overlays: TextOverlay[];
  motionGraphics: MotionGraphicItem[];
  captions: CaptionSegment[];
  music: MusicTrack | null;
  sfxEvents: SfxEvent[];
  playheadSec: number;
  totalDurationSec: number;
  selectedClipId: string | null;
  onSeek: (sec: number) => void;
  onSelectClip: (id: string) => void;
  onJumpTab: (tab: 'clips' | 'overlays' | 'text' | 'captions' | 'music') => void;
}

export const MultiTrackTimeline: React.FC<MultiTrackTimelineProps> = ({
  clips,
  videoOverlays,
  imageOverlays,
  overlays,
  motionGraphics,
  captions,
  music,
  sfxEvents,
  playheadSec,
  totalDurationSec,
  selectedClipId,
  onSeek,
  onSelectClip,
  onJumpTab
}) => {
  const safeTotal = Math.max(1, totalDurationSec);
  const playheadPct = Math.min(100, Math.max(0, (playheadSec / safeTotal) * 100));

  const pctSpan = (startSec: number, endSec: number) => {
    const left = Math.min(98, Math.max(0, (startSec / safeTotal) * 100));
    const width = Math.max(3, Math.min(100 - left, ((endSec - startSec) / safeTotal) * 100));
    return { left: `${left}%`, width: `${width}%` };
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(Number((ratio * safeTotal).toFixed(2)));
  };

  let cursor = 0;
  const clipSegments = clips.map((c) => {
    const eff = getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed);
    const seg = { clip: c, startSec: cursor, endSec: cursor + eff };
    cursor += eff;
    return seg;
  });

  return (
    <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Layers size={15} style={{ color: 'var(--cyan)' }} />
          <span style={{ fontSize: 13, fontWeight: 700 }}>Multi-Track Timeline (Tap track to jump)</span>
        </div>
        <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {formatTime(playheadSec, true)} / {formatTime(totalDurationSec, true)}
        </span>
      </div>

      {/* Interactive Multi-Track Grid */}
      <div
        onClick={handleTrackClick}
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          background: '#090b10',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 9,
          cursor: 'pointer',
          overflow: 'hidden',
          flex: 1,
          justifyContent: 'center'
        }}
      >
        {/* Playhead Needle */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `calc(${playheadPct}% )`,
            width: 2,
            background: '#ff5e3a',
            zIndex: 10,
            pointerEvents: 'none'
          }}
        />

        {/* Track V1: Main Clips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onJumpTab('clips');
            }}
            style={{
              width: 52,
              fontSize: 10,
              fontWeight: 700,
              color: '#ff8a6b',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '5px 2px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3
            }}
            title="Main Video Track"
          >
            <Film size={10} /> V1
          </button>
          <div style={{ position: 'relative', flex: 1, height: 30, background: 'var(--surface)', borderRadius: 6, overflow: 'hidden' }}>
            {clipSegments.map((seg, i) => {
              const stylePos = pctSpan(seg.startSec, seg.endSec);
              const isSelected = seg.clip.id === selectedClipId;
              return (
                <div
                  key={seg.clip.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectClip(seg.clip.id);
                    onSeek(seg.startSec);
                  }}
                  style={{
                    position: 'absolute',
                    top: 2,
                    bottom: 2,
                    ...stylePos,
                    background: isSelected ? 'rgba(255, 94, 58, 0.35)' : 'rgba(123, 136, 255, 0.25)',
                    border: isSelected ? '1px solid var(--coral)' : '1px solid var(--indigo)',
                    borderRadius: 5,
                    padding: '0 6px',
                    fontSize: 10,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                >
                  #{i + 1} {seg.clip.chromaKey?.enabled ? '[GS] ' : ''}
                  {seg.clip.name}
                </div>
              );
            })}
          </div>
        </div>

        {/* Track V2: Video Overlays & Topic Visual PNGs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onJumpTab('overlays');
            }}
            style={{
              width: 52,
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--cyan)',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '5px 2px',
              cursor: 'pointer'
            }}
            title="Video Overlays & PNG B-Roll"
          >
            V2/PNG
          </button>
          <div style={{ position: 'relative', flex: 1, height: 24, background: 'var(--surface)', borderRadius: 6, overflow: 'hidden' }}>
            {videoOverlays.map((v) => (
              <div
                key={v.id}
                style={{
                  position: 'absolute',
                  top: 2,
                  bottom: 2,
                  ...pctSpan(v.startSec, v.endSec),
                  background: 'rgba(24, 214, 155, 0.28)',
                  border: '1px solid var(--safe)',
                  borderRadius: 4,
                  fontSize: 10,
                  padding: '0 5px',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap'
                }}
              >
                {v.chromaKey.enabled ? '🟢 ' : ''}
                {v.name}
              </div>
            ))}
            {imageOverlays.map((img) => (
              <div
                key={img.id}
                style={{
                  position: 'absolute',
                  top: 2,
                  bottom: 2,
                  ...pctSpan(img.startSec, img.endSec),
                  background: 'rgba(42, 212, 232, 0.25)',
                  border: '1px solid var(--cyan)',
                  borderRadius: 4,
                  fontSize: 10,
                  padding: '0 5px',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap'
                }}
              >
                🖼 {img.name}
              </div>
            ))}
          </div>
        </div>

        {/* Track FX: Text Overlays & Motion Graphics */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onJumpTab('text');
            }}
            style={{
              width: 52,
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--amber)',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '5px 2px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3
            }}
            title="Text & Motion Graphics"
          >
            <Sparkles size={10} /> FX
          </button>
          <div style={{ position: 'relative', flex: 1, height: 24, background: 'var(--surface)', borderRadius: 6, overflow: 'hidden' }}>
            {overlays.map((ov) => (
              <div
                key={ov.id}
                style={{
                  position: 'absolute',
                  top: 2,
                  bottom: 2,
                  ...pctSpan(ov.startSec, ov.endSec),
                  background: 'rgba(245, 183, 49, 0.25)',
                  border: '1px solid var(--amber)',
                  borderRadius: 4,
                  fontSize: 10,
                  padding: '0 5px',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap'
                }}
              >
                T: {ov.text}
              </div>
            ))}
            {motionGraphics.map((mg) => (
              <div
                key={mg.id}
                style={{
                  position: 'absolute',
                  top: 2,
                  bottom: 2,
                  ...pctSpan(mg.startSec, mg.endSec),
                  background: 'rgba(123, 136, 255, 0.3)',
                  border: '1px solid var(--indigo)',
                  borderRadius: 4,
                  fontSize: 10,
                  padding: '0 5px',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap'
                }}
              >
                ⚡ {mg.label}
              </div>
            ))}
          </div>
        </div>

        {/* Track CC: Captions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onJumpTab('captions');
            }}
            style={{
              width: 52,
              fontSize: 10,
              fontWeight: 700,
              color: '#c7d2fe',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '5px 2px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3
            }}
            title="Urdu & English Captions"
          >
            <Captions size={10} /> CC
          </button>
          <div style={{ position: 'relative', flex: 1, height: 20, background: 'var(--surface)', borderRadius: 6, overflow: 'hidden' }}>
            {captions.map((c) => (
              <div
                key={c.id}
                style={{
                  position: 'absolute',
                  top: 2,
                  bottom: 2,
                  ...pctSpan(c.startSec, c.endSec),
                  background: 'rgba(199, 210, 254, 0.22)',
                  border: '1px solid rgba(199, 210, 254, 0.5)',
                  borderRadius: 4,
                  fontSize: 9,
                  padding: '0 4px',
                  display: 'flex',
                  alignItems: 'center',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap'
                }}
              >
                {c.urduText || c.text}
              </div>
            ))}
          </div>
        </div>

        {/* Track A1: Music & SFX */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onJumpTab('music');
            }}
            style={{
              width: 44,
              fontSize: 10,
              fontWeight: 700,
              color: 'var(--safe)',
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 6,
              padding: '4px 2px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3
            }}
            title="Music & SFX Track"
          >
            <Music size={10} /> A1
          </button>
          <div style={{ position: 'relative', flex: 1, height: 20, background: 'var(--surface)', borderRadius: 6, overflow: 'hidden' }}>
            {music && (
              <div
                style={{
                  position: 'absolute',
                  inset: 2,
                  background: 'rgba(24, 214, 155, 0.22)',
                  border: '1px solid rgba(24, 214, 155, 0.55)',
                  borderRadius: 4,
                  fontSize: 10,
                  padding: '0 6px',
                  display: 'flex',
                  alignItems: 'center',
                  color: '#a7f3d0'
                }}
              >
                🎵 {music.name} ({Math.round(music.volume * 100)}%)
              </div>
            )}
            {sfxEvents.map((sfx) => (
              <div
                key={sfx.id}
                title={`${sfx.label} at ${formatTime(sfx.atSec, true)}`}
                style={{
                  position: 'absolute',
                  top: 3,
                  bottom: 3,
                  left: `${Math.min(97, (sfx.atSec / safeTotal) * 100)}%`,
                  width: 6,
                  borderRadius: 3,
                  background: 'var(--amber)'
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
