import {
  BackgroundConfig,
  CaptionStyleConfig,
  EditorStyleMode,
  FontFamilyKey,
  FrameSystemConfig,
  HeadlineBannerConfig
} from './editor';

export type CaptionLanguage = 'urdu' | 'english' | 'punjabi' | 'arabic';

export type JacketStyleId =
  | 'red_islamic'
  | 'green_islamic'
  | 'golden_islamic'
  | 'blue_news'
  | 'red_breaking_news'
  | 'black_podcast'
  | 'youtube_style'
  | 'tiktok_style';

export interface JacketPreset {
  id: JacketStyleId;
  name: string;
  shortTag: string;
  swatchTop: string;
  swatchBottom: string;
  swatchAccent: string;
  recommendedStyle: EditorStyleMode;
  defaultTopText: string;
  defaultBottomText: string;
  topBanner: HeadlineBannerConfig;
  bottomBanner: HeadlineBannerConfig;
  background: BackgroundConfig;
  captionStyle: CaptionStyleConfig;
}

export const CAPTION_LANGUAGES: Array<{ id: CaptionLanguage; label: string; native: string; font: FontFamilyKey }> = [
  { id: 'urdu', label: 'Urdu', native: 'اردو', font: 'urdu' },
  { id: 'english', label: 'English', native: 'EN', font: 'english_bold' },
  { id: 'punjabi', label: 'Punjabi', native: 'پنجابی', font: 'urdu' },
  { id: 'arabic', label: 'Arabic', native: 'العربية', font: 'arabic' }
];

export const JACKET_FONT_OPTIONS: Array<{ id: FontFamilyKey; label: string }> = [
  { id: 'urdu', label: 'Urdu Nastaliq' },
  { id: 'arabic', label: 'Arabic Amiri' },
  { id: 'english_bold', label: 'Modern Bold' },
  { id: 'news_condensed', label: 'Headline Impact' },
  { id: 'english_clean', label: 'Clean Sans' }
];

export const TEXT_COLOR_SWATCHES = [
  '#ffffff',
  '#fef3c7',
  '#facc15',
  '#67e8f9',
  '#a7f3d0',
  '#fecaca',
  '#0b0d12'
];

export const BG_COLOR_SWATCHES = [
  '#991b1b',
  '#065f46',
  '#78350f',
  '#1d4ed8',
  '#dc2626',
  '#0b0d14',
  '#18181b',
  '#111827'
];

export const PROGRESS_BAR_GRADIENTS: Array<{ label: string; startColor: string; endColor: string }> = [
  { label: 'Coral Gold', startColor: '#ff5e3a', endColor: '#facc15' },
  { label: 'Emerald Cyan', startColor: '#10b981', endColor: '#22d3ee' },
  { label: 'TikTok Neon', startColor: '#25f4ee', endColor: '#fe2c55' },
  { label: 'Breaking Fire', startColor: '#ef4444', endColor: '#facc15' },
  { label: 'Royal Violet', startColor: '#a855f7', endColor: '#38bdf8' },
  { label: 'Islamic Gold', startColor: '#f59e0b', endColor: '#fef08a' }
];

function makeFixedBanner(opts: {
  text: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  fontFamily: FontFamilyKey;
  fontSize: number;
  strokeColor?: string;
}): HeadlineBannerConfig {
  return {
    enabled: true,
    tag: '',
    text: opts.text,
    bgColor: opts.bgColor,
    bgImageUrl: null,
    textColor: opts.textColor,
    accentColor: opts.accentColor,
    fontFamily: opts.fontFamily,
    fontSize: opts.fontSize,
    bold: true,
    shadowEnabled: true,
    strokeColor: opts.strokeColor || '#000000',
    strokeWidth: 2,
    shadowBlur: 8,
    tickerScroll: false,
    heightScale: 1,
    heightRatio: 0.175,
    fullWidthStretch: true,
    offsetY: 0,
    rotation: 0,
    overlayImageUrl: null,
    overlayImageScale: 0.72,
    overlayImageX: 0.12,
    overlayImageY: 0.5
  };
}

function makeFixedBackground(gradientStart: string, gradientEnd: string, borderColor: string): BackgroundConfig {
  return {
    mode: 'gradient',
    solidColor: gradientEnd,
    gradientStart,
    gradientEnd,
    gradientAngle: 180,
    imageUrl: null,
    videoScale: 1,
    videoHeightScale: 1,
    videoZoom: 1,
    videoOffsetX: 0,
    videoOffsetY: 0,
    videoRotation: 0,
    videoCornerRadius: 0,
    videoBorderColor: borderColor,
    videoBorderWidth: 0
  };
}

export const JACKET_PRESETS: JacketPreset[] = [
  {
    id: 'red_islamic',
    name: 'Red Islamic Jacket',
    shortTag: 'Islamic Red',
    swatchTop: '#991b1b',
    swatchBottom: '#7f1d1d',
    swatchAccent: '#facc15',
    recommendedStyle: 'islamic',
    defaultTopText: 'دل کو بدل دینے والا بیان • ضرور سنیں',
    defaultBottomText: 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ • صدقہ جاریہ',
    topBanner: makeFixedBanner({
      text: 'دل کو بدل دینے والا بیان • ضرور سنیں',
      bgColor: '#991b1b',
      textColor: '#fef3c7',
      accentColor: '#facc15',
      fontFamily: 'urdu',
      fontSize: 30,
      strokeColor: '#450a0a'
    }),
    bottomBanner: makeFixedBanner({
      text: 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ • صدقہ جاریہ',
      bgColor: '#7f1d1d',
      textColor: '#ffffff',
      accentColor: '#facc15',
      fontFamily: 'arabic',
      fontSize: 25,
      strokeColor: '#450a0a'
    }),
    background: makeFixedBackground('#450a0a', '#1a0608', '#facc15'),
    captionStyle: {
      preset: 'capcut_box',
      animation: 'pop',
      fontFamily: 'urdu',
      fontSize: 26,
      color: '#fef3c7',
      bgColor: 'rgba(127, 29, 29, 0.9)',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 6,
      positionY: 0.72
    }
  },
  {
    id: 'green_islamic',
    name: 'Green Islamic Jacket',
    shortTag: 'Islamic Green',
    swatchTop: '#065f46',
    swatchBottom: '#064e3b',
    swatchAccent: '#34d399',
    recommendedStyle: 'islamic',
    defaultTopText: 'بِسْمِ اللّٰهِ • روحانی اور ایمان افروز پیغام',
    defaultBottomText: 'اس بیان کو آگے شیئر کریں • جزاک اللّٰہ خیراً',
    topBanner: makeFixedBanner({
      text: 'بِسْمِ اللّٰهِ • روحانی اور ایمان افروز پیغام',
      bgColor: '#065f46',
      textColor: '#fef3c7',
      accentColor: '#34d399',
      fontFamily: 'urdu',
      fontSize: 30,
      strokeColor: '#022c22'
    }),
    bottomBanner: makeFixedBanner({
      text: 'اس بیان کو آگے شیئر کریں • جزاک اللّٰہ خیراً',
      bgColor: '#064e3b',
      textColor: '#ecfdf5',
      accentColor: '#10b981',
      fontFamily: 'urdu',
      fontSize: 24,
      strokeColor: '#022c22'
    }),
    background: makeFixedBackground('#022c22', '#061511', '#34d399'),
    captionStyle: {
      preset: 'islamic_gold',
      animation: 'pop',
      fontFamily: 'urdu',
      fontSize: 26,
      color: '#fde68a',
      bgColor: 'rgba(6, 44, 34, 0.92)',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 6,
      positionY: 0.72
    }
  },
  {
    id: 'golden_islamic',
    name: 'Golden Islamic Jacket',
    shortTag: 'Islamic Gold',
    swatchTop: '#92400e',
    swatchBottom: '#291d09',
    swatchAccent: '#fbbf24',
    recommendedStyle: 'islamic',
    defaultTopText: 'سنہری نصیحت • دل کو سکون دینے والی بات',
    defaultBottomText: 'اللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ • Share With Others',
    topBanner: makeFixedBanner({
      text: 'سنہری نصیحت • دل کو سکون دینے والی بات',
      bgColor: '#92400e',
      textColor: '#fef3c7',
      accentColor: '#fbbf24',
      fontFamily: 'urdu',
      fontSize: 30,
      strokeColor: '#291505'
    }),
    bottomBanner: makeFixedBanner({
      text: 'اللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ • Share With Others',
      bgColor: '#291d09',
      textColor: '#fde68a',
      accentColor: '#f59e0b',
      fontFamily: 'arabic',
      fontSize: 24,
      strokeColor: '#000000'
    }),
    background: makeFixedBackground('#451a03', '#140c03', '#fbbf24'),
    captionStyle: {
      preset: 'islamic_gold',
      animation: 'pop',
      fontFamily: 'urdu',
      fontSize: 26,
      color: '#fde68a',
      bgColor: 'rgba(41, 29, 9, 0.92)',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 6,
      positionY: 0.72
    }
  },
  {
    id: 'blue_news',
    name: 'Blue News Jacket',
    shortTag: 'News Blue',
    swatchTop: '#1d4ed8',
    swatchBottom: '#0f172a',
    swatchAccent: '#38bdf8',
    recommendedStyle: 'business',
    defaultTopText: 'اہم رپورٹ • تازہ ترین صورتحال جانیں',
    defaultBottomText: 'مکمل تفصیلات ویڈیو میں سنیں • News Desk',
    topBanner: makeFixedBanner({
      text: 'اہم رپورٹ • تازہ ترین صورتحال جانیں',
      bgColor: '#1d4ed8',
      textColor: '#ffffff',
      accentColor: '#38bdf8',
      fontFamily: 'urdu',
      fontSize: 30,
      strokeColor: '#0a1d56'
    }),
    bottomBanner: makeFixedBanner({
      text: 'مکمل تفصیلات ویڈیو میں سنیں • News Desk',
      bgColor: '#0f172a',
      textColor: '#e0f2fe',
      accentColor: '#38bdf8',
      fontFamily: 'urdu',
      fontSize: 24,
      strokeColor: '#000000'
    }),
    background: makeFixedBackground('#172554', '#090d16', '#38bdf8'),
    captionStyle: {
      preset: 'capcut_box',
      animation: 'pop',
      fontFamily: 'urdu',
      fontSize: 26,
      color: '#ffffff',
      bgColor: 'rgba(15, 23, 42, 0.9)',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 6,
      positionY: 0.72
    }
  },
  {
    id: 'red_breaking_news',
    name: 'Red Breaking News Jacket',
    shortTag: 'Breaking Red',
    swatchTop: '#dc2626',
    swatchBottom: '#111827',
    swatchAccent: '#facc15',
    recommendedStyle: 'business',
    defaultTopText: 'بریکنگ نیوز • بڑا اعلان سامنے آگیا',
    defaultBottomText: 'تازہ ترین اپڈیٹ • ویڈیو آخر تک دیکھیں',
    topBanner: makeFixedBanner({
      text: 'بریکنگ نیوز • بڑا اعلان سامنے آگیا',
      bgColor: '#dc2626',
      textColor: '#ffffff',
      accentColor: '#facc15',
      fontFamily: 'urdu',
      fontSize: 31,
      strokeColor: '#450a0a'
    }),
    bottomBanner: makeFixedBanner({
      text: 'تازہ ترین اپڈیٹ • ویڈیو آخر تک دیکھیں',
      bgColor: '#111827',
      textColor: '#facc15',
      accentColor: '#ef4444',
      fontFamily: 'urdu',
      fontSize: 24,
      strokeColor: '#000000'
    }),
    background: makeFixedBackground('#450a0a', '#090b10', '#ef4444'),
    captionStyle: {
      preset: 'news_ticker',
      animation: 'pop',
      fontFamily: 'urdu',
      fontSize: 26,
      color: '#ffffff',
      bgColor: 'rgba(185, 28, 28, 0.94)',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 6,
      positionY: 0.72
    }
  },
  {
    id: 'black_podcast',
    name: 'Black Podcast Jacket',
    shortTag: 'Podcast',
    swatchTop: '#0b0d14',
    swatchBottom: '#11141e',
    swatchAccent: '#a855f7',
    recommendedStyle: 'vlog',
    defaultTopText: 'THE TRUTH NOBODY TELLS YOU',
    defaultBottomText: 'Listen closely to the next 30 seconds',
    topBanner: makeFixedBanner({
      text: 'THE TRUTH NOBODY TELLS YOU',
      bgColor: '#0b0d14',
      textColor: '#ffffff',
      accentColor: '#a855f7',
      fontFamily: 'english_bold',
      fontSize: 30,
      strokeColor: '#000000'
    }),
    bottomBanner: makeFixedBanner({
      text: 'Listen closely to the next 30 seconds',
      bgColor: '#11141e',
      textColor: '#e2e8f0',
      accentColor: '#22d3ee',
      fontFamily: 'english_clean',
      fontSize: 22,
      strokeColor: '#000000'
    }),
    background: makeFixedBackground('#11141e', '#05060a', '#a855f7'),
    captionStyle: {
      preset: 'podcast_glow',
      animation: 'pop',
      fontFamily: 'english_bold',
      fontSize: 26,
      color: '#ffffff',
      bgColor: 'rgba(30, 27, 75, 0.9)',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 10,
      positionY: 0.72
    }
  },
  {
    id: 'youtube_style',
    name: 'YouTube Style Jacket',
    shortTag: 'YouTube',
    swatchTop: '#18181b',
    swatchBottom: '#0f0f12',
    swatchAccent: '#ff0000',
    recommendedStyle: 'vlog',
    defaultTopText: 'WATCH WHAT HAPPENS NEXT 🔥',
    defaultBottomText: 'Subscribe for daily videos & updates',
    topBanner: makeFixedBanner({
      text: 'WATCH WHAT HAPPENS NEXT 🔥',
      bgColor: '#18181b',
      textColor: '#ffffff',
      accentColor: '#ff0000',
      fontFamily: 'english_bold',
      fontSize: 30,
      strokeColor: '#000000'
    }),
    bottomBanner: makeFixedBanner({
      text: 'Subscribe for daily videos & updates',
      bgColor: '#0f0f12',
      textColor: '#f4f4f5',
      accentColor: '#ff0000',
      fontFamily: 'english_clean',
      fontSize: 22,
      strokeColor: '#000000'
    }),
    background: makeFixedBackground('#1f1215', '#09090b', '#ff0000'),
    captionStyle: {
      preset: 'capcut_box',
      animation: 'pop',
      fontFamily: 'english_bold',
      fontSize: 26,
      color: '#ffffff',
      bgColor: 'rgba(10, 12, 18, 0.88)',
      strokeColor: '#000000',
      strokeWidth: 3,
      shadowBlur: 6,
      positionY: 0.72
    }
  },
  {
    id: 'tiktok_style',
    name: 'TikTok Style Jacket',
    shortTag: 'TikTok',
    swatchTop: '#0a0a0f',
    swatchBottom: '#12121a',
    swatchAccent: '#25f4ee',
    recommendedStyle: 'gaming',
    defaultTopText: 'WAIT FOR THE ENDING ⚡',
    defaultBottomText: 'Follow & Share for Part 2',
    topBanner: makeFixedBanner({
      text: 'WAIT FOR THE ENDING ⚡',
      bgColor: '#0a0a0f',
      textColor: '#ffffff',
      accentColor: '#25f4ee',
      fontFamily: 'news_condensed',
      fontSize: 35,
      strokeColor: '#000000'
    }),
    bottomBanner: makeFixedBanner({
      text: 'Follow & Share for Part 2',
      bgColor: '#12121a',
      textColor: '#67e8f9',
      accentColor: '#fe2c55',
      fontFamily: 'english_bold',
      fontSize: 23,
      strokeColor: '#000000'
    }),
    background: makeFixedBackground('#111827', '#050609', '#25f4ee'),
    captionStyle: {
      preset: 'tiktok_pop',
      animation: 'pop',
      fontFamily: 'english_bold',
      fontSize: 28,
      color: '#ffffff',
      bgColor: 'rgba(10, 12, 18, 0.85)',
      strokeColor: '#000000',
      strokeWidth: 4,
      shadowBlur: 8,
      positionY: 0.72
    }
  }
];

export function buildFrameFromJacket(
  preset: JacketPreset,
  topTextOverride?: string,
  bottomTextOverride?: string
): FrameSystemConfig {
  return {
    topBanner: {
      ...preset.topBanner,
      text: topTextOverride ?? preset.topBanner.text
    },
    bottomBanner: {
      ...preset.bottomBanner,
      text: bottomTextOverride ?? preset.bottomBanner.text
    },
    leftOverlay: {
      enabled: false,
      text: '',
      bgColor: 'transparent',
      textColor: '#ffffff',
      fontFamily: 'english_bold',
      fontSize: 16,
      strokeColor: '#000000',
      strokeWidth: 0,
      shadowBlur: 0,
      imageUrl: null,
      y: 0.34
    },
    rightOverlay: {
      enabled: false,
      text: '',
      bgColor: 'transparent',
      textColor: '#ffffff',
      fontFamily: 'english_bold',
      fontSize: 16,
      strokeColor: '#000000',
      strokeWidth: 0,
      shadowBlur: 0,
      imageUrl: null,
      y: 0.34
    },
    logoArea: {
      enabled: false,
      text: '',
      imageUrl: null,
      x: 0.86,
      y: 0.14,
      size: 48,
      opacity: 0.9,
      bgColor: 'transparent',
      textColor: '#ffffff'
    },
    watermark: {
      enabled: false,
      text: '',
      x: 0.5,
      y: 0.84,
      fontSize: 16,
      color: '#ffffff',
      opacity: 0.65
    },
    customFrameUrl: null,
    customFrameOpacity: 1
  };
}
