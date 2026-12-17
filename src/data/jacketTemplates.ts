import {
  JacketDesignProject,
  JacketFontKey,
  JacketIslamicPattern,
  JacketLanguage,
  JacketPanelConfig,
  JacketShapeStyle,
  JacketStudioTemplate,
  JacketTextLayer
} from '../types/jacketStudio';

function makePanel(
  id: 'top' | 'bottom',
  opts: {
    bgColor: string;
    gradientColor1?: string;
    gradientColor2?: string;
    gradientEnabled?: boolean;
    gradientAngle?: number;
    accentColor: string;
    borderColor?: string;
    borderWidth?: number;
    glowEnabled?: boolean;
    glowColor?: string;
    islamicPattern?: JacketIslamicPattern;
    patternColor?: string;
    patternOpacity?: number;
    shapeStyle?: JacketShapeStyle;
    heightRatio?: number;
  }
): JacketPanelConfig {
  return {
    id,
    name: id === 'top' ? 'Top Jacket' : 'Bottom Jacket',
    visible: true,
    locked: false,
    opacity: 1,
    heightRatio: opts.heightRatio ?? 0.18,
    widthRatio: 1,
    offsetX: 0,
    offsetY: 0,
    bgColor: opts.bgColor,
    gradientEnabled: opts.gradientEnabled ?? Boolean(opts.gradientColor1 && opts.gradientColor2),
    gradientColor1: opts.gradientColor1 ?? opts.bgColor,
    gradientColor2: opts.gradientColor2 ?? opts.bgColor,
    gradientAngle: opts.gradientAngle ?? 135,
    bgImageUrl: null,
    bgImageOpacity: 0.9,
    borderWidth: opts.borderWidth ?? 2,
    borderColor: opts.borderColor ?? opts.accentColor,
    accentBarWidth: 6,
    accentColor: opts.accentColor,
    glowEnabled: opts.glowEnabled ?? false,
    glowColor: opts.glowColor ?? opts.accentColor,
    glowBlur: 18,
    islamicPattern: opts.islamicPattern ?? 'none',
    patternColor: opts.patternColor ?? '#facc15',
    patternOpacity: opts.patternOpacity ?? 0.16,
    shapeStyle: opts.shapeStyle ?? 'rect',
    cornerRadius: 0
  };
}

function makeText(opts: {
  name: string;
  role: JacketTextLayer['role'];
  language: JacketLanguage;
  text: string;
  x?: number;
  y: number;
  fontFamily: JacketFontKey;
  fontSize: number;
  color: string;
  gradientStart?: string;
  gradientEnd?: string;
  strokeColor?: string;
  strokeWidth?: number;
  bgPillEnabled?: boolean;
  bgPillColor?: string;
  maxWidthRatio?: number;
}): Omit<JacketTextLayer, 'id'> {
  return {
    kind: 'text',
    name: opts.name,
    role: opts.role,
    language: opts.language,
    text: opts.text,
    visible: true,
    locked: false,
    x: opts.x ?? 0.5,
    y: opts.y,
    maxWidthRatio: opts.maxWidthRatio ?? 0.88,
    fontFamily: opts.fontFamily,
    fontSize: opts.fontSize,
    bold: true,
    italic: false,
    align: 'center',
    color: opts.color,
    gradientEnabled: Boolean(opts.gradientStart && opts.gradientEnd),
    gradientStart: opts.gradientStart ?? opts.color,
    gradientEnd: opts.gradientEnd ?? '#facc15',
    strokeWidth: opts.strokeWidth ?? 2,
    strokeColor: opts.strokeColor ?? '#000000',
    shadowBlur: 8,
    shadowColor: 'rgba(0,0,0,0.85)',
    bgPillEnabled: opts.bgPillEnabled ?? false,
    bgPillColor: opts.bgPillColor ?? '#dc2626',
    rotation: 0,
    opacity: 1
  };
}

export const JACKET_STUDIO_TEMPLATES: JacketStudioTemplate[] = [
  // 1. Islamic Lecture Jackets
  {
    id: 'islamic_emerald_gold',
    name: 'Emerald Gold Bayan',
    category: 'Islamic Lecture Jackets',
    description: 'Deep emerald gradient, golden Islamic lattice & Urdu Nastaliq calligraphy',
    accentColor: '#fbbf24',
    topJacket: makePanel('top', {
      bgColor: '#064e3b',
      gradientColor1: '#065f46',
      gradientColor2: '#022c22',
      accentColor: '#fbbf24',
      islamicPattern: 'star_lattice',
      patternColor: '#fbbf24',
      patternOpacity: 0.2,
      glowEnabled: true,
      glowColor: '#fbbf24',
      heightRatio: 0.19
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#022c22',
      gradientColor1: '#04382c',
      gradientColor2: '#011813',
      accentColor: '#34d399',
      islamicPattern: 'geometric',
      patternColor: '#fbbf24',
      patternOpacity: 0.14,
      heightRatio: 0.18
    }),
    texts: [
      makeText({
        name: 'Top Urdu Title',
        role: 'islamic_title',
        language: 'urdu',
        text: 'دل کو بدل دینے والا بیان • ضرور سنیں',
        y: 0.085,
        fontFamily: 'urdu',
        fontSize: 32,
        color: '#fef3c7',
        gradientStart: '#fef9c3',
        gradientEnd: '#fbbf24'
      }),
      makeText({
        name: 'Speaker Name',
        role: 'host_name',
        language: 'urdu',
        text: 'مقرر: مولانا طارق جمیل',
        y: 0.155,
        fontFamily: 'urdu',
        fontSize: 19,
        color: '#ffffff',
        bgPillEnabled: true,
        bgPillColor: '#065f46',
        strokeWidth: 0
      }),
      makeText({
        name: 'Bottom Arabic Verse',
        role: 'headline',
        language: 'arabic',
        text: 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ • صدقہ جاریہ',
        y: 0.89,
        fontFamily: 'arabic',
        fontSize: 25,
        color: '#fde68a'
      }),
      makeText({
        name: 'Page Handle',
        role: 'social_handle',
        language: 'english',
        text: '@NoorIslamicStudio',
        y: 0.95,
        fontFamily: 'english_clean',
        fontSize: 16,
        color: '#a7f3d0',
        strokeWidth: 1
      })
    ]
  },
  {
    id: 'islamic_crimson_royal',
    name: 'Royal Crimson Bayan',
    category: 'Islamic Lecture Jackets',
    description: 'Rich burgundy-red frame with golden arabesque pattern for viral Urdu clips',
    accentColor: '#facc15',
    topJacket: makePanel('top', {
      bgColor: '#7f1d1d',
      gradientColor1: '#991b1b',
      gradientColor2: '#450a0a',
      accentColor: '#facc15',
      islamicPattern: 'arabesque_arch',
      patternColor: '#facc15',
      patternOpacity: 0.18,
      heightRatio: 0.185
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#450a0a',
      gradientColor1: '#7f1d1d',
      gradientColor2: '#1c0505',
      accentColor: '#facc15',
      islamicPattern: 'geometric',
      patternColor: '#facc15',
      patternOpacity: 0.15,
      heightRatio: 0.175
    }),
    texts: [
      makeText({
        name: 'Top Headline',
        role: 'islamic_title',
        language: 'urdu',
        text: 'اللہ کی رحمت سے کبھی مایوس نہ ہوں',
        y: 0.09,
        fontFamily: 'urdu',
        fontSize: 33,
        color: '#fef3c7'
      }),
      makeText({
        name: 'Bottom Message',
        role: 'headline',
        language: 'urdu',
        text: 'اس پیغام کو صدقہ جاریہ سمجھ کر آگے شیئر کریں',
        y: 0.905,
        fontFamily: 'urdu',
        fontSize: 23,
        color: '#ffffff'
      })
    ]
  },

  // 2. Islamic Debate Jackets
  {
    id: 'islamic_debate_vs',
    name: 'Munazra / Scholar Debate',
    category: 'Islamic Debate Jackets',
    description: 'Split-contrast gold & slate frame designed for two-speaker Host vs Guest debates',
    accentColor: '#fbbf24',
    topJacket: makePanel('top', {
      bgColor: '#1e1b4b',
      gradientColor1: '#312e81',
      gradientColor2: '#0f172a',
      accentColor: '#fbbf24',
      islamicPattern: 'geometric',
      patternColor: '#fbbf24',
      patternOpacity: 0.16,
      heightRatio: 0.195
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#0f172a',
      gradientColor1: '#1e293b',
      gradientColor2: '#020617',
      accentColor: '#fbbf24',
      islamicPattern: 'star_lattice',
      patternColor: '#fbbf24',
      patternOpacity: 0.12,
      heightRatio: 0.19
    }),
    texts: [
      makeText({
        name: 'Debate Topic',
        role: 'islamic_title',
        language: 'urdu',
        text: 'علمی و فکری مکالمہ • تاریخی گفتگو',
        y: 0.085,
        fontFamily: 'urdu',
        fontSize: 30,
        color: '#fef08a'
      }),
      makeText({
        name: 'Speaker 1',
        role: 'host_name',
        language: 'urdu',
        text: 'پروفیسر احمد',
        x: 0.28,
        y: 0.905,
        maxWidthRatio: 0.4,
        fontFamily: 'urdu',
        fontSize: 21,
        color: '#ffffff',
        bgPillEnabled: true,
        bgPillColor: '#1d4ed8',
        strokeWidth: 0
      }),
      makeText({
        name: 'Speaker 2',
        role: 'guest_name',
        language: 'urdu',
        text: 'مولانا زبیر',
        x: 0.72,
        y: 0.905,
        maxWidthRatio: 0.4,
        fontFamily: 'urdu',
        fontSize: 21,
        color: '#ffffff',
        bgPillEnabled: true,
        bgPillColor: '#065f46',
        strokeWidth: 0
      })
    ]
  },

  // 3. News Jackets
  {
    id: 'news_studio_blue',
    name: 'Prime News Studio',
    category: 'News Jackets',
    description: 'Clean navy broadcast header with golden accent & crisp Urdu headline',
    accentColor: '#38bdf8',
    topJacket: makePanel('top', {
      bgColor: '#0f172a',
      gradientColor1: '#1d4ed8',
      gradientColor2: '#0f172a',
      accentColor: '#38bdf8',
      shapeStyle: 'angled_news',
      heightRatio: 0.18
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#090d16',
      gradientColor1: '#0f172a',
      gradientColor2: '#020617',
      accentColor: '#facc15',
      heightRatio: 0.175
    }),
    texts: [
      makeText({
        name: 'News Badge',
        role: 'breaking',
        language: 'english',
        text: 'SPECIAL REPORT',
        y: 0.045,
        fontFamily: 'news_condensed',
        fontSize: 20,
        color: '#090d16',
        bgPillEnabled: true,
        bgPillColor: '#38bdf8',
        strokeWidth: 0
      }),
      makeText({
        name: 'News Headline',
        role: 'headline',
        language: 'urdu',
        text: 'اہم قومی رپورٹ • مکمل تفصیلات جانیں',
        y: 0.125,
        fontFamily: 'urdu',
        fontSize: 30,
        color: '#ffffff'
      }),
      makeText({
        name: 'Anchor Name',
        role: 'host_name',
        language: 'urdu',
        text: 'اینکر: کامران شاہد | نیوز ڈیسک',
        y: 0.905,
        fontFamily: 'urdu',
        fontSize: 22,
        color: '#e0f2fe'
      })
    ]
  },

  // 4. Breaking News Jackets
  {
    id: 'breaking_red_alert',
    name: 'Breaking News Alert',
    category: 'Breaking News Jackets',
    description: 'High-urgency crimson & yellow broadcast frame built for viral news clips',
    accentColor: '#facc15',
    topJacket: makePanel('top', {
      bgColor: '#b91c1c',
      gradientColor1: '#dc2626',
      gradientColor2: '#7f1d1d',
      accentColor: '#facc15',
      glowEnabled: true,
      glowColor: '#ef4444',
      heightRatio: 0.19
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#111827',
      gradientColor1: '#1f2937',
      gradientColor2: '#030712',
      accentColor: '#ef4444',
      heightRatio: 0.175
    }),
    texts: [
      makeText({
        name: 'Breaking Pill',
        role: 'breaking',
        language: 'english',
        text: '⚡ BREAKING NEWS',
        y: 0.045,
        fontFamily: 'news_condensed',
        fontSize: 22,
        color: '#0b0d12',
        bgPillEnabled: true,
        bgPillColor: '#facc15',
        strokeWidth: 0
      }),
      makeText({
        name: 'Urdu Alert',
        role: 'headline',
        language: 'urdu',
        text: 'بڑا اعلان سامنے آگیا • ویڈیو آخر تک دیکھیں',
        y: 0.125,
        fontFamily: 'urdu',
        fontSize: 31,
        color: '#ffffff'
      }),
      makeText({
        name: 'Bottom Ticker',
        role: 'breaking',
        language: 'urdu',
        text: 'تازہ ترین اپڈیٹس کے لیے ہمارا پیج فالو کریں',
        y: 0.905,
        fontFamily: 'urdu',
        fontSize: 23,
        color: '#facc15'
      })
    ]
  },

  // 5. Political Talk Show Jackets
  {
    id: 'political_talk_desk',
    name: 'Political Talk Show',
    category: 'Political Talk Show Jackets',
    description: 'Studio navy-crimson talk show jacket with Host & Guest nameplate spaces',
    accentColor: '#ef4444',
    topJacket: makePanel('top', {
      bgColor: '#0f172a',
      gradientColor1: '#1e3a8a',
      gradientColor2: '#0f172a',
      accentColor: '#ef4444',
      heightRatio: 0.19
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#111827',
      gradientColor1: '#1e293b',
      gradientColor2: '#090b10',
      accentColor: '#38bdf8',
      heightRatio: 0.19
    }),
    texts: [
      makeText({
        name: 'Show Title',
        role: 'headline',
        language: 'urdu',
        text: 'آج کی بڑی سیاسی بحث • لائیو تجزیہ',
        y: 0.09,
        fontFamily: 'urdu',
        fontSize: 30,
        color: '#ffffff'
      }),
      makeText({
        name: 'Host Label',
        role: 'host_name',
        language: 'urdu',
        text: 'میزبان: سلیم صافی',
        x: 0.29,
        y: 0.905,
        maxWidthRatio: 0.42,
        fontFamily: 'urdu',
        fontSize: 20,
        color: '#93c5fd',
        bgPillEnabled: true,
        bgPillColor: '#1e3a8a',
        strokeWidth: 0
      }),
      makeText({
        name: 'Guest Label',
        role: 'guest_name',
        language: 'urdu',
        text: 'مہمان: خصوصی تجزیہ کار',
        x: 0.72,
        y: 0.905,
        maxWidthRatio: 0.42,
        fontFamily: 'urdu',
        fontSize: 20,
        color: '#fecaca',
        bgPillEnabled: true,
        bgPillColor: '#991b1b',
        strokeWidth: 0
      })
    ]
  },

  // 6. Podcast Jackets
  {
    id: 'podcast_neon_violet',
    name: 'Studio Podcast Glow',
    category: 'Podcast Jackets',
    description: 'Modern dark indigo & violet glow jacket for English or Urdu podcast clips',
    accentColor: '#a855f7',
    topJacket: makePanel('top', {
      bgColor: '#0b0d14',
      gradientColor1: '#1e1b4b',
      gradientColor2: '#0b0d14',
      accentColor: '#a855f7',
      glowEnabled: true,
      glowColor: '#a855f7',
      heightRatio: 0.18
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#0b0d14',
      gradientColor1: '#111827',
      gradientColor2: '#05060a',
      accentColor: '#22d3ee',
      heightRatio: 0.175
    }),
    texts: [
      makeText({
        name: 'Podcast Tag',
        role: 'custom',
        language: 'english',
        text: '🎙️ PODCAST CLIP • EP 48',
        y: 0.045,
        fontFamily: 'english_bold',
        fontSize: 16,
        color: '#ffffff',
        bgPillEnabled: true,
        bgPillColor: '#6d28d9',
        strokeWidth: 0
      }),
      makeText({
        name: 'Podcast Hook',
        role: 'headline',
        language: 'english',
        text: 'THE TRUTH NOBODY TELLS YOU',
        y: 0.125,
        fontFamily: 'english_bold',
        fontSize: 31,
        color: '#ffffff',
        gradientStart: '#ffffff',
        gradientEnd: '#c084fc'
      }),
      makeText({
        name: 'Host & Guest Credit',
        role: 'host_name',
        language: 'english',
        text: 'Host: Ali Khan  •  Guest: Dr. Tariq',
        y: 0.905,
        fontFamily: 'english_clean',
        fontSize: 20,
        color: '#cbd5e1',
        strokeWidth: 1
      })
    ]
  },

  // 7. Interview Jackets
  {
    id: 'interview_host_guest',
    name: 'Host & Guest Interview',
    category: 'Interview Jackets',
    description: 'Clean warm-gold studio frame built for exclusive 1-on-1 interviews',
    accentColor: '#f59e0b',
    topJacket: makePanel('top', {
      bgColor: '#18181b',
      gradientColor1: '#27272a',
      gradientColor2: '#09090b',
      accentColor: '#f59e0b',
      heightRatio: 0.185
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#09090b',
      gradientColor1: '#18181b',
      gradientColor2: '#09090b',
      accentColor: '#f59e0b',
      heightRatio: 0.185
    }),
    texts: [
      makeText({
        name: 'Exclusive Interview',
        role: 'headline',
        language: 'urdu',
        text: 'خصوصی انٹرویو • پہلی بار سچ سامنے آگیا',
        y: 0.09,
        fontFamily: 'urdu',
        fontSize: 30,
        color: '#fef3c7'
      }),
      makeText({
        name: 'Host',
        role: 'host_name',
        language: 'english',
        text: 'HOST: ZAINAB',
        x: 0.28,
        y: 0.905,
        maxWidthRatio: 0.4,
        fontFamily: 'english_bold',
        fontSize: 19,
        color: '#facc15'
      }),
      makeText({
        name: 'Guest',
        role: 'guest_name',
        language: 'english',
        text: 'GUEST: SPECIAL',
        x: 0.72,
        y: 0.905,
        maxWidthRatio: 0.4,
        fontFamily: 'english_bold',
        fontSize: 19,
        color: '#ffffff'
      })
    ]
  },

  // 8. Cricket News Jackets
  {
    id: 'cricket_pitch_green',
    name: 'Cricket Pitch Desk',
    category: 'Cricket News Jackets',
    description: 'Stadium emerald green & gold cricket highlights & breaking scorecard jacket',
    accentColor: '#10b981',
    topJacket: makePanel('top', {
      bgColor: '#064e3b',
      gradientColor1: '#059669',
      gradientColor2: '#022c22',
      accentColor: '#facc15',
      glowEnabled: true,
      glowColor: '#10b981',
      heightRatio: 0.185
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#0f172a',
      gradientColor1: '#064e3b',
      gradientColor2: '#020617',
      accentColor: '#34d399',
      heightRatio: 0.175
    }),
    texts: [
      makeText({
        name: 'Cricket Headline',
        role: 'headline',
        language: 'urdu',
        text: '🏏 بڑا میچ • شاندار شاٹ یا حیران کن موڑ؟',
        y: 0.095,
        fontFamily: 'urdu',
        fontSize: 30,
        color: '#ffffff'
      }),
      makeText({
        name: 'Score / Channel',
        role: 'social_handle',
        language: 'english',
        text: 'CRICKET PULSE HD • SUBSCRIBE FOR MATCH UPDATES',
        y: 0.905,
        fontFamily: 'news_condensed',
        fontSize: 22,
        color: '#a7f3d0'
      })
    ]
  },

  // 9. Football News Jackets
  {
    id: 'football_stadium_neon',
    name: 'Football Matchday Neon',
    category: 'Football News Jackets',
    description: 'Electric cyan & midnight navy frame for goal replays and transfer news',
    accentColor: '#22d3ee',
    topJacket: makePanel('top', {
      bgColor: '#0f172a',
      gradientColor1: '#0284c7',
      gradientColor2: '#0f172a',
      accentColor: '#22d3ee',
      glowEnabled: true,
      glowColor: '#22d3ee',
      heightRatio: 0.18
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#090d16',
      gradientColor1: '#0f172a',
      gradientColor2: '#020617',
      accentColor: '#22d3ee',
      heightRatio: 0.17
    }),
    texts: [
      makeText({
        name: 'Football Hook',
        role: 'headline',
        language: 'english',
        text: '⚽ UNBELIEVABLE GOAL IN THE 90TH MINUTE!',
        y: 0.095,
        fontFamily: 'news_condensed',
        fontSize: 34,
        color: '#ffffff'
      }),
      makeText({
        name: 'Football CTA',
        role: 'social_handle',
        language: 'english',
        text: 'RATE THIS FINISH 1-10 • @FootballHub',
        y: 0.91,
        fontFamily: 'english_bold',
        fontSize: 19,
        color: '#67e8f9'
      })
    ]
  },

  // 10. YouTube Shorts Jackets
  {
    id: 'yt_shorts_creator',
    name: 'YouTube Shorts Creator',
    category: 'YouTube Shorts Jackets',
    description: 'Charcoal & YouTube red border jacket built for maximum Shorts retention',
    accentColor: '#ff0000',
    topJacket: makePanel('top', {
      bgColor: '#18181b',
      gradientColor1: '#27272a',
      gradientColor2: '#09090b',
      accentColor: '#ff0000',
      heightRatio: 0.175
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#09090b',
      gradientColor1: '#18181b',
      gradientColor2: '#09090b',
      accentColor: '#ff0000',
      heightRatio: 0.165
    }),
    texts: [
      makeText({
        name: 'Shorts Headline',
        role: 'headline',
        language: 'english',
        text: 'WATCH WHAT HAPPENS NEXT 🔥',
        y: 0.09,
        fontFamily: 'english_bold',
        fontSize: 32,
        color: '#ffffff'
      }),
      makeText({
        name: 'Subscribe CTA',
        role: 'social_handle',
        language: 'english',
        text: '🔔 SUBSCRIBE FOR DAILY SHORTS',
        y: 0.915,
        fontFamily: 'english_bold',
        fontSize: 20,
        color: '#ffffff',
        bgPillEnabled: true,
        bgPillColor: '#dc2626',
        strokeWidth: 0
      })
    ]
  },

  // 11. Facebook Reels Jackets
  {
    id: 'fb_reels_viral_blue',
    name: 'Facebook Viral Share',
    category: 'Facebook Reels Jackets',
    description: 'Shareable deep-blue Facebook Reels jacket with Urdu & English hooks',
    accentColor: '#38bdf8',
    topJacket: makePanel('top', {
      bgColor: '#0c2444',
      gradientColor1: '#1d4ed8',
      gradientColor2: '#0c2444',
      accentColor: '#38bdf8',
      heightRatio: 0.18
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#091529',
      gradientColor1: '#0f172a',
      gradientColor2: '#050b16',
      accentColor: '#38bdf8',
      heightRatio: 0.17
    }),
    texts: [
      makeText({
        name: 'FB Top Title',
        role: 'headline',
        language: 'urdu',
        text: 'یہ ویڈیو ہر کسی کے ساتھ ضرور شیئر کریں',
        y: 0.09,
        fontFamily: 'urdu',
        fontSize: 31,
        color: '#ffffff'
      }),
      makeText({
        name: 'FB Page CTA',
        role: 'social_handle',
        language: 'english',
        text: '👍 LIKE & FOLLOW PAGE • @CreatorDaily',
        y: 0.91,
        fontFamily: 'english_bold',
        fontSize: 19,
        color: '#bae6fd'
      })
    ]
  },

  // 12. TikTok Jackets
  {
    id: 'tiktok_neon_split',
    name: 'TikTok Cyan-Pink Viral',
    category: 'TikTok Jackets',
    description: 'Iconic TikTok cyan & neon magenta edge jacket for FYP hooks',
    accentColor: '#25f4ee',
    topJacket: makePanel('top', {
      bgColor: '#09090f',
      gradientColor1: '#111827',
      gradientColor2: '#05050a',
      accentColor: '#25f4ee',
      glowEnabled: true,
      glowColor: '#25f4ee',
      heightRatio: 0.175
    }),
    bottomJacket: makePanel('bottom', {
      bgColor: '#09090f',
      gradientColor1: '#18181b',
      gradientColor2: '#05050a',
      accentColor: '#fe2c55',
      glowEnabled: true,
      glowColor: '#fe2c55',
      heightRatio: 0.165
    }),
    texts: [
      makeText({
        name: 'TikTok FYP Hook',
        role: 'headline',
        language: 'english',
        text: 'WAIT FOR THE ENDING ⚡',
        y: 0.09,
        fontFamily: 'news_condensed',
        fontSize: 38,
        color: '#ffffff',
        gradientStart: '#25f4ee',
        gradientEnd: '#fe2c55'
      }),
      makeText({
        name: 'TikTok Follow',
        role: 'social_handle',
        language: 'english',
        text: 'FOLLOW FOR PART 2 • @ViralTok',
        y: 0.915,
        fontFamily: 'english_bold',
        fontSize: 19,
        color: '#67e8f9'
      })
    ]
  }
];

export function instantiateJacketTemplate(
  template: JacketStudioTemplate,
  keepPhotos?: JacketDesignProject['photos']
): JacketDesignProject {
  const texts: JacketTextLayer[] = template.texts.map((t) => ({
    ...t,
    id: crypto.randomUUID()
  }));
  const photos = keepPhotos ? keepPhotos.map((p) => ({ ...p })) : [];
  const layerOrder = [...photos.map((p) => p.id), ...texts.map((t) => t.id)];

  return {
    version: 1,
    id: crypto.randomUUID(),
    name: template.name,
    updatedAt: Date.now(),
    topJacket: { ...template.topJacket },
    bottomJacket: { ...template.bottomJacket },
    photos,
    texts,
    layerOrder
  };
}
