import React from 'react';
import { TextAndCaptionsPanel } from '../components/TextAndCaptionsPanel';
import {
  CaptionSegment,
  CaptionStyleConfig,
  CustomFontAsset,
  HeadlineLanguage,
  ImageOverlay,
  MotionGraphicItem,
  StickerOverlay,
  TextOverlay,
  VideoOverlayClip
} from '../types/editor';

interface CaptionsPageProps {
  headlineLanguage: HeadlineLanguage;
  onSelectLanguage: (lang: HeadlineLanguage) => void;
  totalDurationSec: number;
  playheadSec: number;
  overlays: TextOverlay[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  motionGraphics: MotionGraphicItem[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  captionStyle: CaptionStyleConfig;
  customFonts: CustomFontAsset[];
  burnCaptions: boolean;
  isGeneratingCaptions: boolean;
  onAddOverlay: (overlay: TextOverlay) => void;
  onRemoveOverlay: (id: string) => void;
  onAddVideoOverlay: (ov: VideoOverlayClip) => void;
  onUpdateVideoOverlay: (id: string, patch: Partial<VideoOverlayClip>) => void;
  onRemoveVideoOverlay: (id: string) => void;
  onAddImageOverlay: (img: ImageOverlay) => void;
  onUpdateImageOverlay: (id: string, patch: Partial<ImageOverlay>) => void;
  onRemoveImageOverlay: (id: string) => void;
  onAddMotionGraphic: (mg: MotionGraphicItem) => void;
  onRemoveMotionGraphic: (id: string) => void;
  onAddSticker: (sticker: StickerOverlay) => void;
  onRemoveSticker: (id: string) => void;
  onGenerateAiCaptions: () => void;
  onUpdateCaption: (id: string, patch: Partial<CaptionSegment>) => void;
  onUpdateCaptionStyle: (patch: Partial<CaptionStyleConfig>) => void;
  onImportCustomFont: (file: File) => void;
  onRemoveCustomFont: (id: string) => void;
  onAddCaption: (caption: CaptionSegment) => void;
  onRemoveCaption: (id: string) => void;
  onToggleBurnCaptions: () => void;
}

export const CaptionsPage: React.FC<CaptionsPageProps> = (props) => {
  return <TextAndCaptionsPanel section="captions" {...props} />;
};

export default CaptionsPage;
