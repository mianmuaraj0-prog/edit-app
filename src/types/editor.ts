export type TargetPlatform = 'reels' | 'youtube' | 'shorts' | 'square';

export interface PlatformSpec {
  id: TargetPlatform;
  label: string;
  shortLabel: string;
  ratioLabel: string;
  aspectRatio: number;
  widthHd: number;
  heightHd: number;
  widthFast: number;
  heightFast: number;
  maxRecommendedSec: number;
  hint: string;
}

export const PLATFORM_SPECS: Record<TargetPlatform, PlatformSpec> = {
  reels: {
    id: 'reels',
    label: 'Instagram Reels',
    shortLabel: 'Reels',
    ratioLabel: '9:16',
    aspectRatio: 9 / 16,
    widthHd: 1080,
    heightHd: 1920,
    widthFast: 720,
    heightFast: 1280,
    maxRecommendedSec: 60,
    hint: 'Full-screen vertical 9:16 with punchy 1.5–3s cuts & opening hook'
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube Video',
    shortLabel: 'YouTube',
    ratioLabel: '16:9',
    aspectRatio: 16 / 9,
    widthHd: 1920,
    heightHd: 1080,
    widthFast: 1280,
    heightFast: 720,
    maxRecommendedSec: 600,
    hint: 'Widescreen 16:9 cinematic framing & balanced story pacing'
  },
  shorts: {
    id: 'shorts',
    label: 'YouTube Shorts',
    shortLabel: 'Shorts',
    ratioLabel: '9:16',
    aspectRatio: 9 / 16,
    widthHd: 1080,
    heightHd: 1920,
    widthFast: 720,
    heightFast: 1280,
    maxRecommendedSec: 58,
    hint: 'Vertical loop under 58s with bold captions & crisp audio'
  },
  square: {
    id: 'square',
    label: 'Social Square',
    shortLabel: 'Square',
    ratioLabel: '1:1',
    aspectRatio: 1,
    widthHd: 1080,
    heightHd: 1080,
    widthFast: 720,
    heightFast: 720,
    maxRecommendedSec: 90,
    hint: 'Balanced 1:1 feed ratio for cross-platform sharing'
  }
};

export type TransitionType = 'none' | 'crossfade' | 'fadeBlack' | 'slideLeft' | 'zoomPop';
export type ColorFilter = 'natural' | 'vibrant' | 'cinemaWarm' | 'crispCool' | 'punchy' | 'bw';
export type EditVibe = 'viral' | 'cinematic' | 'vlog' | 'montage';

export interface VideoClip {
  id: string;
  name: string;
  file: File;
  url: string;
  durationSec: number;
  width: number;
  height: number;
  thumbnailUrl: string;
  trimStart: number;
  trimEnd: number;
  speed: number;
  volume: number;
  muted: boolean;
  filter: ColorFilter;
  transitionIn: TransitionType;
  transitionDuration: number;
  aiNote?: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  startSec: number;
  endSec: number;
  x: number; // 0..1
  y: number; // 0..1
  fontSize: number;
  color: string;
  bgColor: string;
  style: 'pill' | 'outline' | 'neon' | 'minimal';
}

export interface CaptionSegment {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface MusicTrack {
  id: string;
  name: string;
  sourceType: 'builtin' | 'upload';
  presetId?: string;
  url: string;
  durationSec: number;
  volume: number;
  startOffsetSec: number;
}

export interface HighlightSegment {
  id: string;
  clipId: string;
  clipIndex: number;
  clipName: string;
  startSec: number;
  endSec: number;
  score: number;
  label: string;
  reason: string;
}

export interface EnergyPoint {
  timeSec: number;
  motionScore: number;
  audioScore: number;
  combinedScore: number;
}

export type CopyrightRiskLevel = 'safe' | 'caution' | 'high_risk';

export interface ClipCopyrightFinding {
  clipId: string;
  clipName: string;
  riskLevel: CopyrightRiskLevel;
  audioNote: string;
  visualNote: string;
  recommendation: string;
  shouldMuteAudio: boolean;
}

export interface CopyrightCheckReport {
  overallLevel: CopyrightRiskLevel;
  score: number;
  summary: string;
  audioRiskNote: string;
  visualRiskNote: string;
  reelsReadiness: string;
  youtubeReadiness: string;
  findings: ClipCopyrightFinding[];
  analyzedWithGemini: boolean;
  scannedAt: number;
}

export interface AiAutoEditSummary {
  title: string;
  hook: string;
  caption: string;
  hashtags: string[];
  pacingSummary: string;
  analyzedWithGemini: boolean;
}

export interface ExportResult {
  blobUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
}
