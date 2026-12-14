import React, { useState } from 'react';
import { Film, Layers, Type } from 'lucide-react';
import { TimelinePanel } from '../components/TimelinePanel';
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
  VideoClip,
  VideoOverlayClip
} from '../types/editor';

interface EditPageProps {
  clips: VideoClip[];
  selectedClipId: string | null;
  isImporting: boolean;
  onUploadFiles: (files: FileList | null) => void;
  onSelectClip: (id: string) => void;
  onMoveClip: (id: string, delta: -1 | 1) => void;
  onSplitClip: (id: string) => void;
  onRemoveClip: (id: string) => void;
  onUpdateClip: (id: string, patch: Partial<VideoClip>) => void;
  onEnhanceAllClips: (
    mode: 'cinematic' | 'auto_balance' | 'apply_current' | 'reset',
    referenceClip?: VideoClip
  ) => void;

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

export const EditPage: React.FC<EditPageProps> = (props) => {
  const [subTab, setSubTab] = useState<'clips' | 'text' | 'overlays'>('clips');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="wrap-row">
        <button
          type="button"
          className={`chip ${subTab === 'clips' ? 'active' : ''}`}
          onClick={() => setSubTab('clips')}
        >
          <Film size={13} /> Clips &amp; Trim ({props.clips.length})
        </button>
        <button
          type="button"
          className={`chip indigo ${subTab === 'text' ? 'active' : ''}`}
          onClick={() => setSubTab('text')}
        >
          <Type size={13} /> Text Layers ({props.overlays.length})
        </button>
        <button
          type="button"
          className={`chip ${subTab === 'overlays' ? 'active' : ''}`}
          onClick={() => setSubTab('overlays')}
        >
          <Layers size={13} /> PNG &amp; Green Screen ({props.imageOverlays.length + props.videoOverlays.length})
        </button>
      </div>

      {subTab === 'clips' ? (
        <TimelinePanel
          clips={props.clips}
          selectedClipId={props.selectedClipId}
          isImporting={props.isImporting}
          onUploadFiles={props.onUploadFiles}
          onSelectClip={props.onSelectClip}
          onMoveClip={props.onMoveClip}
          onSplitClip={props.onSplitClip}
          onRemoveClip={props.onRemoveClip}
          onUpdateClip={props.onUpdateClip}
          onEnhanceAllClips={props.onEnhanceAllClips}
        />
      ) : (
        <TextAndCaptionsPanel
          section={subTab}
          headlineLanguage={props.headlineLanguage}
          onSelectLanguage={props.onSelectLanguage}
          totalDurationSec={props.totalDurationSec}
          playheadSec={props.playheadSec}
          overlays={props.overlays}
          videoOverlays={props.videoOverlays}
          imageOverlays={props.imageOverlays}
          motionGraphics={props.motionGraphics}
          stickers={props.stickers}
          captions={props.captions}
          captionStyle={props.captionStyle}
          customFonts={props.customFonts}
          burnCaptions={props.burnCaptions}
          isGeneratingCaptions={props.isGeneratingCaptions}
          onAddOverlay={props.onAddOverlay}
          onRemoveOverlay={props.onRemoveOverlay}
          onAddVideoOverlay={props.onAddVideoOverlay}
          onUpdateVideoOverlay={props.onUpdateVideoOverlay}
          onRemoveVideoOverlay={props.onRemoveVideoOverlay}
          onAddImageOverlay={props.onAddImageOverlay}
          onUpdateImageOverlay={props.onUpdateImageOverlay}
          onRemoveImageOverlay={props.onRemoveImageOverlay}
          onAddMotionGraphic={props.onAddMotionGraphic}
          onRemoveMotionGraphic={props.onRemoveMotionGraphic}
          onAddSticker={props.onAddSticker}
          onRemoveSticker={props.onRemoveSticker}
          onGenerateAiCaptions={props.onGenerateAiCaptions}
          onUpdateCaption={props.onUpdateCaption}
          onUpdateCaptionStyle={props.onUpdateCaptionStyle}
          onImportCustomFont={props.onImportCustomFont}
          onRemoveCustomFont={props.onRemoveCustomFont}
          onAddCaption={props.onAddCaption}
          onRemoveCaption={props.onRemoveCaption}
          onToggleBurnCaptions={props.onToggleBurnCaptions}
        />
      )}
    </div>
  );
};

export default EditPage;
