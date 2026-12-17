import React, { useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  FlipHorizontal,
  Italic,
  Loader2,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  UserPlus,
  Wand2
} from 'lucide-react';
import {
  JACKET_LANGUAGES,
  JACKET_STUDIO_FONTS,
  JacketFontKey,
  JacketLanguage,
  JacketPhotoLayer,
  JacketTextLayer,
  JacketTextRole,
  PhotoCropShape,
  PhotoRole
} from '../types/jacketStudio';
import { TEXT_COLOR_SWATCHES } from '../types/jackets';
import { StepperControl } from './StepperControl';

interface JacketPhotoControlsProps {
  photos: JacketPhotoLayer[];
  selectedLayerId: string | null;
  onUploadPhoto: (file: File, role: PhotoRole) => void;
  onSelectLayer: (id: string) => void;
  onUpdatePhoto: (id: string, patch: Partial<JacketPhotoLayer>) => void;
  onRerunBgRemoval: (id: string, tightness: number) => void;
  onDeletePhoto: (id: string) => void;
}

export const JacketPhotoControls: React.FC<JacketPhotoControlsProps> = ({
  photos,
  selectedLayerId,
  onUploadPhoto,
  onSelectLayer,
  onUpdatePhoto,
  onRerunBgRemoval,
  onDeletePhoto
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const pendingRoleRef = useRef<PhotoRole>('host');

  const triggerPhotoPick = (role: PhotoRole) => {
    pendingRoleRef.current = role;
    if (fileRef.current) {
      fileRef.current.value = '';
      fileRef.current.click();
    }
  };

  const activePhoto =
    photos.find((p) => p.id === selectedLayerId) || photos[photos.length - 1] || null;

  return (
    <div className="studio-panel-stack">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUploadPhoto(file, pendingRoleRef.current);
        }}
      />

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="panel-title-row" style={{ marginBottom: 0 }}>
          <UserPlus size={17} style={{ color: 'var(--safe)' }} />
          <span>Host / Guest Photos + AI Background Remover</span>
        </div>

        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45 }}>
          Upload any Host, Guest, or Speaker photo — AI automatically detects the person, removes the background, and creates a transparent cutout you can drag anywhere.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ minHeight: 44 }}
            onClick={() => triggerPhotoPick('host')}
          >
            <UserPlus size={15} /> Upload Host Photo
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ minHeight: 44 }}
            onClick={() => triggerPhotoPick('guest')}
          >
            <UserPlus size={15} /> Upload Guest Photo
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 42 }}
            onClick={() => triggerPhotoPick('speaker')}
          >
            <Plus size={15} /> Speaker Photo
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ minHeight: 42 }}
            onClick={() => triggerPhotoPick('other')}
          >
            <Plus size={15} /> Additional Photo
          </button>
        </div>

        {photos.length > 0 && (
          <div>
            <label className="field-label">Uploaded Photos ({photos.length})</label>
            <div className="wrap-row">
              {photos.map((ph) => (
                <button
                  key={ph.id}
                  type="button"
                  className={`chip ${activePhoto?.id === ph.id ? 'active' : ''}`}
                  onClick={() => onSelectLayer(ph.id)}
                >
                  {ph.bgRemovalStatus === 'processing' && <Loader2 size={12} className="spin" />}
                  {ph.name} ({ph.role})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {activePhoto && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13.5 }}>{activePhoto.name}</strong>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {activePhoto.bgRemovalStatus === 'processing' ? (
                <span className="badge" style={{ color: '#fde68a' }}>
                  <Loader2 size={11} className="spin" /> Removing Background...
                </span>
              ) : (
                <span className="badge safe">{activePhoto.bgRemovalMethod || 'Cutout Ready'}</span>
              )}
              <button
                type="button"
                className="btn btn-danger"
                style={{ minHeight: 36, padding: '4px 10px' }}
                onClick={() => onDeletePhoto(activePhoto.id)}
                aria-label="Delete photo"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {/* Cutout Toggle + Re-run */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${activePhoto.useCutout ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1, minHeight: 42 }}
              disabled={!activePhoto.cutoutUrl}
              onClick={() => onUpdatePhoto(activePhoto.id, { useCutout: !activePhoto.useCutout })}
            >
              <Scissors size={15} />
              {activePhoto.useCutout ? 'AI Cutout: ON' : 'Original Photo'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: 42 }}
              disabled={activePhoto.bgRemovalStatus === 'processing'}
              onClick={() => onRerunBgRemoval(activePhoto.id, 0.52)}
            >
              <Wand2 size={15} /> Refine Cutout
            </button>
          </div>

          {/* Quick Jacket Placement */}
          <div>
            <label className="field-label">Quick Place Inside Jacket</label>
            <div className="wrap-row">
              <button
                type="button"
                className="chip"
                onClick={() => onUpdatePhoto(activePhoto.id, { x: 0.14, y: 0.1 })}
              >
                Top Left
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => onUpdatePhoto(activePhoto.id, { x: 0.86, y: 0.1 })}
              >
                Top Right
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => onUpdatePhoto(activePhoto.id, { x: 0.15, y: 0.88 })}
              >
                Bottom Left
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => onUpdatePhoto(activePhoto.id, { x: 0.85, y: 0.88 })}
              >
                Bottom Right
              </button>
            </div>
          </div>

          {/* Crop Shape */}
          <div>
            <label className="field-label">Frame / Crop Shape</label>
            <div className="wrap-row">
              {(['free', 'circle', 'rounded'] as PhotoCropShape[]).map((shape) => (
                <button
                  key={shape}
                  type="button"
                  className={`chip ${activePhoto.cropShape === shape ? 'active' : ''}`}
                  onClick={() => onUpdatePhoto(activePhoto.id, { cropShape: shape })}
                >
                  {shape === 'free' ? 'Free Cutout' : shape === 'circle' ? 'Circle Badge' : 'Rounded Card'}
                </button>
              ))}
              <button
                type="button"
                className={`chip ${activePhoto.flipX ? 'active' : ''}`}
                onClick={() => onUpdatePhoto(activePhoto.id, { flipX: !activePhoto.flipX })}
              >
                <FlipHorizontal size={13} /> Flip
              </button>
            </div>
          </div>

          {/* Size & Rotation */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StepperControl
              label="Photo Size"
              value={Math.round(activePhoto.scale * 100)}
              min={10}
              max={65}
              step={3}
              formatValue={(v) => `${v}%`}
              onChange={(pct) => onUpdatePhoto(activePhoto.id, { scale: Number((pct / 100).toFixed(2)) })}
            />
            <StepperControl
              label="Rotate"
              value={activePhoto.rotation}
              min={-180}
              max={180}
              step={10}
              formatValue={(v) => `${v}°`}
              onChange={(rotation) => onUpdatePhoto(activePhoto.id, { rotation })}
            />
          </div>

          {/* Crop Edges */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StepperControl
              label="Crop Bottom"
              value={Math.round(activePhoto.cropBottom * 100)}
              min={0}
              max={40}
              step={5}
              formatValue={(v) => `${v}%`}
              onChange={(pct) => onUpdatePhoto(activePhoto.id, { cropBottom: Number((pct / 100).toFixed(2)) })}
            />
            <StepperControl
              label="Crop Sides"
              value={Math.round(activePhoto.cropLeft * 100)}
              min={0}
              max={35}
              step={5}
              formatValue={(v) => `${v}%`}
              onChange={(pct) =>
                onUpdatePhoto(activePhoto.id, {
                  cropLeft: Number((pct / 100).toFixed(2)),
                  cropRight: Number((pct / 100).toFixed(2))
                })
              }
            />
          </div>

          {/* Outline, Shadow & Glowing Border */}
          <div className="color-pickers-row">
            <div style={{ flex: 1 }}>
              <label className="field-label">Outline &amp; Glow Color</label>
              <div className="swatch-row">
                {['#ffffff', '#facc15', '#2ad4e8', '#ff5e3a', '#18d69b'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    className={`swatch-dot ${activePhoto.outlineColor.toLowerCase() === hex ? 'active' : ''}`}
                    style={{ background: hex }}
                    onClick={() =>
                      onUpdatePhoto(activePhoto.id, { outlineColor: hex, glowColor: hex })
                    }
                    aria-label={`Photo outline color ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  className="swatch-native"
                  value={activePhoto.outlineColor}
                  onChange={(e) =>
                    onUpdatePhoto(activePhoto.id, {
                      outlineColor: e.target.value,
                      glowColor: e.target.value
                    })
                  }
                  aria-label="Custom photo outline color"
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="button"
                className={`btn ${activePhoto.glowEnabled ? 'btn-primary' : 'btn-ghost'}`}
                style={{ minHeight: 42 }}
                onClick={() =>
                  onUpdatePhoto(activePhoto.id, { glowEnabled: !activePhoto.glowEnabled })
                }
              >
                <Sparkles size={14} /> Glow: {activePhoto.glowEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StepperControl
              label="Outline Width"
              value={activePhoto.outlineWidth}
              min={0}
              max={12}
              step={1}
              formatValue={(v) => `${v}px`}
              onChange={(outlineWidth) => onUpdatePhoto(activePhoto.id, { outlineWidth })}
            />
            <StepperControl
              label="Opacity"
              value={Math.round(activePhoto.opacity * 100)}
              min={15}
              max={100}
              step={5}
              formatValue={(v) => `${v}%`}
              onChange={(pct) => onUpdatePhoto(activePhoto.id, { opacity: Number((pct / 100).toFixed(2)) })}
            />
          </div>
        </div>
      )}
    </div>
  );
};

interface JacketTextControlsProps {
  texts: JacketTextLayer[];
  selectedLayerId: string | null;
  onAddText: (role: JacketTextRole, language: JacketLanguage) => void;
  onSelectLayer: (id: string) => void;
  onUpdateText: (id: string, patch: Partial<JacketTextLayer>) => void;
  onDeleteText: (id: string) => void;
}

const TEXT_ROLE_BUTTONS: Array<{ role: JacketTextRole; label: string }> = [
  { role: 'headline', label: '+ Headline' },
  { role: 'islamic_title', label: '+ Islamic Title' },
  { role: 'breaking', label: '+ Breaking News' },
  { role: 'host_name', label: '+ Host Name' },
  { role: 'guest_name', label: '+ Guest Name' },
  { role: 'social_handle', label: '+ Page Handle' }
];

export const JacketTextControls: React.FC<JacketTextControlsProps> = ({
  texts,
  selectedLayerId,
  onAddText,
  onSelectLayer,
  onUpdateText,
  onDeleteText
}) => {
  const [newLang, setNewLang] = React.useState<JacketLanguage>('urdu');
  const activeText = texts.find((t) => t.id === selectedLayerId) || texts[0] || null;

  return (
    <div className="studio-panel-stack">
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div className="panel-title-row" style={{ marginBottom: 0 }}>
          <Sparkles size={17} style={{ color: 'var(--amber)' }} />
          <span>Professional Multi-Language Text Studio</span>
        </div>

        {/* Language Quick Selector */}
        <div>
          <label className="field-label">Language for New Text (RTL &amp; LTR Supported)</label>
          <div className="wrap-row">
            {JACKET_LANGUAGES.map((lang) => (
              <button
                key={lang.id}
                type="button"
                className={`chip ${newLang === lang.id ? 'active' : ''}`}
                onClick={() => setNewLang(lang.id)}
              >
                {lang.label} ({lang.native})
              </button>
            ))}
          </div>
        </div>

        {/* Quick Role Add Buttons */}
        <div className="wrap-row">
          {TEXT_ROLE_BUTTONS.map((btn) => (
            <button
              key={btn.role}
              type="button"
              className="btn btn-secondary"
              style={{ minHeight: 38, padding: '6px 11px', fontSize: 12 }}
              onClick={() => onAddText(btn.role, newLang)}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {texts.length > 0 && (
          <div>
            <label className="field-label">Text Layers ({texts.length}) — Click to Edit</label>
            <div className="wrap-row">
              {texts.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`chip ${activeText?.id === t.id ? 'active' : ''}`}
                  onClick={() => onSelectLayer(t.id)}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {activeText && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontSize: 13.5 }}>{activeText.name}</strong>
            <button
              type="button"
              className="btn btn-danger"
              style={{ minHeight: 36, padding: '4px 10px' }}
              onClick={() => onDeleteText(activeText.id)}
              aria-label="Delete text layer"
            >
              <Trash2 size={14} />
            </button>
          </div>

          <textarea
            className="input-field jacket-textarea"
            dir="auto"
            rows={2}
            value={activeText.text}
            placeholder="اردو، العربية، ਪੰਜਾਬੀ، हिन्दी یا English یہاں لکھیں..."
            onChange={(e) => onUpdateText(activeText.id, { text: e.target.value })}
          />

          {/* Font Family */}
          <div>
            <label className="field-label">Font</label>
            <div className="wrap-row">
              {JACKET_STUDIO_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip ${activeText.fontFamily === f.id ? 'active' : ''}`}
                  onClick={() => onUpdateText(activeText.id, { fontFamily: f.id as JacketFontKey })}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Alignment, Bold, Italic, Pill Badge */}
          <div className="wrap-row">
            <button
              type="button"
              className={`chip ${activeText.align === 'left' ? 'active' : ''}`}
              onClick={() => onUpdateText(activeText.id, { align: 'left' })}
              aria-label="Align left"
            >
              <AlignLeft size={14} />
            </button>
            <button
              type="button"
              className={`chip ${activeText.align === 'center' ? 'active' : ''}`}
              onClick={() => onUpdateText(activeText.id, { align: 'center' })}
              aria-label="Align center"
            >
              <AlignCenter size={14} />
            </button>
            <button
              type="button"
              className={`chip ${activeText.align === 'right' ? 'active' : ''}`}
              onClick={() => onUpdateText(activeText.id, { align: 'right' })}
              aria-label="Align right"
            >
              <AlignRight size={14} />
            </button>
            <button
              type="button"
              className={`chip ${activeText.bold ? 'active' : ''}`}
              onClick={() => onUpdateText(activeText.id, { bold: !activeText.bold })}
            >
              <Bold size={13} /> Bold
            </button>
            <button
              type="button"
              className={`chip ${activeText.italic ? 'active' : ''}`}
              onClick={() => onUpdateText(activeText.id, { italic: !activeText.italic })}
            >
              <Italic size={13} /> Italic
            </button>
            <button
              type="button"
              className={`chip indigo ${activeText.bgPillEnabled ? 'active' : ''}`}
              onClick={() => onUpdateText(activeText.id, { bgPillEnabled: !activeText.bgPillEnabled })}
            >
              Badge Box
            </button>
          </div>

          {/* Solid or Gradient Text Color */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="field-label" style={{ marginBottom: 0 }}>
                {activeText.gradientEnabled ? 'Gradient Text Colors' : 'Text Color'}
              </label>
              <button
                type="button"
                className={`chip indigo ${activeText.gradientEnabled ? 'active' : ''}`}
                onClick={() =>
                  onUpdateText(activeText.id, { gradientEnabled: !activeText.gradientEnabled })
                }
              >
                Gradient Text: {activeText.gradientEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div className="swatch-row">
              {TEXT_COLOR_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`swatch-dot ${activeText.color.toLowerCase() === hex ? 'active' : ''}`}
                  style={{ background: hex }}
                  onClick={() =>
                    onUpdateText(activeText.id, { color: hex, gradientStart: hex })
                  }
                  aria-label={`Text color ${hex}`}
                />
              ))}
              <input
                type="color"
                className="swatch-native"
                value={activeText.gradientEnabled ? activeText.gradientStart : activeText.color}
                onChange={(e) =>
                  onUpdateText(
                    activeText.id,
                    activeText.gradientEnabled
                      ? { gradientStart: e.target.value, color: e.target.value }
                      : { color: e.target.value }
                  )
                }
                aria-label="Primary text color"
              />
              {activeText.gradientEnabled && (
                <>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>→</span>
                  <input
                    type="color"
                    className="swatch-native"
                    value={activeText.gradientEnd}
                    onChange={(e) => onUpdateText(activeText.id, { gradientEnd: e.target.value })}
                    aria-label="Gradient end color"
                  />
                </>
              )}
              {activeText.bgPillEnabled && (
                <>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 6 }}>Box:</span>
                  <input
                    type="color"
                    className="swatch-native"
                    value={activeText.bgPillColor}
                    onChange={(e) => onUpdateText(activeText.id, { bgPillColor: e.target.value })}
                    aria-label="Text badge background color"
                  />
                </>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StepperControl
              label="Font Size"
              value={activeText.fontSize}
              min={14}
              max={84}
              step={2}
              formatValue={(v) => `${v}px`}
              onChange={(fontSize) => onUpdateText(activeText.id, { fontSize })}
            />
            <StepperControl
              label="Text Stroke"
              value={activeText.strokeWidth}
              min={0}
              max={10}
              step={1}
              formatValue={(v) => `${v}px`}
              onChange={(strokeWidth) => onUpdateText(activeText.id, { strokeWidth })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <StepperControl
              label="Text Shadow"
              value={activeText.shadowBlur}
              min={0}
              max={24}
              step={2}
              formatValue={(v) => `${v}px`}
              onChange={(shadowBlur) => onUpdateText(activeText.id, { shadowBlur })}
            />
            <StepperControl
              label="Rotate"
              value={activeText.rotation}
              min={-180}
              max={180}
              step={5}
              formatValue={(v) => `${v}°`}
              onChange={(rotation) => onUpdateText(activeText.id, { rotation })}
            />
          </div>
        </div>
      )}
    </div>
  );
};
