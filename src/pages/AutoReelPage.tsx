import React from 'react';
import { AiStudioPanel } from '../components/AiStudioPanel';
import {
  AiAutoEditSummary,
  AiEnhancementSettings,
  CopyrightCheckReport,
  EditorStyleMode,
  ExportQuality,
  HeadlineLanguage,
  HighlightSegment,
  ReelTemplateId,
  ReelVersion,
  TargetPlatform,
  TopicVisualSuggestion
} from '../types/editor';

interface AutoReelPageProps {
  clipCount: number;
  platform: TargetPlatform;
  quality: ExportQuality;
  selectedTemplateId: ReelTemplateId;
  headlineLanguage: HeadlineLanguage;
  cropToFill: boolean;
  styleMode: EditorStyleMode;
  topicHint: string;
  autoPlaceVisuals: boolean;
  enhancements: AiEnhancementSettings;
  reelVersions: ReelVersion[];
  activeVersionId: string | null;
  isAutoEditing: boolean;
  isScanningHighlights: boolean;
  isCheckingCopyright: boolean;
  aiSummary: AiAutoEditSummary | null;
  highlights: HighlightSegment[];
  copyrightReport: CopyrightCheckReport | null;
  onSelectPlatform: (p: TargetPlatform) => void;
  onSelectQuality: (q: ExportQuality) => void;
  onSelectTemplate: (id: ReelTemplateId) => void;
  onSelectLanguage: (lang: HeadlineLanguage) => void;
  onToggleCropToFill: () => void;
  onSelectStyleMode: (s: EditorStyleMode) => void;
  onChangeTopicHint: (val: string) => void;
  onToggleAutoPlaceVisuals: () => void;
  onUpdateEnhancements: (patch: Partial<AiEnhancementSettings>) => void;
  onRunMasterAutoEdit: () => void;
  onSelectReelVersion: (versionId: string) => void;
  onPlaceSuggestedVisual: (sv: TopicVisualSuggestion) => void;
  onReplaceSuggestedVisual: (id: string) => void;
  onRemoveSuggestedVisual: (id: string) => void;
  onRunHighlightDetection: () => void;
  onTrimToHighlight: (h: HighlightSegment) => void;
  onRunCopyrightCheck: () => void;
  onMuteFlaggedAudio: () => void;
  onEnhanceAllClips: (mode: 'cinematic' | 'auto_balance') => void;
}

export const AutoReelPage: React.FC<AutoReelPageProps> = (props) => {
  return <AiStudioPanel {...props} />;
};

export default AutoReelPage;
