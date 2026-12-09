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
    hint: '9:16 vertical · Islamic/News banners, speaker focus & auto captions'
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
    hint: '9:16 vertical · Fast hook, top/bottom headlines & viral captions'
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
    hint: '9:16 vertical under 58s · Retention cuts & crisp vocal clarity'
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
    hint: '16:9 widescreen · News broadcast frame & studio color grading'
  }
};

export type ReelTemplateId =
  | 'islamic_lecture'
  | 'breaking_news'
  | 'political_news'
  | 'podcast'
  | 'motivational'
  | 'youtube_shorts'
  | 'instagram_reels';

export type EditorStyleMode =
  | 'islamic'
  | 'funny'
  | 'cinematic'
  | 'gaming'
  | 'vlog'
  | 'business';

export type HeadlineLanguage = 'bilingual' | 'urdu' | 'arabic' | 'english';

export type FontFamilyKey =
  | 'urdu'
  | 'arabic'
  | 'english_bold'
  | 'english_clean'
  | 'news_condensed';

export const FONT_FAMILIES: Record<FontFamilyKey, { label: string; css: string; rtlDefault?: boolean }> = {
  urdu: {
    label: 'Urdu Nastaliq',
    css: '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif',
    rtlDefault: true
  },
  arabic: {
    label: 'Arabic Amiri',
    css: '"Amiri", "Noto Naskh Arabic", serif',
    rtlDefault: true
  },
  news_condensed: {
    label: 'News Headline',
    css: '"Bebas Neue", "Space Grotesk", sans-serif'
  },
  english_bold: {
    label: 'Modern Bold',
    css: '"Space Grotesk", "Plus Jakarta Sans", sans-serif'
  },
  english_clean: {
    label: 'Studio Clean',
    css: '"Plus Jakarta Sans", system-ui, sans-serif'
  }
};

export interface StyleModeMeta {
  id: EditorStyleMode;
  label: string;
  tagline: string;
  accent: string;
  badge: string;
}

export const STYLE_MODES: StyleModeMeta[] = [
  {
    id: 'islamic',
    label: 'Islamic',
    tagline: 'Nasheed & duff, emerald-gold banners, Urdu/Arabic calligraphy',
    accent: '#18d69b',
    badge: 'Bayan'
  },
  {
    id: 'business',
    label: 'News / Pro',
    tagline: 'Breaking news broadcast straps, crisp voice boost & tickers',
    accent: '#ff4d6a',
    badge: 'News'
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    tagline: 'Film grading, slow push-in, atmospheric score & subtle flash',
    accent: '#ff5e3a',
    badge: 'Film'
  },
  {
    id: 'vlog',
    label: 'Podcast / Vlog',
    tagline: 'Lo-Fi studio warmth, speaker focus & clean story flow',
    accent: '#2ad4e8',
    badge: 'Creator'
  },
  {
    id: 'funny',
    label: 'Viral / Funny',
    tagline: 'Punch zooms, comical SFX, pop captions & confetti',
    accent: '#f5b731',
    badge: 'Viral'
  },
  {
    id: 'gaming',
    label: 'High Energy',
    tagline: 'Rapid cuts, screen shake, impact SFX & neon contrast',
    accent: '#7b88ff',
    badge: 'Fast'
  }
];

export type BackgroundMode = 'blur_video' | 'gradient' | 'solid' | 'image';

export interface BackgroundConfig {
  mode: BackgroundMode;
  solidColor: string;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  imageUrl: string | null;
  videoScale: number; // 0.52..1.0 inside 9:16 template frame
  videoOffsetY: number; // -0.2..0.2 vertical shift
  videoCornerRadius: number;
  videoBorderColor: string;
  videoBorderWidth: number;
}

export interface HeadlineBannerConfig {
  enabled: boolean;
  tag: string;
  text: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  fontFamily: FontFamilyKey;
  fontSize: number;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  tickerScroll: boolean;
}

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  opacity: number;
}

export interface ImageOverlay {
  id: string;
  name: string;
  url: string;
  startSec: number;
  endSec: number;
  x: number; // 0..1
  y: number; // 0..1
  scale: number; // fraction of canvas width 0.08..0.9
  opacity: number;
}

export interface ReelTemplateSpec {
  id: ReelTemplateId;
  label: string;
  category: 'Islamic' | 'News' | 'Creator' | 'Social';
  description: string;
  recommendedStyle: EditorStyleMode;
  recommendedPlatform: TargetPlatform;
  accent: string;
  topBanner: HeadlineBannerConfig;
  bottomBanner: HeadlineBannerConfig;
  background: BackgroundConfig;
}

export const REEL_TEMPLATES: ReelTemplateSpec[] = [
  {
    id: 'islamic_lecture',
    label: 'Islamic Lecture',
    category: 'Islamic',
    description: 'Emerald & gold calligraphy banners + speaker spotlight + Urdu/Arabic support',
    recommendedStyle: 'islamic',
    recommendedPlatform: 'reels',
    accent: '#18d69b',
    topBanner: {
      enabled: true,
      tag: 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      text: 'دل کو بدل دینے والا بیان • Watch Till End',
      bgColor: '#0c3b2e',
      textColor: '#f7e7b4',
      accentColor: '#d4af37',
      fontFamily: 'urdu',
      fontSize: 30,
      strokeColor: '#041f18',
      strokeWidth: 3,
      shadowBlur: 10,
      tickerScroll: false
    },
    bottomBanner: {
      enabled: true,
      tag: 'ISLAMIC REMINDER',
      text: 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ • Share For Sadaqah Jariyah',
      bgColor: '#092b22',
      textColor: '#ffffff',
      accentColor: '#18d69b',
      fontFamily: 'arabic',
      fontSize: 23,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 6,
      tickerScroll: false
    },
    background: {
      mode: 'gradient',
      solidColor: '#09231c',
      gradientStart: '#062c22',
      gradientEnd: '#0b1016',
      gradientAngle: 165,
      imageUrl: null,
      videoScale: 0.9,
      videoOffsetY: 0,
      videoCornerRadius: 22,
      videoBorderColor: '#d4af37',
      videoBorderWidth: 4
    }
  },
  {
    id: 'breaking_news',
    label: 'Breaking News',
    category: 'News',
    description: 'High-impact red/white broadcast top headline & live bottom news ticker',
    recommendedStyle: 'business',
    recommendedPlatform: 'reels',
    accent: '#ff3b4e',
    topBanner: {
      enabled: true,
      tag: 'BREAKING NEWS',
      text: 'اہم خبر • بڑا اعلان سامنے آگیا',
      bgColor: '#b91c1c',
      textColor: '#ffffff',
      accentColor: '#facc15',
      fontFamily: 'urdu',
      fontSize: 32,
      strokeColor: '#450a0a',
      strokeWidth: 3,
      shadowBlur: 8,
      tickerScroll: false
    },
    bottomBanner: {
      enabled: true,
      tag: 'LIVE UPDATE',
      text: 'مکمل تفصیلات ویڈیو میں سنیں • Subscribe & Share Latest Updates',
      bgColor: '#111827',
      textColor: '#facc15',
      accentColor: '#ef4444',
      fontFamily: 'urdu',
      fontSize: 22,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 4,
      tickerScroll: true
    },
    background: {
      mode: 'gradient',
      solidColor: '#12080c',
      gradientStart: '#450a0a',
      gradientEnd: '#090b10',
      gradientAngle: 180,
      imageUrl: null,
      videoScale: 0.92,
      videoOffsetY: 0.01,
      videoCornerRadius: 14,
      videoBorderColor: '#ef4444',
      videoBorderWidth: 4
    }
  },
  {
    id: 'political_news',
    label: 'Political News',
    category: 'News',
    description: 'Studio navy & crimson analytical news frame with sharp commentary strap',
    recommendedStyle: 'business',
    recommendedPlatform: 'youtube',
    accent: '#3b82f6',
    topBanner: {
      enabled: true,
      tag: 'POLITICAL DESK',
      text: 'سیاسی منظرنامے میں بڑی تبدیلی؟',
      bgColor: '#0f172a',
      textColor: '#ffffff',
      accentColor: '#ef4444',
      fontFamily: 'urdu',
      fontSize: 30,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 8,
      tickerScroll: false
    },
    bottomBanner: {
      enabled: true,
      tag: 'HEADLINES',
      text: 'اہم بیان اور تجزیہ • Watch Full Speech Analysis',
      bgColor: '#1e293b',
      textColor: '#f8fafc',
      accentColor: '#38bdf8',
      fontFamily: 'urdu',
      fontSize: 22,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 4,
      tickerScroll: true
    },
    background: {
      mode: 'gradient',
      solidColor: '#0f172a',
      gradientStart: '#1e3a8a',
      gradientEnd: '#090d16',
      gradientAngle: 155,
      imageUrl: null,
      videoScale: 0.9,
      videoOffsetY: 0,
      videoCornerRadius: 16,
      videoBorderColor: '#38bdf8',
      videoBorderWidth: 3
    }
  },
  {
    id: 'podcast',
    label: 'Podcast',
    category: 'Creator',
    description: 'Studio mic aesthetic with topic title card & quote highlight footer',
    recommendedStyle: 'vlog',
    recommendedPlatform: 'reels',
    accent: '#7b88ff',
    topBanner: {
      enabled: true,
      tag: 'PODCAST CLIP',
      text: 'THE TRUTH NOBODY TELLS YOU',
      bgColor: '#1e1b4b',
      textColor: '#ffffff',
      accentColor: '#7b88ff',
      fontFamily: 'english_bold',
      fontSize: 30,
      strokeColor: '#09081c',
      strokeWidth: 3,
      shadowBlur: 10,
      tickerScroll: false
    },
    bottomBanner: {
      enabled: true,
      tag: 'EPISODE HIGHLIGHT',
      text: 'Listen carefully to the next 20 seconds',
      bgColor: '#141826',
      textColor: '#c7d2fe',
      accentColor: '#2ad4e8',
      fontFamily: 'english_clean',
      fontSize: 22,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 4,
      tickerScroll: false
    },
    background: {
      mode: 'blur_video',
      solidColor: '#101322',
      gradientStart: '#1e1b4b',
      gradientEnd: '#0b0d12',
      gradientAngle: 180,
      imageUrl: null,
      videoScale: 0.88,
      videoOffsetY: 0,
      videoCornerRadius: 24,
      videoBorderColor: '#7b88ff',
      videoBorderWidth: 3
    }
  },
  {
    id: 'motivational',
    label: 'Motivational',
    category: 'Creator',
    description: 'Golden amber-coral gradient with bold impact typography & push-in zoom',
    recommendedStyle: 'cinematic',
    recommendedPlatform: 'reels',
    accent: '#f5b731',
    topBanner: {
      enabled: true,
      tag: 'DAILY REMINDER',
      text: 'NEVER GIVE UP ON ALLAH’S PLAN',
      bgColor: '#271908',
      textColor: '#fde68a',
      accentColor: '#f59e0b',
      fontFamily: 'news_condensed',
      fontSize: 36,
      strokeColor: '#000000',
      strokeWidth: 4,
      shadowBlur: 12,
      tickerScroll: false
    },
    bottomBanner: {
      enabled: true,
      tag: 'MINDSET',
      text: 'صبر اور یقین کے ساتھ آگے بڑھیں',
      bgColor: '#18120c',
      textColor: '#ffffff',
      accentColor: '#f5b731',
      fontFamily: 'urdu',
      fontSize: 23,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 6,
      tickerScroll: false
    },
    background: {
      mode: 'gradient',
      solidColor: '#1c1208',
      gradientStart: '#451a03',
      gradientEnd: '#0b0d12',
      gradientAngle: 170,
      imageUrl: null,
      videoScale: 0.9,
      videoOffsetY: 0,
      videoCornerRadius: 20,
      videoBorderColor: '#f5b731',
      videoBorderWidth: 3
    }
  },
  {
    id: 'youtube_shorts',
    label: 'YouTube Shorts',
    category: 'Social',
    description: 'High-retention 9:16 layout built for Shorts shelf & loop pacing',
    recommendedStyle: 'vlog',
    recommendedPlatform: 'shorts',
    accent: '#ff3b30',
    topBanner: {
      enabled: true,
      tag: 'SHORTS',
      text: 'WATCH WHAT HAPPENS NEXT',
      bgColor: '#18181b',
      textColor: '#ffffff',
      accentColor: '#ff3b30',
      fontFamily: 'english_bold',
      fontSize: 30,
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 8,
      tickerScroll: false
    },
    bottomBanner: {
      enabled: false,
      tag: 'SUBSCRIBE',
      text: 'Subscribe for daily updates',
      bgColor: '#18181b',
      textColor: '#ffffff',
      accentColor: '#ff3b30',
      fontFamily: 'english_clean',
      fontSize: 22,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 4,
      tickerScroll: false
    },
    background: {
      mode: 'blur_video',
      solidColor: '#0b0d12',
      gradientStart: '#1f1215',
      gradientEnd: '#0b0d12',
      gradientAngle: 180,
      imageUrl: null,
      videoScale: 0.96,
      videoOffsetY: 0,
      videoCornerRadius: 16,
      videoBorderColor: '#ff3b30',
      videoBorderWidth: 2
    }
  },
  {
    id: 'instagram_reels',
    label: 'Instagram Reels',
    category: 'Social',
    description: 'Clean coral-glow viral Reels frame with auto captions & stickers',
    recommendedStyle: 'funny',
    recommendedPlatform: 'reels',
    accent: '#ff5e3a',
    topBanner: {
      enabled: true,
      tag: 'TRENDING REEL',
      text: 'WAIT FOR THE FINAL MOMENT 🔥',
      bgColor: '#1f1224',
      textColor: '#ffffff',
      accentColor: '#ff5e3a',
      fontFamily: 'english_bold',
      fontSize: 30,
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 10,
      tickerScroll: false
    },
    bottomBanner: {
      enabled: false,
      tag: 'REELS',
      text: 'Save & Share this Reel',
      bgColor: '#131722',
      textColor: '#ffffff',
      accentColor: '#ff5e3a',
      fontFamily: 'english_clean',
      fontSize: 22,
      strokeColor: '#000000',
      strokeWidth: 2,
      shadowBlur: 4,
      tickerScroll: false
    },
    background: {
      mode: 'blur_video',
      solidColor: '#0b0d12',
      gradientStart: '#2a1224',
      gradientEnd: '#0b0d12',
      gradientAngle: 165,
      imageUrl: null,
      videoScale: 0.96,
      videoOffsetY: 0,
      videoCornerRadius: 18,
      videoBorderColor: '#ff5e3a',
      videoBorderWidth: 2
    }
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
  focusX: number; // 0..1 auto-tracked speaker horizontal center
  focusY: number; // 0..1 auto-tracked speaker vertical center
  brightnessBoost: number;
  contrastBoost: number;
  saturationBoost: number;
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
  fontFamily: FontFamilyKey;
  color: string;
  bgColor: string;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  shadowColor: string;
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

export interface SceneSegment {
  id: string;
  clipName: string;
  timeSec: number;
  intensity: number;
  description: string;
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
  topBanner: HeadlineBannerConfig;
  bottomBanner: HeadlineBannerConfig;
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
  clickbaitTitles: string[];
  urduHeadline: string;
  description: string;
  hook: string;
  hashtags: string[];
  pacingSummary: string;
  silencesRemovedCount: number;
  silencesRemovedSec: number;
  scenesDetected: SceneSegment[];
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
