import React, { useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Scissors,
  Trash2,
  Upload,
  Volume2,
  VolumeX
} from 'lucide-react';
import { ColorFilter, TransitionType, VideoClip } from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';

interface TimelinePanelProps {
  clips: VideoClip[];
  selectedClipId: string | null;
  isImporting: boolean;
  onUploadFiles: (files: FileList | null) => void;
  onSelectClip: (id: string) => void;
  onMoveClip: (id: string, delta: -1 | 1) => void;
  onSplitClip: (id: string) => void;
  onRemoveClip: (id: string) => void;
  onUpdateClip: (id: string, patch: Partial<VideoClip>) => void;
}

const TRANSITIONS: Array<{ id: TransitionType; label: string }> = [
  { id: 'none', label: 'Cut' },
  { id: 'crossfade', label: 'Crossfade' },
  { id: 'fadeBlack', label: 'Fade Black' },
  { id: 'slideLeft', label: 'Slide' },
  { id: 'zoomPop', label: 'Zoom Pop' },
  { id: 'flashCut', label: 'Flash Cut' }
];

const FILTERS: Array<{ id: ColorFilter; label: string }> = [
  { id: 'natural', label: 'Natural' },
  { id: 'vibrant', label: 'Vibrant' },
  { id: 'cinemaWarm', label: 'Cinema' },
  { id: 'crispCool', label: 'Crisp' },
  { id: 'punchy', label: 'Punchy' },
  { id: 'islamicGold', label: 'Islamic Gold' },
  { id: 'gamingNeon', label: 'Gaming Neon' },
  { id: 'bw', label: 'B&W' }
];

export const TimelinePanel: React.FC<TimelinePanelProps> = ({
  clips,
  selectedClipId,
  isImporting,
  onUploadFiles,
  onSelectClip,
  onMoveClip,
  onSplitClip,
  onRemoveClip,
  onUpdateClip
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedClip = clips.find((c) => c.id === selectedClipId) || clips[0] || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          onUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Upload / Merge Strip */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <h3 style={{ fontSize: 16 }}>Clips &amp; Merge Timeline ({clips.length})</h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Upload raw videos — AI cuts silences or let you trim &amp; merge manually.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
          >
            <Plus size={16} />
            {isImporting ? 'Loading...' : 'Add Clips'}
          </button>
        </div>

        {clips.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '1.5px dashed var(--border)',
              borderRadius: 14,
              padding: 24,
              textAlign: 'center',
              cursor: 'pointer',
              background: 'var(--surface-2)'
            }}
          >
            <Upload size={28} style={{ color: 'var(--coral)', marginBottom: 8 }} />
            <div style={{ fontWeight: 600, fontSize: 14 }}>Tap to Upload Videos</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              MP4, MOV, WebM · Multi-clip cut &amp; merge supported
            </div>
          </div>
        ) : (
          <div className="scroll-row">
            {clips.map((clip, idx) => {
              const active = selectedClip?.id === clip.id;
              const effDur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
              return (
                <div
                  key={clip.id}
                  onClick={() => onSelectClip(clip.id)}
                  style={{
                    minWidth: 138,
                    maxWidth: 150,
                    padding: 8,
                    borderRadius: 14,
                    cursor: 'pointer',
                    background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                    border: active ? '1.5px solid var(--coral)' : '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6
                  }}
                >
                  <div style={{ position: 'relative', height: 74, borderRadius: 9, overflow: 'hidden', background: '#000' }}>
                    <img
                      src={clip.thumbnailUrl}
                      alt={clip.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <span
                      className="badge"
                      style={{ position: 'absolute', top: 5, left: 5, background: 'rgba(0,0,0,0.75)', color: '#fff' }}
                    >
                      #{idx + 1}
                    </span>
                    <span
                      className="badge"
                      style={{ position: 'absolute', bottom: 5, right: 5, background: 'rgba(0,0,0,0.75)', color: '#fff' }}
                    >
                      {formatTime(effDur, true)}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {clip.name}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Clip Inspector */}
      {selectedClip && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}>
              <h4 style={{ fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {selectedClip.name}
              </h4>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                {selectedClip.width}×{selectedClip.height} · Source {formatTime(selectedClip.durationSec, true)} · Focus{' '}
                {Math.round(selectedClip.focusX * 100)}%,{Math.round(selectedClip.focusY * 100)}%
              </div>
              {selectedClip.aiNote && (
                <div style={{ fontSize: 12, color: 'var(--indigo)', marginTop: 3 }}>
                  AI: {selectedClip.aiNote}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={clips.findIndex((c) => c.id === selectedClip.id) === 0}
                onClick={() => onMoveClip(selectedClip.id, -1)}
                aria-label="Move clip earlier"
                style={{ padding: '8px 10px' }}
              >
                <ArrowLeft size={15} />
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={clips.findIndex((c) => c.id === selectedClip.id) === clips.length - 1}
                onClick={() => onMoveClip(selectedClip.id, 1)}
                aria-label="Move clip later"
                style={{ padding: '8px 10px' }}
              >
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onSplitClip(selectedClip.id)}
                title="Cut clip in half / at playhead"
                style={{ padding: '8px 10px' }}
              >
                <Scissors size={15} />
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onRemoveClip(selectedClip.id)}
                aria-label="Delete clip"
                style={{ padding: '8px 10px' }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          {/* Trim Start & End */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-muted)' }}>Trim Start</span>
                <span className="font-mono">{formatTime(selectedClip.trimStart, true)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0.2, selectedClip.trimEnd - 0.4)}
                step={0.05}
                value={selectedClip.trimStart}
                onChange={(e) => onUpdateClip(selectedClip.id, { trimStart: parseFloat(e.target.value) })}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-muted)' }}>Trim End</span>
                <span className="font-mono">{formatTime(selectedClip.trimEnd, true)}</span>
              </div>
              <input
                type="range"
                min={Math.min(selectedClip.durationSec, selectedClip.trimStart + 0.4)}
                max={selectedClip.durationSec}
                step={0.05}
                value={selectedClip.trimEnd}
                onChange={(e) => onUpdateClip(selectedClip.id, { trimEnd: parseFloat(e.target.value) })}
              />
            </div>
          </div>

          {/* Speed & Audio */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Speed:</span>
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  className={`chip ${Math.abs(selectedClip.speed - spd) < 0.05 ? 'active' : ''}`}
                  onClick={() => onUpdateClip(selectedClip.id, { speed: spd })}
                >
                  {spd}x
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`chip ${selectedClip.muted ? 'active' : ''}`}
              onClick={() => onUpdateClip(selectedClip.id, { muted: !selectedClip.muted })}
            >
              {selectedClip.muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {selectedClip.muted ? 'Muted' : 'Audio On'}
            </button>
          </div>

          {/* Green Screen / Chroma Key */}
          <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--safe)' }}>
                Green Screen / Chroma Key
              </span>
              <button
                type="button"
                className={`chip ${selectedClip.chromaKey?.enabled ? 'active' : ''}`}
                onClick={() =>
                  onUpdateClip(selectedClip.id, {
                    chromaKey: {
                      ...(selectedClip.chromaKey || {
                        keyColor: 'green',
                        customHex: '#00b140',
                        similarity: 0.34,
                        smoothness: 0.08
                      }),
                      enabled: !selectedClip.chromaKey?.enabled
                    }
                  })
                }
              >
                {selectedClip.chromaKey?.enabled ? 'Chroma Key On' : 'Off'}
              </button>
            </div>

            {selectedClip.chromaKey?.enabled && (
              <>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  {(['green', 'blue', 'custom'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`chip indigo ${selectedClip.chromaKey.keyColor === k ? 'active' : ''}`}
                      onClick={() =>
                        onUpdateClip(selectedClip.id, {
                          chromaKey: { ...selectedClip.chromaKey, keyColor: k }
                        })
                      }
                    >
                      {k === 'green' ? 'Green Screen' : k === 'blue' ? 'Blue Screen' : 'Custom Hex'}
                    </button>
                  ))}
                  {selectedClip.chromaKey.keyColor === 'custom' && (
                    <input
                      type="color"
                      value={selectedClip.chromaKey.customHex}
                      onChange={(e) =>
                        onUpdateClip(selectedClip.id, {
                          chromaKey: { ...selectedClip.chromaKey, customHex: e.target.value }
                        })
                      }
                      style={{ width: 34, height: 28, border: 'none', background: 'none' }}
                    />
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Key Tolerance ({Math.round(selectedClip.chromaKey.similarity * 100)}%)
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={0.65}
                      step={0.02}
                      value={selectedClip.chromaKey.similarity}
                      onChange={(e) =>
                        onUpdateClip(selectedClip.id, {
                          chromaKey: {
                            ...selectedClip.chromaKey,
                            similarity: parseFloat(e.target.value)
                          }
                        })
                      }
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Edge Feather ({Math.round(selectedClip.chromaKey.smoothness * 100)}%)
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={0.25}
                      step={0.01}
                      value={selectedClip.chromaKey.smoothness}
                      onChange={(e) =>
                        onUpdateClip(selectedClip.id, {
                          chromaKey: {
                            ...selectedClip.chromaKey,
                            smoothness: parseFloat(e.target.value)
                          }
                        })
                      }
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Transition In */}
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
              Transition Pack
            </div>
            <div className="scroll-row">
              {TRANSITIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`chip indigo ${selectedClip.transitionIn === t.id ? 'active' : ''}`}
                  onClick={() => onUpdateClip(selectedClip.id, { transitionIn: t.id })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Filter */}
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
              Color Grade Pack
            </div>
            <div className="scroll-row">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip ${selectedClip.filter === f.id ? 'active' : ''}`}
                  onClick={() => onUpdateClip(selectedClip.id, { filter: f.id })}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
