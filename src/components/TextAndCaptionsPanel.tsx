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
  Upload,
  Zap
} from 'lucide-react';
import {
  CaptionAnimationStyle,
  CaptionPresetStyle,
  CaptionSegment,
  CaptionStyleConfig,
  CustomFontAsset,
  FONT_FAMILIES,
  FontFamilyKey,
  HeadlineLanguage,
  ImageOverlay,
  MotionGraphicItem,
  MotionGraphicType,
  StickerOverlay,
  TextAnimationType,
  TextOverlay,
  VideoOverlayClip
} from '../types/editor';
import { buildSrtContent, formatTime } from '../utils/formatters';
import { StepperControl } from './StepperControl';

interface TextAndCaptionsPanelProps {
  section?: 'text' | 'captions' | 'overlays' | 'all';
  headlineLanguage?: HeadlineLanguage;
  onSelectLanguage?: (lang: HeadlineLanguage) => void;
  totalDurationSec: number;
  playheadSec: number;
  overlays: TextOverlay[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  motionGraphics: MotionGraphicItem[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  captionStyle: CaptionStyleConfig;
  customFonts: CustomFontAsset[];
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
  onUpdateCaptionStyle: (patch: Partial<CaptionStyleConfig>) => void;
  onImportCustomFont: (file: File) => void;
  onRemoveCustomFont: (id: string) => void;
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

const CAPTION_PRESETS: Array<{ id: CaptionPresetStyle; label: string }> = [
  { id: 'capcut_box', label: 'CapCut' },
  { id: 'tiktok_pop', label: 'TikTok' },
  { id: 'news_ticker', label: 'News' },
  { id: 'islamic_gold', label: 'Islamic' },
  { id: 'podcast_glow', label: 'Podcast' }
];

const CAPTION_ANIMS: Array<{ id: CaptionAnimationStyle; label: string }> = [
  { id: 'pop', label: 'Pop' },
  { id: 'slideUp', label: 'Slide Up' },
  { id: 'karaoke', label: 'Karaoke Highlight' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'none', label: 'Static' }
];

const CAPTION_LANGUAGES: Array<{ id: HeadlineLanguage; label: string }> = [
  { id: 'urdu', label: 'Urdu' },
  { id: 'english', label: 'English' },
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'arabic', label: 'Arabic' },
  { id: 'hindi', label: 'Hindi' },
  { id: 'bilingual', label: 'Urdu + English' }
];

const MOTION_PRESETS: Array<{ type: MotionGraphicType; label: string; color: string }> = [
  { type: 'live_pulse', label: 'LIVE Pulse', color: '#ef4444' },
  { type: 'audio_spectrum', label: 'Spectrum Bars', color: '#2ad4e8' },
  { type: 'islamic_glow', label: 'Crescent Glow', color: '#d4af37' },
  { type: 'subscribe_cta', label: 'Subscribe CTA', color: '#ff3b30' },
  { type: 'breaking_alert', label: 'Breaking Flash', color: '#facc15' }
];

export const TextAndCaptionsPanel: React.FC<TextAndCaptionsPanelProps> = ({
  section = 'all',
  headlineLanguage = 'bilingual',
  onSelectLanguage,
  totalDurationSec,
  playheadSec,
  overlays,
  videoOverlays,
  imageOverlays,
  motionGraphics,
  stickers,
  captions,
  captionStyle,
  customFonts,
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
  onUpdateCaptionStyle,
  onImportCustomFont,
  onRemoveCustomFont,
  onAddCaption,
  onRemoveCaption,
  onToggleBurnCaptions
}) => {
  const pngInputRef = useRef<HTMLInputElement | null>(null);
  const videoOverlayInputRef = useRef<HTMLInputElement | null>(null);
  const fontInputRef = useRef<HTMLInputElement | null>(null);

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

  const showText = section === 'all' || section === 'text';
  const showOverlays = section === 'all' || section === 'overlays';
  const showCaptions = section === 'all' || section === 'captions';

  return (
    <div className="tray-grid">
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
      <input
        ref={fontInputRef}
        type="file"
        accept=".ttf,.otf,.woff,.woff2"
        style={{ display: 'none' }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportCustomFont(f);
          e.target.value = '';
        }}
      />

      {/* Text Overlays */}
      {showText && (
        <>
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Type size={16} style={{ color: 'var(--coral)' }} />
                <h3 style={{ fontSize: 15 }}>Add Text (Urdu / Arabic / English)</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => fontInputRef.current?.click()}
                style={{ minHeight: 32, padding: '4px 9px', fontSize: 11 }}
              >
                <Upload size={12} /> Import Font (.ttf)
              </button>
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
                <Plus size={15} /> Add
              </button>
            </div>

            <div className="wrap-row">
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
              {customFonts.map((cf) => (
                <div key={cf.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <button
                    type="button"
                    className={`chip ${fontFamily === cf.id ? 'active' : ''}`}
                    onClick={() => setFontFamily(cf.id)}
                  >
                    {cf.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomFont(cf.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--crimson)', cursor: 'pointer', fontSize: 13 }}
                    title="Remove font"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="wrap-row">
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
          </div>

          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
              <div className="wrap-row">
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
              <div className="wrap-row">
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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <StepperControl
                label="Stroke"
                value={strokeWidth}
                min={0}
                max={10}
                step={1}
                formatValue={(v) => `${v}px`}
                onChange={setStrokeWidth}
              />
              <StepperControl
                label="Shadow Glow"
                value={shadowBlur}
                min={0}
                max={24}
                step={2}
                formatValue={(v) => `${v}px`}
                onChange={setShadowBlur}
              />
            </div>

            <div className="wrap-row">
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Color:</span>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {overlays.map((ov) => (
                  <div
                    key={ov.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 9px',
                      borderRadius: 9,
                      background: 'var(--surface-2)'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600 }} dir="auto">
                        {ov.text}
                      </div>
                      <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {formatTime(ov.startSec, true)}–{formatTime(ov.endSec, true)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onRemoveOverlay(ov.id)}
                      style={{ padding: '4px 7px', minHeight: 30 }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Overlays, Video PiP, Motion Graphics & Stickers */}
      {showOverlays && (
        <>
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Film size={16} style={{ color: 'var(--safe)' }} />
                <h3 style={{ fontSize: 15 }}>Video Overlays (PiP + Green Screen)</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => videoOverlayInputRef.current?.click()}
                style={{ minHeight: 34, padding: '5px 10px' }}
              >
                <Plus size={14} /> Add Video
              </button>
            </div>

            {videoOverlays.length === 0 ? (
              <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                Upload green-screen or PiP clips to layer above your main video.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {videoOverlays.map((vOv) => (
                  <div
                    key={vOv.id}
                    style={{
                      background: 'var(--surface-2)',
                      borderRadius: 10,
                      padding: 8,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>{vOv.name}</span>
                      <div style={{ display: 'flex', gap: 5 }}>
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
                          style={{ padding: '4px 7px', minHeight: 30 }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <StepperControl
                        label="Scale"
                        value={vOv.scale}
                        min={0.15}
                        max={0.95}
                        step={0.05}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        onChange={(v) => onUpdateVideoOverlay(vOv.id, { scale: v })}
                      />
                      <StepperControl
                        label="Start"
                        value={vOv.startSec}
                        min={0}
                        max={Math.max(0.5, (totalDurationSec || 10) - 0.5)}
                        step={0.5}
                        formatValue={(v) => formatTime(v, true)}
                        onChange={(s) =>
                          onUpdateVideoOverlay(vOv.id, {
                            startSec: s,
                            endSec: Math.max(s + 1, vOv.endSec)
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <ImagePlus size={16} style={{ color: 'var(--cyan)' }} />
                <h3 style={{ fontSize: 15 }}>PNG &amp; Topic Visuals ({imageOverlays.length})</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => pngInputRef.current?.click()}
                style={{ minHeight: 34, padding: '5px 10px' }}
              >
                <Plus size={14} /> Upload PNG
              </button>
            </div>

            {imageOverlays.map((img) => (
              <div
                key={img.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  background: 'var(--surface-2)',
                  padding: 8,
                  borderRadius: 10
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <img
                      src={img.url}
                      alt={img.name}
                      style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 6, background: '#000' }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 600 }}>{img.name}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onRemoveImageOverlay(img.id)}
                    style={{ padding: '4px 7px', minHeight: 30 }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <StepperControl
                    label="Size"
                    value={img.scale}
                    min={0.1}
                    max={0.85}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateImageOverlay(img.id, { scale: v })}
                  />
                  <StepperControl
                    label="Opacity"
                    value={img.opacity}
                    min={0.2}
                    max={1}
                    step={0.1}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => onUpdateImageOverlay(img.id, { opacity: v })}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Zap size={16} style={{ color: 'var(--indigo)' }} />
              <h3 style={{ fontSize: 15 }}>Motion Graphics &amp; Stickers</h3>
            </div>
            <div className="wrap-row">
              {MOTION_PRESETS.map((mp) => (
                <button
                  key={mp.type}
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => handleAddMotionPreset(mp.type, mp.label, mp.color)}
                  style={{ minHeight: 34, padding: '4px 10px', fontSize: 11 }}
                >
                  <Plus size={13} style={{ color: mp.color }} /> {mp.label}
                </button>
              ))}
            </div>

            {motionGraphics.length > 0 && (
              <div className="wrap-row">
                {motionGraphics.map((mg) => (
                  <span key={mg.id} className="badge" style={{ gap: 5 }}>
                    {mg.label}
                    <button
                      type="button"
                      onClick={() => onRemoveMotionGraphic(mg.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--crimson)', cursor: 'pointer', padding: 0 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Smile size={15} style={{ color: 'var(--amber)' }} />
                <span style={{ fontSize: 13, fontWeight: 700 }}>Stickers</span>
              </div>
              <button
                type="button"
                className={`chip ${bounceSticker ? 'active' : ''}`}
                onClick={() => setBounceSticker((b) => !b)}
              >
                {bounceSticker ? 'Bounce On' : 'Static'}
              </button>
            </div>
            <div className="wrap-row">
              {STICKER_PACK.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => handleQuickSticker(st.emoji, st.label)}
                  style={{ minHeight: 34, padding: '4px 9px', fontSize: 11 }}
                >
                  <span>{st.emoji}</span> {st.label}
                </button>
              ))}
            </div>
            {stickers.length > 0 && (
              <div className="wrap-row">
                {stickers.map((st) => (
                  <span key={st.id} className="badge" style={{ gap: 5 }}>
                    {st.emoji} {st.label}
                    <button
                      type="button"
                      onClick={() => onRemoveSticker(st.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--crimson)', cursor: 'pointer', padding: 0 }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Captions Section */}
      {showCaptions && (
        <>
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Captions size={16} style={{ color: 'var(--indigo)' }} />
                <h3 style={{ fontSize: 15 }}>Caption Style, Animation &amp; Language</h3>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => fontInputRef.current?.click()}
                style={{ minHeight: 32, padding: '4px 9px', fontSize: 11 }}
              >
                <Upload size={12} /> Import Font (.ttf)
              </button>
            </div>

            {onSelectLanguage && (
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>Language</div>
                <div className="wrap-row">
                  {CAPTION_LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      className={`chip indigo ${headlineLanguage === lang.id ? 'active' : ''}`}
                      onClick={() => onSelectLanguage(lang.id)}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>Style Preset</div>
              <div className="wrap-row">
                {CAPTION_PRESETS.map((cp) => (
                  <button
                    key={cp.id}
                    type="button"
                    className={`chip ${captionStyle.preset === cp.id ? 'active' : ''}`}
                    onClick={() => onUpdateCaptionStyle({ preset: cp.id })}
                  >
                    {cp.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>Animation</div>
              <div className="wrap-row">
                {CAPTION_ANIMS.map((an) => (
                  <button
                    key={an.id}
                    type="button"
                    className={`chip indigo ${captionStyle.animation === an.id ? 'active' : ''}`}
                    onClick={() => onUpdateCaptionStyle({ animation: an.id })}
                  >
                    {an.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="wrap-row">
              {(Object.keys(FONT_FAMILIES) as FontFamilyKey[]).map((fk) => (
                <button
                  key={fk}
                  type="button"
                  className={`chip indigo ${captionStyle.fontFamily === fk ? 'active' : ''}`}
                  onClick={() => onUpdateCaptionStyle({ fontFamily: fk })}
                >
                  {FONT_FAMILIES[fk].label}
                </button>
              ))}
              {customFonts.map((cf) => (
                <button
                  key={cf.id}
                  type="button"
                  className={`chip ${captionStyle.fontFamily === cf.id ? 'active' : ''}`}
                  onClick={() => onUpdateCaptionStyle({ fontFamily: cf.id })}
                >
                  {cf.name}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <StepperControl
                label="Size"
                value={captionStyle.fontSize}
                min={18}
                max={42}
                step={2}
                formatValue={(v) => `${v}px`}
                onChange={(v) => onUpdateCaptionStyle({ fontSize: v })}
              />
              <StepperControl
                label="Vertical Pos"
                value={captionStyle.positionY}
                min={0.25}
                max={0.88}
                step={0.05}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) => onUpdateCaptionStyle({ positionY: v })}
              />
              <StepperControl
                label="Stroke"
                value={captionStyle.strokeWidth}
                min={0}
                max={8}
                step={1}
                formatValue={(v) => `${v}px`}
                onChange={(v) => onUpdateCaptionStyle({ strokeWidth: v })}
              />
              <StepperControl
                label="Shadow"
                value={captionStyle.shadowBlur}
                min={0}
                max={20}
                step={2}
                formatValue={(v) => `${v}px`}
                onChange={(v) => onUpdateCaptionStyle({ shadowBlur: v })}
              />
            </div>
          </div>

          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <h3 style={{ fontSize: 15 }}>Urdu · English · Punjabi · Arabic · Hindi Subtitles</h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={isGeneratingCaptions || totalDurationSec <= 0}
                  onClick={onGenerateAiCaptions}
                  style={{ minHeight: 34, padding: '5px 11px' }}
                >
                  <Sparkles size={14} />
                  {isGeneratingCaptions ? 'Syncing...' : 'Auto Captions'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={isDictating || totalDurationSec <= 0}
                  onClick={handleVoiceDictation}
                  style={{ minHeight: 34, padding: '5px 10px' }}
                >
                  <Mic size={14} />
                  {isDictating ? 'Listening...' : 'Voice'}
                </button>
                {captions.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={handleDownloadSrt}
                    style={{ minHeight: 34, padding: '5px 10px' }}
                  >
                    <Download size={14} /> .SRT
                  </button>
                )}
                <button
                  type="button"
                  className={`chip ${burnCaptions ? 'active' : ''}`}
                  onClick={onToggleBurnCaptions}
                >
                  {burnCaptions ? 'Burn-In On' : 'Off'}
                </button>
              </div>
            </div>

            {dictationError && (
              <div style={{ fontSize: 12, color: 'var(--amber)' }}>{dictationError}</div>
            )}

            {captions.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 165, overflowY: 'auto' }}>
                {captions.map((cap) => (
                  <div
                    key={cap.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                      background: 'var(--surface-2)',
                      padding: 8,
                      borderRadius: 10
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="font-mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {formatTime(cap.startSec, true)} – {formatTime(cap.endSec, true)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => onRemoveCaption(cap.id)}
                        style={{ padding: '3px 7px', minHeight: 26 }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="input-field"
                      placeholder="English / Arabic caption..."
                      value={cap.text}
                      dir="auto"
                      onChange={(e) => onUpdateCaption(cap.id, { text: e.target.value })}
                      style={{ minHeight: 32, padding: '4px 9px' }}
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Urdu caption..."
                      value={cap.urduText || ''}
                      dir="rtl"
                      onChange={(e) =>
                        onUpdateCaption(cap.id, { urduText: e.target.value || undefined })
                      }
                      style={{ minHeight: 32, padding: '4px 9px' }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
