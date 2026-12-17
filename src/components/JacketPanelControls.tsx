import React, { useRef } from 'react';
import {
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock
} from 'lucide-react';
import { fileToNormalizedDataUrl } from '../engine/backgroundRemover';
import {
  JacketIslamicPattern,
  JacketPanelConfig,
  JacketShapeStyle
} from '../types/jacketStudio';
import { BG_COLOR_SWATCHES, TEXT_COLOR_SWATCHES } from '../types/jackets';
import { StepperControl } from './StepperControl';

interface JacketPanelControlsProps {
  panel: JacketPanelConfig;
  focusColorsOnly?: boolean;
  onUpdate: (patch: Partial<JacketPanelConfig>) => void;
  onResetLayout: () => void;
}

const ISLAMIC_PATTERNS: Array<{ id: JacketIslamicPattern; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'geometric', label: 'Geometric' },
  { id: 'star_lattice', label: 'Star Lattice' },
  { id: 'arabesque_arch', label: 'Arabesque' }
];

const SHAPE_STYLES: Array<{ id: JacketShapeStyle; label: string }> = [
  { id: 'rect', label: 'Sharp Box' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'angled_news', label: 'News Cut' },
  { id: 'arch_islamic', label: 'Islamic Arch' },
  { id: 'ribbon', label: 'Ribbon' }
];

export const JacketPanelControls: React.FC<JacketPanelControlsProps> = ({
  panel,
  focusColorsOnly = false,
  onUpdate,
  onResetLayout
}) => {
  const bgFileRef = useRef<HTMLInputElement | null>(null);
  const isTop = panel.id === 'top';

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToNormalizedDataUrl(file, 1080);
      onUpdate({ bgImageUrl: dataUrl });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="studio-panel-stack">
      <input
        ref={bgFileRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleBgUpload}
      />

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div className="panel-title-row" style={{ marginBottom: 0 }}>
            <Palette size={17} style={{ color: isTop ? 'var(--coral)' : 'var(--cyan)' }} />
            <span>{isTop ? 'Top Jacket Designer' : 'Bottom Jacket Designer'}</span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`chip ${panel.locked ? 'active' : ''}`}
              onClick={() => onUpdate({ locked: !panel.locked })}
            >
              {panel.locked ? <Lock size={13} /> : <Unlock size={13} />}
              {panel.locked ? 'Locked' : 'Unlock'}
            </button>
            <button
              type="button"
              className={`chip ${panel.visible ? 'active' : ''}`}
              onClick={() => onUpdate({ visible: !panel.visible })}
            >
              {panel.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              {panel.visible ? 'Visible' : 'Hidden'}
            </button>
          </div>
        </div>

        {/* Background Color & Custom Gradient */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <label className="field-label" style={{ marginBottom: 0 }}>
              {panel.gradientEnabled ? 'Gradient Colors' : 'Solid Background Color'}
            </label>
            <button
              type="button"
              className={`chip indigo ${panel.gradientEnabled ? 'active' : ''}`}
              onClick={() => onUpdate({ gradientEnabled: !panel.gradientEnabled })}
            >
              Gradient: {panel.gradientEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="swatch-row" style={{ marginBottom: 8 }}>
            {BG_COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                className={`swatch-dot ${panel.bgColor.toLowerCase() === hex ? 'active' : ''}`}
                style={{ background: hex }}
                onClick={() =>
                  onUpdate({
                    bgColor: hex,
                    gradientColor1: hex,
                    gradientColor2: '#090b10'
                  })
                }
                aria-label={`Color ${hex}`}
              />
            ))}
            <input
              type="color"
              className="swatch-native"
              value={panel.gradientEnabled ? panel.gradientColor1 : panel.bgColor}
              onChange={(e) =>
                onUpdate(
                  panel.gradientEnabled
                    ? { gradientColor1: e.target.value, bgColor: e.target.value }
                    : { bgColor: e.target.value }
                )
              }
              aria-label="Primary background color picker"
            />
            {panel.gradientEnabled && (
              <>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>→</span>
                <input
                  type="color"
                  className="swatch-native"
                  value={panel.gradientColor2}
                  onChange={(e) => onUpdate({ gradientColor2: e.target.value })}
                  aria-label="Secondary gradient color picker"
                />
              </>
            )}
          </div>

          {panel.gradientEnabled && (
            <StepperControl
              label="Gradient Angle"
              value={panel.gradientAngle}
              min={0}
              max={360}
              step={15}
              formatValue={(v) => `${v}°`}
              presets={[
                { label: 'Vert', value: 180 },
                { label: 'Diag', value: 135 },
                { label: 'Horiz', value: 90 }
              ]}
              onChange={(gradientAngle) => onUpdate({ gradientAngle })}
            />
          )}
        </div>

        {/* Borders & Glowing Effects */}
        <div className="color-pickers-row">
          <div style={{ flex: 1 }}>
            <label className="field-label">Accent &amp; Border Color</label>
            <div className="swatch-row">
              {TEXT_COLOR_SWATCHES.slice(0, 5).map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`swatch-dot ${panel.accentColor.toLowerCase() === hex ? 'active' : ''}`}
                  style={{ background: hex }}
                  onClick={() => onUpdate({ accentColor: hex, borderColor: hex, glowColor: hex })}
                  aria-label={`Accent color ${hex}`}
                />
              ))}
              <input
                type="color"
                className="swatch-native"
                value={panel.accentColor}
                onChange={(e) =>
                  onUpdate({
                    accentColor: e.target.value,
                    borderColor: e.target.value,
                    glowColor: e.target.value
                  })
                }
                aria-label="Custom border color"
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              type="button"
              className={`btn ${panel.glowEnabled ? 'btn-primary' : 'btn-ghost'}`}
              style={{ minHeight: 42 }}
              onClick={() => onUpdate({ glowEnabled: !panel.glowEnabled })}
            >
              <Sparkles size={15} />
              Glow: {panel.glowEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <StepperControl
          label="Border Thickness"
          value={panel.borderWidth}
          min={0}
          max={12}
          step={1}
          formatValue={(v) => `${v}px`}
          onChange={(borderWidth) => onUpdate({ borderWidth })}
        />

        {/* Golden Islamic Patterns */}
        <div>
          <label className="field-label">Golden Islamic Pattern Overlay</label>
          <div className="wrap-row" style={{ marginBottom: 8 }}>
            {ISLAMIC_PATTERNS.map((pat) => (
              <button
                key={pat.id}
                type="button"
                className={`chip ${panel.islamicPattern === pat.id ? 'active' : ''}`}
                onClick={() => onUpdate({ islamicPattern: pat.id })}
              >
                {pat.label}
              </button>
            ))}
          </div>
          {panel.islamicPattern !== 'none' && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="color"
                className="swatch-native"
                value={panel.patternColor}
                onChange={(e) => onUpdate({ patternColor: e.target.value })}
                aria-label="Pattern color"
              />
              <div style={{ flex: 1 }}>
                <StepperControl
                  label="Pattern Opacity"
                  value={Math.round(panel.patternOpacity * 100)}
                  min={5}
                  max={60}
                  step={5}
                  formatValue={(v) => `${v}%`}
                  onChange={(pct) => onUpdate({ patternOpacity: Number((pct / 100).toFixed(2)) })}
                />
              </div>
            </div>
          )}
        </div>

        {!focusColorsOnly && (
          <>
            {/* Decorative Shape */}
            <div>
              <label className="field-label">Jacket Shape Style</label>
              <div className="wrap-row">
                {SHAPE_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`chip ${panel.shapeStyle === st.id ? 'active' : ''}`}
                    onClick={() => onUpdate({ shapeStyle: st.id })}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Background Photo */}
            <div className="upload-asset-row">
              <button
                type="button"
                className="btn btn-ghost"
                style={{ flex: 1, minHeight: 42 }}
                onClick={() => bgFileRef.current?.click()}
              >
                <ImagePlus size={15} />
                {panel.bgImageUrl ? 'Change Background Photo' : 'Add Background Image'}
              </button>
              {panel.bgImageUrl && (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ minHeight: 42 }}
                  onClick={() => onUpdate({ bgImageUrl: null })}
                  aria-label="Remove background image"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>

            {/* Size, Width Stretch, Position & Opacity */}
            <StepperControl
              label="Jacket Height"
              value={Math.round(panel.heightRatio * 100)}
              min={8}
              max={42}
              step={2}
              formatValue={(v) => `${v}%`}
              presets={[
                { label: '14%', value: 14 },
                { label: '18%', value: 18 },
                { label: '24%', value: 24 },
                { label: '32%', value: 32 }
              ]}
              onChange={(pct) => onUpdate({ heightRatio: Number((pct / 100).toFixed(3)) })}
            />

            <StepperControl
              label="Stretch Jacket Width"
              value={Math.round(panel.widthRatio * 100)}
              min={60}
              max={100}
              step={5}
              formatValue={(v) => `${v}%`}
              presets={[
                { label: '80%', value: 80 },
                { label: '92%', value: 92 },
                { label: 'Full', value: 100 }
              ]}
              onChange={(pct) => onUpdate({ widthRatio: Number((pct / 100).toFixed(2)) })}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <StepperControl
                label="Move Vertical"
                value={Math.round(panel.offsetY * 100)}
                min={isTop ? -6 : -20}
                max={isTop ? 20 : 6}
                step={2}
                formatValue={(v) => `${v > 0 ? '+' : ''}${v}%`}
                onChange={(pct) => onUpdate({ offsetY: Number((pct / 100).toFixed(3)) })}
              />
              <StepperControl
                label="Transparency"
                value={Math.round(panel.opacity * 100)}
                min={15}
                max={100}
                step={5}
                formatValue={(v) => `${v}%`}
                onChange={(pct) => onUpdate({ opacity: Number((pct / 100).toFixed(2)) })}
              />
            </div>

            <button type="button" className="btn btn-ghost" onClick={onResetLayout}>
              <RotateCcw size={14} /> Reset Jacket Size &amp; Position
            </button>
          </>
        )}
      </div>
    </div>
  );
};
