import React, { useRef, useState } from 'react';
import {
  AudioWaveform,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  Volume2,
  Zap
} from 'lucide-react';
import {
  BUILTIN_MUSIC_PRESETS,
  BuiltinMusicPreset,
  inspectAudioDuration,
  playSfxNow,
  synthesizePresetMusicUrl
} from '../engine/audioEngine';
import { AiEnhancementSettings, MusicTrack, SfxEvent, SfxType } from '../types/editor';
import { formatTime } from '../utils/formatters';
import { StepperControl } from './StepperControl';

interface AudioMusicPanelProps {
  music: MusicTrack | null;
  sfxEvents: SfxEvent[];
  playheadSec: number;
  enhancements: AiEnhancementSettings;
  onUpdateEnhancements: (patch: Partial<AiEnhancementSettings>) => void;
  onSetMusic: (track: MusicTrack | null) => void;
  onUpdateMusic: (patch: Partial<MusicTrack>) => void;
  onAddSfx: (sfx: SfxEvent) => void;
  onRemoveSfx: (id: string) => void;
}

type AudioSubPage = 'music' | 'voice' | 'sfx';

const SFX_LIST: Array<{ type: SfxType; label: string; desc: string }> = [
  { type: 'whoosh', label: 'Whoosh', desc: 'Smooth scene transition swoosh' },
  { type: 'pop', label: 'Pop', desc: 'Clean text or sticker pop' },
  { type: 'boing', label: 'Funny Boing', desc: 'Playful meme / comedy bounce' },
  { type: 'impact', label: 'Gaming Impact', desc: 'Heavy punch / action drop' },
  { type: 'chime', label: 'Clean Chime', desc: 'Gentle Islamic / podcast bell' },
  { type: 'laser', label: 'Laser', desc: 'Fast sci-fi / tech zap' }
];

export const AudioMusicPanel: React.FC<AudioMusicPanelProps> = ({
  music,
  sfxEvents,
  playheadSec,
  enhancements,
  onUpdateEnhancements,
  onSetMusic,
  onUpdateMusic,
  onAddSfx,
  onRemoveSfx
}) => {
  const [subPage, setSubPage] = useState<AudioSubPage>('music');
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
      startOffsetSec: 0,
      bpm: preset.bpm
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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

      {/* 3 Separate Audio Studio Sub-Pages */}
      <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Volume2 size={18} style={{ color: 'var(--coral)' }} />
          <div>
            <h3 style={{ fontSize: 16 }}>Audio Studio</h3>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Music · Voice Cleanup &amp; Isolation · Sound Effects
            </div>
          </div>
        </div>
        <div className="wrap-row">
          <button
            type="button"
            className={`chip ${subPage === 'music' ? 'active' : ''}`}
            onClick={() => setSubPage('music')}
          >
            <Music size={13} /> Music
          </button>
          <button
            type="button"
            className={`chip indigo ${subPage === 'voice' ? 'active' : ''}`}
            onClick={() => setSubPage('voice')}
          >
            <Mic size={13} /> Voice
          </button>
          <button
            type="button"
            className={`chip ${subPage === 'sfx' ? 'active' : ''}`}
            onClick={() => setSubPage('sfx')}
          >
            <Zap size={13} /> Sound Effects ({sfxEvents.length})
          </button>
        </div>
      </div>

      {/* Sub-Page 1: Music */}
      {subPage === 'music' && (
        <div className="tray-grid">
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Music size={16} style={{ color: 'var(--coral)' }} />
                <h4 style={{ fontSize: 15 }}>Active Background Music / Nasheed</h4>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => audioInputRef.current?.click()}
                style={{ minHeight: 36, padding: '6px 12px' }}
              >
                <Upload size={14} /> Upload MP3/WAV
              </button>
            </div>

            {music ? (
              <div
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 12,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  border: '1px solid var(--coral)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{music.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {music.sourceType === 'builtin' ? 'Royalty-Free Studio' : 'Uploaded'} · {formatTime(music.durationSec)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onSetMusic(null)}
                    style={{ padding: '5px 9px', minHeight: 34 }}
                  >
                    <Trash2 size={14} /> Remove
                  </button>
                </div>

                <StepperControl
                  label="Background Music Volume"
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

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: 'var(--surface-3)', padding: '8px 10px', borderRadius: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>Auto Ducking During Speech</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Automatically lowers music when captions/voice play
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`chip ${enhancements.autoDucking ? 'active' : ''}`}
                    onClick={() => onUpdateEnhancements({ autoDucking: !enhancements.autoDucking })}
                  >
                    {enhancements.autoDucking ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text-muted)', padding: '12px', background: 'var(--surface-2)', borderRadius: 10 }}>
                Pick a built-in nasheed or music track from the library, or upload your own audio file.
              </div>
            )}
          </div>

          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h4 style={{ fontSize: 15 }}>Royalty-Free Nasheeds &amp; Background Library</h4>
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
                      padding: '8px 10px',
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
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{preset.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {preset.bpm} BPM · {preset.vibe}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={isSelected ? 'btn btn-secondary' : 'btn btn-ghost'}
                      onClick={() => handleSelectBuiltin(preset)}
                      style={{ minHeight: 34, padding: '4px 12px', fontSize: 12 }}
                    >
                      {isSelected ? 'Active' : 'Use'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Sub-Page 2: Voice Studio */}
      {subPage === 'voice' && (
        <div className="tray-grid">
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AudioWaveform size={17} style={{ color: 'var(--safe)' }} />
              <h4 style={{ fontSize: 15 }}>Voice Studio &amp; Speech Clarity</h4>
            </div>

            {[
              {
                key: 'noiseReduction' as const,
                title: 'Noise Reduction',
                desc: '90Hz low-cut wind & rumble filter + 10kHz background hiss removal'
              },
              {
                key: 'autoAudioCleanup' as const,
                title: 'Voice Enhancement',
                desc: '+4.2dB vocal presence boost (2.8kHz) + automatic volume leveling compressor'
              },
              {
                key: 'voiceIsolation' as const,
                title: 'Voice Isolation',
                desc: 'Focuses strictly on 210Hz–4.4kHz human speech band and suppresses room echo'
              },
              {
                key: 'autoDucking' as const,
                title: 'Auto Ducking',
                desc: 'Automatically dips background music volume whenever someone speaks'
              }
            ].map((item) => {
              const active = Boolean(enhancements[item.key]);
              return (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--surface-2)',
                    border: active ? '1px solid var(--safe)' : '1px solid var(--border)'
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{item.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    className={`chip ${active ? 'active' : ''}`}
                    onClick={() => onUpdateEnhancements({ [item.key]: !active })}
                  >
                    {active ? 'On' : 'Off'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SlidersHorizontal size={16} style={{ color: 'var(--indigo)' }} />
              <h4 style={{ fontSize: 15 }}>One-Tap Voice Presets</h4>
            </div>
            <div className="wrap-row">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  onUpdateEnhancements({
                    noiseReduction: true,
                    autoAudioCleanup: true,
                    voiceIsolation: true,
                    autoDucking: true
                  })
                }
              >
                <ShieldCheck size={14} /> Islamic Bayan / Studio Speech
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  onUpdateEnhancements({
                    noiseReduction: true,
                    autoAudioCleanup: true,
                    voiceIsolation: false,
                    autoDucking: true
                  })
                }
              >
                Podcast Warmth
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  onUpdateEnhancements({
                    noiseReduction: false,
                    autoAudioCleanup: false,
                    voiceIsolation: false,
                    autoDucking: false
                  })
                }
              >
                Raw Original Audio
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              All voice filters run directly via Web Audio API during both live playback and final video export.
            </p>
          </div>
        </div>
      )}

      {/* Sub-Page 3: Sound Effects */}
      {subPage === 'sfx' && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={16} style={{ color: 'var(--amber)' }} />
              <h4 style={{ fontSize: 15 }}>Sound Effects Library (Insert at {formatTime(playheadSec, true)})</h4>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
            {SFX_LIST.map((item) => (
              <div
                key={item.type}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '9px 11px'
                }}
              >
                <button
                  type="button"
                  onClick={() => triggerSfxPreview(item.type)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <Play size={14} style={{ color: 'var(--amber)', flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{item.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{item.desc}</div>
                  </div>
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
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
                  style={{ minHeight: 34, padding: '4px 10px' }}
                  aria-label={`Add ${item.label}`}
                >
                  <Plus size={14} /> Add
                </button>
              </div>
            ))}
          </div>

          {sfxEvents.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>Active Sound Effects on Timeline</div>
              <div className="wrap-row">
                {sfxEvents.map((ev) => (
                  <span
                    key={ev.id}
                    className="badge"
                    style={{ gap: 6, padding: '5px 9px', background: 'var(--surface-3)', color: 'var(--text)' }}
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
            </div>
          )}
        </div>
      )}
    </div>
  );
};
