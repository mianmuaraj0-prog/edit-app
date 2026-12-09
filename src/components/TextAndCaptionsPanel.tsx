import React, { useRef, useState } from 'react';
import {
  Captions,
  Download,
  Film,
  ImagePlus,
  Mic,
  Plus,
  Smile,
  Sparkles,
  Trash2,
  Type,
  Zap
} from 'lucide-react';
import {
  CaptionSegment,
  FONT_FAMILIES,
  FontFamilyKey,
  ImageOverlay,
  MotionGraphicItem,
  MotionGraphicType,
  StickerOverlay,
  TextAnimationType,
  TextOverlay,
  VideoOverlayClip
} from '../types/editor';
import { buildSrtContent, formatTime } from '../utils/formatters';

interface TextAndCaptionsPanelProps {
  totalDurationSec: number;
  playheadSec: number;
  overlays: TextOverlay[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  motionGraphics: MotionGraphicItem[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  burnCaptions: boolean;
  isGeneratingCaptions: boolean;
  onAddOverlay: (overlay: TextOverlay) => void;
  onRemoveOverlay: (id: string) => void;
  onAddVideoOverlay: (ov: VideoOverlayClip) => void;
  onUpdateVideoOverlay: (id: string, patch: Partial<VideoOverlayClip>) => void;
  onRemoveVideoOverlay: (id: string) => void;
  onAddImageOverlay: (img: ImageOverlay) => void;
  onUpdateImageOverlay: (id: string, patch: Partial<ImageOverlay>) => void;
  onRemoveImageOverlay: (id: string) => void;
  onAddMotionGraphic: (mg: MotionGraphicItem) => void;
  onRemoveMotionGraphic: (id: string) => void;
  onAddSticker: (sticker: StickerOverlay) => void;
  onRemoveSticker: (id: string) => void;
  onGenerateAiCaptions: () => void;
  onUpdateCaption: (id: string, patch: Partial<CaptionSegment>) => void;
  onAddCaption: (caption: CaptionSegment) => void;
  onRemoveCaption: (id: string) => void;
  onToggleBurnCaptions: () => void;
}

const STICKER_PACK: Array<{ emoji: string; label: string }> = [
  { emoji: '🌙', label: 'Crescent' },
  { emoji: '🕌', label: 'Mosque' },
  { emoji: '🤲', label: 'Dua' },
  { emoji: '📿', label: 'Tasbih' },
  { emoji: '📰', label: 'News' },
  { emoji: '🚨', label: 'Breaking' },
  { emoji: '🎙️', label: 'Podcast' },
  { emoji: '🔥', label: 'Viral' },
  { emoji: '✨', label: 'Sparkle' }
];

const TEXT_ANIMS: Array<{ id: TextAnimationType; label: string }> = [
  { id: 'pop', label: 'Pop' },
  { id: 'slideUp', label: 'Slide Up' },
  { id: 'fadeGlow', label: 'Fade Glow' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'none', label: 'Static' }
];

const MOTION_PRESETS: Array<{ type: MotionGraphicType; label: string; color: string }> = [
  { type: 'live_pulse', label: 'LIVE Pulse Badge', color: '#ef4444' },
  { type: 'audio_spectrum', label: 'Audio Spectrum Bars', color: '#2ad4e8' },
  { type: 'islamic_glow', label: 'Islamic Crescent Glow', color: '#d4af37' },
  { type: 'subscribe_cta', label: 'Subscribe CTA Pill', color: '#ff3b30' },
  { type: 'breaking_alert', label: 'Breaking Flash Bar', color: '#facc15' }
];

export const TextAndCaptionsPanel: React.FC<TextAndCaptionsPanelProps> = ({
  totalDurationSec,
  playheadSec,
  overlays,
  videoOverlays,
  imageOverlays,
  motionGraphics,
  stickers,
  captions,
  burnCaptions,
  isGeneratingCaptions,
  onAddOverlay,
  onRemoveOverlay,
  onAddVideoOverlay,
  onUpdateVideoOverlay,
  onRemoveVideoOverlay,
  onAddImageOverlay,
  onUpdateImageOverlay,
  onRemoveImageOverlay,
  onAddMotionGraphic,
  onRemoveMotionGraphic,
  onAddSticker,
  onRemoveSticker,
  onGenerateAiCaptions,
  onUpdateCaption,
  onAddCaption,
  onRemoveCaption,
  onToggleBurnCaptions
}) => {
  const pngInputRef = useRef<HTMLInputElement | null>(null);
  const videoOverlayInputRef = useRef<HTMLInputElement | null>(null);

  const [textValue, setTextValue] = useState('');
  const [fontFamily, setFontFamily] = useState<FontFamilyKey>('urdu');
  const [style, setStyle] = useState<TextOverlay['style']>('pill');
  const [animation, setAnimation] = useState<TextAnimationType>('pop');
  const [posY, setPosY] = useState<number>(0.26);
  const [color, setColor] = useState('#ffffff');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [shadowBlur, setShadowBlur] = useState(8);
  const [bounceSticker, setBounceSticker] = useState(true);
  const [isDictating, setIsDictating] = useState(false);
  const [dictationError, setDictationError] = useState<string | null>(null);

  const handleAddText = () => {
    if (!textValue.trim()) return;
    const start = Math.max(0, playheadSec);
    const end = Math.min(Math.max(start + 2.8, 2.8), Math.max(3.5, totalDurationSec || 5));
    onAddOverlay({
      id: crypto.randomUUID(),
      text: textValue.trim(),
      startSec: start,
      endSec: end,
      x: 0.5,
      y: posY,
      fontSize: 34,
      fontFamily,
      color,
      bgColor: 'rgba(12, 59, 46, 0.92)',
      strokeColor: '#000000',
      strokeWidth,
      shadowBlur,
      shadowColor: 'rgba(0,0,0,0.85)',
      style,
      animation
    });
    setTextValue('');
  };

  const handleUploadPngOverlay = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onAddImageOverlay({
      id: crypto.randomUUID(),
      name: file.name,
      url,
      startSec: 0,
      endSec: Math.max(5, totalDurationSec || 10),
      x: 0.5,
      y: 0.45,
      scale: 0.34,
      opacity: 1
    });
  };

  const handleUploadVideoOverlay = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.src = url;
    probe.onloadedmetadata = () => {
      const dur = Math.max(1, Number.isFinite(probe.duration) ? probe.duration : 5);
      const start = Math.max(0, playheadSec);
      const end = Math.min(Math.max(start + dur, 3), Math.max(5, totalDurationSec || dur));
      onAddVideoOverlay({
        id: crypto.randomUUID(),
        name: file.name,
        url,
        durationSec: dur,
        startSec: start,
        endSec: end,
        x: 0.72,
        y: 0.36,
        scale: 0.38,
        opacity: 1,
        muted: true,
        chromaKey: {
          enabled: false,
          keyColor: 'green',
          customHex: '#00b140',
          similarity: 0.34,
          smoothness: 0.08
        }
      });
    };
  };

  const handleAddMotionPreset = (type: MotionGraphicType, label: string, accentColor: string) => {
    const start = Math.max(0, playheadSec);
    const end = Math.min(Math.max(start + 3.5, 3.5), Math.max(5, totalDurationSec || 8));
    onAddMotionGraphic({
      id: crypto.randomUUID(),
      type,
      label,
      startSec: start,
      endSec: end,
      x: 0.5,
      y: type === 'audio_spectrum' ? 0.72 : type === 'live_pulse' ? 0.25 : 0.65,
      accentColor
    });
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
      y: 0.3,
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
      setDictationError('Live Speech Recognition is not supported in this browser — use Auto Sync Captions or edit manually.');
      return;
    }

    setDictationError(null);
    const rec = new SpeechRec();
    rec.lang = fontFamily === 'urdu' ? 'ur-PK' : fontFamily === 'arabic' ? 'ar-SA' : 'en-US';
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
      <input
        ref={pngInputRef}
        type="file"
        accept="image/png,image/webp,image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleUploadPngOverlay(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={videoOverlayInputRef}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleUploadVideoOverlay(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Drag & Drop Text Overlays */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Type size={17} style={{ color: 'var(--coral)' }} />
          <h3 style={{ fontSize: 16 }}>Text Overlays &amp; Animations (Urdu / Arabic / English)</h3>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            className="input-field"
            placeholder="Type Urdu, Arabic, or English text..."
            value={textValue}
            dir="auto"
            onChange={(e) => setTextValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddText()}
          />
          <button type="button" className="btn btn-primary" onClick={handleAddText}>
            <Plus size={16} />
            Add
          </button>
        </div>

        <div className="scroll-row">
          {(Object.keys(FONT_FAMILIES) as FontFamilyKey[]).map((fk) => (
            <button
              key={fk}
              type="button"
              className={`chip indigo ${fontFamily === fk ? 'active' : ''}`}
              onClick={() => setFontFamily(fk)}
            >
              {FONT_FAMILIES[fk].label}
            </button>
          ))}
        </div>

        <div className="scroll-row">
          {TEXT_ANIMS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`chip ${animation === a.id ? 'active' : ''}`}
              onClick={() => setAnimation(a.id)}
            >
              {a.label}
            </button>
          ))}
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
              { label: 'Top', y: 0.2 },
              { label: 'Center', y: 0.5 },
              { label: 'Bottom', y: 0.76 }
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

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
              <span style={{ color: 'var(--text-muted)' }}>Stroke Width</span>
              <span className="font-mono">{strokeWidth}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(parseInt(e.target.value, 10))}
            />
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
              <span style={{ color: 'var(--text-muted)' }}>Shadow Glow</span>
              <span className="font-mono">{shadowBlur}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              step={2}
              value={shadowBlur}
              onChange={(e) => setShadowBlur(parseInt(e.target.value, 10))}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Color:</span>
          {['#ffffff', '#fde68a', '#facc15', '#18d69b', '#2ad4e8', '#ff5e3a'].map((c) => (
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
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
                  <div style={{ fontSize: 13, fontWeight: 600 }} dir="auto">
                    {ov.text}
                  </div>
                  <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {formatTime(ov.startSec, true)}–{formatTime(ov.endSec, true)} · {FONT_FAMILIES[ov.fontFamily].label}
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

      {/* Video Overlays (PiP & Green Screen) */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Film size={17} style={{ color: 'var(--safe)' }} />
            <h3 style={{ fontSize: 16 }}>Video Overlays (PiP &amp; Green Screen)</h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => videoOverlayInputRef.current?.click()}
            style={{ minHeight: 36, padding: '6px 12px' }}
          >
            <Plus size={15} /> Add Video Layer
          </button>
        </div>

        {videoOverlays.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            Add B-roll or green-screen subscribe/effect videos on Track V2, drag anywhere, and enable Chroma Key.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {videoOverlays.map((vOv) => (
              <div
                key={vOv.id}
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 12,
                  padding: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{vOv.name}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`chip ${vOv.chromaKey.enabled ? 'active' : ''}`}
                      onClick={() =>
                        onUpdateVideoOverlay(vOv.id, {
                          chromaKey: { ...vOv.chromaKey, enabled: !vOv.chromaKey.enabled }
                        })
                      }
                    >
                      {vOv.chromaKey.enabled ? 'Green Screen On' : 'Chroma Off'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onRemoveVideoOverlay(vOv.id)}
                      style={{ padding: '6px 8px', minHeight: 32 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Scale ({Math.round(vOv.scale * 100)}%)
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={0.95}
                      step={0.02}
                      value={vOv.scale}
                      onChange={(e) => onUpdateVideoOverlay(vOv.id, { scale: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Start ({formatTime(vOv.startSec, true)})
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0.5, (totalDurationSec || 10) - 0.5)}
                      step={0.1}
                      value={vOv.startSec}
                      onChange={(e) => {
                        const s = parseFloat(e.target.value);
                        onUpdateVideoOverlay(vOv.id, {
                          startSec: s,
                          endSec: Math.max(s + 1, vOv.endSec)
                        });
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Motion Graphics Library */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Zap size={17} style={{ color: 'var(--indigo)' }} />
          <h3 style={{ fontSize: 16 }}>Motion Graphics Library</h3>
        </div>
        <div className="scroll-row">
          {MOTION_PRESETS.map((mp) => (
            <button
              key={mp.type}
              type="button"
              className="btn btn-ghost"
              onClick={() => handleAddMotionPreset(mp.type, mp.label, mp.color)}
              style={{ minHeight: 38, padding: '6px 12px', fontSize: 12 }}
            >
              <Plus size={14} style={{ color: mp.color }} />
              {mp.label}
            </button>
          ))}
        </div>

        {motionGraphics.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {motionGraphics.map((mg) => (
              <div
                key={mg.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 10px',
                  borderRadius: 10,
                  background: 'var(--surface-2)'
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{mg.label}</div>
                  <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {formatTime(mg.startSec, true)} – {formatTime(mg.endSec, true)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onRemoveMotionGraphic(mg.id)}
                  style={{ padding: '6px 8px', minHeight: 32 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PNG & Topic Visual Overlays */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ImagePlus size={17} style={{ color: 'var(--cyan)' }} />
            <h3 style={{ fontSize: 16 }}>PNG &amp; Topic Visual Overlays ({imageOverlays.length})</h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => pngInputRef.current?.click()}
            style={{ minHeight: 36, padding: '6px 12px' }}
          >
            <Plus size={15} />
            Upload PNG
          </button>
        </div>

        {imageOverlays.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            Upload PNG graphics or let AI auto-place topic visuals onto Track V2.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {imageOverlays.map((img) => (
              <div
                key={img.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  background: 'var(--surface-2)',
                  padding: 10,
                  borderRadius: 12
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img
                      src={img.url}
                      alt={img.name}
                      style={{ width: 32, height: 32, objectFit: 'contain', borderRadius: 6, background: '#000' }}
                    />
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{img.name}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onRemoveImageOverlay(img.id)}
                    style={{ padding: '6px 8px', minHeight: 34 }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Size ({Math.round(img.scale * 100)}%)</div>
                    <input
                      type="range"
                      min={0.1}
                      max={0.85}
                      step={0.02}
                      value={img.scale}
                      onChange={(e) => onUpdateImageOverlay(img.id, { scale: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Opacity ({Math.round(img.opacity * 100)}%)</div>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={img.opacity}
                      onChange={(e) => onUpdateImageOverlay(img.id, { opacity: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>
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
            <h3 style={{ fontSize: 16 }}>Stickers</h3>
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
              style={{ minHeight: 40, padding: '6px 12px' }}
            >
              <span style={{ fontSize: 17 }}>{st.emoji}</span>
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
                  <span style={{ fontSize: 17 }}>{st.emoji}</span>
                  <div className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {st.label} ({formatTime(st.startSec, true)} – {formatTime(st.endSec, true)})
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onRemoveSticker(st.id)}
                  style={{ padding: '6px 8px', minHeight: 32 }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Subtitles & Urdu Captions */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Captions size={17} style={{ color: 'var(--indigo)' }} />
            <h3 style={{ fontSize: 16 }}>AI Subtitles &amp; Urdu Captions</h3>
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
                  flexDirection: 'column',
                  gap: 6,
                  background: 'var(--surface-2)',
                  padding: 8,
                  borderRadius: 10
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {formatTime(cap.startSec, true)} – {formatTime(cap.endSec, true)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onRemoveCaption(cap.id)}
                    style={{ padding: '4px 8px', minHeight: 28 }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <input
                  type="text"
                  className="input-field"
                  placeholder="English / Primary caption..."
                  value={cap.text}
                  dir="auto"
                  onChange={(e) => onUpdateCaption(cap.id, { text: e.target.value })}
                  style={{ minHeight: 34, padding: '5px 10px' }}
                />
                <input
                  type="text"
                  className="input-field"
                  placeholder="Urdu / Arabic caption line (shown when set)..."
                  value={cap.urduText || ''}
                  dir="rtl"
                  onChange={(e) =>
                    onUpdateCaption(cap.id, { urduText: e.target.value || undefined })
                  }
                  style={{ minHeight: 34, padding: '5px 10px' }}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
