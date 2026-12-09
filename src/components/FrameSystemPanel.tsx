import React, { useRef, useState } from 'react';
import {
  BookmarkPlus,
  Frame,
  ImagePlus,
  LayoutTemplate,
  Palette,
  Sparkles,
  Stamp,
  Trash2,
  Upload
} from 'lucide-react';
import {
  BackgroundConfig,
  BackgroundMode,
  FONT_FAMILIES,
  FontFamilyKey,
  FrameSystemConfig,
  HeadlineBannerConfig,
  REEL_TEMPLATES,
  ReelTemplateId,
  SavedReelTemplate,
  SideOverlaySlotConfig
} from '../types/editor';

interface FrameSystemPanelProps {
  selectedTemplateId: ReelTemplateId;
  savedTemplates: SavedReelTemplate[];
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
  | 'frame_png'
  | 'background';

const ZONE_TABS: Array<{ id: FrameZoneTab; label: string }> = [
  { id: 'top', label: 'Top Banner' },
  { id: 'bottom', label: 'Bottom Banner' },
  { id: 'left', label: 'Left Overlay' },
  { id: 'right', label: 'Right Overlay' },
  { id: 'logo', label: 'Logo Area' },
  { id: 'watermark', label: 'Watermark' },
  { id: 'frame_png', label: 'Custom Frame PNG' },
  { id: 'background', label: 'Background' }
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
  selectedTemplateId,
  savedTemplates,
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
  const leftPngInputRef = useRef<HTMLInputElement | null>(null);
  const rightPngInputRef = useRef<HTMLInputElement | null>(null);

  const readFileAsUrl = (files: FileList | null, cb: (url: string) => void) => {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        cb(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const renderBannerEditor = (
    title: string,
    banner: HeadlineBannerConfig,
    onChange: (patch: Partial<HeadlineBannerConfig>) => void
  ) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>{title}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`chip indigo ${banner.tickerScroll ? 'active' : ''}`}
            onClick={() => onChange({ tickerScroll: !banner.tickerScroll })}
          >
            {banner.tickerScroll ? 'Ticker Scroll On' : 'Static Banner'}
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
              placeholder="Badge Tag (e.g. BREAKING)"
              value={banner.tag}
              dir="auto"
              onChange={(e) => onChange({ tag: e.target.value })}
            />
            <input
              type="text"
              className="input-field"
              placeholder="Type Urdu, Arabic, or English text..."
              value={banner.text}
              dir="auto"
              onChange={(e) => onChange({ text: e.target.value })}
            />
          </div>

          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Font (Urdu / Arabic / English)</div>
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
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Size ({banner.fontSize}px)</div>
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
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Stroke ({banner.strokeWidth}px)</div>
              <input
                type="range"
                min={0}
                max={8}
                step={1}
                value={banner.strokeWidth}
                onChange={(e) => onChange({ strokeWidth: parseInt(e.target.value, 10) })}
              />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Shadow ({banner.shadowBlur}px)</div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={banner.shadowBlur}
                onChange={(e) => onChange({ shadowBlur: parseInt(e.target.value, 10) })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Banner BG
              <input
                type="color"
                value={banner.bgColor.startsWith('#') ? banner.bgColor : '#0c3b2e'}
                onChange={(e) => onChange({ bgColor: e.target.value })}
                style={{ width: '100%', height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Text Color
              <input
                type="color"
                value={banner.textColor.startsWith('#') ? banner.textColor : '#ffffff'}
                onChange={(e) => onChange({ textColor: e.target.value })}
                style={{ width: '100%', height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Accent / Stroke
              <input
                type="color"
                value={banner.accentColor.startsWith('#') ? banner.accentColor : '#d4af37'}
                onChange={(e) => onChange({ accentColor: e.target.value })}
                style={{ width: '100%', height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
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
                title="Remove custom PNG"
                style={{ padding: '6px 10px' }}
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>

          <div className="scroll-row">
            {(Object.keys(FONT_FAMILIES) as FontFamilyKey[]).map((fk) => (
              <button
                key={fk}
                type="button"
                className={`chip indigo ${slot.fontFamily === fk ? 'active' : ''}`}
                onClick={() => onChange({ fontFamily: fk })}
              >
                {FONT_FAMILIES[fk].label}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Vertical Y ({Math.round(slot.y * 100)}%)</div>
              <input
                type="range"
                min={0.2}
                max={0.78}
                step={0.02}
                value={slot.y}
                onChange={(e) => onChange({ y: parseFloat(e.target.value) })}
              />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Size ({slot.fontSize}px)</div>
              <input
                type="range"
                min={12}
                max={32}
                step={1}
                value={slot.fontSize}
                onChange={(e) => onChange({ fontSize: parseInt(e.target.value, 10) })}
              />
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Stroke ({slot.strokeWidth}px)</div>
              <input
                type="range"
                min={0}
                max={6}
                step={1}
                value={slot.strokeWidth}
                onChange={(e) => onChange({ strokeWidth: parseInt(e.target.value, 10) })}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Badge Color
              <input
                type="color"
                value={slot.bgColor.startsWith('#') ? slot.bgColor : '#b91c1c'}
                onChange={(e) => onChange({ bgColor: e.target.value })}
                style={{ width: '100%', height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              Text Color
              <input
                type="color"
                value={slot.textColor.startsWith('#') ? slot.textColor : '#ffffff'}
                onChange={(e) => onChange({ textColor: e.target.value })}
                style={{ width: '100%', height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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

      {/* 8 Built-in Templates + Save Custom Templates */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <LayoutTemplate size={17} style={{ color: 'var(--coral)' }} />
            <h3 style={{ fontSize: 16 }}>Studio Templates (8 Presets + Saved)</h3>
          </div>
          <span className="badge">{REEL_TEMPLATES.length} Built-In</span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))',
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
                  padding: '9px 11px',
                  borderRadius: 12,
                  background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                  border: active ? `1.5px solid ${tpl.accent}` : '1px solid var(--border)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 12, color: active ? tpl.accent : 'var(--text)' }}>
                    {tpl.label}
                  </span>
                  <span className="badge" style={{ fontSize: 10 }}>
                    {tpl.category}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.25 }}>
                  {tpl.description}
                </span>
              </button>
            );
          })}
        </div>

        {/* Save Current Frame + Background as Custom Template */}
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <input
            type="text"
            className="input-field"
            placeholder="Name your custom frame template..."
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
            <BookmarkPlus size={15} />
            Save Template
          </button>
        </div>

        {savedTemplates.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>My Saved Templates ({savedTemplates.length})</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
                      width: 24,
                      height: 24,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 6-Zone Reel Frame System Editor */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Frame size={17} style={{ color: 'var(--indigo)' }} />
            <h3 style={{ fontSize: 16 }}>6-Zone Reel Frame System</h3>
          </div>
          <span className="badge" style={{ color: 'var(--cyan)' }}>
            Urdu · Arabic · English
          </span>
        </div>

        {/* Zone Switcher */}
        <div className="scroll-row">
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

        {/* Active Zone Controls */}
        <div style={{ background: 'var(--surface-2)', borderRadius: 14, padding: 12 }}>
          {zone === 'top' &&
            renderBannerEditor('Top Banner Frame', frame.topBanner, onUpdateTopBanner)}

          {zone === 'bottom' &&
            renderBannerEditor('Bottom Banner Frame', frame.bottomBanner, onUpdateBottomBanner)}

          {zone === 'left' &&
            renderSideOverlayEditor(
              'Left Overlay Area (Text or PNG)',
              frame.leftOverlay,
              onUpdateLeftOverlay,
              leftPngInputRef
            )}

          {zone === 'right' &&
            renderSideOverlayEditor(
              'Right Overlay Area (Text or PNG)',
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
                      placeholder="Logo badge text (e.g. 🌙 NOOR)"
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
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Size ({frame.logoArea.size}px)
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={120}
                        step={2}
                        value={frame.logoArea.size}
                        onChange={(e) =>
                          onUpdateFrame({
                            logoArea: { ...frame.logoArea, size: parseInt(e.target.value, 10) }
                          })
                        }
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Opacity ({Math.round(frame.logoArea.opacity * 100)}%)
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={1}
                        step={0.05}
                        value={frame.logoArea.opacity}
                        onChange={(e) =>
                          onUpdateFrame({
                            logoArea: { ...frame.logoArea, opacity: parseFloat(e.target.value) }
                          })
                        }
                      />
                    </div>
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
                  <span style={{ fontWeight: 700, fontSize: 14 }}>Watermark Area (Drag on Preview)</span>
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
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Size ({frame.watermark.fontSize}px)
                      </div>
                      <input
                        type="range"
                        min={12}
                        max={36}
                        step={1}
                        value={frame.watermark.fontSize}
                        onChange={(e) =>
                          onUpdateFrame({
                            watermark: { ...frame.watermark, fontSize: parseInt(e.target.value, 10) }
                          })
                        }
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Opacity ({Math.round(frame.watermark.opacity * 100)}%)
                      </div>
                      <input
                        type="range"
                        min={0.15}
                        max={1}
                        step={0.05}
                        value={frame.watermark.opacity}
                        onChange={(e) =>
                          onUpdateFrame({
                            watermark: { ...frame.watermark, opacity: parseFloat(e.target.value) }
                          })
                        }
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {zone === 'frame_png' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Full-Screen Custom Frame PNG</span>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => customFrameInputRef.current?.click()}
                  style={{ minHeight: 36, padding: '6px 12px' }}
                >
                  <Upload size={14} />
                  Upload Frame PNG
                </button>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                Upload any transparent 9:16 or 16:9 Canva/Photoshop frame border PNG — rendered above the video layer.
              </p>
              {frame.customFrameUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      Frame Opacity ({Math.round(frame.customFrameOpacity * 100)}%)
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={frame.customFrameOpacity}
                      onChange={(e) =>
                        onUpdateFrame({ customFrameOpacity: parseFloat(e.target.value) })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => onUpdateFrame({ customFrameUrl: null })}
                  >
                    <Trash2 size={14} /> Remove Frame
                  </button>
                </div>
              )}
            </div>
          )}

          {zone === 'background' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Palette size={15} style={{ color: 'var(--safe)' }} />
                <span style={{ fontWeight: 700, fontSize: 14 }}>Editable Reel Background &amp; Video Inset</span>
              </div>

              <div className="scroll-row">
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
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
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
                    style={{ width: 34, height: 28, border: 'none', background: 'none' }}
                  />
                </div>
              )}

              {background.mode === 'gradient' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                    Start Color
                    <input
                      type="color"
                      value={background.gradientStart}
                      onChange={(e) => onUpdateBackground({ gradientStart: e.target.value })}
                      style={{ width: '100%', height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--text-muted)' }}>
                    End Color
                    <input
                      type="color"
                      value={background.gradientEnd}
                      onChange={(e) => onUpdateBackground({ gradientEnd: e.target.value })}
                      style={{ width: '100%', height: 34, borderRadius: 8, border: '1px solid var(--border)', background: 'none' }}
                    />
                  </label>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Angle ({background.gradientAngle}°)</div>
                    <input
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={background.gradientAngle}
                      onChange={(e) => onUpdateBackground({ gradientAngle: parseInt(e.target.value, 10) })}
                    />
                  </div>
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
                    {background.imageUrl ? 'Replace Background Image' : 'Upload Background Image'}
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Video Frame Size</span>
                    <span className="font-mono">{Math.round(background.videoScale * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.55}
                    max={1}
                    step={0.01}
                    value={background.videoScale}
                    onChange={(e) => onUpdateBackground({ videoScale: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Rounded Corners</span>
                    <span className="font-mono">{background.videoCornerRadius}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={2}
                    value={background.videoCornerRadius}
                    onChange={(e) =>
                      onUpdateBackground({ videoCornerRadius: parseInt(e.target.value, 10) })
                    }
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Video Y Offset</span>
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
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 2 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Border Width</span>
                    <span className="font-mono">{background.videoBorderWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={background.videoBorderWidth}
                    onChange={(e) =>
                      onUpdateBackground({ videoBorderWidth: parseInt(e.target.value, 10) })
                    }
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-muted)' }}>
          <Sparkles size={13} style={{ color: 'var(--coral)' }} />
          All 6 frame zones render live in preview &amp; export up to 4K!
        </div>
      </div>
    </div>
  );
};
