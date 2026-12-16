import React from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Palette,
  RefreshCw,
  Sparkles,
  Subtitles,
  Upload,
  Wand2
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
  JacketStyleId,
  TEXT_COLOR_SWATCHES
} from '../types/jackets';
import { formatBytes, formatTime } from '../utils/formatters';
import { StepperControl } from './StepperControl';

export type StudioToolTab = 'jackets' | 'captions' | 'headlines' | 'export';

interface JacketStudioControlsProps {
  activeTab: StudioToolTab;
  jacketSection: 'top' | 'bottom';
  onChangeJacketSection: (section: 'top' | 'bottom') => void;
  selectedJacketId: JacketStyleId;
  frame: FrameSystemConfig;
  captionLanguage: CaptionLanguage;
  captions: CaptionSegment[];
  captionStyle: CaptionStyleConfig;
  showCaptions: boolean;
  detectedTopic: string;
  clipCount: number;
  totalDurationSec: number;
  isAiBusy: boolean;
  exportQuality: ExportQuality;
  exportProgress: { active: boolean; percent: number; stage: string };
  exportResult: ExportResult | null;
  onUploadClick: () => void;
  onSelectJacket: (id: JacketStyleId) => void;
  onUpdateBanner: (section: 'top' | 'bottom', patch: Partial<HeadlineBannerConfig>) => void;
  onSelectLanguage: (lang: CaptionLanguage) => void;
  onToggleCaptions: () => void;
  onRegenerateCaptions: () => void;
  onUpdateCaptionText: (id: string, nextText: string) => void;
  onUpdateCaptionStyle: (patch: Partial<CaptionStyleConfig>) => void;
  onRegenerateHeadlines: () => void;
  onAutoBuildReel: () => void;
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

export const JacketStudioControls: React.FC<JacketStudioControlsProps> = ({
  activeTab,
  jacketSection,
  onChangeJacketSection,
  selectedJacketId,
  frame,
  captionLanguage,
  captions,
  captionStyle,
  showCaptions,
  detectedTopic,
  clipCount,
  totalDurationSec,
  isAiBusy,
  exportQuality,
  exportProgress,
  exportResult,
  onUploadClick,
  onSelectJacket,
  onUpdateBanner,
  onSelectLanguage,
  onToggleCaptions,
  onRegenerateCaptions,
  onUpdateCaptionText,
  onUpdateCaptionStyle,
  onRegenerateHeadlines,
  onAutoBuildReel,
  onSelectExportQuality,
  onStartExport,
  onCancelExport
}) => {
  const activeBanner = jacketSection === 'top' ? frame.topBanner : frame.bottomBanner;

  if (activeTab === 'jackets') {
    return (
      <div className="studio-panel-stack">
        {/* 8 Ready One-Click Jacket Styles */}
        <div className="panel-card">
          <div className="panel-title-row">
            <Palette size={16} style={{ color: 'var(--coral)' }} />
            <span>Choose Jacket Style (1-Click)</span>
          </div>

          <div className="jacket-grid">
            {JACKET_PRESETS.map((preset) => {
              const active = selectedJacketId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectJacket(preset.id)}
                  className={`jacket-card ${active ? 'active' : ''}`}
                >
                  <div className="jacket-mini-preview">
                    <div style={{ height: 10, background: preset.swatchTop, borderBottom: `2px solid ${preset.swatchAccent}` }} />
                    <div style={{ flex: 1, background: '#111622', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, color: '#9aa5be' }}>
                      9:16
                    </div>
                    <div style={{ height: 10, background: preset.swatchBottom, borderTop: `2px solid ${preset.swatchAccent}` }} />
                  </div>
                  <div className="jacket-card-label">{preset.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Simple Top Jacket / Bottom Jacket Editor */}
        <div className="panel-card">
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <button
              type="button"
              className={`btn ${jacketSection === 'top' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, minHeight: 42 }}
              onClick={() => onChangeJacketSection('top')}
            >
              Top Jacket
            </button>
            <button
              type="button"
              className={`btn ${jacketSection === 'bottom' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, minHeight: 42 }}
              onClick={() => onChangeJacketSection('bottom')}
            >
              Bottom Jacket
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label className="field-label">
                {jacketSection === 'top' ? 'Top Headline Text' : 'Bottom Message Text'}
              </label>
              <input
                type="text"
                className="input-field"
                dir="auto"
                value={activeBanner.text}
                placeholder={jacketSection === 'top' ? 'Type top headline...' : 'Type bottom message...'}
                onChange={(e) => onUpdateBanner(jacketSection, { text: e.target.value })}
              />
            </div>

            <div>
              <label className="field-label">Font Style</label>
              <div className="wrap-row">
                {JACKET_FONT_OPTIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`chip ${activeBanner.fontFamily === f.id ? 'active' : ''}`}
                    onClick={() => onUpdateBanner(jacketSection, { fontFamily: f.id as FontFamilyKey })}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="color-pickers-row">
              <div style={{ flex: 1 }}>
                <label className="field-label">Text Color</label>
                <div className="swatch-row">
                  {TEXT_COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`swatch-dot ${activeBanner.textColor.toLowerCase() === hex ? 'active' : ''}`}
                      style={{ background: hex }}
                      onClick={() => onUpdateBanner(jacketSection, { textColor: hex })}
                      aria-label={`Set text color ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    className="swatch-native"
                    value={activeBanner.textColor.startsWith('#') ? activeBanner.textColor : '#ffffff'}
                    onChange={(e) => onUpdateBanner(jacketSection, { textColor: e.target.value })}
                    aria-label="Custom text color"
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
                      className={`swatch-dot ${activeBanner.bgColor.toLowerCase() === hex ? 'active' : ''}`}
                      style={{ background: hex }}
                      onClick={() => onUpdateBanner(jacketSection, { bgColor: hex })}
                      aria-label={`Set background color ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    className="swatch-native"
                    value={activeBanner.bgColor.startsWith('#') ? activeBanner.bgColor : '#111827'}
                    onChange={(e) => onUpdateBanner(jacketSection, { bgColor: e.target.value })}
                    aria-label="Custom background color"
                  />
                </div>
              </div>
            </div>

            <StepperControl
              label="Text Size"
              value={activeBanner.fontSize}
              min={18}
              max={44}
              step={2}
              formatValue={(v) => `${v}px`}
              presets={[
                { label: 'S', value: 22 },
                { label: 'M', value: 28 },
                { label: 'L', value: 34 },
                { label: 'XL', value: 40 }
              ]}
              onChange={(fontSize) => onUpdateBanner(jacketSection, { fontSize })}
            />

            <StepperControl
              label="Jacket Height"
              value={activeBanner.heightScale ?? 1.18}
              min={0.85}
              max={1.65}
              step={0.1}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              presets={[
                { label: 'Compact', value: 0.95 },
                { label: 'Normal', value: 1.18 },
                { label: 'Tall', value: 1.45 }
              ]}
              onChange={(heightScale) => onUpdateBanner(jacketSection, { heightScale })}
            />
          </div>
        </div>
      </div>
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
              style={{ minHeight: 38, padding: '6px 12px' }}
              onClick={onToggleCaptions}
            >
              Show Captions: {showCaptions ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1, minHeight: 40 }}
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
          <label className="field-label">
            Caption Lines ({captions.length})
          </label>
          {captions.length === 0 ? (
            <div className="empty-hint">
              {clipCount === 0
                ? 'Upload a video first — captions appear here automatically.'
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

  if (activeTab === 'headlines') {
    return (
      <div className="studio-panel-stack">
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="panel-title-row">
            <Sparkles size={16} style={{ color: 'var(--amber)' }} />
            <span>AI Headline &amp; Auto Reel</span>
          </div>

          <div className="topic-box">
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Detected Video Topic</span>
            <strong style={{ fontSize: 14, color: '#fde68a' }}>
              {detectedTopic || (clipCount > 0 ? 'Analyzing video...' : 'Upload a video to detect topic')}
            </strong>
          </div>

          <div>
            <label className="field-label">Top Headline (Editable)</label>
            <input
              type="text"
              className="input-field"
              dir="auto"
              value={frame.topBanner.text}
              onChange={(e) => onUpdateBanner('top', { text: e.target.value })}
              placeholder="Top jacket headline..."
            />
          </div>

          <div>
            <label className="field-label">Bottom Headline (Editable)</label>
            <input
              type="text"
              className="input-field"
              dir="auto"
              value={frame.bottomBanner.text}
              onChange={(e) => onUpdateBanner('bottom', { text: e.target.value })}
              placeholder="Bottom jacket headline..."
            />
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 46 }}
            disabled={clipCount === 0 || isAiBusy}
            onClick={onRegenerateHeadlines}
          >
            {isAiBusy ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            Suggest New AI Headlines
          </button>

          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: 48 }}
            disabled={clipCount === 0 || isAiBusy}
            onClick={onAutoBuildReel}
          >
            {isAiBusy ? <Loader2 size={16} className="spin" /> : <Wand2 size={16} />}
            One-Click Auto Reel (Cut Silence + Style + Captions)
          </button>
        </div>
      </div>
    );
  }

  // Export Tab
  return (
    <div className="studio-panel-stack">
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="panel-title-row">
          <Film size={16} style={{ color: 'var(--safe)' }} />
          <span>Fast 9:16 Export</span>
        </div>

        <div className="wrap-row">
          <span className="badge">9:16 Vertical</span>
          <span className="badge">Length: {formatTime(totalDurationSec, true)}</span>
          <span className="badge">Captions: {showCaptions ? 'Included' : 'Off'}</span>
        </div>

        <div>
          <label className="field-label">Video Quality</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className={`btn ${exportQuality === 'hd' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: 44 }}
              onClick={() => onSelectExportQuality('hd')}
            >
              720p Fast
            </button>
            <button
              type="button"
              className={`btn ${exportQuality === 'fhd' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: 44 }}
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
