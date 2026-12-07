import React, { useState } from 'react';
import { Captions, Download, Mic, Plus, Sparkles, Trash2, Type } from 'lucide-react';
import { CaptionSegment, TextOverlay } from '../types/editor';
import { buildSrtContent, formatTime } from '../utils/formatters';

interface TextAndCaptionsPanelProps {
  totalDurationSec: number;
  playheadSec: number;
  overlays: TextOverlay[];
  captions: CaptionSegment[];
  burnCaptions: boolean;
  isGeneratingCaptions: boolean;
  onAddOverlay: (overlay: TextOverlay) => void;
  onRemoveOverlay: (id: string) => void;
  onGenerateAiCaptions: () => void;
  onUpdateCaption: (id: string, patch: Partial<CaptionSegment>) => void;
  onAddCaption: (caption: CaptionSegment) => void;
  onRemoveCaption: (id: string) => void;
  onToggleBurnCaptions: () => void;
}

export const TextAndCaptionsPanel: React.FC<TextAndCaptionsPanelProps> = ({
  totalDurationSec,
  playheadSec,
  overlays,
  captions,
  burnCaptions,
  isGeneratingCaptions,
  onAddOverlay,
  onRemoveOverlay,
  onGenerateAiCaptions,
  onUpdateCaption,
  onAddCaption,
  onRemoveCaption,
  onToggleBurnCaptions
}) => {
  const [textValue, setTextValue] = useState('');
  const [style, setStyle] = useState<TextOverlay['style']>('pill');
  const [posY, setPosY] = useState<number>(0.22);
  const [color, setColor] = useState('#ffffff');
  const [isDictating, setIsDictating] = useState(false);
  const [dictationError, setDictationError] = useState<string | null>(null);

  const handleAddText = () => {
    if (!textValue.trim()) return;
    const start = Math.max(0, playheadSec);
    const end = Math.min(Math.max(start + 2.5, 2.5), Math.max(3, totalDurationSec || 5));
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
      style
    });
    setTextValue('');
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
      {/* Add Text Overlay */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Type size={17} style={{ color: 'var(--coral)' }} />
          <h3 style={{ fontSize: 16 }}>Add Text Overlay</h3>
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
          {['#ffffff', '#ffdd57', '#2ad4e8', '#ff5e3a'].map((c) => (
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
                    {formatTime(ov.startSec, true)} – {formatTime(ov.endSec, true)} · {ov.style}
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

      {/* AI Captions */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Captions size={17} style={{ color: 'var(--indigo)' }} />
            <h3 style={{ fontSize: 16 }}>AI Captions &amp; Subtitles</h3>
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
            {isGeneratingCaptions ? 'Generating...' : 'Generate AI Captions'}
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
