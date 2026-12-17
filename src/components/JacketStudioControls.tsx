import React, { useRef } from 'react';
import {
  Bold,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Loader2,
  Palette,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sticker,
  Subtitles,
  Trash2,
  Upload
} from 'lucide-react';
import {
  CaptionSegment,
  CaptionStyleConfig,
  ExportQuality,
  ExportResult,
  FontFamilyKey,
  FrameSystemConfig,
  HeadlineBannerConfig
} from '../types/editor';
import {
  BG_COLOR_SWATCHES,
  CAPTION_LANGUAGES,
  CaptionLanguage,
  JACKET_FONT_OPTIONS,
  JACKET_PRESETS,
  TEXT_COLOR_SWATCHES
} from '../types/jackets';
import { formatBytes, formatTime } from '../utils/formatters';
import { StepperControl } from './StepperControl';

export type StudioToolTab = 'top_jacket' | 'bottom_jacket' | 'captions' | 'export';

interface JacketStudioControlsProps {
  activeTab: StudioToolTab;
  frame: FrameSystemConfig;
  captionLanguage: CaptionLanguage;
  captions: CaptionSegment[];
  captionStyle: CaptionStyleConfig;
  showCaptions: boolean;
  clipCount: number;
  totalDurationSec: number;
  isAiBusy: boolean;
  exportQuality: ExportQuality;
  exportProgress: { active: boolean; percent: number; stage: string };
  exportResult: ExportResult | null;
  onUploadClick: () => void;
  onUpdateBanner: (section: 'top' | 'bottom', patch: Partial<HeadlineBannerConfig>) => void;
  onResetBannerLayout: (section: 'top' | 'bottom') => void;
  onSelectLanguage: (lang: CaptionLanguage) => void;
  onToggleCaptions: () => void;
  onRegenerateCaptions: () => void;
  onUpdateCaptionText: (id: string, nextText: string) => void;
  onUpdateCaptionStyle: (patch: Partial<CaptionStyleConfig>) => void;
  onSelectExportQuality: (q: ExportQuality) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
}

const CAPTION_PRESETS: Array<{ id: CaptionStyleConfig['preset']; label: string }> = [
  { id: 'capcut_box', label: 'Dark Box' },
  { id: 'islamic_gold', label: 'Islamic Gold' },
  { id: 'news_ticker', label: 'Breaking Red' },
  { id: 'tiktok_pop', label: 'TikTok Pop' },
  { id: 'podcast_glow', label: 'Podcast Glow' }
];

interface SingleJacketEditorProps {
  section: 'top' | 'bottom';
  banner: HeadlineBannerConfig;
  onUpdate: (patch: Partial<HeadlineBannerConfig>) => void;
  onResetLayout: () => void;
}

const SingleJacketEditor: React.FC<SingleJacketEditorProps> = ({
  section,
  banner,
  onUpdate,
  onResetLayout
}) => {
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);
  const isTop = section === 'top';
  const heightPercent = Math.round((banner.heightRatio ?? 0.175) * 100);
  const isBold = banner.bold !== false;
  const hasShadow = banner.shadowEnabled !== false;

  const handleImagePick = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'bgImageUrl' | 'overlayImageUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdate({ [field]: url });
    e.target.value = '';
  };

  return (
    <div className="studio-panel-stack">
      <input
        ref={bgFileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleImagePick(e, 'bgImageUrl')}
      />
      <input
        ref={logoFileInputRef}
        type="file"
        accept="image/png,image/webp,image/svg+xml,image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleImagePick(e, 'overlayImageUrl')}
      />

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Header with independent badge & visibility toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div className="panel-title-row" style={{ marginBottom: 0 }}>
            <Palette size={17} style={{ color: isTop ? 'var(--coral)' : 'var(--cyan)' }} />
            <span>{isTop ? 'Top Jacket Editor' : 'Bottom Jacket Editor'}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="badge" title="Changes apply only to this jacket">
              Independent
            </span>
            <button
              type="button"
              className={`chip ${banner.enabled ? 'active' : ''}`}
              onClick={() => onUpdate({ enabled: !banner.enabled })}
            >
              {banner.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
              {banner.enabled ? 'Visible' : 'Hidden'}
            </button>
          </div>
        </div>

        {/* One-Click Color Themes (Applies ONLY to this jacket) */}
        <div>
          <label className="field-label">
            Quick {isTop ? 'Top' : 'Bottom'} Jacket Themes (Only changes {isTop ? 'Top' : 'Bottom'})
          </label>
          <div className="wrap-row">
            {JACKET_PRESETS.map((preset) => {
              const source = isTop ? preset.topBanner : preset.bottomBanner;
              const isMatch =
                banner.bgColor.toLowerCase() === source.bgColor.toLowerCase() &&
                banner.accentColor.toLowerCase() === source.accentColor.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  className={`chip ${isMatch ? 'active' : ''}`}
                  onClick={() =>
                    onUpdate({
                      enabled: true,
                      bgColor: source.bgColor,
                      textColor: source.textColor,
                      accentColor: source.accentColor,
                      strokeColor: source.strokeColor
                    })
                  }
                >
                  <span
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: 99,
                      background: source.bgColor,
                      border: `2px solid ${source.accentColor}`
                    }}
                  />
                  {preset.shortTag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Urdu / English / Arabic Multi-line Text */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <label className="field-label" style={{ marginBottom: 0 }}>
              {isTop ? 'Top' : 'Bottom'} Text (Urdu • English • Arabic)
            </label>
            {banner.text && (
              <button
                type="button"
                className="chip"
                style={{ minHeight: 28, padding: '2px 9px', fontSize: 11 }}
                onClick={() => onUpdate({ text: '' })}
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            className="input-field jacket-textarea"
            dir="auto"
            rows={2}
            value={banner.text}
            placeholder={
              isTop
                ? 'اردو، English یا العربية متن یہاں لکھیں...'
                : 'نیچے کا پیغام اردو، English یا العربية میں لکھیں...'
            }
            onChange={(e) => onUpdate({ text: e.target.value, enabled: true })}
          />
        </div>

        {/* Font Style */}
        <div>
          <label className="field-label">Font</label>
          <div className="wrap-row">
            {JACKET_FONT_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`chip ${banner.fontFamily === f.id ? 'active' : ''}`}
                onClick={() => onUpdate({ fontFamily: f.id as FontFamilyKey })}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bold & Text Shadow Toggles */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className={`btn ${isBold ? 'btn-primary' : 'btn-ghost'}`}
            style={{ minHeight: 44 }}
            onClick={() => onUpdate({ bold: !isBold })}
          >
            <Bold size={15} />
            Bold Text: {isBold ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`btn ${hasShadow ? 'btn-primary' : 'btn-ghost'}`}
            style={{ minHeight: 44 }}
            onClick={() =>
              onUpdate({
                shadowEnabled: !hasShadow,
                shadowBlur: !hasShadow && banner.shadowBlur === 0 ? 8 : banner.shadowBlur
              })
            }
          >
            <Sparkles size={15} />
            Text Shadow: {hasShadow ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Text Color & Background Color */}
        <div className="color-pickers-row">
          <div style={{ flex: 1 }}>
            <label className="field-label">Text Color</label>
            <div className="swatch-row">
              {TEXT_COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`swatch-dot ${banner.textColor.toLowerCase() === hex ? 'active' : ''}`}
                  style={{ background: hex }}
                  onClick={() => onUpdate({ textColor: hex })}
                  aria-label={`Set ${section} text color ${hex}`}
                />
              ))}
              <input
                type="color"
                className="swatch-native"
                value={banner.textColor.startsWith('#') ? banner.textColor : '#ffffff'}
                onChange={(e) => onUpdate({ textColor: e.target.value })}
                aria-label={`Custom ${section} text color`}
              />
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <label className="field-label">Background Color</label>
            <div className="swatch-row">
              {BG_COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`swatch-dot ${banner.bgColor.toLowerCase() === hex ? 'active' : ''}`}
                  style={{ background: hex }}
                  onClick={() => onUpdate({ bgColor: hex })}
                  aria-label={`Set ${section} background color ${hex}`}
                />
              ))}
              <input
                type="color"
                className="swatch-native"
                value={banner.bgColor.startsWith('#') ? banner.bgColor : '#111827'}
                onChange={(e) => onUpdate({ bgColor: e.target.value })}
                aria-label={`Custom ${section} background color`}
              />
            </div>
          </div>
        </div>

        {/* Font Size */}
        <StepperControl
          label="Font Size"
          value={banner.fontSize}
          min={16}
          max={48}
          step={2}
          formatValue={(v) => `${v}px`}
          presets={[
            { label: 'S', value: 22 },
            { label: 'M', value: 28 },
            { label: 'L', value: 34 },
            { label: 'XL', value: 42 }
          ]}
          onChange={(fontSize) => onUpdate({ fontSize })}
        />

        {/* Jacket Height & Drag Position */}
        <StepperControl
          label="Jacket Height (Video Auto-Fits Between)"
          value={heightPercent}
          min={8}
          max={38}
          step={2}
          formatValue={(v) => `${v}%`}
          presets={[
            { label: 'Compact', value: 12 },
            { label: 'Normal', value: 18 },
            { label: 'Tall', value: 25 },
            { label: 'Extra', value: 32 }
          ]}
          onChange={(pct) => onUpdate({ heightRatio: Number((pct / 100).toFixed(3)), enabled: true })}
        />

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <StepperControl
              label="Vertical Position"
              value={Math.round((banner.offsetY ?? 0) * 100)}
              min={isTop ? -6 : -22}
              max={isTop ? 22 : 6}
              step={2}
              formatValue={(v) => `${v > 0 ? '+' : ''}${v}%`}
              onChange={(pct) => onUpdate({ offsetY: Number((pct / 100).toFixed(3)) })}
            />
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 48 }}
            onClick={onResetLayout}
            title="Reset jacket height and position"
          >
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
      </div>

      {/* Upload Background Image + PNG / Logo */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="panel-title-row" style={{ marginBottom: 0 }}>
          <ImagePlus size={16} style={{ color: 'var(--indigo)' }} />
          <span>{isTop ? 'Top Jacket' : 'Bottom Jacket'} Images &amp; Logos</span>
        </div>

        {/* Background Photo */}
        <div className="upload-asset-row">
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: 1, minHeight: 44 }}
            onClick={() => bgFileInputRef.current?.click()}
          >
            <ImagePlus size={15} />
            {banner.bgImageUrl ? 'Change Background Image' : 'Upload Background Image'}
          </button>
          {banner.bgImageUrl && (
            <button
              type="button"
              className="btn btn-danger"
              style={{ minHeight: 44 }}
              onClick={() => onUpdate({ bgImageUrl: null })}
              aria-label="Remove background image"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>

        {/* PNG / Logo Overlay */}
        <div className="upload-asset-row">
          <button
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1, minHeight: 44 }}
            onClick={() => logoFileInputRef.current?.click()}
          >
            <Sticker size={15} />
            {banner.overlayImageUrl ? 'Change PNG / Logo' : 'Add PNG / Logo'}
          </button>
          {banner.overlayImageUrl && (
            <button
              type="button"
              className="btn btn-danger"
              style={{ minHeight: 44 }}
              onClick={() => onUpdate({ overlayImageUrl: null })}
              aria-label="Remove PNG logo"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>

        {banner.overlayImageUrl && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <StepperControl
              label="PNG / Logo Size"
              value={Math.round((banner.overlayImageScale ?? 0.72) * 100)}
              min={25}
              max={135}
              step={10}
              formatValue={(v) => `${v}%`}
              onChange={(pct) => onUpdate({ overlayImageScale: Number((pct / 100).toFixed(2)) })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <StepperControl
                label="Logo Left / Right"
                value={Math.round((banner.overlayImageX ?? 0.12) * 100)}
                min={5}
                max={95}
                step={5}
                formatValue={(v) => `${v}%`}
                presets={[
                  { label: 'L', value: 12 },
                  { label: 'C', value: 50 },
                  { label: 'R', value: 88 }
                ]}
                onChange={(pct) => onUpdate({ overlayImageX: Number((pct / 100).toFixed(2)) })}
              />
              <StepperControl
                label="Logo Up / Down"
                value={Math.round((banner.overlayImageY ?? 0.5) * 100)}
                min={10}
                max={90}
                step={10}
                formatValue={(v) => `${v}%`}
                onChange={(pct) => onUpdate({ overlayImageY: Number((pct / 100).toFixed(2)) })}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const JacketStudioControls: React.FC<JacketStudioControlsProps> = ({
  activeTab,
  frame,
  captionLanguage,
  captions,
  captionStyle,
  showCaptions,
  clipCount,
  totalDurationSec,
  isAiBusy,
  exportQuality,
  exportProgress,
  exportResult,
  onUploadClick,
  onUpdateBanner,
  onResetBannerLayout,
  onSelectLanguage,
  onToggleCaptions,
  onRegenerateCaptions,
  onUpdateCaptionText,
  onUpdateCaptionStyle,
  onSelectExportQuality,
  onStartExport,
  onCancelExport
}) => {
  if (activeTab === 'top_jacket') {
    return (
      <SingleJacketEditor
        section="top"
        banner={frame.topBanner}
        onUpdate={(patch) => onUpdateBanner('top', patch)}
        onResetLayout={() => onResetBannerLayout('top')}
      />
    );
  }

  if (activeTab === 'bottom_jacket') {
    return (
      <SingleJacketEditor
        section="bottom"
        banner={frame.bottomBanner}
        onUpdate={(patch) => onUpdateBanner('bottom', patch)}
        onResetLayout={() => onResetBannerLayout('bottom')}
      />
    );
  }

  if (activeTab === 'captions') {
    return (
      <div className="studio-panel-stack">
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="panel-title-row">
            <Subtitles size={16} style={{ color: 'var(--cyan)' }} />
            <span>Auto Captions (Inside Video)</span>
          </div>

          <div>
            <label className="field-label">Select Caption Language</label>
            <div className="lang-grid">
              {CAPTION_LANGUAGES.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  className={`btn ${captionLanguage === lang.id ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ minHeight: 44, justifyContent: 'space-between', padding: '6px 12px' }}
                  onClick={() => onSelectLanguage(lang.id)}
                >
                  <span>{lang.label}</span>
                  <span style={{ opacity: 0.85, fontSize: 13 }}>{lang.native}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`chip indigo ${showCaptions ? 'active' : ''}`}
              style={{ minHeight: 40, padding: '6px 12px' }}
              onClick={onToggleCaptions}
            >
              Show Captions: {showCaptions ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1, minHeight: 44 }}
              disabled={clipCount === 0 || isAiBusy}
              onClick={onRegenerateCaptions}
            >
              {isAiBusy ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}
              Generate Auto Captions
            </button>
          </div>

          <div>
            <label className="field-label">Caption Style</label>
            <div className="wrap-row">
              {CAPTION_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`chip ${captionStyle.preset === p.id ? 'active' : ''}`}
                  onClick={() => onUpdateCaptionStyle({ preset: p.id })}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <StepperControl
            label="Caption Size"
            value={captionStyle.fontSize}
            min={18}
            max={38}
            step={2}
            formatValue={(v) => `${v}px`}
            presets={[
              { label: 'S', value: 22 },
              { label: 'M', value: 26 },
              { label: 'L', value: 32 }
            ]}
            onChange={(fontSize) => onUpdateCaptionStyle({ fontSize })}
          />
        </div>

        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="field-label">Caption Lines ({captions.length})</label>
          {captions.length === 0 ? (
            <div className="empty-hint">
              {clipCount === 0
                ? 'Upload a video first — captions appear here when generated.'
                : 'Tap "Generate Auto Captions" above to create synced captions.'}
            </div>
          ) : (
            captions.map((cap, idx) => (
              <div key={cap.id} className="caption-edit-row">
                <span className="badge" style={{ flexShrink: 0 }}>
                  #{idx + 1} · {formatTime(cap.startSec)}
                </span>
                <input
                  type="text"
                  className="input-field"
                  dir="auto"
                  value={cap.text}
                  onChange={(e) => onUpdateCaptionText(cap.id, e.target.value)}
                />
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Export Reel Tab
  return (
    <div className="studio-panel-stack">
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="panel-title-row">
          <Film size={16} style={{ color: 'var(--safe)' }} />
          <span>Export 9:16 Reel</span>
        </div>

        <div className="wrap-row">
          <span className="badge">9:16 Vertical</span>
          <span className="badge">Length: {formatTime(totalDurationSec, true)}</span>
          <span className="badge">Captions: {showCaptions ? 'Included' : 'Off'}</span>
          <span className="badge">Top + Bottom Jackets Included</span>
        </div>

        <div>
          <label className="field-label">Video Quality</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className={`btn ${exportQuality === 'hd' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: 46 }}
              onClick={() => onSelectExportQuality('hd')}
            >
              720p Fast
            </button>
            <button
              type="button"
              className={`btn ${exportQuality === 'fhd' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: 46 }}
              onClick={() => onSelectExportQuality('fhd')}
            >
              1080p Full HD
            </button>
          </div>
        </div>

        {clipCount === 0 ? (
          <button type="button" className="btn btn-secondary" style={{ minHeight: 48 }} onClick={onUploadClick}>
            <Upload size={16} /> Upload Video First
          </button>
        ) : exportProgress.active ? (
          <div style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
              <span>{exportProgress.stage}</span>
              <span className="font-mono">{exportProgress.percent}%</span>
            </div>
            <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-3)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${exportProgress.percent}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--coral), var(--indigo))',
                  transition: 'width 0.2s ease'
                }}
              />
            </div>
            <button type="button" className="btn btn-danger" onClick={onCancelExport} style={{ alignSelf: 'flex-end' }}>
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: 50, fontSize: 15 }}
            onClick={onStartExport}
          >
            <Download size={17} /> Export Reel Now
          </button>
        )}

        {exportResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
            <div className="wrap-row">
              <span className="badge safe">
                <CheckCircle2 size={12} /> Ready to Share
              </span>
              <span className="badge">{exportResult.width}×{exportResult.height}</span>
              <span className="badge">{formatBytes(exportResult.sizeBytes)}</span>
            </div>
            <video
              src={exportResult.blobUrl}
              controls
              playsInline
              style={{ width: '100%', maxHeight: 240, borderRadius: 12, background: '#000' }}
            />
            <a
              href={exportResult.blobUrl}
              download={exportResult.fileName}
              className="btn btn-primary"
              style={{ textDecoration: 'none', minHeight: 46 }}
            >
              <Download size={16} /> Download {exportResult.fileName}
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
