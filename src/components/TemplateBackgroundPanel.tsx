import React, { useRef } from 'react';
import { Image, LayoutTemplate, Newspaper, Palette, Sparkles, Upload } from 'lucide-react';
import {
  BackgroundConfig,
  BackgroundMode,
  FONT_FAMILIES,
  FontFamilyKey,
  HeadlineBannerConfig,
  REEL_TEMPLATES,
  ReelTemplateId
} from '../types/editor';

interface TemplateBackgroundPanelProps {
  selectedTemplateId: ReelTemplateId;
  topBanner: HeadlineBannerConfig;
  bottomBanner: HeadlineBannerConfig;
  background: BackgroundConfig;
  onSelectTemplate: (id: ReelTemplateId) => void;
  onUpdateTopBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateBottomBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void;
}

const COLOR_SWATCHES = [
  '#0c3b2e',
  '#b91c1c',
  '#0f172a',
  '#1e1b4b',
  '#271908',
  '#131722',
  '#000000'
];

const TEXT_SWATCHES = ['#ffffff', '#f7e7b4', '#facc15', '#18d69b', '#38bdf8', '#ff5e3a'];

export const TemplateBackgroundPanel: React.FC<TemplateBackgroundPanelProps> = ({
  selectedTemplateId,
  topBanner,
  bottomBanner,
  background,
  onSelectTemplate,
  onUpdateTopBanner,
  onUpdateBottomBanner,
  onUpdateBackground
}) => {
  const bgUploadRef = useRef<HTMLInputElement | null>(null);

  const handleUploadBgImage = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateBackground({ mode: 'image', imageUrl: url });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <input
        ref={bgUploadRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          handleUploadBgImage(e.target.files);
          e.target.value = '';
        }}
      />

      {/* 7 Templates Selector */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LayoutTemplate size={17} style={{ color: 'var(--coral)' }} />
          <h3 style={{ fontSize: 16 }}>Reel Templates (Islamic, News &amp; Social)</h3>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))',
            gap: 8
          }}
        >
          {REEL_TEMPLATES.map((tpl) => {
            const active = tpl.id === selectedTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl.id)}
                style={{
                  textAlign: 'left',
                  padding: '10px 12px',
                  borderRadius: 13,
                  background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                  border: active ? `1.5px solid ${tpl.accent}` : '1px solid var(--border)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: active ? tpl.accent : 'var(--text)' }}>
                    {tpl.label}
                  </span>
                  <span className="badge" style={{ fontSize: 10 }}>
                    {tpl.category}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.3 }}>
                  {tpl.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Headline Banner Editor */}
      <BannerEditorCard
        title="Top Headline Banner"
        banner={topBanner}
        onChange={onUpdateTopBanner}
      />

      {/* Bottom Headline Banner Editor */}
      <BannerEditorCard
        title="Bottom Headline Banner / News Ticker"
        banner={bottomBanner}
        onChange={onUpdateBottomBanner}
        allowTicker
      />

      {/* Editable Background & Video Frame System */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Palette size={17} style={{ color: 'var(--indigo)' }} />
            <h3 style={{ fontSize: 16 }}>Editable Background &amp; Frame</h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => bgUploadRef.current?.click()}
            style={{ minHeight: 36, padding: '6px 12px' }}
          >
            <Upload size={14} />
            Upload BG Image
          </button>
        </div>

        <div className="scroll-row">
          {(
            [
              { id: 'gradient', label: 'Color Gradient' },
              { id: 'solid', label: 'Solid Color' },
              { id: 'blur_video', label: 'Blur Video' },
              { id: 'image', label: 'Custom Image' }
            ] as Array<{ id: BackgroundMode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip indigo ${background.mode === m.id ? 'active' : ''}`}
              onClick={() => {
                if (m.id === 'image' && !background.imageUrl) {
                  bgUploadRef.current?.click();
                } else {
                  onUpdateBackground({ mode: m.id });
                }
              }}
            >
              {m.id === 'image' && <Image size={13} />}
              {m.label}
            </button>
          ))}
        </div>

        {background.mode === 'solid' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Background Color:</span>
            <input
              type="color"
              value={background.solidColor}
              onChange={(e) => onUpdateBackground({ solidColor: e.target.value })}
              style={{ width: 42, height: 32, border: 'none', background: 'none', cursor: 'pointer' }}
            />
            {COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onUpdateBackground({ solidColor: hex })}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: hex,
                  border: background.solidColor === hex ? '2px solid #fff' : '1px solid var(--border)',
                  cursor: 'pointer'
                }}
              />
            ))}
          </div>
        )}

        {background.mode === 'gradient' && (
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>Top Color:</span>
              <input
                type="color"
                value={background.gradientStart}
                onChange={(e) => onUpdateBackground({ gradientStart: e.target.value })}
                style={{ width: 36, height: 28, border: 'none', background: 'none', cursor: 'pointer' }}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>Bottom Color:</span>
              <input
                type="color"
                value={background.gradientEnd}
                onChange={(e) => onUpdateBackground({ gradientEnd: e.target.value })}
                style={{ width: 36, height: 28, border: 'none', background: 'none', cursor: 'pointer' }}
              />
            </label>
          </div>
        )}

        {/* Video Inset & Frame Controls */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span style={{ color: 'var(--text-muted)' }}>Video Size Inside Template</span>
              <span className="font-mono">{Math.round(background.videoScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.55}
              max={1}
              step={0.02}
              value={background.videoScale}
              onChange={(e) => onUpdateBackground({ videoScale: parseFloat(e.target.value) })}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span style={{ color: 'var(--text-muted)' }}>Vertical Position</span>
              <span className="font-mono">{Math.round(background.videoOffsetY * 100)}%</span>
            </div>
            <input
              type="range"
              min={-0.18}
              max={0.18}
              step={0.01}
              value={background.videoOffsetY}
              onChange={(e) => onUpdateBackground({ videoOffsetY: parseFloat(e.target.value) })}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
              <span style={{ color: 'var(--text-muted)' }}>Corner Radius</span>
              <span className="font-mono">{background.videoCornerRadius}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              step={2}
              value={background.videoCornerRadius}
              onChange={(e) => onUpdateBackground({ videoCornerRadius: parseInt(e.target.value, 10) })}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
            <span style={{ color: 'var(--text-muted)' }}>Frame Border:</span>
            <input
              type="color"
              value={background.videoBorderColor}
              onChange={(e) => onUpdateBackground({ videoBorderColor: e.target.value })}
              style={{ width: 34, height: 28, border: 'none', background: 'none', cursor: 'pointer' }}
            />
          </label>
        </div>
      </div>
    </div>
  );
};

interface BannerEditorCardProps {
  title: string;
  banner: HeadlineBannerConfig;
  allowTicker?: boolean;
  onChange: (patch: Partial<HeadlineBannerConfig>) => void;
}

const BannerEditorCard: React.FC<BannerEditorCardProps> = ({
  title,
  banner,
  allowTicker,
  onChange
}) => {
  return (
    <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Newspaper size={16} style={{ color: 'var(--amber)' }} />
          <h4 style={{ fontSize: 15 }}>{title}</h4>
        </div>
        <button
          type="button"
          className={`chip ${banner.enabled ? 'active' : ''}`}
          onClick={() => onChange({ enabled: !banner.enabled })}
        >
          {banner.enabled ? 'Visible' : 'Hidden'}
        </button>
      </div>

      {banner.enabled && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
            <input
              type="text"
              className="input-field"
              placeholder="Tag (e.g. BREAKING)"
              value={banner.tag}
              onChange={(e) => onChange({ tag: e.target.value })}
              dir="auto"
            />
            <input
              type="text"
              className="input-field"
              placeholder="Headline (Urdu / Arabic / English)"
              value={banner.text}
              onChange={(e) => onChange({ text: e.target.value })}
              dir="auto"
            />
          </div>

          <div className="scroll-row">
            {(Object.keys(FONT_FAMILIES) as FontFamilyKey[]).map((fk) => (
              <button
                key={fk}
                type="button"
                className={`chip indigo ${banner.fontFamily === fk ? 'active' : ''}`}
                onClick={() => onChange({ fontFamily: fk })}
              >
                {FONT_FAMILIES[fk].label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Box:</span>
              <input
                type="color"
                value={banner.bgColor}
                onChange={(e) => onChange({ bgColor: e.target.value })}
                style={{ width: 28, height: 24, border: 'none', background: 'none', cursor: 'pointer' }}
              />
              <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>Text:</span>
              {TEXT_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChange({ textColor: c })}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: c,
                    border: banner.textColor === c ? '2px solid #fff' : '1px solid var(--border)',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>

            {allowTicker && (
              <button
                type="button"
                className={`chip ${banner.tickerScroll ? 'active' : ''}`}
                onClick={() => onChange({ tickerScroll: !banner.tickerScroll })}
              >
                <Sparkles size={12} />
                {banner.tickerScroll ? 'Scrolling Ticker' : 'Static Banner'}
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                <span style={{ color: 'var(--text-muted)' }}>Font Size</span>
                <span className="font-mono">{banner.fontSize}px</span>
              </div>
              <input
                type="range"
                min={18}
                max={46}
                step={1}
                value={banner.fontSize}
                onChange={(e) => onChange({ fontSize: parseInt(e.target.value, 10) })}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                <span style={{ color: 'var(--text-muted)' }}>Stroke Width</span>
                <span className="font-mono">{banner.strokeWidth}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={banner.strokeWidth}
                onChange={(e) => onChange({ strokeWidth: parseInt(e.target.value, 10) })}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
