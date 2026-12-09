import React, { useState } from 'react';
import { Captions, Download, Mic, Plus, Smile, Sparkles, Trash2, Type } from 'lucide-react';
import {
  CaptionSegment,
  StickerOverlay,
  TextAnimationType,
  TextOverlay
} from '../types/editor';
import { buildSrtContent, formatTime } from '../utils/formatters';

interface TextAndCaptionsPanelProps {
  totalDurationSec: number;
  playheadSec: number;
  overlays: TextOverlay[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  burnCaptions: boolean;
  isGeneratingCaptions: boolean;
  onAddOverlay: (overlay: TextOverlay) => void;
  onRemoveOverlay: (id: string) => void;
  onAddSticker: (sticker: StickerOverlay) => void;
  onRemoveSticker: (id: string) => void;
  onGenerateAiCaptions: () => void;
  onUpdateCaption: (id: string, patch: Partial<CaptionSegment>) => void;
  onAddCaption: (caption: CaptionSegment) => void;
  onRemoveCaption: (id: string) => void;
  onToggleBurnCaptions: () => void;
}

const STICKER_PACK: Array<{ emoji: string; label: string }> = [
  { emoji: '😂', label: 'Laugh' },
  { emoji: '🔥', label: 'Viral' },
  { emoji: '⚡', label: 'Clutch' },
  { emoji: '🌙', label: 'Crescent' },
  { emoji: '✨', label: 'Sparkle' },
  { emoji: '🎬', label: 'Cinema' },
  { emoji: '💼', label: 'Pro' },
  { emoji: '💯', label: '100' },
  { emoji: '❤️', label: 'Love' }
];

const TEXT_ANIMS: Array<{ id: TextAnimationType; label: string }> = [
  { id: 'pop', label: 'Pop' },
  { id: 'slideUp', label: 'Slide Up' },
  { id: 'fadeGlow', label: 'Fade Glow' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'none', label: 'Static' }
];

export const TextAndCaptionsPanel: React.FC<TextAndCaptionsPanelProps> = ({
  totalDurationSec,
  playheadSec,
  overlays,
  stickers,
  captions,
  burnCaptions,
  isGeneratingCaptions,
  onAddOverlay,
  onRemoveOverlay,
  onAddSticker,
  onRemoveSticker,
  onGenerateAiCaptions,
  onUpdateCaption,
  onAddCaption,
  onRemoveCaption,
  onToggleBurnCaptions
}) => {
  const [textValue, setTextValue] = useState('');
  const [style, setStyle] = useState<TextOverlay['style']>('pill');
  const [animation, setAnimation] = useState<TextAnimationType>('pop');
  const [posY, setPosY] = useState<number>(0.22);
  const [color, setColor] = useState('#ffffff');
  const [bounceSticker, setBounceSticker] = useState(true);
  const [isDictating, setIsDictating] = useState(false);
  const [dictationError, setDictationError] = useState<string | null>(null);

  const handleAddText = () => {
    if (!textValue.trim()) return;
    const start = Math.max(0, playheadSec);
    const end = Math.min(Math.max(start + 2.6, 2.6), Math.max(3, totalDurationSec || 5));
    onAddOverlay({
      id: crypto.randomUUID(),
      text: textValue.trim(),
      startSec: start,
      endSec: end,
      x: 0.5,
      y: posY,
      fontSize: 36,
      color,
      bgColor: 'rgba(255, 94, 58, 0.92)',
      style,
      animation
    });
    setTextValue('');
  };

  const handleQuickSticker = (emoji: string, label: string) => {
    const start = Math.max(0, playheadSec);
    const end = Math.min(Math.max(start + 2.8, 2.8), Math.max(3.5, totalDurationSec || 5));
    onAddSticker({
      id: crypto.randomUUID(),
      emoji,
      label,
      startSec: start,
      endSec: end,
      x: 0.82,
      y: 0.28,
      size: 52,
      bounce: bounceSticker
    });
  };

  const handleVoiceDictation = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setDictationError('Live Speech Recognition is not supported in this browser — use Generate AI Captions or edit manually.');
      return;
    }

    setDictationError(null);
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    setIsDictating(true);

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        const start = Math.max(0, playheadSec);
        const end = Math.min(Math.max(start + 2.6, 2.6), Math.max(3, totalDurationSec || 5));
        onAddCaption({
          id: crypto.randomUUID(),
          startSec: start,
          endSec: end,
          text: transcript
        });
      }
    };
    rec.onerror = () => {
      setDictationError('Microphone permission denied or no speech detected.');
      setIsDictating(false);
    };
    rec.onend = () => setIsDictating(false);
    rec.start();
  };

  const handleDownloadSrt = () => {
    const srt = buildSrtContent(captions);
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clipcraft_captions.srt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Animated Text Overlays */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Type size={17} style={{ color: 'var(--coral)' }} />
          <h3 style={{ fontSize: 16 }}>Animated Text Overlays</h3>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. WAIT FOR THE END..."
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddText()}
          />
          <button type="button" className="btn btn-primary" onClick={handleAddText}>
            <Plus size={16} />
            Add
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Text Animation</div>
          <div className="scroll-row">
            {TEXT_ANIMS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`chip indigo ${animation === a.id ? 'active' : ''}`}
                onClick={() => setAnimation(a.id)}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['pill', 'outline', 'neon', 'minimal'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`chip ${style === s ? 'active' : ''}`}
                onClick={() => setStyle(s)}
              >
                {s}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { label: 'Top', y: 0.16 },
              { label: 'Center', y: 0.5 },
              { label: 'Bottom', y: 0.78 }
            ].map((pos) => (
              <button
                key={pos.label}
                type="button"
                className={`chip indigo ${Math.abs(posY - pos.y) < 0.05 ? 'active' : ''}`}
                onClick={() => setPosY(pos.y)}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Text Color:</span>
          {['#ffffff', '#ffdd57', '#2ad4e8', '#18d69b', '#ff5e3a'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-label={`Color ${c}`}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                background: c,
                border: color === c ? '2px solid #fff' : '1px solid var(--border)',
                cursor: 'pointer'
              }}
            />
          ))}
        </div>

        {overlays.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
            {overlays.map((ov) => (
              <div
                key={ov.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: 'var(--surface-2)'
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{ov.text}</div>
                  <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {formatTime(ov.startSec, true)} – {formatTime(ov.endSec, true)} · {ov.style} · {ov.animation}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onRemoveOverlay(ov.id)}
                  style={{ padding: '6px 8px', minHeight: 34 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Stickers Library */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Smile size={17} style={{ color: 'var(--amber)' }} />
            <h3 style={{ fontSize: 16 }}>Stickers Pack</h3>
          </div>
          <button
            type="button"
            className={`chip ${bounceSticker ? 'active' : ''}`}
            onClick={() => setBounceSticker((b) => !b)}
          >
            {bounceSticker ? 'Bounce On' : 'Static'}
          </button>
        </div>

        <div className="scroll-row">
          {STICKER_PACK.map((st) => (
            <button
              key={st.label}
              type="button"
              className="btn btn-ghost"
              onClick={() => handleQuickSticker(st.emoji, st.label)}
              style={{ minHeight: 42, padding: '6px 12px' }}
            >
              <span style={{ fontSize: 18 }}>{st.emoji}</span>
              <span style={{ fontSize: 12 }}>{st.label}</span>
            </button>
          ))}
        </div>

        {stickers.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {stickers.map((st) => (
              <div
                key={st.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: 10,
                  background: 'var(--surface-2)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>{st.emoji}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{st.label}</div>
                    <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {formatTime(st.startSec, true)} – {formatTime(st.endSec, true)} {st.bounce ? '· Bounce' : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onRemoveSticker(st.id)}
                  style={{ padding: '6px 8px', minHeight: 34 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Captions */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Captions size={17} style={{ color: 'var(--indigo)' }} />
            <h3 style={{ fontSize: 16 }}>AI Subtitles &amp; Synced Captions</h3>
          </div>
          <button
            type="button"
            className={`chip ${burnCaptions ? 'active' : ''}`}
            onClick={onToggleBurnCaptions}
          >
            {burnCaptions ? 'Burn-In On' : 'Burn-In Off'}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={isGeneratingCaptions || totalDurationSec <= 0}
            onClick={onGenerateAiCaptions}
            style={{ flex: 1 }}
          >
            <Sparkles size={15} />
            {isGeneratingCaptions ? 'Syncing...' : 'Auto Sync Captions'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={isDictating || totalDurationSec <= 0}
            onClick={handleVoiceDictation}
          >
            <Mic size={15} />
            {isDictating ? 'Listening...' : 'Voice Dictate'}
          </button>
          {captions.length > 0 && (
            <button type="button" className="btn btn-ghost" onClick={handleDownloadSrt}>
              <Download size={15} />
              .SRT
            </button>
          )}
        </div>

        {dictationError && (
          <div style={{ fontSize: 12, color: 'var(--amber)' }}>{dictationError}</div>
        )}

        {captions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {captions.map((cap) => (
              <div
                key={cap.id}
                style={{
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  background: 'var(--surface-2)',
                  padding: 8,
                  borderRadius: 10
                }}
              >
                <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {formatTime(cap.startSec, true)}
                </span>
                <input
                  type="text"
                  className="input-field"
                  value={cap.text}
                  onChange={(e) => onUpdateCaption(cap.id, { text: e.target.value })}
                  style={{ minHeight: 36, padding: '6px 10px' }}
                />
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onRemoveCaption(cap.id)}
                  style={{ padding: '6px 8px', minHeight: 34 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
