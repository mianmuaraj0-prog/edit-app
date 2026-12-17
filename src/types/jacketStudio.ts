export type JacketExportResolution = '720x1280' | '1080x1920' | '2160x3840';

export const JACKET_RESOLUTION_SPECS: Record<
  JacketExportResolution,
  { label: string; width: number; height: number }
> = {
  '720x1280': { label: '720 × 1280 (HD)', width: 720, height: 1280 },
  '1080x1920': { label: '1080 × 1920 (Full HD)', width: 1080, height: 1920 },
  '2160x3840': { label: '2160 × 3840 (4K Ultra)', width: 2160, height: 3840 }
};

export type JacketIslamicPattern = 'none' | 'geometric' | 'arabesque_arch' | 'star_lattice';
export type JacketShapeStyle = 'rect' | 'rounded' | 'angled_news' | 'arch_islamic' | 'ribbon';

export type JacketLanguage = 'urdu' | 'english' | 'arabic' | 'punjabi' | 'hindi';

export type JacketFontKey =
  | 'urdu'
  | 'arabic'
  | 'english_bold'
  | 'news_condensed'
  | 'english_clean'
  | 'hindi';

export const JACKET_STUDIO_FONTS: Array<{
  id: JacketFontKey;
  label: string;
  css: string;
  rtlDefault?: boolean;
}> = [
  {
    id: 'urdu',
    label: 'Urdu Nastaliq',
    css: '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif',
    rtlDefault: true
  },
  {
    id: 'arabic',
    label: 'Arabic Amiri',
    css: '"Amiri", "Noto Naskh Arabic", serif',
    rtlDefault: true
  },
  {
    id: 'english_bold',
    label: 'Modern Bold',
    css: '"Space Grotesk", "Plus Jakarta Sans", sans-serif'
  },
  {
    id: 'news_condensed',
    label: 'Breaking Impact',
    css: '"Bebas Neue", "Space Grotesk", sans-serif'
  },
  {
    id: 'english_clean',
    label: 'Studio Clean',
    css: '"Plus Jakarta Sans", system-ui, sans-serif'
  },
  {
    id: 'hindi',
    label: 'Hindi / Devanagari',
    css: '"Noto Sans Devanagari", "Plus Jakarta Sans", sans-serif'
  }
];

export const JACKET_LANGUAGES: Array<{
  id: JacketLanguage;
  label: string;
  native: string;
  defaultFont: JacketFontKey;
}> = [
  { id: 'urdu', label: 'Urdu', native: 'اردو', defaultFont: 'urdu' },
  { id: 'english', label: 'English', native: 'EN', defaultFont: 'english_bold' },
  { id: 'arabic', label: 'Arabic', native: 'العربية', defaultFont: 'arabic' },
  { id: 'punjabi', label: 'Punjabi', native: 'پنجابی', defaultFont: 'urdu' },
  { id: 'hindi', label: 'Hindi', native: 'हिन्दी', defaultFont: 'hindi' }
];

export interface JacketPanelConfig {
  id: 'top' | 'bottom';
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  heightRatio: number; // 0.08 .. 0.44
  widthRatio: number; // 0.55 .. 1.0
  offsetX: number; // -0.22 .. 0.22
  offsetY: number; // -0.2 .. 0.2
  bgColor: string;
  gradientEnabled: boolean;
  gradientColor1: string;
  gradientColor2: string;
  gradientAngle: number;
  bgImageUrl: string | null;
  bgImageOpacity: number;
  borderWidth: number;
  borderColor: string;
  accentBarWidth: number;
  accentColor: string;
  glowEnabled: boolean;
  glowColor: string;
  glowBlur: number;
  islamicPattern: JacketIslamicPattern;
  patternColor: string;
  patternOpacity: number;
  shapeStyle: JacketShapeStyle;
  cornerRadius: number;
}

export type PhotoRole = 'host' | 'guest' | 'speaker' | 'other';
export type PhotoCropShape = 'free' | 'circle' | 'rounded';

export interface JacketPhotoLayer {
  id: string;
  kind: 'photo';
  name: string;
  role: PhotoRole;
  originalUrl: string;
  cutoutUrl: string | null;
  useCutout: boolean;
  bgRemovalStatus: 'idle' | 'processing' | 'done' | 'failed';
  bgRemovalMethod?: string;
  visible: boolean;
  locked: boolean;
  x: number; // 0..1 normalized center X
  y: number; // 0..1 normalized center Y
  scale: number; // 0.08..0.68 of canvasW
  rotation: number; // -180..180
  flipX: boolean;
  opacity: number; // 0.1..1
  cropShape: PhotoCropShape;
  cropTop: number; // 0..0.4
  cropBottom: number; // 0..0.4
  cropLeft: number; // 0..0.4
  cropRight: number; // 0..0.4
  outlineWidth: number;
  outlineColor: string;
  shadowBlur: number;
  shadowColor: string;
  glowEnabled: boolean;
  glowColor: string;
  glowBlur: number;
}

export type JacketTextRole =
  | 'headline'
  | 'host_name'
  | 'guest_name'
  | 'breaking'
  | 'islamic_title'
  | 'social_handle'
  | 'custom';

export interface JacketTextLayer {
  id: string;
  kind: 'text';
  name: string;
  role: JacketTextRole;
  language: JacketLanguage;
  text: string;
  visible: boolean;
  locked: boolean;
  x: number; // 0..1 center X
  y: number; // 0..1 center Y
  maxWidthRatio: number; // 0.2..0.96
  fontFamily: JacketFontKey;
  fontSize: number; // logical size relative to 720px width
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  color: string;
  gradientEnabled: boolean;
  gradientStart: string;
  gradientEnd: string;
  strokeWidth: number;
  strokeColor: string;
  shadowBlur: number;
  shadowColor: string;
  bgPillEnabled: boolean;
  bgPillColor: string;
  rotation: number;
  opacity: number;
}

export type JacketSelectedItem =
  | { type: 'top' }
  | { type: 'bottom' }
  | { type: 'layer'; id: string }
  | null;

export interface JacketDesignProject {
  version: 1;
  id: string;
  name: string;
  updatedAt: number;
  topJacket: JacketPanelConfig;
  bottomJacket: JacketPanelConfig;
  photos: JacketPhotoLayer[];
  texts: JacketTextLayer[];
  layerOrder: string[];
}

export type JacketTemplateCategory =
  | 'Islamic Lecture Jackets'
  | 'Islamic Debate Jackets'
  | 'News Jackets'
  | 'Breaking News Jackets'
  | 'Political Talk Show Jackets'
  | 'Podcast Jackets'
  | 'Interview Jackets'
  | 'Cricket News Jackets'
  | 'Football News Jackets'
  | 'YouTube Shorts Jackets'
  | 'Facebook Reels Jackets'
  | 'TikTok Jackets';

export const JACKET_TEMPLATE_CATEGORIES: JacketTemplateCategory[] = [
  'Islamic Lecture Jackets',
  'Islamic Debate Jackets',
  'News Jackets',
  'Breaking News Jackets',
  'Political Talk Show Jackets',
  'Podcast Jackets',
  'Interview Jackets',
  'Cricket News Jackets',
  'Football News Jackets',
  'YouTube Shorts Jackets',
  'Facebook Reels Jackets',
  'TikTok Jackets'
];

export interface JacketStudioTemplate {
  id: string;
  name: string;
  category: JacketTemplateCategory;
  description: string;
  accentColor: string;
  topJacket: JacketPanelConfig;
  bottomJacket: JacketPanelConfig;
  texts: Omit<JacketTextLayer, 'id'>[];
}
