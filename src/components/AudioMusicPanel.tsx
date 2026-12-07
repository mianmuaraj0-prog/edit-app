import React, { useRef, useState } from 'react';
import { Music, Pause, Play, Trash2, Upload, Volume2 } from 'lucide-react';
import {
  BUILTIN_MUSIC_PRESETS,
  BuiltinMusicPreset,
  inspectAudioDuration,
  synthesizePresetMusicUrl
} from '../engine/audioEngine';
import { MusicTrack } from '../types/editor';
import { formatTime } from '../utils/formatters';

interface AudioMusicPanelProps {
  music: MusicTrack | null;
  onSetMusic: (track: MusicTrack | null) => void;
  onUpdateMusic: (patch: Partial<MusicTrack>) => void;
}

export const AudioMusicPanel: React.FC<AudioMusicPanelProps> = ({
  music,
  onSetMusic,
  onUpdateMusic
}) => {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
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
      volume: 0.45,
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
      volume: 0.45,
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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

      {/* Active Music Track */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Music size={17} style={{ color: 'var(--coral)' }} />
            <h3 style={{ fontSize: 16 }}>Background Music</h3>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => audioInputRef.current?.click()}
          >
            <Upload size={15} />
            Upload Audio
          </button>
        </div>

        {music ? (
          <div
            style={{
              background: 'var(--surface-2)',
              borderRadius: 14,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              border: '1px solid var(--coral)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{music.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {music.sourceType === 'builtin' ? 'Royalty-Free Studio Synth' : 'Uploaded Audio'} ·{' '}
                  {formatTime(music.durationSec)}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onSetMusic(null)}
                style={{ padding: '6px 10px', minHeight: 36 }}
              >
                <Trash2 size={15} />
                Remove
              </button>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Volume2 size={13} /> Music Volume
                </span>
                <span className="font-mono">{Math.round(music.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={music.volume}
                onChange={(e) => onUpdateMusic({ volume: parseFloat(e.target.value) })}
              />
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            No music added yet. Upload an MP3/WAV/M4A file or pick a royalty-free studio track below.
          </div>
        )}
      </div>

      {/* Royalty-Free Studio Tracks */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h4 style={{ fontSize: 15 }}>Royalty-Free Studio Tracks (Safe for Reels &amp; YouTube)</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--surface-2)',
                  border: isSelected ? '1px solid var(--coral)' : '1px solid var(--border)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => toggleAudition(preset)}
                    style={{ padding: '6px 9px', minHeight: 38 }}
                    aria-label={`Preview ${preset.name}`}
                  >
                    {isAuditioning ? <Pause size={15} /> : <Play size={15} />}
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
                  style={{ minHeight: 36, padding: '6px 12px' }}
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
