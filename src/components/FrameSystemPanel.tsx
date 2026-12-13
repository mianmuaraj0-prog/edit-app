import React, { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Frame,
  ImagePlus,
  LayoutTemplate,
  Palette,
  Stamp,
  Trash2,
  Upload
} from 'lucide-react';
import {
  BackgroundConfig,
  BackgroundMode,
  CustomFontAsset,
  FONT_FAMILIES,
  FontFamilyKey,
  FrameSystemConfig,
  HeadlineBannerConfig,
  REEL_TEMPLATES,
  ReelTemplateId,
  SavedReelTemplate,
  SideOverlaySlotConfig
} from '../types/editor';
import { StepperControl } from './StepperControl';

interface FrameSystemPanelProps {
  section?: 'templates' | 'frame' | 'background' | 'all';
  selectedTemplateId: ReelTemplateId;
  savedTemplates: SavedReelTemplate[];
  customFonts: CustomFontAsset[];
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  onSelectTemplate: (id: ReelTemplateId) => void;
  onApplySavedTemplate: (tpl: SavedReelTemplate) => void;
  onSaveCustomTemplate: (name: string) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onUpdateFrame: (patch: Partial<FrameSystemConfig>) => void;
  onUpdateTopBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateBottomBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateLeftOverlay: (patch: Partial<SideOverlaySlotConfig>) => void;
  onUpdateRightOverlay: (patch: Partial<SideOverlaySlotConfig>) => void;
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void;
}

type FrameZoneTab =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'logo'
  | 'watermark'
  | 'frame_png';

const ZONE_TABS: Array<{ id: FrameZoneTab; label: string }> = [
  { id: 'top', label: 'Top Banner' },
  { id: 'bottom', label: 'Bottom Banner' },
  { id: 'left', label: 'Left Overlay' },
  { id: 'right', label: 'Right Overlay' },
  { id: 'logo', label: 'Logo Area' },
  { id: 'watermark', label: 'Watermark' },
  { id: 'frame_png', label: 'Custom Frame PNG' }
];

const BG_MODES: Array<{ id: BackgroundMode; label: string }> = [
  { id: 'gradient', label: 'Gradient' },
  { id: 'solid', label: 'Solid Color' },
  { id: 'image', label: 'Custom Image' },
  { id: 'blur_video', label: 'Blurred Video' }
];

const COLOR_SWATCHES = [
  '#ffffff',
  '#f7e7b4',
  '#facc15',
  '#18d69b',
  '#2ad4e8',
  '#ff5e3a',
  '#ef4444',
  '#0c3b2e',
  '#b91c1c',
  '#0f172a',
  '#1e1b4b',
  '#090b10'
];

export const FrameSystemPanel: React.FC<FrameSystemPanelProps> = ({
  section = 'all',
  selectedTemplateId,
  savedTemplates,
  customFonts,
  frame,
  background,
  onSelectTemplate,
  onApplySavedTemplate,
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
  onUpdateFrame,
  onUpdateTopBanner,
  onUpdateBottomBanner,
  onUpdateLeftOverlay,
  onUpdateRightOverlay,
  onUpdateBackground
}) => {
  const [zone, setZone] = useState<FrameZoneTab>('top');
  const [tplNameDraft, setTplNameDraft] = useState('');

  const bgImageInputRef = useRef<HTMLInputElement | null>(null);
  const customFrameInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const watermarkImgInputRef = useRef<HTMLInputElement | null>(null);
  const leftPngInputRef = useRef<HTMLInputElement | null>(null);
  const rightPngInputRef = useRef<HTMLInputElement | null>(null);

  const readFileAsUrl = (files: FileList | null, cb: (url: string) => void) => {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const renderFontChips = (selected: FontFamilyKey, onPick: (fk: FontFamilyKey) => void) => (
    <div className="wrap-row">
      {(Object.keys(FONT_FAMILIES) as FontFamilyKey[]).map((fk) => (
        <button
          key={fk}
          type="button"
          className={`chip indigo ${selected === fk ? 'active' : ''}`}
          onClick={() => onPick(fk)}
        >
          {FONT_FAMILIES[fk].label}
        </button>
      ))}
      {customFonts.map((cf) => (
        <button
          key={cf.id}
          type="button"
          className={`chip ${selected === cf.id ? 'active' : ''}`}
          onClick={() => onPick(cf.id)}
        >
          {cf.name}
        </button>
      ))}
    </div>
  );

  const renderBannerEditor = (
    title: string,
    banner: HeadlineBannerConfig,
    onChange: (patch: Partial<HeadlineBannerConfig>) => void
  ) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>{title}</span>
        <div className="wrap-row">
          <button
            type="button"
            className={`chip ${banner.fullWidthStretch ? 'active' : ''}`}
            onClick={() => onChange({ fullWidthStretch: !banner.fullWidthStretch })}
          >
            {banner.fullWidthStretch ? 'Stretched Full Width' : 'Stretch Banner'}
          </button>
          <button
            type="button"
            className={`chip indigo ${banner.tickerScroll ? 'active' : ''}`}
            onClick={() => onChange({ tickerScroll: !banner.tickerScroll })}
          >
            {banner.tickerScroll ? 'Ticker Scroll On' : 'Static'}
          </button>
          <button
            type="button"
            className={`chip ${banner.enabled ? 'active' : ''}`}
            onClick={() => onChange({ enabled: !banner.enabled })}
          >
            {banner.enabled ? 'Visible' : 'Hidden'}
          </button>
        </div>
      </div>

      {banner.enabled && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 8 }}>
            <input
              type="text"
              className="input-field"
              placeholder="Badge Tag"
              value={banner.tag}
              dir="auto"
              onChange={(e) => onChange({ tag: e.target.value })}
            />
            <input
              type="text"
              className="input-field"
              placeholder="Urdu, Arabic, or English text..."
              value={banner.text}
              dir="auto"
              onChange={(e) => onChange({ text: e.target.value })}
            />
          </div>

          {renderFontChips(banner.fontFamily, (fk) => onChange({ fontFamily: fk }))}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 8 }}>
            <StepperControl
              label="Font Size"
              value={banner.fontSize}
              min={18}
              max={52}
              step={2}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onChange({ fontSize: v })}
            />
            <StepperControl
              label="Banner Height"
              value={banner.heightScale ?? 1}
              min={0.7}
              max={1.8}
              step={0.1}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              presets={[
                { label: 'Compact', value: 0.85 },
                { label: 'Normal', value: 1 },
                { label: 'Tall', value: 1.4 }
              ]}
              onChange={(v) => onChange({ heightScale: v })}
            />
            <StepperControl
              label="Stroke"
              value={banner.strokeWidth}
              min={0}
              max={8}
              step={1}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onChange({ strokeWidth: v })}
            />
            <StepperControl
              label="Shadow"
              value={banner.shadowBlur}
              min={0}
              max={20}
              step={2}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onChange({ shadowBlur: v })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Banner BG
              <input
                type="color"
                value={banner.bgColor.startsWith('#') ? banner.bgColor : '#0c3b2e'}
                onChange={(e) => onChange({ bgColor: e.target.value })}
                style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Text Color
              <input
                type="color"
                value={banner.textColor.startsWith('#') ? banner.textColor : '#ffffff'}
                onChange={(e) => onChange({ textColor: e.target.value })}
                style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Accent
              <input
                type="color"
                value={banner.accentColor.startsWith('#') ? banner.accentColor : '#d4af37'}
                onChange={(e) => onChange({ accentColor: e.target.value })}
                style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
          </div>
        </>
      )}
    </div>
  );

  const renderSideOverlayEditor = (
    title: string,
    slot: SideOverlaySlotConfig,
    onChange: (patch: Partial<SideOverlaySlotConfig>) => void,
    inputRef: React.RefObject<HTMLInputElement | null>
  ) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>{title}</span>
        <button
          type="button"
          className={`chip ${slot.enabled ? 'active' : ''}`}
          onClick={() => onChange({ enabled: !slot.enabled })}
        >
          {slot.enabled ? 'Visible' : 'Hidden'}
        </button>
      </div>

      {slot.enabled && (
        <>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              className="input-field"
              placeholder="Urdu, Arabic, or English badge text..."
              value={slot.text}
              dir="auto"
              onChange={(e) => onChange({ text: e.target.value })}
            />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => inputRef.current?.click()}
              style={{ whiteSpace: 'nowrap' }}
            >
              <Upload size={14} /> PNG
            </button>
            {slot.imageUrl && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onChange({ imageUrl: null })}
                style={{ padding: '6px 10px' }}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>

          {renderFontChips(slot.fontFamily, (fk) => onChange({ fontFamily: fk }))}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            <StepperControl
              label="Vertical Pos"
              value={slot.y}
              min={0.15}
              max={0.85}
              step={0.04}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onChange({ y: v })}
            />
            <StepperControl
              label="Scale"
              value={slot.scale ?? 1}
              min={0.6}
              max={2}
              step={0.15}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onChange({ scale: v })}
            />
            <StepperControl
              label="Font Size"
              value={slot.fontSize}
              min={12}
              max={34}
              step={2}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onChange({ fontSize: v })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Badge Color
              <input
                type="color"
                value={slot.bgColor.startsWith('#') ? slot.bgColor : '#b91c1c'}
                onChange={(e) => onChange({ bgColor: e.target.value })}
                style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Text Color
              <input
                type="color"
                value={slot.textColor.startsWith('#') ? slot.textColor : '#ffffff'}
                onChange={(e) => onChange({ textColor: e.target.value })}
                style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
          </div>
        </>
      )}
    </div>
  );

  const showTemplates = section === 'all' || section === 'templates';
  const showFrame = section === 'all' || section === 'frame';
  const showBackground = section === 'all' || section === 'background';

  return (
    <div className="tray-grid">
      <input
        ref={bgImageInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          readFileAsUrl(e.target.files, (url) => onUpdateBackground({ mode: 'image', imageUrl: url }));
          e.target.value = '';
        }}
      />
      <input
        ref={customFrameInputRef}
        type="file"
        accept="image/png,image/webp,image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          readFileAsUrl(e.target.files, (url) => onUpdateFrame({ customFrameUrl: url }));
          e.target.value = '';
        }}
      />
      <input
        ref={logoInputRef}
        type="file"
        accept="image/png,image/webp,image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          readFileAsUrl(e.target.files, (url) =>
            onUpdateFrame({ logoArea: { ...frame.logoArea, enabled: true, imageUrl: url } })
          );
          e.target.value = '';
        }}
      />
      <input
        ref={watermarkImgInputRef}
        type="file"
        accept="image/png,image/webp,image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          readFileAsUrl(e.target.files, (url) =>
            onUpdateFrame({ watermark: { ...frame.watermark, enabled: true, imageUrl: url } })
          );
          e.target.value = '';
        }}
      />
      <input
        ref={leftPngInputRef}
        type="file"
        accept="image/png,image/webp,image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          readFileAsUrl(e.target.files, (url) => onUpdateLeftOverlay({ enabled: true, imageUrl: url }));
          e.target.value = '';
        }}
      />
      <input
        ref={rightPngInputRef}
        type="file"
        accept="image/png,image/webp,image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          readFileAsUrl(e.target.files, (url) => onUpdateRightOverlay({ enabled: true, imageUrl: url }));
          e.target.value = '';
        }}
      />

      {/* Templates Section */}
      {showTemplates && (
        <>
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <LayoutTemplate size={16} style={{ color: 'var(--coral)' }} />
                <h3 style={{ fontSize: 15 }}>8 Built-In Reel Templates</h3>
              </div>
              <span className="badge">{REEL_TEMPLATES.length}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 7 }}>
              {REEL_TEMPLATES.map((tpl) => {
                const active = tpl.id === selectedTemplateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectTemplate(tpl.id)}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      borderRadius: 11,
                      background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                      border: active ? `1.5px solid ${tpl.accent}` : '1px solid var(--border)',
                      color: 'var(--text)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 12, color: active ? tpl.accent : 'var(--text)' }}>
                      {tpl.label}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.2 }}>
                      {tpl.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ fontSize: 15 }}>Save &amp; Reuse Custom Frame Templates</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                className="input-field"
                placeholder="Template name (e.g. My News Style)..."
                value={tplNameDraft}
                onChange={(e) => setTplNameDraft(e.target.value)}
                style={{ minHeight: 38 }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!tplNameDraft.trim()}
                onClick={() => {
                  onSaveCustomTemplate(tplNameDraft.trim());
                  setTplNameDraft('');
                }}
                style={{ minHeight: 38, whiteSpace: 'nowrap' }}
              >
                <BookmarkPlus size={14} /> Save
              </button>
            </div>

            {savedTemplates.length === 0 ? (
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                Customize any 6-zone frame &amp; background, then save it here for instant reuse.
              </p>
            ) : (
              <div className="wrap-row">
                {savedTemplates.map((st) => (
                  <div
                    key={st.id}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      borderRadius: 999,
                      padding: '4px 6px 4px 12px'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onApplySavedTemplate(st)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text)',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {st.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCustomTemplate(st.id)}
                      aria-label={`Delete ${st.name}`}
                      style={{
                        background: 'var(--crimson-soft)',
                        border: 'none',
                        color: 'var(--crimson)',
                        borderRadius: '50%',
                        width: 22,
                        height: 22,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* 6-Zone Frame System */}
      {showFrame && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10, gridColumn: section === 'frame' ? '1 / -1' : undefined }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Frame size={16} style={{ color: 'var(--indigo)' }} />
              <h3 style={{ fontSize: 15 }}>Advanced Frame / Jacket System</h3>
            </div>
            <div className="wrap-row">
              {ZONE_TABS.map((z) => (
                <button
                  key={z.id}
                  type="button"
                  className={`chip ${zone === z.id ? 'active' : ''}`}
                  onClick={() => setZone(z.id)}
                >
                  {z.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 10 }}>
            {zone === 'top' &&
              renderBannerEditor('Top Banner Frame', frame.topBanner, onUpdateTopBanner)}

            {zone === 'bottom' &&
              renderBannerEditor('Bottom Banner Frame', frame.bottomBanner, onUpdateBottomBanner)}

            {zone === 'left' &&
              renderSideOverlayEditor(
                'Left Overlay Area (Drag on Preview or Edit)',
                frame.leftOverlay,
                onUpdateLeftOverlay,
                leftPngInputRef
              )}

            {zone === 'right' &&
              renderSideOverlayEditor(
                'Right Overlay Area (Drag on Preview or Edit)',
                frame.rightOverlay,
                onUpdateRightOverlay,
                rightPngInputRef
              )}

            {zone === 'logo' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>Logo Area (Drag on Preview)</span>
                  <button
                    type="button"
                    className={`chip ${frame.logoArea.enabled ? 'active' : ''}`}
                    onClick={() =>
                      onUpdateFrame({
                        logoArea: { ...frame.logoArea, enabled: !frame.logoArea.enabled }
                      })
                    }
                  >
                    {frame.logoArea.enabled ? 'Visible' : 'Hidden'}
                  </button>
                </div>
                {frame.logoArea.enabled && (
                  <>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Logo badge text"
                        value={frame.logoArea.text}
                        dir="auto"
                        onChange={(e) =>
                          onUpdateFrame({ logoArea: { ...frame.logoArea, text: e.target.value } })
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => logoInputRef.current?.click()}
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        <ImagePlus size={14} /> Upload Logo PNG
                      </button>
                      {frame.logoArea.imageUrl && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() =>
                            onUpdateFrame({ logoArea: { ...frame.logoArea, imageUrl: null } })
                          }
                          style={{ padding: '6px 10px' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <StepperControl
                        label="Logo Size"
                        value={frame.logoArea.size}
                        min={30}
                        max={120}
                        step={6}
                        formatValue={(v) => `${v}px`}
                        onChange={(v) =>
                          onUpdateFrame({ logoArea: { ...frame.logoArea, size: v } })
                        }
                      />
                      <StepperControl
                        label="Logo Opacity"
                        value={frame.logoArea.opacity}
                        min={0.2}
                        max={1}
                        step={0.1}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        onChange={(v) =>
                          onUpdateFrame({ logoArea: { ...frame.logoArea, opacity: v } })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {zone === 'watermark' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Stamp size={15} style={{ color: 'var(--safe)' }} />
                    <span style={{ fontWeight: 700, fontSize: 14 }}>Watermark (Text or Image PNG)</span>
                  </div>
                  <button
                    type="button"
                    className={`chip ${frame.watermark.enabled ? 'active' : ''}`}
                    onClick={() =>
                      onUpdateFrame({
                        watermark: { ...frame.watermark, enabled: !frame.watermark.enabled }
                      })
                    }
                  >
                    {frame.watermark.enabled ? 'Visible' : 'Hidden'}
                  </button>
                </div>
                {frame.watermark.enabled && (
                  <>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="@YourChannelHandle"
                        value={frame.watermark.text}
                        dir="auto"
                        onChange={(e) =>
                          onUpdateFrame({
                            watermark: { ...frame.watermark, text: e.target.value }
                          })
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => watermarkImgInputRef.current?.click()}
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        <ImagePlus size={14} /> Watermark PNG
                      </button>
                      {frame.watermark.imageUrl && (
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() =>
                            onUpdateFrame({ watermark: { ...frame.watermark, imageUrl: null } })
                          }
                          style={{ padding: '6px 10px' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      <StepperControl
                        label="Size"
                        value={frame.watermark.fontSize}
                        min={12}
                        max={40}
                        step={2}
                        formatValue={(v) => `${v}px`}
                        onChange={(v) =>
                          onUpdateFrame({ watermark: { ...frame.watermark, fontSize: v } })
                        }
                      />
                      <StepperControl
                        label="Opacity"
                        value={frame.watermark.opacity}
                        min={0.2}
                        max={1}
                        step={0.1}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        onChange={(v) =>
                          onUpdateFrame({ watermark: { ...frame.watermark, opacity: v } })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {zone === 'frame_png' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>Full-Screen Custom Frame Design PNG</span>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => customFrameInputRef.current?.click()}
                    style={{ minHeight: 34, padding: '5px 11px' }}
                  >
                    <Upload size={14} /> Upload Frame PNG
                  </button>
                </div>
                {frame.customFrameUrl ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      <StepperControl
                        label="Frame Opacity"
                        value={frame.customFrameOpacity}
                        min={0.2}
                        max={1}
                        step={0.1}
                        formatValue={(v) => `${Math.round(v * 100)}%`}
                        onChange={(v) => onUpdateFrame({ customFrameOpacity: v })}
                      />
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onUpdateFrame({ customFrameUrl: null })}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                    Upload any transparent PNG jacket/frame design created in Canva or Photoshop.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Background & Video Area Position/Size Section */}
      {showBackground && (
        <>
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Palette size={16} style={{ color: 'var(--safe)' }} />
              <h3 style={{ fontSize: 15 }}>Reel Background</h3>
            </div>

            <div className="wrap-row">
              {BG_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`chip indigo ${background.mode === m.id ? 'active' : ''}`}
                  onClick={() => onUpdateBackground({ mode: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {background.mode === 'solid' && (
              <div className="wrap-row">
                {COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdateBackground({ solidColor: hex })}
                    aria-label={`Solid color ${hex}`}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: '50%',
                      background: hex,
                      border: background.solidColor === hex ? '2px solid #fff' : '1px solid var(--border)',
                      cursor: 'pointer'
                    }}
                  />
                ))}
                <input
                  type="color"
                  value={background.solidColor}
                  onChange={(e) => onUpdateBackground({ solidColor: e.target.value })}
                  style={{ width: 32, height: 28, border: 'none', background: 'none' }}
                />
              </div>
            )}

            {background.mode === 'gradient' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 8 }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                  Start
                  <input
                    type="color"
                    value={background.gradientStart}
                    onChange={(e) => onUpdateBackground({ gradientStart: e.target.value })}
                    style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                  End
                  <input
                    type="color"
                    value={background.gradientEnd}
                    onChange={(e) => onUpdateBackground({ gradientEnd: e.target.value })}
                    style={{ width: '100%', height: 32, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
                  />
                </label>
                <StepperControl
                  label="Angle"
                  value={background.gradientAngle}
                  min={0}
                  max={360}
                  step={15}
                  formatValue={(v) => `${v}°`}
                  onChange={(v) => onUpdateBackground({ gradientAngle: v })}
                />
              </div>
            )}

            {background.mode === 'image' && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => bgImageInputRef.current?.click()}
                  style={{ flex: 1 }}
                >
                  <ImagePlus size={15} />
                  {background.imageUrl ? 'Replace Background Photo' : 'Upload Background Photo'}
                </button>
                {background.imageUrl && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onUpdateBackground({ mode: 'gradient', imageUrl: null })}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="panel-card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StepperControl
              label="Video Width"
              value={background.videoScale}
              min={0.4}
              max={1}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              presets={[
                { label: '75%', value: 0.75 },
                { label: '90%', value: 0.9 },
                { label: 'Full', value: 1 }
              ]}
              onChange={(v) => onUpdateBackground({ videoScale: v })}
            />
            <StepperControl
              label="Video Height"
              value={background.videoHeightScale ?? (background.videoScale >= 0.99 ? 1 : background.videoScale * 0.88)}
              min={0.35}
              max={1}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              presets={[
                { label: 'Square', value: 0.56 },
                { label: '80%', value: 0.8 },
                { label: 'Full', value: 1 }
              ]}
              onChange={(v) => onUpdateBackground({ videoHeightScale: v })}
            />
            <StepperControl
              label="Move Left/Right"
              value={background.videoOffsetX || 0}
              min={-0.3}
              max={0.3}
              step={0.03}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              presets={[{ label: 'Center', value: 0 }]}
              onChange={(v) => onUpdateBackground({ videoOffsetX: v })}
            />
            <StepperControl
              label="Move Up/Down"
              value={background.videoOffsetY}
              min={-0.3}
              max={0.3}
              step={0.03}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              presets={[{ label: 'Center', value: 0 }]}
              onChange={(v) => onUpdateBackground({ videoOffsetY: v })}
            />
            <StepperControl
              label="Corner Radius"
              value={background.videoCornerRadius}
              min={0}
              max={40}
              step={4}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onUpdateBackground({ videoCornerRadius: v })}
            />
            <StepperControl
              label="Border Width"
              value={background.videoBorderWidth}
              min={0}
              max={10}
              step={1}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onUpdateBackground({ videoBorderWidth: v })}
            />
          </div>
        </>
      )}
    </div>
  );
};
