import React from 'react';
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

interface TemplatesPageProps {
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

export const TemplatesPage: React.FC<TemplatesPageProps> = (props) => {
  return <FrameSystemPanel section="templates" {...props} />;
};

export default TemplatesPage;
