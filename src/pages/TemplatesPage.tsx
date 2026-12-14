import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Film,
  Frame,
  LayoutTemplate,
  Music,
  Sparkles,
  Upload,
  Wand2,
  Zap
} from 'lucide-react';
import { FrameSystemPanel } from '../components/FrameSystemPanel';
import {
  BackgroundConfig,
  CustomFontAsset,
  FrameSystemConfig,
  HeadlineBannerConfig,
  REEL_TEMPLATES,
  ReelTemplateId,
  SavedReelTemplate,
  SideOverlaySlotConfig,
  TemplateClipCount
} from '../types/editor';

interface TemplatesPageProps {
  clipCount: number;
  isAutoBuilding: boolean;
  isImporting: boolean;
  selectedTemplateId: ReelTemplateId;
  savedTemplates: SavedReelTemplate[];
  customFonts: CustomFontAsset[];
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  onUploadFiles: (files: FileList | null) => void;
  onAutoBuildTemplateCount: (count: TemplateClipCount) => void;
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
  onOpenFrameWindow: () => void;
  onReturnToEditor: () => void;
}

const CLIP_COUNT_PRESETS: Array<{
  count: TemplateClipCount;
  title: string;
  desc: string;
  badge: string;
}> = [
  { count: 1, title: '1 Clip Story', desc: 'Single-take lecture, podcast, or news speech with clean framing & captions', badge: 'Speech' },
  { count: 2, title: '2 Clips Split', desc: 'Hook intro + main highlight cut with smooth transition & music', badge: 'Fast Hook' },
  { count: 5, title: '5 Clips Reel', desc: 'Balanced 5-beat storytelling reel with zoom pops & auto subtitles', badge: 'Popular' },
  { count: 10, title: '10 Clips Beat Sync', desc: 'Dynamic 10-cut montage snapped directly to music BPM', badge: 'Viral' },
  { count: 20, title: '20 Clips Montage', desc: 'High-energy rapid highlight reel with speed ramps & flash cuts', badge: 'Montage' },
  { count: 50, title: '50 Clips Hypercut', desc: 'Ultra-fast 50-slot visual montage automatically sliced from your footage', badge: 'Max Cut' }
];

export const TemplatesPage: React.FC<TemplatesPageProps> = ({
  clipCount,
  isAutoBuilding,
  isImporting,
  selectedTemplateId,
  savedTemplates,
  customFonts,
  frame,
  background,
  onUploadFiles,
  onAutoBuildTemplateCount,
  onSelectTemplate,
  onApplySavedTemplate,
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
  onUpdateFrame,
  onUpdateTopBanner,
  onUpdateBottomBanner,
  onUpdateLeftOverlay,
  onUpdateRightOverlay,
  onUpdateBackground,
  onOpenFrameWindow,
  onReturnToEditor
}) => {
  const [selectedCount, setSelectedCount] = useState<TemplateClipCount>(5);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const activeTpl = REEL_TEMPLATES.find((t) => t.id === selectedTemplateId) || REEL_TEMPLATES[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 1380, margin: '0 auto', width: '100%' }}>
      <input
        ref={uploadInputRef}
        type="file"
        accept="video/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          onUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Page Header */}
      <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn btn-ghost" onClick={onReturnToEditor}>
            <ArrowLeft size={15} /> Back to Editor
          </button>
          <div>
            <h2 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
              <LayoutTemplate size={18} style={{ color: 'var(--coral)' }} />
              Smart Multi-Clip Reel Templates
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Pick 1 to 50 clip pacing + style template — AI automatically cuts, beat-aligns, adds transitions &amp; music
            </div>
          </div>
        </div>

        <div className="wrap-row">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onOpenFrameWindow}
          >
            <Frame size={14} /> Customize Frame / Banners
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={isImporting}
            onClick={() => uploadInputRef.current?.click()}
          >
            <Upload size={14} /> {clipCount > 0 ? `Add More Clips (${clipCount} loaded)` : 'Upload Clips'}
          </button>
        </div>
      </div>

      {/* Step 1: Clip Count Preset Cards (1, 2, 5, 10, 20, 50 Clips) */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Film size={16} style={{ color: 'var(--indigo)' }} />
            <h3 style={{ fontSize: 16 }}>1. Choose Clip Count Preset</h3>
          </div>
          <span className="badge" style={{ color: 'var(--cyan)' }}>
            Selected: {selectedCount} {selectedCount === 1 ? 'Clip' : 'Clips'} · Style: {activeTpl.label}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 9 }}>
          {CLIP_COUNT_PRESETS.map((preset) => {
            const active = selectedCount === preset.count;
            return (
              <button
                key={preset.count}
                type="button"
                onClick={() => setSelectedCount(preset.count)}
                style={{
                  textAlign: 'left',
                  padding: '12px',
                  borderRadius: 13,
                  background: active ? 'rgba(255, 94, 58, 0.14)' : 'var(--surface-2)',
                  border: active ? '2px solid var(--coral)' : '1px solid var(--border)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, fontSize: 15, color: active ? '#ffd9cf' : 'var(--text)' }}>
                    {preset.title}
                  </span>
                  <span className="badge" style={{ background: active ? 'var(--coral)' : 'var(--surface-3)', color: active ? '#fff' : 'var(--text-muted)' }}>
                    {preset.badge}
                  </span>
                </div>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                  {preset.desc}
                </span>
              </button>
            );
          })}
        </div>

        {/* Auto-Build Action Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 13,
            background: 'var(--surface-2)',
            border: '1px solid var(--border)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Zap size={18} style={{ color: 'var(--safe)' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>
                AI Auto-Build {selectedCount}-Clip {activeTpl.label} Reel
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Automatically slices footage, aligns to beat, adds transitions, music &amp; captions
              </div>
            </div>
          </div>

          {clipCount === 0 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => uploadInputRef.current?.click()}
              style={{ minHeight: 44 }}
            >
              <Upload size={15} /> Upload Footage First
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              disabled={isAutoBuilding}
              onClick={() => onAutoBuildTemplateCount(selectedCount)}
              style={{ minHeight: 44, padding: '8px 18px', fontSize: 14 }}
            >
              <Wand2 size={16} />
              {isAutoBuilding
                ? `Building ${selectedCount}-Clip Reel...`
                : `Auto-Create ${selectedCount}-Clip Reel`}
            </button>
          )}
        </div>
      </div>

      {/* Step 2: Built-In Style & Custom Frame Templates */}
      <FrameSystemPanel
        section="templates"
        selectedTemplateId={selectedTemplateId}
        savedTemplates={savedTemplates}
        customFonts={customFonts}
        frame={frame}
        background={background}
        onSelectTemplate={onSelectTemplate}
        onApplySavedTemplate={onApplySavedTemplate}
        onSaveCustomTemplate={onSaveCustomTemplate}
        onDeleteCustomTemplate={onDeleteCustomTemplate}
        onUpdateFrame={onUpdateFrame}
        onUpdateTopBanner={onUpdateTopBanner}
        onUpdateBottomBanner={onUpdateBottomBanner}
        onUpdateLeftOverlay={onUpdateLeftOverlay}
        onUpdateRightOverlay={onUpdateRightOverlay}
        onUpdateBackground={onUpdateBackground}
      />

      <div className="panel-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-muted)' }}>
          <Music size={15} style={{ color: 'var(--safe)' }} />
          Every template automatically matches BPM beat cuts, royalty-free music, and Urdu/English headlines.
        </div>
        <button type="button" className="btn btn-secondary" onClick={onReturnToEditor}>
          <Sparkles size={14} /> Go to Studio Timeline
        </button>
      </div>
    </div>
  );
};

export default TemplatesPage;
