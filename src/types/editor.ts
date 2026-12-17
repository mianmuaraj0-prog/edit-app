export type TargetPlatform = 'reels' | 'tiktok' | 'shorts' | 'facebook' | 'youtube';
export type ExportQuality = 'hd' | 'fhd' | 'qhd' | '4k';
export type ProxyQuality = '360p' | '480p' | '720p';
export type TimelineToolMode = 'select' | 'razor' | 'crop';
export type SpeedRampPreset = 'none' | 'hero_ramp' | 'flash_burst' | 'slow_mo' | 'fast_cut';
export type TemplateClipCount = 1 | 2 | 5 | 10 | 20 | 50;
export type LeftPanelTab =
  | 'media'
  | 'templates'
  | 'transitions'
  | 'effects'
  | 'captions'
  | 'music'
  | 'voice'
  | 'frames'
  | 'overlays'
  | 'brand_kit'
  | 'assistant'
  | 'analytics'
  | 'admin';

export type RightInspectorTab = 'properties' | 'effects' | 'audio' | 'captions';

export interface PlatformSpec {
  id: TargetPlatform;
  label: string;
  shortLabel: string;
  ratioLabel: string;
  aspectRatio: number;
  widthHd: number;
  heightHd: number;
  widthFhd: number;
  heightFhd: number;
  widthQhd: number;
  heightQhd: number;
  width4k: number;
  height4k: number;
  maxRecommendedSec: number;
  hint: string;
}

export const PLATFORM_SPECS: Record<TargetPlatform, PlatformSpec> = {
  reels: {
    id: 'reels',
    label: 'Instagram Reels',
    shortLabel: 'IG Reels',
    ratioLabel: '9:16',
    aspectRatio: 9 / 16,
    widthHd: 720,
    heightHd: 1280,
    widthFhd: 1080,
    heightFhd: 1920,
    widthQhd: 1440,
    heightQhd: 2560,
    width4k: 2160,
    height4k: 3840,
    maxRecommendedSec: 60,
    hint: '9:16 vertical · Custom frame, banners, captions & B-roll'
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok Reels',
    shortLabel: 'TikTok',
    ratioLabel: '9:16',
    aspectRatio: 9 / 16,
    widthHd: 720,
    heightHd: 1280,
    widthFhd: 1080,
    heightFhd: 1920,
    widthQhd: 1440,
    heightQhd: 2560,
    width4k: 2160,
    height4k: 3840,
    maxRecommendedSec: 60,
    hint: '9:16 vertical · Fast pacing, speaker focus & bold captions'
  },
  shorts: {
    id: 'shorts',
    label: 'YouTube Shorts',
    shortLabel: 'YT Shorts',
    ratioLabel: '9:16',
    aspectRatio: 9 / 16,
    widthHd: 720,
    heightHd: 1280,
    widthFhd: 1080,
    heightFhd: 1920,
    widthQhd: 1440,
    heightQhd: 2560,
    width4k: 2160,
    height4k: 3840,
    maxRecommendedSec: 58,
    hint: '9:16 vertical under 58s · Retention cuts & crisp vocal clarity'
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook Reels',
    shortLabel: 'FB Reels',
    ratioLabel: '9:16',
    aspectRatio: 9 / 16,
    widthHd: 720,
    heightHd: 1280,
    widthFhd: 1080,
    heightFhd: 1920,
    widthQhd: 1440,
    heightQhd: 2560,
    width4k: 2160,
    height4k: 3840,
    maxRecommendedSec: 90,
    hint: '9:16 vertical · High readability banners & multi-language subtitles'
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube 16:9',
    shortLabel: 'YouTube',
    ratioLabel: '16:9',
    aspectRatio: 16 / 9,
    widthHd: 1280,
    heightHd: 720,
    widthFhd: 1920,
    heightFhd: 1080,
    widthQhd: 2560,
    heightQhd: 1440,
    width4k: 3840,
    height4k: 2160,
    maxRecommendedSec: 600,
    hint: '16:9 widescreen · Studio broadcast frame & up to 4K export'
  }
};

export type ReelTemplateId =
  | 'islamic_lecture'
  | 'breaking_news'
  | 'political_news'
  | 'podcast'
  | 'motivational'
  | 'sports'
  | 'cricket'
  | 'football'
  | 'business'
  | 'youtube_shorts'
  | 'facebook_reels'
  | 'instagram_reels'
  | 'tiktok_reels';

export type EditorStyleMode =
  | 'islamic'
  | 'business'
  | 'cinematic'
  | 'vlog'
  | 'funny'
  | 'gaming';

export type HeadlineLanguage = 'bilingual' | 'urdu' | 'english' | 'punjabi' | 'arabic' | 'hindi';

export type FontFamilyKey =
  | 'urdu'
  | 'arabic'
  | 'news_condensed'
  | 'english_bold'
  | 'english_clean'
  | (string & {});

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
  videoScale: number; // width scale 0.35..1.0
  videoHeightScale?: number; // height multiplier 0.35..1.05
  videoZoom?: number; // 1.0..2.5 zoom inside video box
  videoOffsetX?: number; // -0.35..0.35
  videoOffsetY: number; // -0.35..0.35
  videoRotation?: number; // -180..180 deg
  videoCornerRadius: number;
  videoBorderColor: string;
  videoBorderWidth: number;
}

export interface HeadlineBannerConfig {
  enabled: boolean;
  tag: string;
  text: string;
  bgColor: string;
  bgImageUrl?: string | null;
  textColor: string;
  accentColor: string;
  fontFamily: FontFamilyKey;
  fontSize: number;
  bold?: boolean;
  shadowEnabled?: boolean;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  tickerScroll: boolean;
  heightScale?: number; // legacy multiplier 0.7..1.8
  heightRatio?: number; // explicit normalized height 0.08..0.38 of 9:16 canvas
  fullWidthStretch?: boolean;
  offsetY?: number; // -0.15..0.25
  rotation?: number; // -45..45 deg
  overlayImageUrl?: string | null;
  overlayImageScale?: number; // 0.2..1.4 of jacket height
  overlayImageX?: number; // 0.05..0.95 inside jacket
  overlayImageY?: number; // 0.1..0.9 inside jacket
}

export interface SideOverlaySlotConfig {
  enabled: boolean;
  text: string;
  bgColor: string;
  textColor: string;
  fontFamily: FontFamilyKey;
  fontSize: number;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  imageUrl: string | null;
  x?: number; // 0.08..0.92
  y: number; // 0.15..0.85
  scale?: number; // 0.6..2.0
  rotation?: number; // -180..180 deg
}

export interface LogoAreaConfig {
  enabled: boolean;
  text: string;
  imageUrl: string | null;
  x: number;
  y: number;
  size: number;
  opacity: number;
  bgColor: string;
  textColor: string;
  rotation?: number; // -180..180 deg
}

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  imageUrl?: string | null;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  opacity: number;
  rotation?: number; // -180..180 deg
}

export interface FrameSystemConfig {
  topBanner: HeadlineBannerConfig;
  bottomBanner: HeadlineBannerConfig;
  leftOverlay: SideOverlaySlotConfig;
  rightOverlay: SideOverlaySlotConfig;
  logoArea: LogoAreaConfig;
  watermark: WatermarkConfig;
  customFrameUrl: string | null;
  customFrameOpacity: number;
}

export type CaptionPresetStyle =
  | 'capcut_box'
  | 'tiktok_pop'
  | 'news_ticker'
  | 'islamic_gold'
  | 'podcast_glow';

export type CaptionAnimationStyle = 'pop' | 'slideUp' | 'karaoke' | 'typewriter' | 'none';

export interface CaptionStyleConfig {
  preset: CaptionPresetStyle;
  animation: CaptionAnimationStyle;
  fontFamily: FontFamilyKey;
  fontSize: number;
  color: string;
  bgColor: string;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  positionY: number; // 0.2..0.9
}

export const DEFAULT_CAPTION_STYLE: CaptionStyleConfig = {
  preset: 'capcut_box',
  animation: 'pop',
  fontFamily: 'urdu',
  fontSize: 26,
  color: '#ffffff',
  bgColor: 'rgba(10, 12, 18, 0.85)',
  strokeColor: '#000000',
  strokeWidth: 3,
  shadowBlur: 6,
  positionY: 0.78
};

export interface ProgressBarConfig {
  enabled: boolean;
  position: 'top' | 'bottom';
  startColor: string;
  endColor: string;
  heightPx: number;
  trackColor?: string;
}

export const DEFAULT_PROGRESS_BAR: ProgressBarConfig = {
  enabled: true,
  position: 'top',
  startColor: '#ff5e3a',
  endColor: '#facc15',
  heightPx: 8,
  trackColor: 'rgba(255, 255, 255, 0.22)'
};

export interface CustomFontAsset {
  id: string;
  name: string;
  family: string;
  dataUrl: string;
}

export interface SavedReelTemplate {
  id: string;
  name: string;
  savedAt: number;
  platform: TargetPlatform;
  styleMode: EditorStyleMode;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
}

export type OAuthProvider = 'google' | 'facebook' | 'tiktok' | 'email';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider: OAuthProvider;
  emailVerified: boolean;
  verificationCode?: string;
  tiktokOpenId?: string;
  tiktokAccessToken?: string;
  facebookUserId?: string;
  createdAt: number;
}

export interface UserSettings {
  defaultPlatform: TargetPlatform;
  defaultQuality: ExportQuality;
  defaultLanguage: HeadlineLanguage;
  autoDucking: boolean;
  burnCaptionsByDefault: boolean;
  proxyQuality?: ProxyQuality;
  snapTimeline?: boolean;
}

export interface TikTokMediaItem {
  id: string;
  title: string;
  coverImageUrl?: string;
  shareUrl?: string;
  embedLink?: string;
  durationSec: number;
  createdAt: number;
}

export interface SavedProjectSnapshot {
  id: string;
  name: string;
  savedAt: number;
  platform: TargetPlatform;
  quality: ExportQuality;
  styleMode: EditorStyleMode;
  selectedTemplateId: ReelTemplateId;
  headlineLanguage: HeadlineLanguage;
  topicHint: string;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  captionStyle: CaptionStyleConfig;
  overlays: TextOverlay[];
  captions: CaptionSegment[];
  stickers: StickerOverlay[];
  motionGraphics: MotionGraphicItem[];
}

export interface ExportHistoryItem {
  id: string;
  fileName: string;
  platform: TargetPlatform;
  quality: ExportQuality;
  durationSec: number;
  sizeBytes: number;
  exportedAt: number;
  emailNotified: boolean;
}

export interface EmailNotificationRecord {
  id: string;
  to: string;
  subject: string;
  kind: 'welcome' | 'verification' | 'password_reset' | 'export_complete';
  previewText: string;
  code?: string;
  sentAt: number;
  deliveryMode: 'live_api' | 'local_preview';
  statusNote: string;
}

export interface AssistantChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actionsTaken?: string[];
  timestamp: number;
}

export interface ChromaKeySettings {
  enabled: boolean;
  keyColor: 'green' | 'blue' | 'custom';
  customHex: string;
  similarity: number; // 0.1..0.65
  smoothness: number; // 0.02..0.25
}

export interface VideoOverlayClip {
  id: string;
  name: string;
  url: string;
  durationSec: number;
  startSec: number;
  endSec: number;
  x: number;
  y: number;
  scale: number; // 0.2..0.95
  opacity: number;
  rotation?: number; // -180..180 deg
  muted: boolean;
  chromaKey: ChromaKeySettings;
}

export interface ImageOverlay {
  id: string;
  name: string;
  url: string;
  startSec: number;
  endSec: number;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  rotation?: number; // -180..180 deg
  topicTag?: string;
}

export type MotionGraphicType =
  | 'live_pulse'
  | 'audio_spectrum'
  | 'islamic_glow'
  | 'subscribe_cta'
  | 'breaking_alert';

export interface MotionGraphicItem {
  id: string;
  type: MotionGraphicType;
  label: string;
  startSec: number;
  endSec: number;
  x: number;
  y: number;
  accentColor: string;
}

export interface TopicVisualSuggestion {
  id: string;
  kind: 'image' | 'motion_plate';
  title: string;
  topic: string;
  url: string;
  sourceLabel: string;
  suggestedStartSec: number;
  suggestedEndSec: number;
  status?: 'pending' | 'approved' | 'rejected';
  alternates?: Array<{ title: string; url: string; sourceLabel: string }>;
}

export interface ReelTemplateSpec {
  id: ReelTemplateId;
  label: string;
  category: 'Islamic' | 'News' | 'Podcast' | 'Motivational' | 'Sports' | 'Business' | 'Social';
  description: string;
  recommendedStyle: EditorStyleMode;
  recommendedPlatform: TargetPlatform;
  accent: string;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
}

const DEFAULT_SIDE_LEFT: SideOverlaySlotConfig = {
  enabled: false,
  text: 'LIVE',
  bgColor: 'rgba(220, 38, 38, 0.9)',
  textColor: '#ffffff',
  fontFamily: 'english_bold',
  fontSize: 18,
  strokeColor: '#000000',
  strokeWidth: 0,
  shadowBlur: 6,
  imageUrl: null,
  y: 0.34
};

const DEFAULT_SIDE_RIGHT: SideOverlaySlotConfig = {
  enabled: false,
  text: 'HD REEL',
  bgColor: 'rgba(15, 23, 42, 0.86)',
  textColor: '#facc15',
  fontFamily: 'english_bold',
  fontSize: 17,
  strokeColor: '#000000',
  strokeWidth: 0,
  shadowBlur: 6,
  imageUrl: null,
  y: 0.34
};

export const REEL_TEMPLATES: ReelTemplateSpec[] = [
  {
    id: 'islamic_lecture',
    label: 'Islamic Lecture',
    category: 'Islamic',
    description: 'Emerald & gold Urdu/Arabic calligraphy banners + speaker focus',
    recommendedStyle: 'islamic',
    recommendedPlatform: 'reels',
    accent: '#18d69b',
    frame: {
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
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '🌙 BAYAN',
        bgColor: 'rgba(12, 59, 46, 0.92)',
        textColor: '#f7e7b4'
      },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: true,
        text: '🌙 NOOR',
        imageUrl: null,
        x: 0.86,
        y: 0.14,
        size: 56,
        opacity: 0.92,
        bgColor: 'rgba(12, 59, 46, 0.88)',
        textColor: '#f7e7b4'
      },
      watermark: {
        enabled: true,
        text: '@IslamicReminders',
        x: 0.5,
        y: 0.84,
        fontSize: 17,
        color: '#f7e7b4',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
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
    description: 'Broadcast crimson top strap, live ticker bottom & news desk badges',
    recommendedStyle: 'business',
    recommendedPlatform: 'reels',
    accent: '#ff3b4e',
    frame: {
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
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '● LIVE',
        bgColor: '#dc2626',
        textColor: '#ffffff'
      },
      rightOverlay: {
        ...DEFAULT_SIDE_RIGHT,
        enabled: true,
        text: 'NEWS 24',
        bgColor: '#111827',
        textColor: '#facc15'
      },
      logoArea: {
        enabled: true,
        text: 'TV',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 52,
        opacity: 0.95,
        bgColor: '#b91c1c',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: true,
        text: '@NewsDeskLive',
        x: 0.5,
        y: 0.84,
        fontSize: 17,
        color: '#ffffff',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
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
    description: 'Studio navy & crimson political desk frame with analytical ticker',
    recommendedStyle: 'business',
    recommendedPlatform: 'youtube',
    accent: '#3b82f6',
    frame: {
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
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: 'REPORT',
        bgColor: '#1d4ed8',
        textColor: '#ffffff'
      },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: true,
        text: 'DESK',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 52,
        opacity: 0.9,
        bgColor: '#1e3a8a',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: true,
        text: '@PoliticalBrief',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#93c5fd',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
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
    category: 'Podcast',
    description: 'Studio mic card frame with topic title & guest quote strip',
    recommendedStyle: 'vlog',
    recommendedPlatform: 'reels',
    accent: '#7b88ff',
    frame: {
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
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '🎙️ EP 42',
        bgColor: 'rgba(30, 27, 75, 0.9)',
        textColor: '#c7d2fe'
      },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'POD',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 50,
        opacity: 0.9,
        bgColor: '#312e81',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: true,
        text: '@StudioPodcast',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#c7d2fe',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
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
    id: 'youtube_shorts',
    label: 'YouTube Shorts',
    category: 'Social',
    description: 'High-retention 9:16 layout with viral progress bar & subscribe hook',
    recommendedStyle: 'vlog',
    recommendedPlatform: 'shorts',
    accent: '#ff3b30',
    frame: {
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
      leftOverlay: { ...DEFAULT_SIDE_LEFT, enabled: false },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'YT',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 48,
        opacity: 0.9,
        bgColor: '#dc2626',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: false,
        text: '@Channel',
        x: 0.5,
        y: 0.88,
        fontSize: 16,
        color: '#ffffff',
        opacity: 0.6
      },
      customFrameUrl: null,
      customFrameOpacity: 1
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
    id: 'facebook_reels',
    label: 'Facebook Reels',
    category: 'Social',
    description: 'Blue-accent shareable FB Reels layout for speeches & news stories',
    recommendedStyle: 'business',
    recommendedPlatform: 'facebook',
    accent: '#38bdf8',
    frame: {
      topBanner: {
        enabled: true,
        tag: 'FEATURED REEL',
        text: 'یہ ویڈیو ہر کسی کے ساتھ شیئر کریں',
        bgColor: '#0c2444',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
        fontFamily: 'urdu',
        fontSize: 30,
        strokeColor: '#040f1e',
        strokeWidth: 3,
        shadowBlur: 8,
        tickerScroll: false
      },
      bottomBanner: {
        enabled: true,
        tag: 'FOLLOW PAGE',
        text: 'Like & Share For More Videos',
        bgColor: '#0f172a',
        textColor: '#e0f2fe',
        accentColor: '#38bdf8',
        fontFamily: 'english_clean',
        fontSize: 22,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 4,
        tickerScroll: false
      },
      leftOverlay: { ...DEFAULT_SIDE_LEFT, enabled: false },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'FB',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 48,
        opacity: 0.9,
        bgColor: '#0284c7',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: true,
        text: '@FacebookPage',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#bae6fd',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
    },
    background: {
      mode: 'gradient',
      solidColor: '#0b1628',
      gradientStart: '#0c2444',
      gradientEnd: '#090b10',
      gradientAngle: 170,
      imageUrl: null,
      videoScale: 0.91,
      videoOffsetY: 0,
      videoCornerRadius: 18,
      videoBorderColor: '#38bdf8',
      videoBorderWidth: 3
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
    frame: {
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
      leftOverlay: { ...DEFAULT_SIDE_LEFT, enabled: false },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'IG',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 48,
        opacity: 0.9,
        bgColor: '#db2777',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: false,
        text: '@InstagramHandle',
        x: 0.5,
        y: 0.87,
        fontSize: 16,
        color: '#ffffff',
        opacity: 0.6
      },
      customFrameUrl: null,
      customFrameOpacity: 1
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
  },
  {
    id: 'tiktok_reels',
    label: 'TikTok Reels',
    category: 'Social',
    description: 'High-contrast cyan & neon pink TikTok viral hook & fast zoom cuts',
    recommendedStyle: 'gaming',
    recommendedPlatform: 'tiktok',
    accent: '#2ad4e8',
    frame: {
      topBanner: {
        enabled: true,
        tag: 'FOR YOU #FYP',
        text: '99% PEOPLE MISS THIS PART ⚡',
        bgColor: '#0f172a',
        textColor: '#ffffff',
        accentColor: '#2ad4e8',
        fontFamily: 'news_condensed',
        fontSize: 36,
        strokeColor: '#000000',
        strokeWidth: 4,
        shadowBlur: 12,
        tickerScroll: false
      },
      bottomBanner: {
        enabled: false,
        tag: 'TIKTOK',
        text: 'Follow for part 2',
        bgColor: '#0b0d12',
        textColor: '#2ad4e8',
        accentColor: '#ff4d6a',
        fontFamily: 'english_bold',
        fontSize: 22,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 6,
        tickerScroll: false
      },
      leftOverlay: { ...DEFAULT_SIDE_LEFT, enabled: false },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'TT',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 48,
        opacity: 0.9,
        bgColor: '#000000',
        textColor: '#2ad4e8'
      },
      watermark: {
        enabled: false,
        text: '@TikTokCreator',
        x: 0.5,
        y: 0.87,
        fontSize: 16,
        color: '#2ad4e8',
        opacity: 0.7
      },
      customFrameUrl: null,
      customFrameOpacity: 1
    },
    background: {
      mode: 'blur_video',
      solidColor: '#090b10',
      gradientStart: '#111827',
      gradientEnd: '#090b10',
      gradientAngle: 180,
      imageUrl: null,
      videoScale: 0.96,
      videoOffsetY: 0,
      videoCornerRadius: 16,
      videoBorderColor: '#2ad4e8',
      videoBorderWidth: 2
    }
  },
  {
    id: 'motivational',
    label: 'Motivational',
    category: 'Motivational',
    description: 'Amber-gold cinematic typography for mindset, hustle & inspiration reels',
    recommendedStyle: 'cinematic',
    recommendedPlatform: 'reels',
    accent: '#f5b731',
    frame: {
      topBanner: {
        enabled: true,
        tag: 'MINDSET SHIFT',
        text: 'DISCIPLINE BEATS TALENT EVERY DAY',
        bgColor: '#1c1408',
        textColor: '#fef3c7',
        accentColor: '#f5b731',
        fontFamily: 'news_condensed',
        fontSize: 34,
        strokeColor: '#000000',
        strokeWidth: 3,
        shadowBlur: 10,
        tickerScroll: false
      },
      bottomBanner: {
        enabled: true,
        tag: 'DAILY FOCUS',
        text: 'خاموشی سے محنت کریں • Let Success Speak',
        bgColor: '#0f1117',
        textColor: '#fde68a',
        accentColor: '#f5b731',
        fontFamily: 'urdu',
        fontSize: 22,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 6,
        tickerScroll: false
      },
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '🔥 MINDSET',
        bgColor: 'rgba(180, 83, 9, 0.9)',
        textColor: '#fef3c7'
      },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'RISE',
        imageUrl: null,
        x: 0.86,
        y: 0.14,
        size: 50,
        opacity: 0.9,
        bgColor: '#b45309',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: true,
        text: '@MindsetStudio',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#fde68a',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
    },
    background: {
      mode: 'gradient',
      solidColor: '#120f08',
      gradientStart: '#451a03',
      gradientEnd: '#090b10',
      gradientAngle: 170,
      imageUrl: null,
      videoScale: 0.92,
      videoOffsetY: 0,
      videoCornerRadius: 18,
      videoBorderColor: '#f5b731',
      videoBorderWidth: 3
    }
  },
  {
    id: 'sports',
    label: 'Sports',
    category: 'Sports',
    description: 'High-impact arena frame with speed lines, score badges & punch zoom',
    recommendedStyle: 'gaming',
    recommendedPlatform: 'reels',
    accent: '#ff5e3a',
    frame: {
      topBanner: {
        enabled: true,
        tag: 'SPORTS ARENA',
        text: 'UNBELIEVABLE MATCH MOMENT ⚡',
        bgColor: '#0f172a',
        textColor: '#ffffff',
        accentColor: '#ff5e3a',
        fontFamily: 'news_condensed',
        fontSize: 35,
        strokeColor: '#000000',
        strokeWidth: 3,
        shadowBlur: 10,
        tickerScroll: false
      },
      bottomBanner: {
        enabled: true,
        tag: 'HIGHLIGHTS',
        text: 'Full Action Replay • Follow For Daily Sports Clips',
        bgColor: '#111827',
        textColor: '#f8fafc',
        accentColor: '#2ad4e8',
        fontFamily: 'english_bold',
        fontSize: 21,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 5,
        tickerScroll: false
      },
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '🏆 SPORTS',
        bgColor: '#ea580c',
        textColor: '#ffffff'
      },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'PRO',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 50,
        opacity: 0.9,
        bgColor: '#ea580c',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: true,
        text: '@SportsArenaHD',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#ffffff',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
    },
    background: {
      mode: 'gradient',
      solidColor: '#0b101b',
      gradientStart: '#1e293b',
      gradientEnd: '#090b10',
      gradientAngle: 165,
      imageUrl: null,
      videoScale: 0.92,
      videoOffsetY: 0,
      videoCornerRadius: 16,
      videoBorderColor: '#ff5e3a',
      videoBorderWidth: 3
    }
  },
  {
    id: 'cricket',
    label: 'Cricket',
    category: 'Sports',
    description: 'Green-pitch & scoreboard jacket built for Pakistan/World Cricket reels',
    recommendedStyle: 'business',
    recommendedPlatform: 'reels',
    accent: '#18d69b',
    frame: {
      topBanner: {
        enabled: true,
        tag: 'CRICKET DESK 🏏',
        text: 'بڑا میچ • شاندار شاٹ یا وکٹ؟',
        bgColor: '#064e3b',
        textColor: '#ffffff',
        accentColor: '#facc15',
        fontFamily: 'urdu',
        fontSize: 31,
        strokeColor: '#022c22',
        strokeWidth: 3,
        shadowBlur: 8,
        tickerScroll: false
      },
      bottomBanner: {
        enabled: true,
        tag: 'MATCH REPORT',
        text: 'کرکٹ کی تمام تازہ خبریں اور تجزیہ • Subscribe Now',
        bgColor: '#0f172a',
        textColor: '#a7f3d0',
        accentColor: '#18d69b',
        fontFamily: 'urdu',
        fontSize: 22,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 4,
        tickerScroll: true
      },
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '🏏 LIVE',
        bgColor: '#059669',
        textColor: '#ffffff'
      },
      rightOverlay: {
        ...DEFAULT_SIDE_RIGHT,
        enabled: true,
        text: 'CRICKET HD',
        bgColor: '#0f172a',
        textColor: '#facc15'
      },
      logoArea: {
        enabled: true,
        text: '🏏 XI',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 50,
        opacity: 0.92,
        bgColor: '#064e3b',
        textColor: '#facc15'
      },
      watermark: {
        enabled: true,
        text: '@CricketPulse',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#a7f3d0',
        opacity: 0.7
      },
      customFrameUrl: null,
      customFrameOpacity: 1
    },
    background: {
      mode: 'gradient',
      solidColor: '#052e16',
      gradientStart: '#064e3b',
      gradientEnd: '#090b10',
      gradientAngle: 170,
      imageUrl: null,
      videoScale: 0.91,
      videoOffsetY: 0,
      videoCornerRadius: 16,
      videoBorderColor: '#18d69b',
      videoBorderWidth: 4
    }
  },
  {
    id: 'football',
    label: 'Football',
    category: 'Sports',
    description: 'Stadium neon pitch frame for UCL/FIFA goals, skills & match breakdowns',
    recommendedStyle: 'gaming',
    recommendedPlatform: 'tiktok',
    accent: '#2ad4e8',
    frame: {
      topBanner: {
        enabled: true,
        tag: 'MATCHDAY ⚽',
        text: 'WHAT A GOAL! INSANE FINISH 🔥',
        bgColor: '#0f172a',
        textColor: '#ffffff',
        accentColor: '#2ad4e8',
        fontFamily: 'news_condensed',
        fontSize: 35,
        strokeColor: '#000000',
        strokeWidth: 3,
        shadowBlur: 10,
        tickerScroll: false
      },
      bottomBanner: {
        enabled: true,
        tag: 'GOAL REPLAY',
        text: 'Rate this goal 1–10 in the comments ⚽',
        bgColor: '#111827',
        textColor: '#e0f2fe',
        accentColor: '#2ad4e8',
        fontFamily: 'english_bold',
        fontSize: 21,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 5,
        tickerScroll: false
      },
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '⚽ GOAL',
        bgColor: '#0284c7',
        textColor: '#ffffff'
      },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'FC',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 50,
        opacity: 0.9,
        bgColor: '#0284c7',
        textColor: '#ffffff'
      },
      watermark: {
        enabled: true,
        text: '@FootballHub',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#bae6fd',
        opacity: 0.7
      },
      customFrameUrl: null,
      customFrameOpacity: 1
    },
    background: {
      mode: 'gradient',
      solidColor: '#081426',
      gradientStart: '#0c4a6e',
      gradientEnd: '#090b10',
      gradientAngle: 175,
      imageUrl: null,
      videoScale: 0.92,
      videoOffsetY: 0,
      videoCornerRadius: 16,
      videoBorderColor: '#2ad4e8',
      videoBorderWidth: 3
    }
  },
  {
    id: 'business',
    label: 'Business',
    category: 'Business',
    description: 'Executive slate & gold finance/startup reel frame for B2B creators',
    recommendedStyle: 'business',
    recommendedPlatform: 'reels',
    accent: '#38bdf8',
    frame: {
      topBanner: {
        enabled: true,
        tag: 'BUSINESS BRIEF',
        text: '3 STRATEGIES THAT SCALE REVENUE FAST',
        bgColor: '#0f172a',
        textColor: '#f8fafc',
        accentColor: '#38bdf8',
        fontFamily: 'english_bold',
        fontSize: 29,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 8,
        tickerScroll: false
      },
      bottomBanner: {
        enabled: true,
        tag: 'PRO TIP',
        text: 'Save this strategy for your next business launch',
        bgColor: '#1e293b',
        textColor: '#bae6fd',
        accentColor: '#38bdf8',
        fontFamily: 'english_clean',
        fontSize: 21,
        strokeColor: '#000000',
        strokeWidth: 2,
        shadowBlur: 4,
        tickerScroll: false
      },
      leftOverlay: {
        ...DEFAULT_SIDE_LEFT,
        enabled: true,
        text: '💼 BIZ',
        bgColor: '#1e3a8a',
        textColor: '#ffffff'
      },
      rightOverlay: { ...DEFAULT_SIDE_RIGHT, enabled: false },
      logoArea: {
        enabled: false,
        text: 'CORP',
        imageUrl: null,
        x: 0.87,
        y: 0.14,
        size: 50,
        opacity: 0.9,
        bgColor: '#0f172a',
        textColor: '#38bdf8'
      },
      watermark: {
        enabled: true,
        text: '@FounderBrief',
        x: 0.5,
        y: 0.84,
        fontSize: 16,
        color: '#bae6fd',
        opacity: 0.65
      },
      customFrameUrl: null,
      customFrameOpacity: 1
    },
    background: {
      mode: 'gradient',
      solidColor: '#090d16',
      gradientStart: '#1e293b',
      gradientEnd: '#090b10',
      gradientAngle: 170,
      imageUrl: null,
      videoScale: 0.9,
      videoOffsetY: 0,
      videoCornerRadius: 18,
      videoBorderColor: '#38bdf8',
      videoBorderWidth: 3
    }
  }
];

export type TransitionCategory = 'dissolve' | 'glitch' | 'slide' | 'basic';

export type TransitionType =
  | 'none'
  | 'crossfade'
  | 'cinemaDissolve'
  | 'fadeBlack'
  | 'flashCut'
  | 'glitchRgb'
  | 'glitchSlice'
  | 'slideLeft'
  | 'slideRight'
  | 'slideUp'
  | 'slideDown'
  | 'zoomPop';

export interface TransitionPresetSpec {
  id: TransitionType;
  label: string;
  category: TransitionCategory;
  description: string;
  defaultDuration: number;
  accent: string;
}

export const TRANSITION_PRESETS: TransitionPresetSpec[] = [
  {
    id: 'none',
    label: 'Hard Cut',
    category: 'basic',
    description: 'Instant clean frame cut with zero overlap',
    defaultDuration: 0.25,
    accent: '#9aa5be'
  },
  {
    id: 'crossfade',
    label: 'Cross Dissolve',
    category: 'dissolve',
    description: 'Smooth overlapping blend between consecutive clips',
    defaultDuration: 0.55,
    accent: '#2ad4e8'
  },
  {
    id: 'cinemaDissolve',
    label: 'Cinematic Dissolve',
    category: 'dissolve',
    description: 'Warm filmic exposure bloom & silky slow dissolve',
    defaultDuration: 0.75,
    accent: '#f5b731'
  },
  {
    id: 'fadeBlack',
    label: 'Dip to Black',
    category: 'dissolve',
    description: 'Classic broadcast dip to black and reveal',
    defaultDuration: 0.6,
    accent: '#7b88ff'
  },
  {
    id: 'flashCut',
    label: 'Flash Dissolve',
    category: 'dissolve',
    description: 'High-energy white camera flash pulse across cut',
    defaultDuration: 0.35,
    accent: '#ffffff'
  },
  {
    id: 'glitchRgb',
    label: 'RGB Glitch',
    category: 'glitch',
    description: 'Chromatic red/cyan channel split & horizontal jitter',
    defaultDuration: 0.4,
    accent: '#ff4d6a'
  },
  {
    id: 'glitchSlice',
    label: 'Cyber Glitch',
    category: 'glitch',
    description: 'Digital slice tear, scanlines & rapid signal snap',
    defaultDuration: 0.45,
    accent: '#18d69b'
  },
  {
    id: 'slideLeft',
    label: 'Slide Left',
    category: 'slide',
    description: 'Outgoing clip glides left as next clip pushes in',
    defaultDuration: 0.45,
    accent: '#ff5e3a'
  },
  {
    id: 'slideRight',
    label: 'Slide Right',
    category: 'slide',
    description: 'Outgoing clip glides right as next clip sweeps in',
    defaultDuration: 0.45,
    accent: '#ff5e3a'
  },
  {
    id: 'slideUp',
    label: 'Slide Up',
    category: 'slide',
    description: 'Vertical upward whip push between scenes',
    defaultDuration: 0.45,
    accent: '#7b88ff'
  },
  {
    id: 'slideDown',
    label: 'Slide Down',
    category: 'slide',
    description: 'Smooth downward curtain slide into next clip',
    defaultDuration: 0.45,
    accent: '#2ad4e8'
  },
  {
    id: 'zoomPop',
    label: 'Zoom Push',
    category: 'slide',
    description: 'Dynamic punch-in zoom transition with soft blend',
    defaultDuration: 0.4,
    accent: '#f5b731'
  }
];

export type ColorFilter =
  | 'natural'
  | 'vibrant'
  | 'cinemaWarm'
  | 'cinemaTeal'
  | 'cinemaHdr'
  | 'crispCool'
  | 'punchy'
  | 'islamicGold'
  | 'gamingNeon'
  | 'bw';
export type ZoomEffectType = 'none' | 'pushIn' | 'zoomPunch' | 'zoomOut';
export type ParticleEffectType = 'none' | 'sparkles' | 'confetti' | 'embers' | 'crescentGlow' | 'speedLines';
export type TextAnimationType = 'none' | 'pop' | 'slideUp' | 'fadeGlow' | 'typewriter';

export interface AiEnhancementSettings {
  autoCutSilence: boolean;
  autoColorGrade: boolean;
  autoAudioCleanup: boolean;
  noiseReduction: boolean;
  voiceIsolation: boolean;
  autoDucking: boolean;
  autoFaceFocus: boolean;
  motionBlur: boolean;
  shakeEffect: boolean;
  flashEffect: boolean;
  viralProgressBar: boolean;
  beatSync?: boolean;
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
  speedRamp?: SpeedRampPreset;
  volume: number;
  muted: boolean;
  filter: ColorFilter;
  transitionIn: TransitionType;
  transitionDuration: number;
  focusX: number;
  focusY: number;
  brightnessBoost: number;
  contrastBoost: number;
  saturationBoost: number;
  chromaKey: ChromaKeySettings;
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
  rotation?: number; // -180..180 deg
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
  rotation?: number; // -180..180 deg
  bounce: boolean;
}

export interface CaptionSegment {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
  urduText?: string;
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
  bpm?: number;
  playbackRate?: number; // 0.65..1.4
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
  imageOverlays: ImageOverlay[];
  motionGraphics: MotionGraphicItem[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  sfxEvents: SfxEvent[];
  music: MusicTrack | null;
  enhancements: AiEnhancementSettings;
  frame: FrameSystemConfig;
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
  detectedTopic: string;
  title: string;
  clickbaitTitles: string[];
  urduHeadline: string;
  thumbnailText: string;
  description: string;
  hook: string;
  hashtags: string[];
  pacingSummary: string;
  silencesRemovedCount: number;
  silencesRemovedSec: number;
  scenesDetected: SceneSegment[];
  suggestedVisuals: TopicVisualSuggestion[];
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

export interface BrandKitConfig {
  brandName: string;
  watermarkHandle: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  preferredFont: FontFamilyKey;
  updatedAt: number;
}

export interface FeedbackItem {
  id: string;
  userName: string;
  userEmail: string;
  category: 'bug' | 'praise' | 'ux' | 'performance';
  rating: number; // 1..5
  message: string;
  createdAt: number;
  resolved: boolean;
}

export interface FeatureRequestItem {
  id: string;
  title: string;
  description: string;
  requestedBy: string;
  votes: number;
  status: 'pending' | 'planned' | 'in_progress' | 'shipped';
  createdAt: number;
}

export interface ActivityLogItem {
  id: string;
  actor: string;
  action: string;
  detail: string;
  timestamp: number;
}

export interface StudioAnalyticsSnapshot {
  totalUsers: number;
  totalExports: number;
  totalAutoEdits: number;
  templateUsage: Record<string, number>;
  featureUsage: Record<string, number>;
  exportsByQuality: Record<string, number>;
  exportsByPlatform: Record<string, number>;
  dailyExports: Array<{ day: string; count: number }>;
  feedbackList: FeedbackItem[];
  featureRequests: FeatureRequestItem[];
  activityLog: ActivityLogItem[];
  registeredUsers: Array<{
    id: string;
    name: string;
    email: string;
    provider: OAuthProvider;
    emailVerified: boolean;
    createdAt: number;
  }>;
  allExports: Array<ExportHistoryItem & { ownerId: string }>;
}

