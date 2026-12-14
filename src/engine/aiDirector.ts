import {
  AiAutoEditSummary,
  AiEnhancementSettings,
  CaptionSegment,
  ColorFilter,
  CopyrightCheckReport,
  EditorStyleMode,
  EnergyPoint,
  FontFamilyKey,
  FrameSystemConfig,
  HeadlineLanguage,
  HighlightSegment,
  ImageOverlay,
  MotionGraphicItem,
  MusicTrack,
  PLATFORM_SPECS,
  ReelTemplateSpec,
  ReelVersion,
  SfxEvent,
  SfxType,
  StickerOverlay,
  STYLE_MODES,
  TargetPlatform,
  TextAnimationType,
  TextOverlay,
  TransitionType,
  VideoClip
} from '../types/editor';
import { getEffectiveClipDuration } from '../utils/formatters';
import {
  detectActiveAudioSegments,
  getPresetForStyle,
  synthesizePresetMusicUrl
} from './audioEngine';
import { findTopicSupportingVisuals } from './brollEngine';
import {
  analyzeClipMotionAndAudio,
  analyzeFrameColorAndFocus,
  detectScenesFromEnergy,
  extractClipKeyframesBase64,
  generateAutoThumbnail
} from './videoInspect';

export function getStoredGeminiKey(): string {
  const envKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GEMINI_API_KEY;
  if (envKey && envKey.trim()) return envKey.trim();
  if (typeof window !== 'undefined') {
    return window.sessionStorage.getItem('clipcraft_gemini_key') || '';
  }
  return '';
}

export function setSessionGeminiKey(key: string) {
  if (typeof window !== 'undefined') {
    if (key.trim()) {
      window.sessionStorage.setItem('clipcraft_gemini_key', key.trim());
    } else {
      window.sessionStorage.removeItem('clipcraft_gemini_key');
    }
  }
}

export async function callGeminiJsonAny<T>(
  parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>
): Promise<T> {
  const apiKey = getStoredGeminiKey();
  if (apiKey) {
    return callGeminiJson<T>(apiKey, parts);
  }
  // Try Vercel serverless proxy (/api/gemini) when no browser key is supplied
  const proxyResp = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parts, temperature: 0.45 })
  });
  if (!proxyResp.ok) {
    throw new Error('No Gemini API key configured.');
  }
  const proxyData = (await proxyResp.json()) as { ok?: boolean; result?: T };
  if (!proxyData?.ok || !proxyData.result) {
    throw new Error('Gemini proxy returned empty response.');
  }
  return proxyData.result;
}

async function callGeminiJson<T>(
  apiKey: string,
  parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>
): Promise<T> {
  const resp = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.45
        }
      })
    }
  );
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API error (${resp.status}): ${errText.slice(0, 140)}`);
  }
  const data = await resp.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error('Gemini returned empty JSON.');
  return JSON.parse(raw) as T;
}

export function getDefaultEnhancementsForStyle(style: EditorStyleMode): AiEnhancementSettings {
  switch (style) {
    case 'funny':
      return {
        autoCutSilence: true,
        autoColorGrade: true,
        autoAudioCleanup: true,
        noiseReduction: true,
        voiceIsolation: false,
        autoDucking: true,
        autoFaceFocus: true,
        motionBlur: false,
        shakeEffect: true,
        flashEffect: false,
        viralProgressBar: true,
        particles: 'confetti',
        zoomEffect: 'zoomPunch'
      };
    case 'islamic':
      return {
        autoCutSilence: true,
        autoColorGrade: true,
        autoAudioCleanup: true,
        noiseReduction: true,
        voiceIsolation: true,
        autoDucking: true,
        autoFaceFocus: true,
        motionBlur: false,
        shakeEffect: false,
        flashEffect: false,
        viralProgressBar: false,
        particles: 'crescentGlow',
        zoomEffect: 'pushIn'
      };
    case 'cinematic':
      return {
        autoCutSilence: true,
        autoColorGrade: true,
        autoAudioCleanup: true,
        noiseReduction: true,
        voiceIsolation: false,
        autoDucking: true,
        autoFaceFocus: true,
        motionBlur: true,
        shakeEffect: false,
        flashEffect: true,
        viralProgressBar: false,
        particles: 'embers',
        zoomEffect: 'pushIn'
      };
    case 'gaming':
      return {
        autoCutSilence: true,
        autoColorGrade: true,
        autoAudioCleanup: true,
        noiseReduction: true,
        voiceIsolation: false,
        autoDucking: false,
        autoFaceFocus: true,
        motionBlur: true,
        shakeEffect: true,
        flashEffect: true,
        viralProgressBar: true,
        particles: 'speedLines',
        zoomEffect: 'zoomPunch'
      };
    case 'vlog':
      return {
        autoCutSilence: true,
        autoColorGrade: true,
        autoAudioCleanup: true,
        noiseReduction: true,
        voiceIsolation: true,
        autoDucking: true,
        autoFaceFocus: true,
        motionBlur: false,
        shakeEffect: false,
        flashEffect: false,
        viralProgressBar: true,
        particles: 'sparkles',
        zoomEffect: 'pushIn'
      };
    case 'business':
    default:
      return {
        autoCutSilence: true,
        autoColorGrade: true,
        autoAudioCleanup: true,
        noiseReduction: true,
        voiceIsolation: true,
        autoDucking: true,
        autoFaceFocus: true,
        motionBlur: false,
        shakeEffect: false,
        flashEffect: false,
        viralProgressBar: true,
        particles: 'none',
        zoomEffect: 'pushIn'
      };
  }
}

function getStyleProfile(style: EditorStyleMode): {
  filter: ColorFilter;
  transition: TransitionType;
  sfx: SfxType;
  textAnim: TextAnimationType;
  stickerEmoji: string;
  stickerLabel: string;
  speed: number;
  maxClipSec: number;
} {
  switch (style) {
    case 'funny':
      return {
        filter: 'vibrant',
        transition: 'zoomPop',
        sfx: 'boing',
        textAnim: 'pop',
        stickerEmoji: '😂',
        stickerLabel: 'Viral',
        speed: 1.05,
        maxClipSec: 3.4
      };
    case 'islamic':
      return {
        filter: 'islamicGold',
        transition: 'crossfade',
        sfx: 'chime',
        textAnim: 'fadeGlow',
        stickerEmoji: '🌙',
        stickerLabel: 'Crescent',
        speed: 1.0,
        maxClipSec: 5.8
      };
    case 'cinematic':
      return {
        filter: 'cinemaWarm',
        transition: 'fadeBlack',
        sfx: 'whoosh',
        textAnim: 'fadeGlow',
        stickerEmoji: '🎬',
        stickerLabel: 'Cinema',
        speed: 1.0,
        maxClipSec: 6.0
      };
    case 'gaming':
      return {
        filter: 'gamingNeon',
        transition: 'flashCut',
        sfx: 'impact',
        textAnim: 'pop',
        stickerEmoji: '⚡',
        stickerLabel: 'Energy',
        speed: 1.18,
        maxClipSec: 2.8
      };
    case 'vlog':
      return {
        filter: 'crispCool',
        transition: 'crossfade',
        sfx: 'pop',
        textAnim: 'slideUp',
        stickerEmoji: '🎙️',
        stickerLabel: 'Podcast',
        speed: 1.0,
        maxClipSec: 4.8
      };
    case 'business':
    default:
      return {
        filter: 'punchy',
        transition: 'slideLeft',
        sfx: 'whoosh',
        textAnim: 'slideUp',
        stickerEmoji: '📰',
        stickerLabel: 'Breaking',
        speed: 1.04,
        maxClipSec: 5.2
      };
  }
}

function detectTopicFromInputs(
  template: ReelTemplateSpec,
  clipName: string,
  userTopicHint?: string
): string {
  if (userTopicHint && userTopicHint.trim().length > 2) {
    return userTopicHint.trim();
  }
  const clean = clipName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  if (clean && !/^(vid|img|mov|clip|video|screen|whatsapp|export)[_\s0-9]*$/i.test(clean)) {
    return clean.slice(0, 40);
  }
  if (template.id === 'islamic_lecture') return 'Faith, Patience & Remembrance of Allah';
  if (template.id === 'breaking_news') return 'Breaking National & World Headline';
  if (template.id === 'political_news') return 'Political Policy & Leadership Update';
  if (template.id === 'podcast') return 'Life Mindset & Deep Conversation';
  if (template.id === 'cricket') return 'Cricket Match Key Moment & Highlights';
  if (template.id === 'football') return 'Football Matchday Goal & Tactics';
  if (template.id === 'sports') return 'Championship Sports Action';
  if (template.id === 'motivational') return 'Discipline, Focus & Daily Mindset';
  if (template.id === 'business') return 'Business Growth & Strategy Brief';
  return `${template.label} Spotlight`;
}

function getLocalTemplateHeadlines(
  template: ReelTemplateSpec,
  language: HeadlineLanguage,
  topic: string
): {
  topTag: string;
  topText: string;
  bottomTag: string;
  bottomText: string;
  urduHeadline: string;
  thumbnailText: string;
  title: string;
  clickbaitTitles: string[];
  hook: string;
  topFont: FontFamilyKey;
  bottomFont: FontFamilyKey;
} {
  if (template.id === 'islamic_lecture') {
    const urduTop = 'دل کو بدل دینے والا اہم اسلامی بیان';
    const arabicTop = 'تَذْكِرَةٌ قَلْبِيَّةٌ • اَللّٰهُ أَكْبَر';
    const punjabiTop = 'دل نوں ہلا دین والا سچا بیان • سنو';
    const hindiTop = 'दिल को छू लेने वाला इस्लामी बयान';
    const engTop = `ISLAMIC REMINDER: ${topic.toUpperCase()}`;
    return {
      topTag: language === 'english' ? 'ISLAMIC LECTURE' : 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      topText:
        language === 'urdu'
          ? urduTop
          : language === 'punjabi'
          ? punjabiTop
          : language === 'hindi'
          ? hindiTop
          : language === 'arabic'
          ? arabicTop
          : language === 'english'
          ? engTop
          : `${urduTop} • ${topic.slice(0, 22)}`,
      bottomTag: language === 'urdu' ? 'اہم پیغام' : 'SADAQAH JARIYAH',
      bottomText:
        language === 'english'
          ? 'Share this lecture — May Allah reward you'
          : language === 'hindi'
          ? 'सदक़ा-ए-जारिया के लिए शेयर करें'
          : 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ • صدقہ جاریہ کے لیے شیئر کریں',
      urduHeadline: language === 'punjabi' ? punjabiTop : language === 'hindi' ? hindiTop : urduTop,
      thumbnailText: 'MUST WATCH BAYAN',
      title: `Heart-Touching Islamic Bayan | ${topic}`,
      clickbaitTitles: [
        'یہ بیان آپ کی زندگی بدل سکتا ہے • Watch Till End',
        `Why Every Muslim Needs To Hear About ${topic} 🌙`,
        'دل کو چھو لینے والی نصیحت • Powerful Islamic Reminder'
      ],
      hook: language === 'urdu' ? 'یہ بات ضرور سنیں' : 'Listen To This Reminder',
      topFont:
        language === 'arabic'
          ? 'arabic'
          : language === 'english' || language === 'hindi'
          ? 'english_bold'
          : 'urdu',
      bottomFont: language === 'english' || language === 'hindi' ? 'english_clean' : 'urdu'
    };
  }

  if (template.id === 'breaking_news' || template.id === 'political_news') {
    const isPol = template.id === 'political_news';
    const urduTop = isPol
      ? 'سیاسی منظرنامے میں بڑا موڑ — اہم بیان آگیا'
      : 'بریکنگ نیوز • انتہائی اہم خبر سامنے آگئی';
    const punjabiTop = isPol ? 'سیاست وچ وڈا موڑ — اہم خبر' : 'وڈی خبر • پورا سچ سامنے آگیا';
    const hindiTop = isPol ? 'बड़ी राजनीतिक खबर — मुख्य बयान' : 'ब्रेकिंग न्यूज़ • अभी की बड़ी खबर';
    const engTop = isPol
      ? `POLITICAL UPDATE: ${topic.toUpperCase()}`
      : `BREAKING NEWS: ${topic.toUpperCase()}`;
    return {
      topTag: isPol ? 'POLITICAL DESK' : 'BREAKING NEWS',
      topText:
        language === 'urdu'
          ? urduTop
          : language === 'punjabi'
          ? punjabiTop
          : language === 'hindi'
          ? hindiTop
          : language === 'arabic'
          ? 'عَاجِل • تَطَوُّرَاتٌ هَامَّةٌ الْآن'
          : language === 'english'
          ? engTop
          : `${urduTop} • LIVE`,
      bottomTag: isPol ? 'HEADLINES' : 'LIVE TICKER',
      bottomText:
        language === 'english'
          ? `Full breakdown on ${topic} — Subscribe for verified updates`
          : language === 'hindi'
          ? `${topic} पर पूरी रिपोर्ट देखें और शेयर करें`
          : 'مکمل تفصیلات اور اہم تجزیہ دیکھیں • تازہ ترین اپڈیٹس کے لیے فالو کریں',
      urduHeadline: language === 'punjabi' ? punjabiTop : language === 'hindi' ? hindiTop : urduTop,
      thumbnailText: isPol ? 'BIG POLITICAL SHIFT' : 'BREAKING UPDATE',
      title: `${isPol ? 'Political Analysis' : 'Breaking Update'}: ${topic}`,
      clickbaitTitles: [
        `بریکنگ نیوز: ${topic} پر بڑا فیصلہ سامنے آگیا!`,
        `What Just Happened With ${topic}? Full Breakdown 🚨`,
        'اہم خبر • مکمل سچائی جانیں'
      ],
      hook: isPol ? 'BIG POLITICAL SHIFT' : 'BREAKING UPDATE',
      topFont:
        language === 'english' || language === 'hindi'
          ? 'news_condensed'
          : language === 'arabic'
          ? 'arabic'
          : 'urdu',
      bottomFont: language === 'english' || language === 'hindi' ? 'english_clean' : 'urdu'
    };
  }

  const urduGeneric = 'اہم ترین بات جو ہر کسی کو سننی چاہیے';
  const punjabiGeneric = 'اہم گل جیڑی ہر کسے نوں سننی چاہیدی اے';
  const hindiGeneric = 'ज़रूरी बात जो हर किसी को सुननी चाहिए';
  return {
    topTag: template.frame.topBanner.tag || template.label.toUpperCase(),
    topText:
      language === 'urdu'
        ? urduGeneric
        : language === 'punjabi'
        ? punjabiGeneric
        : language === 'hindi'
        ? hindiGeneric
        : language === 'arabic'
        ? 'لَحْظَةٌ مُلْهِمَةٌ • شَاهِدْ حَتَّى النِّهَايَة'
        : `${topic.toUpperCase()}`,
    bottomTag: template.frame.bottomBanner.tag || 'HIGHLIGHT',
    bottomText:
      language === 'urdu' || language === 'bilingual' || language === 'punjabi'
        ? 'ویڈیو کو لائک اور شیئر ضرور کریں • Watch Till End'
        : language === 'hindi'
        ? 'वीडियो को लाइक और शेयर ज़रूर करें'
        : template.frame.bottomBanner.text || 'Watch until the final 5 seconds',
    urduHeadline: language === 'punjabi' ? punjabiGeneric : language === 'hindi' ? hindiGeneric : urduGeneric,
    thumbnailText: topic.slice(0, 22).toUpperCase(),
    title: `${template.label} | ${topic}`,
    clickbaitTitles: [
      `Nobody Expected This About ${topic} (${template.label})`,
      'یہ 30 سیکنڈ ضرور سنیں • Viral Clip',
      `${topic} — The Untold Truth`
    ],
    hook: topic.slice(0, 28) || 'WAIT FOR THIS',
    topFont:
      language === 'urdu' || language === 'punjabi'
        ? 'urdu'
        : language === 'arabic'
        ? 'arabic'
        : template.frame.topBanner.fontFamily,
    bottomFont:
      language === 'urdu' || language === 'punjabi' ? 'urdu' : template.frame.bottomBanner.fontFamily
  };
}

export async function runHighlightDetection(clips: VideoClip[]): Promise<{
  timelinePoints: EnergyPoint[];
  highlights: HighlightSegment[];
}> {
  const timelinePoints: EnergyPoint[] = [];
  const highlights: HighlightSegment[] = [];
  let runningOffset = 0;

  for (let idx = 0; idx < clips.length; idx++) {
    const clip = clips[idx];
    const pts = await analyzeClipMotionAndAudio(clip, 12);
    const clipEffective = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);

    pts.forEach((p, i) => {
      const localProgress = i / Math.max(1, pts.length - 1);
      timelinePoints.push({
        ...p,
        timeSec: runningOffset + localProgress * clipEffective
      });
    });

    const sorted = [...pts].sort((a, b) => b.combinedScore - a.combinedScore);
    const best = sorted[0];
    if (best) {
      const winHalf = Math.min(2.2, clip.durationSec * 0.25);
      const startSec = Math.max(0, best.timeSec - winHalf);
      const endSec = Math.min(clip.durationSec, best.timeSec + winHalf);
      const reason =
        best.motionScore >= best.audioScore
          ? `Peak visual action (${best.motionScore}%)`
          : `Peak speech/audio energy (${best.audioScore}%)`;
      highlights.push({
        id: crypto.randomUUID(),
        clipId: clip.id,
        clipIndex: idx,
        clipName: clip.name,
        startSec,
        endSec: Math.max(startSec + 0.8, endSec),
        score: best.combinedScore,
        label: best.combinedScore >= 70 ? 'Viral Peak' : 'Highlight',
        reason
      });
    }

    runningOffset += clipEffective;
  }

  highlights.sort((a, b) => b.score - a.score);
  return { timelinePoints, highlights };
}

export async function runMasterAutoEdit(
  sourceClips: VideoClip[],
  platform: TargetPlatform,
  style: EditorStyleMode,
  enhancements: AiEnhancementSettings,
  template: ReelTemplateSpec,
  language: HeadlineLanguage,
  currentFrame: FrameSystemConfig,
  topicHint?: string,
  autoPlaceVisuals = true
): Promise<{
  versions: ReelVersion[];
  summary: AiAutoEditSummary;
  energyCurve: EnergyPoint[];
  highlights: HighlightSegment[];
  frame: FrameSystemConfig;
}> {
  const spec = PLATFORM_SPECS[platform];
  const styleMeta = STYLE_MODES.find((m) => m.id === style) || STYLE_MODES[0];
  const profile = getStyleProfile(style);
  const apiKey = getStoredGeminiKey();

  let totalSilencesRemovedCount = 0;
  let totalSilencesRemovedSec = 0;

  // Step 1: Analyze each source clip (color + speaker position focus + silence cuts)
  const enhancedSources = await Promise.all(
    sourceClips.map(async (clip) => {
      const colorFocus = await analyzeFrameColorAndFocus(clip);
      const silenceRes = enhancements.autoCutSilence
        ? await detectActiveAudioSegments(clip.file, clip.durationSec)
        : {
            activeWindows: [{ startSec: 0, endSec: clip.durationSec, avgEnergy: 60 }],
            silentSecondsRemoved: 0,
            silenceSegmentsCount: 0,
            energyBuckets: [60]
          };

      totalSilencesRemovedCount += silenceRes.silenceSegmentsCount;
      totalSilencesRemovedSec += silenceRes.silentSecondsRemoved;

      const updatedBase: VideoClip = {
        ...clip,
        focusX: colorFocus.focusX,
        focusY: colorFocus.focusY,
        brightnessBoost: colorFocus.brightnessBoost,
        contrastBoost: colorFocus.contrastBoost,
        saturationBoost: colorFocus.saturationBoost,
        filter: profile.filter
      };

      return { base: updatedBase, windows: silenceRes.activeWindows };
    })
  );

  // Step 2: Construct 3 automated Reel versions
  const v1Clips: VideoClip[] = [];
  enhancedSources.forEach(({ base, windows }) => {
    const topWindows = [...windows]
      .sort((a, b) => b.avgEnergy - a.avgEnergy)
      .slice(0, 3)
      .sort((a, b) => a.startSec - b.startSec);

    topWindows.forEach((w, idx) => {
      const span = Math.min(profile.maxClipSec, Math.max(0.8, w.endSec - w.startSec));
      v1Clips.push({
        ...base,
        id: crypto.randomUUID(),
        name: topWindows.length > 1 ? `${base.name} · Cut ${idx + 1}` : base.name,
        trimStart: w.startSec,
        trimEnd: Math.min(base.durationSec, w.startSec + span),
        speed: profile.speed,
        transitionIn: v1Clips.length === 0 ? 'fadeBlack' : profile.transition,
        transitionDuration: style === 'gaming' ? 0.28 : 0.42,
        aiNote: `Speaker focus (${Math.round(base.focusX * 100)}%) · Active speech (${w.avgEnergy}%)`
      });
    });
  });

  const v2Clips: VideoClip[] = enhancedSources.map(({ base, windows }, idx) => {
    const best = [...windows].sort((a, b) => b.avgEnergy - a.avgEnergy)[0] || windows[0];
    const span = Math.min(profile.maxClipSec * 0.85, Math.max(0.8, best.endSec - best.startSec));
    return {
      ...base,
      id: crypto.randomUUID(),
      name: `${base.name} · Peak`,
      trimStart: best.startSec,
      trimEnd: Math.min(base.durationSec, best.startSec + span),
      speed: style === 'islamic' ? 1.0 : 1.08,
      transitionIn: idx === 0 ? 'zoomPop' : profile.transition,
      transitionDuration: 0.35,
      aiNote: `Top speech peak (${best.avgEnergy}%)`
    };
  });

  const v3Clips: VideoClip[] = [];
  enhancedSources.forEach(({ base, windows }) => {
    windows.forEach((w, idx) => {
      v3Clips.push({
        ...base,
        id: crypto.randomUUID(),
        name: windows.length > 1 ? `${base.name} · Part ${idx + 1}` : base.name,
        trimStart: w.startSec,
        trimEnd: w.endSec,
        speed: 1.0,
        transitionIn: v3Clips.length === 0 ? 'fadeBlack' : 'crossfade',
        transitionDuration: 0.45,
        aiNote: 'Clean full speech · silences removed'
      });
    });
  });

  // Step 3: Topic Detection, Urdu/English Headlines, Thumbnail Text & Supporting Visuals
  let detectedTopic = detectTopicFromInputs(template, sourceClips[0]?.name || '', topicHint);
  const localMeta = getLocalTemplateHeadlines(template, language, detectedTopic);

  let topText = localMeta.topText;
  let bottomText = localMeta.bottomText;
  let urduHeadline = localMeta.urduHeadline;
  let thumbnailText = localMeta.thumbnailText;
  let title = localMeta.title;
  let clickbaitTitles = localMeta.clickbaitTitles;
  let hook = localMeta.hook;
  let description = `Auto-generated ${template.label} reel on "${detectedTopic}" (${spec.ratioLabel}) with silence removal, speaker tracking, color correction, voice enhancement & Urdu/English captions.`;
  let hashtags = buildDefaultHashtags(style, template, platform);
  let geminiUsed = false;

  if (sourceClips.length > 0) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text:
            `You are an AI Social Reel Director. Inspect these keyframes${topicHint ? ` (spoken topic hint: "${topicHint}")` : ''} for a "${template.label}" reel in "${language}" language (${spec.label}). ` +
            `Detect the spoken/visual topic, generate top headline, bottom headline, authentic Urdu headline (Urdu script), thumbnail text, 3 clickbait titles, hook, description, and hashtags. ` +
            `Return strict JSON: {"detectedTopic": string, "topHeadline": string, "bottomHeadline": string, "urduHeadline": string, "thumbnailText": string, "title": string, "clickbaitTitles": string[], "hook": string, "description": string, "hashtags": string[]}.`
        }
      ];
      const frames = await extractClipKeyframesBase64(sourceClips[0], 2);
      frames.forEach((b64) => parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } }));
      const aiMeta = await callGeminiJsonAny<{
        detectedTopic: string;
        topHeadline: string;
        bottomHeadline: string;
        urduHeadline: string;
        thumbnailText: string;
        title: string;
        clickbaitTitles: string[];
        hook: string;
        description: string;
        hashtags: string[];
      }>(parts);

      if (aiMeta.detectedTopic) detectedTopic = aiMeta.detectedTopic;
      if (aiMeta.topHeadline) topText = aiMeta.topHeadline;
      if (aiMeta.bottomHeadline) bottomText = aiMeta.bottomHeadline;
      if (aiMeta.urduHeadline) urduHeadline = aiMeta.urduHeadline;
      if (aiMeta.thumbnailText) thumbnailText = aiMeta.thumbnailText;
      if (aiMeta.title) title = aiMeta.title;
      if (aiMeta.clickbaitTitles?.length) clickbaitTitles = aiMeta.clickbaitTitles.slice(0, 4);
      if (aiMeta.hook) hook = aiMeta.hook;
      if (aiMeta.description) description = aiMeta.description;
      if (aiMeta.hashtags?.length) {
        hashtags = aiMeta.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`));
      }
      geminiUsed = true;
    } catch {
      // Keep local topic & Urdu/Arabic/English headlines
    }
  }

  const aiFrame: FrameSystemConfig = {
    ...currentFrame,
    topBanner: {
      ...currentFrame.topBanner,
      tag: localMeta.topTag,
      text: topText,
      fontFamily: localMeta.topFont
    },
    bottomBanner: {
      ...currentFrame.bottomBanner,
      tag: localMeta.bottomTag,
      text: bottomText,
      fontFamily: localMeta.bottomFont
    }
  };

  // Find relevant supporting images/plates for the detected topic
  const v1EstDur = v1Clips.reduce(
    (s, c) => s + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed),
    0
  );
  const suggestedVisuals = await findTopicSupportingVisuals(detectedTopic, template.id, v1EstDur);

  // Build style music track
  const preset = getPresetForStyle(style);
  const musicUrl = synthesizePresetMusicUrl(preset);
  const musicTrack: MusicTrack = {
    id: `auto-${preset.id}`,
    name: preset.name,
    sourceType: 'builtin',
    presetId: preset.id,
    url: musicUrl,
    durationSec: preset.durationSec,
    volume: style === 'business' || style === 'islamic' ? 0.25 : 0.38,
    startOffsetSec: 0,
    bpm: preset.bpm
  };

  const assembleVersion = async (
    id: string,
    name: string,
    subtitle: string,
    vClips: VideoClip[],
    vEnh: AiEnhancementSettings
  ): Promise<ReelVersion> => {
    const dur = vClips.reduce(
      (sum, c) => sum + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed),
      0
    );

    const sfxEvents: SfxEvent[] = [];
    let cursor = 0;
    vClips.forEach((c, idx) => {
      if (idx > 0) {
        sfxEvents.push({
          id: crypto.randomUUID(),
          type: profile.sfx,
          label: `${profile.sfx} transition`,
          atSec: Number(cursor.toFixed(2)),
          volume: style === 'islamic' ? 0.24 : 0.42
        });
      }
      cursor += getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed);
    });

    const overlays: TextOverlay[] = [
      {
        id: crypto.randomUUID(),
        text: hook,
        startSec: 0.2,
        endSec: Math.min(2.6, Math.max(1.4, dur * 0.4)),
        x: 0.5,
        y: aiFrame.topBanner.enabled ? 0.28 : 0.18,
        fontSize: 32,
        fontFamily: language === 'urdu' ? 'urdu' : language === 'arabic' ? 'arabic' : 'english_bold',
        color: '#ffffff',
        bgColor: style === 'islamic' ? 'rgba(24, 214, 155, 0.88)' : 'rgba(255, 94, 58, 0.92)',
        strokeColor: '#000000',
        strokeWidth: 3,
        shadowBlur: 8,
        shadowColor: 'rgba(0,0,0,0.85)',
        style: style === 'cinematic' ? 'minimal' : 'pill',
        animation: profile.textAnim
      }
    ];

    // Auto-place supporting topic visuals onto the timeline when enabled
    const imageOverlays: ImageOverlay[] = autoPlaceVisuals
      ? suggestedVisuals.slice(0, 2).map((sv, idx) => ({
          id: crypto.randomUUID(),
          name: sv.title,
          url: sv.url,
          startSec: Math.min(Math.max(0.4, dur * (0.25 + idx * 0.35)), Math.max(0.5, dur - 1.2)),
          endSec: Math.min(dur, Math.max(0.4, dur * (0.25 + idx * 0.35)) + 2.5),
          x: idx === 0 ? 0.72 : 0.28,
          y: 0.34,
          scale: 0.34,
          opacity: 0.95,
          topicTag: detectedTopic
        }))
      : [];

    const motionGraphics: MotionGraphicItem[] = [
      {
        id: crypto.randomUUID(),
        type:
          template.id === 'islamic_lecture'
            ? 'islamic_glow'
            : template.id === 'breaking_news' || template.id === 'political_news'
            ? 'live_pulse'
            : template.id === 'podcast'
            ? 'audio_spectrum'
            : 'subscribe_cta',
        label: `${template.label} Motion Graphic`,
        startSec: 0.3,
        endSec: Math.min(dur, 4.5),
        x: 0.5,
        y: template.id === 'podcast' ? 0.72 : 0.66,
        accentColor: template.accent
      }
    ];

    const stickers: StickerOverlay[] =
      template.id === 'breaking_news' || template.id === 'political_news' || style === 'business'
        ? []
        : [
            {
              id: crypto.randomUUID(),
              emoji: profile.stickerEmoji,
              label: profile.stickerLabel,
              startSec: 0.3,
              endSec: Math.min(3.2, dur),
              x: 0.84,
              y: 0.32,
              size: 46,
              bounce: style === 'funny' || style === 'gaming'
            }
          ];

    const { captions } = await runAiCaptions(vClips, dur, style, language, detectedTopic);

    return {
      id,
      name,
      subtitle,
      clips: vClips,
      overlays,
      imageOverlays,
      motionGraphics,
      stickers,
      captions,
      sfxEvents,
      music: musicTrack,
      enhancements: vEnh,
      frame: aiFrame,
      estimatedDurationSec: dur
    };
  };

  const version1 = await assembleVersion(
    'v1-viral',
    'Reel v1 · AI Auto Cut',
    `${template.label} + supporting visuals`,
    v1Clips,
    enhancements
  );
  const version2 = await assembleVersion(
    'v2-peaks',
    'Reel v2 · Peak Highlight',
    'Ultra-short viral speech highlight',
    v2Clips,
    enhancements
  );
  const version3 = await assembleVersion(
    'v3-clean',
    'Reel v3 · Clean Speech',
    'All pauses cut · steady pacing',
    v3Clips,
    { ...enhancements, shakeEffect: false, flashEffect: false }
  );

  const highlightRes = await runHighlightDetection(v1Clips);
  const scenesDetected = detectScenesFromEnergy(v1Clips, highlightRes.timelinePoints);
  const thumbnailDataUrl = await generateAutoThumbnail(
    v1Clips[0] || sourceClips[0],
    thumbnailText || title,
    template.accent,
    `${template.label} · ${spec.ratioLabel}`,
    urduHeadline,
    aiFrame.topBanner
  );

  return {
    versions: [version1, version2, version3],
    summary: {
      detectedTopic,
      title,
      clickbaitTitles,
      urduHeadline,
      thumbnailText,
      description,
      hook,
      hashtags,
      pacingSummary: `Topic: "${detectedTopic}" · Removed ${totalSilencesRemovedCount} silent pause(s) (${totalSilencesRemovedSec}s), placed ${version1.imageOverlays.length} topic visual(s), synced ${language} captions & ${preset.name}.`,
      silencesRemovedCount: totalSilencesRemovedCount,
      silencesRemovedSec: totalSilencesRemovedSec,
      scenesDetected,
      suggestedVisuals,
      thumbnailDataUrl,
      analyzedWithGemini: geminiUsed
    },
    energyCurve: highlightRes.timelinePoints,
    highlights: highlightRes.highlights,
    frame: aiFrame
  };
}

function buildDefaultHashtags(
  style: EditorStyleMode,
  template: ReelTemplateSpec,
  platform: TargetPlatform
): string[] {
  const base =
    platform === 'youtube'
      ? ['#YouTube', '#Video']
      : platform === 'tiktok'
      ? ['#TikTok', '#ForYou']
      : platform === 'facebook'
      ? ['#FacebookReels', '#Reels']
      : platform === 'shorts'
      ? ['#Shorts', '#YouTubeShorts']
      : ['#Reels', '#InstagramReels'];

  if (template.id === 'islamic_lecture' || style === 'islamic') {
    return [...base, '#IslamicReels', '#Bayan', '#IslamicReminders', '#UrduBayan'];
  }
  if (template.id === 'breaking_news' || template.id === 'political_news') {
    return [...base, '#BreakingNews', '#UrduNews', '#LatestUpdate', '#Headlines'];
  }
  if (template.id === 'podcast') {
    return [...base, '#PodcastClips', '#Podcast', '#Motivation'];
  }
  return [...base, '#ViralReels', '#ClipCraft'];
}

export async function runAiCaptions(
  clips: VideoClip[],
  totalDurationSec: number,
  style: EditorStyleMode = 'islamic',
  language: HeadlineLanguage = 'bilingual',
  topicHint?: string
): Promise<{ captions: CaptionSegment[]; usedGemini: boolean }> {
  if (clips.length > 0) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text:
            `Generate 4 to 8 speech-synced captions across 0s to ${totalDurationSec.toFixed(1)}s ` +
            `for a "${style}" video${topicHint ? ` about "${topicHint}"` : ''} in "${language}" language (supports Urdu, English, Punjabi, Arabic, Hindi). ` +
            `Put primary caption in "text" in ${language} and secondary Urdu/native translation in "urduText" if applicable. ` +
            `Return JSON: {"captions": [{"startSec": number, "endSec": number, "text": string, "urduText": string}]}.`
        }
      ];
      for (const clip of clips.slice(0, 3)) {
        parts.push({
          text: `Clip: ${clip.name} (${getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed).toFixed(1)}s)`
        });
        const frames = await extractClipKeyframesBase64(clip, 2);
        frames.forEach((b64) => parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } }));
      }
      const res = await callGeminiJsonAny<{
        captions: Array<{ startSec: number; endSec: number; text: string; urduText?: string }>;
      }>(parts);
      if (res.captions?.length) {
        return {
          captions: res.captions.map((c) => ({
            id: crypto.randomUUID(),
            startSec: Math.max(0, c.startSec),
            endSec: Math.min(totalDurationSec, Math.max(c.startSec + 0.6, c.endSec)),
            text: c.text,
            urduText:
              language === 'urdu' || language === 'bilingual' || language === 'punjabi'
                ? c.urduText || c.text
                : undefined
          })),
          usedGemini: true
        };
      }
    } catch {
      // Fall back to local speech-window synced captions
    }
  }

  const captions: CaptionSegment[] = [];
  let cursor = 0;
  clips.forEach((clip, idx) => {
    const dur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
    const segLen = Math.min(2.5, Math.max(0.9, dur / 2));
    const cleanName = (topicHint || clip.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')).slice(0, 26);

    let engLine = `Part ${idx + 1}: ${cleanName}`;
    let urduLine = 'اس اہم پیغام کو غور سے سنیں';
    let punjabiLine = 'ایس ضروری گل نوں دھیان نال سنو';
    let arabicLine = 'اِسْتَمِعْ جَيِّدًا إِلَى هٰذِهِ الرِّسَالَةِ';
    let hindiLine = `ध्यान से सुनिए: ${cleanName}`;

    if (idx === 0) {
      if (style === 'islamic') {
        engLine = 'In the name of Allah — Listen closely';
        urduLine = 'بِسْمِ اللّٰهِ — یہ اہم بات غور سے سنیں';
        punjabiLine = 'بِسْمِ اللّٰهِ — دل نوں ہلا دین والی گل';
        arabicLine = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ • تَذْكِرَةٌ هَامَّة';
        hindiLine = 'अल्लाह के नाम से — इस ज़रूरी पैग़ाम को सुनें';
      } else if (style === 'business') {
        engLine = `Breaking Update: ${cleanName}`;
        urduLine = 'اہم خبر: مکمل تفصیلات یہاں سنیں';
        punjabiLine = 'وڈی خبر: پوری تفصیل ایتھے سنو';
        arabicLine = 'عَاجِل • تَفَاصِيلُ هَامَّةٌ الْآن';
        hindiLine = `बड़ी खबर: ${cleanName} की पूरी रिपोर्ट`;
      } else {
        engLine = `Highlight: ${cleanName}`;
        urduLine = 'اس ویڈیو کو آخر تک ضرور دیکھیں';
        punjabiLine = 'ایس ویڈیو نوں آخیر تیکر ویکھو';
        arabicLine = 'شَاهِدْ هٰذَا الْمَقْطَعَ حَتَّى النِّهَايَة';
        hindiLine = `इस वीडियो को आख़िर तक ज़रूर देखें`;
      }
    }

    const chosenText =
      language === 'urdu'
        ? urduLine
        : language === 'punjabi'
        ? punjabiLine
        : language === 'arabic'
        ? arabicLine
        : language === 'hindi'
        ? hindiLine
        : engLine;

    captions.push({
      id: crypto.randomUUID(),
      startSec: Number(cursor.toFixed(2)),
      endSec: Number(Math.min(cursor + segLen, cursor + dur).toFixed(2)),
      text: chosenText,
      urduText: language === 'urdu' || language === 'bilingual' ? urduLine : undefined
    });
    cursor += dur;
  });

  return { captions, usedGemini: false };
}

export async function runCopyrightShieldCheck(
  clips: VideoClip[],
  hasCustomMusic: boolean,
  platform: TargetPlatform
): Promise<CopyrightCheckReport> {
  const apiKey = getStoredGeminiKey();

  if (clips.length > 0) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text:
            `Inspect these video clip keyframes and metadata for copyright & watermark risks before uploading to ${PLATFORM_SPECS[platform].label}. ` +
            `Return strict JSON: {"overallLevel": "safe"|"caution"|"high_risk", "score": number, "summary": string, ` +
            `"audioRiskNote": string, "visualRiskNote": string, "reelsReadiness": string, "youtubeReadiness": string, ` +
            `"findings": [{"clipIndex": number, "riskLevel": "safe"|"caution"|"high_risk", "audioNote": string, "visualNote": string, "recommendation": string, "shouldMuteAudio": boolean}]}.`
        }
      ];
      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        parts.push({
          text: `Clip #${i}: name=${c.name}, muted=${c.muted}, duration=${c.durationSec.toFixed(1)}s, size=${c.width}x${c.height}`
        });
        const frames = await extractClipKeyframesBase64(c, 2);
        frames.forEach((b64) => parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } }));
      }

      const res = await callGeminiJsonAny<{
        overallLevel: 'safe' | 'caution' | 'high_risk';
        score: number;
        summary: string;
        audioRiskNote: string;
        visualRiskNote: string;
        reelsReadiness: string;
        youtubeReadiness: string;
        findings: Array<{
          clipIndex: number;
          riskLevel: 'safe' | 'caution' | 'high_risk';
          audioNote: string;
          visualNote: string;
          recommendation: string;
          shouldMuteAudio: boolean;
        }>;
      }>(parts);

      return {
        overallLevel: res.overallLevel || 'caution',
        score: Math.max(0, Math.min(100, res.score ?? 20)),
        summary: res.summary || 'AI visual & audio risk inspection complete.',
        audioRiskNote: res.audioRiskNote || 'Audio inspected.',
        visualRiskNote: res.visualRiskNote || 'Frames inspected.',
        reelsReadiness: res.reelsReadiness || 'Ready for Reels check.',
        youtubeReadiness: res.youtubeReadiness || 'Ready for Content ID check.',
        findings: clips.map((c, idx) => {
          const f = res.findings?.find((x) => x.clipIndex === idx);
          return {
            clipId: c.id,
            clipName: c.name,
            riskLevel: f?.riskLevel || 'safe',
            audioNote: f?.audioNote || (c.muted ? 'Clip audio muted' : 'Original clip audio active'),
            visualNote: f?.visualNote || 'No obvious third-party watermark spotted',
            recommendation: f?.recommendation || 'Clear for upload.',
            shouldMuteAudio: Boolean(f?.shouldMuteAudio && !c.muted)
          };
        }),
        analyzedWithGemini: true,
        scannedAt: Date.now()
      };
    } catch {
      // Fall through
    }
  }

  const findings = await Promise.all(
    clips.map(async (c) => {
      const energy = await analyzeClipMotionAndAudio(c, 6);
      const avgAudio = energy.reduce((acc, p) => acc + p.audioScore, 0) / Math.max(1, energy.length);
      const lowerName = c.name.toLowerCase();
      const watermarkHint =
        lowerName.includes('tiktok') ||
        lowerName.includes('snaptik') ||
        lowerName.includes('reels') ||
        lowerName.includes('capcut') ||
        lowerName.includes('download');

      const hasActiveLoudAudio = !c.muted && c.volume > 0.1 && avgAudio > 30;
      const riskLevel = watermarkHint
        ? ('high_risk' as const)
        : hasActiveLoudAudio || hasCustomMusic
        ? ('caution' as const)
        : ('safe' as const);

      return {
        clipId: c.id,
        clipName: c.name,
        riskLevel,
        audioNote: c.muted
          ? 'Clip audio is muted (no original audio copyright risk).'
          : hasActiveLoudAudio
          ? `Sustained audio track detected (avg energy ${Math.round(avgAudio)}%). Verify no commercial song plays.`
          : 'Clean voice / low ambient audio level.',
        visualNote: watermarkHint
          ? 'Filename suggests downloaded social clip — inspect frames for third-party watermarks.'
          : 'No platform watermark patterns detected.',
        recommendation: watermarkHint
          ? 'Use Smart Crop Fill or trim out watermark edges & mute audio.'
          : hasActiveLoudAudio
          ? 'Mute original clip audio and use ClipCraft built-in royalty-free nasheed/music if unsure.'
          : 'Safe to publish.',
        shouldMuteAudio: !c.muted && (hasActiveLoudAudio || watermarkHint)
      };
    })
  );

  const highCount = findings.filter((f) => f.riskLevel === 'high_risk').length;
  const cautionCount = findings.filter((f) => f.riskLevel === 'caution').length;
  const overallLevel = highCount > 0 ? 'high_risk' : cautionCount > 0 ? 'caution' : 'safe';
  const score = highCount > 0 ? 74 : cautionCount > 0 ? 36 : 10;

  return {
    overallLevel,
    score,
    summary:
      overallLevel === 'safe'
        ? 'Low copyright risk: clean visuals and royalty-free/muted audio.'
        : overallLevel === 'high_risk'
        ? 'Potential third-party watermark or unverified audio detected — review before posting.'
        : 'Active audio detected. Built-in ClipCraft nasheed & music are 100% royalty-free.',
    audioRiskNote: hasCustomMusic
      ? 'Uploaded custom audio is active — verify rights or switch to built-in royalty-free music.'
      : findings.some((f) => f.shouldMuteAudio)
      ? 'One or more clips have active audio. Mute flagged clips with one click if needed.'
      : 'Audio track is clean or using ClipCraft royalty-free audio.',
    visualRiskNote:
      highCount > 0
        ? 'Possible reposted social video detected — verify no watermarks remain visible.'
        : 'Visual framing looks original and clean.',
    reelsReadiness:
      overallLevel === 'high_risk'
        ? 'Avoid posting with third-party watermarks (Reels/TikTok limits reach).'
        : 'Ready for Instagram Reels, Facebook Reels & TikTok.',
    youtubeReadiness:
      overallLevel === 'safe'
        ? 'Ready for YouTube & Shorts monetization checks.'
        : 'Verify background audio before YouTube monetization.',
    findings,
    analyzedWithGemini: false,
    scannedAt: Date.now()
  };
}

/**
 * CapCut-style Auto Beat Sync:
 * Aligns clip cuts, durations, and transitions to the music track's BPM beat grid.
 */
export function runAutoBeatSync(clips: VideoClip[], bpm = 104): VideoClip[] {
  if (clips.length === 0) return clips;
  const beatSec = 60 / Math.max(60, Math.min(165, bpm));
  const targetSlotBeats = clips.length >= 12 ? 2 : 4;
  const slotDur = Number((beatSec * targetSlotBeats).toFixed(2));
  const beatTransitions: TransitionType[] = ['zoomPop', 'flashCut', 'crossfade', 'slideLeft'];

  return clips.map((clip, idx) => {
    const rawSpan = Math.max(0.6, clip.trimEnd - clip.trimStart);
    const alignedSpan = Math.max(0.7, Math.min(rawSpan, slotDur * clip.speed));
    return {
      ...clip,
      trimEnd: Number(Math.min(clip.durationSec, clip.trimStart + alignedSpan).toFixed(2)),
      transitionIn: idx === 0 ? 'fadeBlack' : beatTransitions[idx % beatTransitions.length],
      transitionDuration: Math.min(0.32, Number((beatSec * 0.5).toFixed(2))),
      aiNote: `Beat-synced (${Math.round(bpm)} BPM)`
    };
  });
}

/**
 * Multi-Clip Smart Template Builder (1, 2, 5, 10, 20, 50 Clips):
 * Takes any uploaded clip(s) and automatically slices/distributes them into the requested
 * clip slot count with beat-aligned transitions, speed ramps, music, and reel structure.
 */
export async function buildTemplateClipsForCount(
  sourceClips: VideoClip[],
  targetCount: 1 | 2 | 5 | 10 | 20 | 50,
  platform: TargetPlatform,
  style: EditorStyleMode,
  enhancements: AiEnhancementSettings,
  templateSpec: ReelTemplateSpec,
  language: HeadlineLanguage,
  currentFrame: FrameSystemConfig
) {
  if (sourceClips.length === 0) {
    throw new Error('Upload at least 1 clip first to auto-build a template.');
  }

  const profile = getStyleProfile(style);
  const slicedSlots: VideoClip[] = [];
  const totalBaseDur = sourceClips.reduce(
    (s, c) => s + Math.max(0.6, c.trimEnd - c.trimStart),
    0
  );
  const idealSlotDur = Math.max(
    0.55,
    Math.min(6.5, targetCount === 1 ? Math.min(28, totalBaseDur) : (targetCount >= 20 ? 1.15 : 2.2))
  );

  for (let i = 0; i < targetCount; i++) {
    const src = sourceClips[i % sourceClips.length];
    const srcSpan = Math.max(0.6, src.trimEnd - src.trimStart);
    const cycles = Math.max(1, Math.ceil(targetCount / sourceClips.length));
    const subIdx = Math.floor(i / sourceClips.length) % cycles;
    const stepLen = Math.max(0.55, Math.min(idealSlotDur, srcSpan / cycles));
    const tStart = Math.min(
      Math.max(0, src.durationSec - 0.6),
      src.trimStart + (subIdx * stepLen) % Math.max(0.5, srcSpan - 0.5)
    );
    const tEnd = Math.min(src.durationSec, tStart + Math.max(0.55, idealSlotDur));

    const rampChoices = ['none', 'hero_ramp', 'flash_burst', 'fast_cut'] as const;
    slicedSlots.push({
      ...src,
      id: crypto.randomUUID(),
      name: `${src.name} · #${i + 1}`,
      trimStart: Number(tStart.toFixed(2)),
      trimEnd: Number(tEnd.toFixed(2)),
      filter: profile.filter,
      speed: targetCount >= 20 ? 1.15 : profile.speed,
      speedRamp: targetCount >= 5 && i % 3 === 1 ? rampChoices[i % rampChoices.length] : 'none',
      transitionIn: i === 0 ? 'fadeBlack' : profile.transition,
      transitionDuration: targetCount >= 20 ? 0.22 : 0.35,
      aiNote: `${targetCount}-Clip Template Slot #${i + 1}`
    });
  }

  // Align to beat + generate captions, headlines & music via master auto-edit
  const presetMusic = getPresetForStyle(style);
  const beatAligned = runAutoBeatSync(slicedSlots, presetMusic.bpm);

  const res = await runMasterAutoEdit(
    sourceClips,
    platform,
    style,
    { ...enhancements, beatSync: true },
    templateSpec,
    language,
    currentFrame,
    undefined,
    true
  );

  const patchedVersions = res.versions.map((ver, idx) =>
    idx === 0
      ? {
          ...ver,
          name: `${targetCount}-Clip ${templateSpec.label}`,
          clips: beatAligned
        }
      : ver
  );

  return {
    ...res,
    versions: patchedVersions,
    beatAlignedClips: beatAligned,
    musicPreset: presetMusic
  };
}

