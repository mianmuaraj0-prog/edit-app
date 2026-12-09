export type TargetPlatform = 'reels' | 'tiktok' | 'shorts' | 'youtube';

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
    hint: '9:16 vertical · Fast hook, punchy cuts & animated captions'
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok Mode',
    shortLabel: 'TikTok',
    ratioLabel: '9:16',
    aspectRatio: 9 / 16,
    widthHd: 1080,
    heightHd: 1920,
    widthFast: 720,
    heightFast: 1280,
    maxRecommendedSec: 60,
    hint: '9:16 vertical · High energy cuts, beat zoom & viral overlays'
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
    hint: '9:16 vertical under 58s · Retention loop & clear voice'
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
    hint: '16:9 widescreen · Cinematic grading & structured story'
  }
};

export type EditorStyleMode =
  | 'funny'
  | 'islamic'
  | 'cinematic'
  | 'gaming'
  | 'vlog'
  | 'business';

export interface StyleModeMeta {
  id: EditorStyleMode;
  label: string;
  tagline: string;
  accent: string;
  badge: string;
}

export const STYLE_MODES: StyleModeMeta[] = [
  {
    id: 'funny',
    label: 'Funny',
    tagline: 'Meme zooms, comical SFX, pop captions & confetti',
    accent: '#f5b731',
    badge: 'Meme Pack'
  },
  {
    id: 'islamic',
    label: 'Islamic',
    tagline: 'Serene nasheed & duff, clean transitions, warm gold & crescent glow',
    accent: '#18d69b',
    badge: 'Respectful'
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    tagline: 'Film grading, slow push-in, atmospheric score & subtle flash',
    accent: '#ff5e3a',
    badge: 'Film Look'
  },
  {
    id: 'gaming',
    label: 'Gaming',
    tagline: 'Rapid cuts, screen shake, impact SFX & neon energy',
    accent: '#7b88ff',
    badge: 'High FPS'
  },
  {
    id: 'vlog',
    label: 'Vlog',
    tagline: 'Lo-Fi beat, bright skin-tone pop, smooth crossfades',
    accent: '#2ad4e8',
    badge: 'Creator'
  },
  {
    id: 'business',
    label: 'Business',
    tagline: 'Crisp voice boost, clean corporate music & sharp lower-thirds',
    accent: '#a7b1c6',
    badge: 'Pro Clean'
  }
];

export type TransitionType = 'none' | 'crossfade' | 'fadeBlack' | 'slideLeft' | 'zoomPop' | 'flashCut';
export type ColorFilter = 'natural' | 'vibrant' | 'cinemaWarm' | 'crispCool' | 'punchy' | 'islamicGold' | 'gamingNeon' | 'bw';
export type ZoomEffectType = 'none' | 'pushIn' | 'zoomPunch' | 'zoomOut';
export type ParticleEffectType = 'none' | 'sparkles' | 'confetti' | 'embers' | 'crescentGlow' | 'speedLines';
export type TextAnimationType = 'none' | 'pop' | 'slideUp' | 'fadeGlow' | 'typewriter';

export interface AiEnhancementSettings {
  autoCutSilence: boolean;
  autoColorGrade: boolean;
  autoAudioCleanup: boolean;
  autoFaceFocus: boolean;
  motionBlur: boolean;
  shakeEffect: boolean;
  flashEffect: boolean;
  viralProgressBar: boolean;
  particles: ParticleEffectType;
  zoomEffect: ZoomEffectType;
}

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
  focusX: number; // 0..1 auto-tracked subject horizontal center
  focusY: number; // 0..1 auto-tracked subject vertical center
  brightnessBoost: number; // e.g., 1.0
  contrastBoost: number;   // e.g., 1.0
  saturationBoost: number; // e.g., 1.0
  aiNote?: string;
}

export interface TextOverlay {
  id: string;
  text: string;
  startSec: number;
  endSec: number;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  bgColor: string;
  style: 'pill' | 'outline' | 'neon' | 'minimal';
  animation: TextAnimationType;
}

export interface StickerOverlay {
  id: string;
  emoji: string;
  label: string;
  startSec: number;
  endSec: number;
  x: number;
  y: number;
  size: number;
  bounce: boolean;
}

export interface CaptionSegment {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  highlightWord?: string;
}

export type SfxType = 'whoosh' | 'pop' | 'boing' | 'impact' | 'chime' | 'laser';

export interface SfxEvent {
  id: string;
  type: SfxType;
  label: string;
  atSec: number;
  volume: number;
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

export interface ReelVersion {
  id: string;
  name: string;
  subtitle: string;
  clips: VideoClip[];
  overlays: TextOverlay[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  sfxEvents: SfxEvent[];
  music: MusicTrack | null;
  enhancements: AiEnhancementSettings;
  estimatedDurationSec: number;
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
  description: string;
  hook: string;
  hashtags: string[];
  pacingSummary: string;
  silencesRemovedCount: number;
  silencesRemovedSec: number;
  thumbnailDataUrl: string | null;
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
