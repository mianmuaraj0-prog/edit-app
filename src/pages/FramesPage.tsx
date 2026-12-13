import React, { useState } from 'react';
import { Frame, Move, Palette } from 'lucide-react';
import { FrameSystemPanel } from '../components/FrameSystemPanel';
import {
  BackgroundConfig,
  CustomFontAsset,
  FrameSystemConfig,
  HeadlineBannerConfig,
  ReelTemplateId,
  SavedReelTemplate,
  SideOverlaySlotConfig
} from '../types/editor';

interface FramesPageProps {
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

export const FramesPage: React.FC<FramesPageProps> = (props) => {
  const [subSection, setSubSection] = useState<'frame' | 'background'>('frame');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        className="panel-card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          padding: '9px 12px'
        }}
      >
        <div className="wrap-row">
          <button
            type="button"
            className={`chip ${subSection === 'frame' ? 'active' : ''}`}
            onClick={() => setSubSection('frame')}
          >
            <Frame size={13} /> Frame Jackets &amp; Banners
          </button>
          <button
            type="button"
            className={`chip indigo ${subSection === 'background' ? 'active' : ''}`}
            onClick={() => setSubSection('background')}
          >
            <Palette size={13} /> Background &amp; Video Box
          </button>
        </div>
        <span className="badge" style={{ color: 'var(--cyan)', background: 'var(--surface-2)' }}>
          <Move size={11} /> Drag elements directly on preview canvas
        </span>
      </div>

      <FrameSystemPanel section={subSection} {...props} />
    </div>
  );
};

export default FramesPage;
