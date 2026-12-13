import React, { useRef, useState } from 'react';
import { AudioWaveform, Music, Pause, Play, Plus, Trash2, Upload, Zap } from 'lucide-react';
import {
  BUILTIN_MUSIC_PRESETS,
  BuiltinMusicPreset,
  inspectAudioDuration,
  playSfxNow,
  synthesizePresetMusicUrl
} from '../engine/audioEngine';
import { MusicTrack, SfxEvent, SfxType } from '../types/editor';
import { formatTime } from '../utils/formatters';
import { StepperControl } from './StepperControl';

interface AudioMusicPanelProps {
  music: MusicTrack | null;
  sfxEvents: SfxEvent[];
  playheadSec: number;
  autoAudioCleanup: boolean;
  onToggleAudioCleanup: () => void;
  onSetMusic: (track: MusicTrack | null) => void;
  onUpdateMusic: (patch: Partial<MusicTrack>) => void;
  onAddSfx: (sfx: SfxEvent) => void;
  onRemoveSfx: (id: string) => void;
}

const SFX_LIST: Array<{ type: SfxType; label: string }> = [
  { type: 'whoosh', label: 'Whoosh' },
  { type: 'pop', label: 'Pop' },
  { type: 'boing', label: 'Funny Boing' },
  { type: 'impact', label: 'Gaming Impact' },
  { type: 'chime', label: 'Clean Chime' },
  { type: 'laser', label: 'Laser' }
];

export const AudioMusicPanel: React.FC<AudioMusicPanelProps> = ({
  music,
  sfxEvents,
  playheadSec,
  autoAudioCleanup,
  onToggleAudioCleanup,
  onSetMusic,
  onUpdateMusic,
  onAddSfx,
  onRemoveSfx
}) => {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const sfxCtxRef = useRef<AudioContext | null>(null);
  const [auditioningId, setAuditioningId] = useState<string | null>(null);

  const handleUploadAudio = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const durationSec = await inspectAudioDuration(file);
    const url = URL.createObjectURL(file);
    onSetMusic({
      id: crypto.randomUUID(),
      name: file.name,
      sourceType: 'upload',
      url,
      durationSec,
      volume: 0.4,
      startOffsetSec: 0
    });
  };

  const handleSelectBuiltin = (preset: BuiltinMusicPreset) => {
    const url = synthesizePresetMusicUrl(preset);
    onSetMusic({
      id: `builtin-${preset.id}`,
      name: preset.name,
      sourceType: 'builtin',
      presetId: preset.id,
      url,
      durationSec: preset.durationSec,
      volume: preset.style === 'islamic' || preset.style === 'business' ? 0.3 : 0.42,
      startOffsetSec: 0
    });
  };

  const toggleAudition = (preset: BuiltinMusicPreset) => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (auditioningId === preset.id) {
      audio.pause();
      setAuditioningId(null);
      return;
    }
    const url = synthesizePresetMusicUrl(preset);
    audio.src = url;
    audio.volume = 0.6;
    audio.play().catch(() => undefined);
    setAuditioningId(preset.id);
    audio.onended = () => setAuditioningId(null);
  };

  const triggerSfxPreview = (type: SfxType) => {
    try {
      if (!sfxCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        sfxCtxRef.current = new AudioCtx();
      }
      const ctx = sfxCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      playSfxNow(ctx, type, 0.55);
    } catch {
      // ignore
    }
  };

  return (
    <div className="tray-grid">
      <audio ref={previewAudioRef} style={{ display: 'none' }} />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleUploadAudio(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Active Music Track & Voice Cleanup */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AudioWaveform size={16} style={{ color: 'var(--safe)' }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>AI Voice Boost &amp; Noise Cleanup</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>85Hz rumble cut + voice clarity</div>
            </div>
          </div>
          <button
            type="button"
            className={`chip ${autoAudioCleanup ? 'active' : ''}`}
            onClick={onToggleAudioCleanup}
          >
            {autoAudioCleanup ? 'On' : 'Off'}
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Music size={16} style={{ color: 'var(--coral)' }} />
            <h3 style={{ fontSize: 15 }}>Background Music / Nasheed</h3>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => audioInputRef.current?.click()}
            style={{ minHeight: 36, padding: '6px 12px' }}
          >
            <Upload size={14} /> Upload Audio
          </button>
        </div>

        {music ? (
          <div
            style={{
              background: 'var(--surface-2)',
              borderRadius: 12,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              border: '1px solid var(--coral)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{music.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {music.sourceType === 'builtin' ? 'Royalty-Free Studio' : 'Uploaded'} · {formatTime(music.durationSec)}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onSetMusic(null)}
                style={{ padding: '5px 9px', minHeight: 32 }}
              >
                <Trash2 size={14} />
              </button>
            </div>

            <StepperControl
              label="Music Volume"
              value={music.volume}
              min={0}
              max={1}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              presets={[
                { label: '15%', value: 0.15 },
                { label: '30%', value: 0.3 },
                { label: '50%', value: 0.5 },
                { label: '80%', value: 0.8 }
              ]}
              onChange={(v) => onUpdateMusic({ volume: v })}
            />
          </div>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Select a built-in nasheed/music track or upload your own MP3/WAV.
          </div>
        )}
      </div>

      {/* Sound Effects */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Zap size={16} style={{ color: 'var(--amber)' }} />
          <h3 style={{ fontSize: 15 }}>SFX Library (At {formatTime(playheadSec, true)})</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: 6 }}>
          {SFX_LIST.map((item) => (
            <div
              key={item.type}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 4,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: 10,
                padding: '5px 8px'
              }}
            >
              <button
                type="button"
                onClick={() => triggerSfxPreview(item.type)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <Play size={12} style={{ color: 'var(--amber)' }} />
                {item.label}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  triggerSfxPreview(item.type);
                  onAddSfx({
                    id: crypto.randomUUID(),
                    type: item.type,
                    label: item.label,
                    atSec: Number(playheadSec.toFixed(2)),
                    volume: 0.45
                  });
                }}
                style={{ minHeight: 28, padding: '2px 6px' }}
                aria-label={`Add ${item.label}`}
              >
                <Plus size={13} />
              </button>
            </div>
          ))}
        </div>

        {sfxEvents.length > 0 && (
          <div className="wrap-row">
            {sfxEvents.map((ev) => (
              <span
                key={ev.id}
                className="badge"
                style={{ gap: 5, padding: '4px 8px', background: 'var(--surface-3)', color: 'var(--text)' }}
              >
                {ev.label} @ {formatTime(ev.atSec, true)}
                <button
                  type="button"
                  onClick={() => onRemoveSfx(ev.id)}
                  style={{ background: 'none', border: 'none', color: 'var(--crimson)', cursor: 'pointer', padding: 0 }}
                  aria-label="Remove SFX"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Royalty-Free Library */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h4 style={{ fontSize: 14 }}>Royalty-Free Nasheeds &amp; Background Library</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {BUILTIN_MUSIC_PRESETS.map((preset) => {
            const isSelected = music?.presetId === preset.id;
            const isAuditioning = auditioningId === preset.id;
            return (
              <div
                key={preset.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 10px',
                  borderRadius: 10,
                  background: 'var(--surface-2)',
                  border: isSelected ? '1px solid var(--coral)' : '1px solid var(--border)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => toggleAudition(preset)}
                    style={{ padding: '5px 8px', minHeight: 34 }}
                    aria-label={`Preview ${preset.name}`}
                  >
                    {isAuditioning ? <Pause size={13} /> : <Play size={13} />}
                  </button>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{preset.name}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {preset.bpm} BPM · {preset.vibe}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={isSelected ? 'btn btn-secondary' : 'btn btn-ghost'}
                  onClick={() => handleSelectBuiltin(preset)}
                  style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
                >
                  {isSelected ? 'Active' : 'Use'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
