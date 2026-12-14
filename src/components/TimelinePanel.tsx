import React, { useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Scissors,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX
} from 'lucide-react';
import { ColorFilter, TransitionType, VideoClip } from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';
import { StepperControl } from './StepperControl';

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
  onEnhanceAllClips?: (
    mode: 'cinematic' | 'auto_balance' | 'apply_current' | 'reset',
    referenceClip?: VideoClip
  ) => void;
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
  { id: 'cinemaWarm', label: 'Cinema Warm' },
  { id: 'cinemaTeal', label: 'Teal & Orange' },
  { id: 'cinemaHdr', label: 'Cinema HDR' },
  { id: 'natural', label: 'Natural' },
  { id: 'vibrant', label: 'Vibrant' },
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
  onUpdateClip,
  onEnhanceAllClips
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedClip = clips.find((c) => c.id === selectedClipId) || clips[0] || null;

  return (
    <div className="tray-grid">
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

      {/* Clips Strip */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <h3 style={{ fontSize: 15 }}>Clips ({clips.length})</h3>
            <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
              Tap a clip to cut, trim, speed up, or apply green screen
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            style={{ minHeight: 36, padding: '6px 12px' }}
          >
            <Plus size={15} />
            {isImporting ? 'Loading...' : 'Add Clips'}
          </button>
        </div>

        {clips.length > 0 && onEnhanceAllClips && (
          <div className="wrap-row" style={{ background: 'var(--surface-2)', padding: '7px 9px', borderRadius: 11 }}>
            <button
              type="button"
              className="chip active"
              onClick={() => onEnhanceAllClips('cinematic')}
            >
              <Sparkles size={12} /> Cinematic Look (All Clips)
            </button>
            <button
              type="button"
              className="chip indigo active"
              onClick={() => onEnhanceAllClips('auto_balance')}
            >
              <Sun size={12} /> Auto-Balance Brightness &amp; Contrast
            </button>
          </div>
        )}

        {clips.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: '1.5px dashed var(--border)',
              borderRadius: 12,
              padding: 18,
              textAlign: 'center',
              cursor: 'pointer',
              background: 'var(--surface-2)'
            }}
          >
            <Upload size={24} style={{ color: 'var(--coral)', marginBottom: 6 }} />
            <div style={{ fontWeight: 600, fontSize: 13 }}>Tap to Upload Videos</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
              MP4, MOV, WebM · Multi-clip cut &amp; merge
            </div>
          </div>
        ) : (
          <div className="wrap-row">
            {clips.map((clip, idx) => {
              const active = selectedClip?.id === clip.id;
              const effDur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
              return (
                <div
                  key={clip.id}
                  onClick={() => onSelectClip(clip.id)}
                  style={{
                    width: 126,
                    padding: 6,
                    borderRadius: 12,
                    cursor: 'pointer',
                    background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                    border: active ? '1.5px solid var(--coral)' : '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <div style={{ position: 'relative', height: 58, borderRadius: 8, overflow: 'hidden', background: '#000' }}>
                    <img
                      src={clip.thumbnailUrl}
                      alt={clip.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <span
                      className="badge"
                      style={{ position: 'absolute', top: 4, left: 4, background: 'rgba(0,0,0,0.75)', color: '#fff', fontSize: 10 }}
                    >
                      #{idx + 1}
                    </span>
                    <span
                      className="badge"
                      style={{ position: 'absolute', bottom: 4, right: 4, background: 'rgba(0,0,0,0.75)', color: '#fff', fontSize: 10 }}
                    >
                      {formatTime(effDur, true)}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 11,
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

      {/* Selected Clip Trim, Speed & Green Screen */}
      {selectedClip && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}>
              <h4 style={{ fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {selectedClip.name}
              </h4>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {selectedClip.width}×{selectedClip.height} · Source {formatTime(selectedClip.durationSec, true)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 5 }}>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={clips.findIndex((c) => c.id === selectedClip.id) === 0}
                onClick={() => onMoveClip(selectedClip.id, -1)}
                aria-label="Move clip earlier"
                style={{ padding: '6px 9px', minHeight: 34 }}
              >
                <ArrowLeft size={14} />
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={clips.findIndex((c) => c.id === selectedClip.id) === clips.length - 1}
                onClick={() => onMoveClip(selectedClip.id, 1)}
                aria-label="Move clip later"
                style={{ padding: '6px 9px', minHeight: 34 }}
              >
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onSplitClip(selectedClip.id)}
                title="Split clip"
                style={{ padding: '6px 9px', minHeight: 34 }}
              >
                <Scissors size={14} />
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onRemoveClip(selectedClip.id)}
                aria-label="Delete clip"
                style={{ padding: '6px 9px', minHeight: 34 }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StepperControl
              label="Trim Start"
              value={selectedClip.trimStart}
              min={0}
              max={Math.max(0.2, selectedClip.trimEnd - 0.4)}
              step={0.25}
              formatValue={(v) => formatTime(v, true)}
              onChange={(v) => onUpdateClip(selectedClip.id, { trimStart: v })}
            />
            <StepperControl
              label="Trim End"
              value={selectedClip.trimEnd}
              min={Math.min(selectedClip.durationSec, selectedClip.trimStart + 0.4)}
              max={selectedClip.durationSec}
              step={0.25}
              formatValue={(v) => formatTime(v, true)}
              onChange={(v) => onUpdateClip(selectedClip.id, { trimEnd: v })}
            />
          </div>

          {/* Speed & Audio */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div className="wrap-row">
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Speed:</span>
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
              {selectedClip.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
              {selectedClip.muted ? 'Muted' : 'Audio On'}
            </button>
          </div>
        </div>
      )}

      {/* Transitions, Color Filters & Green Screen */}
      {selectedClip && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Transition Pack</div>
            <div className="wrap-row">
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

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Cinematic Color Grade Pack</span>
              {onEnhanceAllClips && (
                <button
                  type="button"
                  className="chip indigo active"
                  style={{ minHeight: 28, fontSize: 11, padding: '3px 9px' }}
                  onClick={() => onEnhanceAllClips('apply_current', selectedClip)}
                >
                  Apply Look to All Clips
                </button>
              )}
            </div>
            <div className="wrap-row">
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

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
            <StepperControl
              label="Brightness"
              value={selectedClip.brightnessBoost}
              min={0.75}
              max={1.45}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateClip(selectedClip.id, { brightnessBoost: v })}
            />
            <StepperControl
              label="Contrast"
              value={selectedClip.contrastBoost}
              min={0.8}
              max={1.5}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateClip(selectedClip.id, { contrastBoost: v })}
            />
            <StepperControl
              label="Color Depth"
              value={selectedClip.saturationBoost}
              min={0.6}
              max={1.5}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateClip(selectedClip.id, { saturationBoost: v })}
            />
          </div>

          <div style={{ background: 'var(--surface-2)', borderRadius: 11, padding: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                {selectedClip.chromaKey?.enabled ? 'Chroma On' : 'Off'}
              </button>
            </div>

            {selectedClip.chromaKey?.enabled && (
              <>
                <div className="wrap-row">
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
                      {k === 'green' ? 'Green' : k === 'blue' ? 'Blue' : 'Custom'}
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
                      style={{ width: 32, height: 28, border: 'none', background: 'none' }}
                    />
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <StepperControl
                    label="Tolerance"
                    value={selectedClip.chromaKey.similarity}
                    min={0.1}
                    max={0.65}
                    step={0.04}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) =>
                      onUpdateClip(selectedClip.id, {
                        chromaKey: { ...selectedClip.chromaKey, similarity: v }
                      })
                    }
                  />
                  <StepperControl
                    label="Feather"
                    value={selectedClip.chromaKey.smoothness}
                    min={0.02}
                    max={0.25}
                    step={0.02}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) =>
                      onUpdateClip(selectedClip.id, {
                        chromaKey: { ...selectedClip.chromaKey, smoothness: v }
                      })
                    }
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
