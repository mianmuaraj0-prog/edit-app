import {
  AiAutoEditSummary,
  AiEnhancementSettings,
  CaptionSegment,
  ColorFilter,
  CopyrightCheckReport,
  EditorStyleMode,
  EnergyPoint,
  FontFamilyKey,
  HeadlineBannerConfig,
  HeadlineLanguage,
  HighlightSegment,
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

function getLocalTemplateHeadlines(
  template: ReelTemplateSpec,
  language: HeadlineLanguage,
  clipName: string
): {
  topTag: string;
  topText: string;
  bottomTag: string;
  bottomText: string;
  urduHeadline: string;
  title: string;
  clickbaitTitles: string[];
  hook: string;
  topFont: FontFamilyKey;
  bottomFont: FontFamilyKey;
} {
  const cleanTopic = clipName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 30);

  if (template.id === 'islamic_lecture') {
    const urduTop = 'دل کو بدل دینے والا اہم اسلامی بیان';
    const arabicTop = 'تَذْكِرَةٌ قَلْبِيَّةٌ • اَللّٰهُ أَكْبَر';
    const engTop = `POWERFUL ISLAMIC REMINDER • ${cleanTopic.toUpperCase()}`;
    return {
      topTag: language === 'english' ? 'ISLAMIC LECTURE' : 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
      topText:
        language === 'urdu'
          ? urduTop
          : language === 'arabic'
          ? arabicTop
          : language === 'english'
          ? engTop
          : `${urduTop} • Watch Till End`,
      bottomTag: language === 'urdu' ? 'اہم پیغام' : 'SADAQAH JARIYAH',
      bottomText:
        language === 'english'
          ? 'Share this lecture — May Allah reward you'
          : 'حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ • صدقہ جاریہ کے لیے شیئر کریں',
      urduHeadline: urduTop,
      title: `Heart-Touching Islamic Bayan | ${cleanTopic}`,
      clickbaitTitles: [
        'یہ بیان آپ کی زندگی بدل سکتا ہے • Watch Till End',
        'Why Every Muslim Needs To Hear This Today 🌙',
        'دل کو چھو لینے والی نصیحت • Powerful Islamic Reminder'
      ],
      hook: language === 'urdu' ? 'یہ بات ضرور سنیں' : 'Listen To This Reminder',
      topFont: language === 'arabic' ? 'arabic' : language === 'english' ? 'english_bold' : 'urdu',
      bottomFont: language === 'english' ? 'english_clean' : 'urdu'
    };
  }

  if (template.id === 'breaking_news' || template.id === 'political_news') {
    const isPol = template.id === 'political_news';
    const urduTop = isPol
      ? 'سیاسی منظرنامے میں بڑا موڑ — اہم بیان آگیا'
      : 'بریکنگ نیوز • انتہائی اہم خبر سامنے آگئی';
    const engTop = isPol
      ? `POLITICAL UPDATE: ${cleanTopic.toUpperCase()}`
      : `BREAKING NEWS: ${cleanTopic.toUpperCase()}`;
    return {
      topTag: isPol ? 'POLITICAL DESK' : 'BREAKING NEWS',
      topText:
        language === 'urdu'
          ? urduTop
          : language === 'arabic'
          ? 'عَاجِل • تَطَوُّرَاتٌ هَامَّةٌ الْآن'
          : language === 'english'
          ? engTop
          : `${urduTop} • LIVE`,
      bottomTag: isPol ? 'HEADLINES' : 'LIVE TICKER',
      bottomText:
        language === 'english'
          ? `Full breakdown on ${cleanTopic} — Subscribe for verified updates`
          : 'مکمل تفصیلات اور اہم تجزیہ دیکھیں • تازہ ترین اپڈیٹس کے لیے فالو کریں',
      urduHeadline: urduTop,
      title: `${isPol ? 'Political Analysis' : 'Breaking Update'}: ${cleanTopic}`,
      clickbaitTitles: [
        'بریکنگ نیوز: اچانک بڑا فیصلہ سامنے آگیا!',
        'What Just Happened? Full Speech Breakdown 🚨',
        'اہم خبر • مکمل سچائی جانیں'
      ],
      hook: isPol ? 'BIG POLITICAL SHIFT' : 'BREAKING UPDATE',
      topFont: language === 'english' ? 'news_condensed' : language === 'arabic' ? 'arabic' : 'urdu',
      bottomFont: language === 'english' ? 'english_clean' : 'urdu'
    };
  }

  // Podcast, Motivational, Shorts, Reels
  const urduGeneric = 'اہم ترین بات جو ہر کسی کو سننی چاہیے';
  return {
    topTag: template.topBanner.tag || template.label.toUpperCase(),
    topText:
      language === 'urdu'
        ? urduGeneric
        : language === 'arabic'
        ? 'لَحْظَةٌ مُلْهِمَةٌ • شَاهِدْ حَتَّى النِّهَايَة'
        : template.topBanner.text || cleanTopic.toUpperCase(),
    bottomTag: template.bottomBanner.tag || 'HIGHLIGHT',
    bottomText:
      language === 'urdu' || language === 'bilingual'
        ? 'ویڈیو کو لائک اور شیئر ضرور کریں • Watch Till End'
        : template.bottomBanner.text || 'Watch until the final 5 seconds',
    urduHeadline: urduGeneric,
    title: `${template.label} Highlight | ${cleanTopic}`,
    clickbaitTitles: [
      `Nobody Expected This Moment (${template.label})`,
      'یہ 30 سیکنڈ ضرور سنیں • Viral Clip',
      `${cleanTopic} — The Real Truth`
    ],
    hook: template.topBanner.text.slice(0, 32) || 'WAIT FOR THIS',
    topFont: language === 'urdu' ? 'urdu' : language === 'arabic' ? 'arabic' : template.topBanner.fontFamily,
    bottomFont: language === 'urdu' ? 'urdu' : template.bottomBanner.fontFamily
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

/**
 * Full 1-click AI Islamic & News Reel Generator:
 * 1) Cuts silent pauses & dead air via Web Audio energy
 * 2) Detects speaker position & applies color/contrast correction
 * 3) Builds Top & Bottom Headline Banners (Urdu / Arabic / English) matching the chosen template
 * 4) Detects scenes, builds 3 Reel versions, syncs captions, adds SFX + music/nasheed,
 *    generates clickbait title suggestions, hashtags & thumbnail-style JPG
 */
export async function runMasterAutoEdit(
  sourceClips: VideoClip[],
  platform: TargetPlatform,
  style: EditorStyleMode,
  enhancements: AiEnhancementSettings,
  template: ReelTemplateSpec,
  language: HeadlineLanguage
): Promise<{
  versions: ReelVersion[];
  summary: AiAutoEditSummary;
  energyCurve: EnergyPoint[];
  highlights: HighlightSegment[];
  topBanner: HeadlineBannerConfig;
  bottomBanner: HeadlineBannerConfig;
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

  // Step 3: Headlines (Top & Bottom Banners), Urdu text, Clickbait Titles
  const localMeta = getLocalTemplateHeadlines(
    template,
    language,
    sourceClips[0]?.name || 'Speaker Clip'
  );

  let topText = localMeta.topText;
  let bottomText = localMeta.bottomText;
  let urduHeadline = localMeta.urduHeadline;
  let title = localMeta.title;
  let clickbaitTitles = localMeta.clickbaitTitles;
  let hook = localMeta.hook;
  let description = `Auto-generated ${template.label} reel (${spec.ratioLabel}) with silence removal, speaker tracking, color correction, voice cleanup & synced captions.`;
  let hashtags = buildDefaultHashtags(style, template, platform);
  let geminiUsed = false;

  if (apiKey && sourceClips.length > 0) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text:
            `You are an expert Islamic & News social reel editor. Inspect these keyframes for a "${template.label}" reel in "${language}" language (${spec.label} ${spec.ratioLabel}). ` +
            `Generate a punchy top headline banner, bottom headline banner, authentic Urdu headline (in Arabic/Urdu script), 3 viral clickbait title suggestions, hook, description, and hashtags. ` +
            `Return strict JSON: {"topHeadline": string, "bottomHeadline": string, "urduHeadline": string, "title": string, "clickbaitTitles": string[], "hook": string, "description": string, "hashtags": string[]}.`
        }
      ];
      const frames = await extractClipKeyframesBase64(sourceClips[0], 2);
      frames.forEach((b64) => parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } }));
      const aiMeta = await callGeminiJson<{
        topHeadline: string;
        bottomHeadline: string;
        urduHeadline: string;
        title: string;
        clickbaitTitles: string[];
        hook: string;
        description: string;
        hashtags: string[];
      }>(apiKey, parts);

      if (aiMeta.topHeadline) topText = aiMeta.topHeadline;
      if (aiMeta.bottomHeadline) bottomText = aiMeta.bottomHeadline;
      if (aiMeta.urduHeadline) urduHeadline = aiMeta.urduHeadline;
      if (aiMeta.title) title = aiMeta.title;
      if (aiMeta.clickbaitTitles?.length) clickbaitTitles = aiMeta.clickbaitTitles.slice(0, 4);
      if (aiMeta.hook) hook = aiMeta.hook;
      if (aiMeta.description) description = aiMeta.description;
      if (aiMeta.hashtags?.length) {
        hashtags = aiMeta.hashtags.map((h) => (h.startsWith('#') ? h : `#${h}`));
      }
      geminiUsed = true;
    } catch {
      // Keep rich local Urdu/Arabic/English headlines
    }
  }

  const aiTopBanner: HeadlineBannerConfig = {
    ...template.topBanner,
    tag: localMeta.topTag,
    text: topText,
    fontFamily: localMeta.topFont
  };

  const aiBottomBanner: HeadlineBannerConfig = {
    ...template.bottomBanner,
    tag: localMeta.bottomTag,
    text: bottomText,
    fontFamily: localMeta.bottomFont
  };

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
    startOffsetSec: 0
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
        y: aiTopBanner.enabled ? 0.28 : 0.18,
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

    const { captions } = await runAiCaptions(vClips, dur, style, language);

    return {
      id,
      name,
      subtitle,
      clips: vClips,
      overlays,
      stickers,
      captions,
      sfxEvents,
      music: musicTrack,
      enhancements: vEnh,
      topBanner: aiTopBanner,
      bottomBanner: aiBottomBanner,
      estimatedDurationSec: dur
    };
  };

  const version1 = await assembleVersion(
    'v1-viral',
    'Reel v1 · Viral Hook',
    `${template.label} + silence cut + banners`,
    v1Clips,
    enhancements
  );
  const version2 = await assembleVersion(
    'v2-peaks',
    'Reel v2 · Peak Highlights',
    'Ultra-short top speech highlight',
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

  // Highlight scan + Scene Detection + Template-styled Thumbnail generation
  const highlightRes = await runHighlightDetection(v1Clips);
  const scenesDetected = detectScenesFromEnergy(v1Clips, highlightRes.timelinePoints);
  const thumbnailDataUrl = await generateAutoThumbnail(
    v1Clips[0] || sourceClips[0],
    title,
    template.accent,
    `${template.label} · ${spec.ratioLabel}`,
    urduHeadline,
    aiTopBanner
  );

  return {
    versions: [version1, version2, version3],
    summary: {
      title,
      clickbaitTitles,
      urduHeadline,
      description,
      hook,
      hashtags,
      pacingSummary: `Removed ${totalSilencesRemovedCount} silent pause(s) (${totalSilencesRemovedSec}s), centered speaker inside ${template.label} frame, applied ${styleMeta.label} color/voice enhancement, and added ${preset.name}.`,
      silencesRemovedCount: totalSilencesRemovedCount,
      silencesRemovedSec: totalSilencesRemovedSec,
      scenesDetected,
      thumbnailDataUrl,
      analyzedWithGemini: geminiUsed
    },
    energyCurve: highlightRes.timelinePoints,
    highlights: highlightRes.highlights,
    topBanner: aiTopBanner,
    bottomBanner: aiBottomBanner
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
  language: HeadlineLanguage = 'bilingual'
): Promise<{ captions: CaptionSegment[]; usedGemini: boolean }> {
  const apiKey = getStoredGeminiKey();

  if (apiKey && clips.length > 0) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text:
            `Generate 4 to 8 crisp speech-synced captions across 0s to ${totalDurationSec.toFixed(1)}s ` +
            `for a "${style}" video in "${language}" language (use Urdu/Arabic script where appropriate). ` +
            `Return JSON: {"captions": [{"startSec": number, "endSec": number, "text": string}]}.`
        }
      ];
      for (const clip of clips.slice(0, 3)) {
        parts.push({
          text: `Clip: ${clip.name} (${getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed).toFixed(1)}s)`
        });
        const frames = await extractClipKeyframesBase64(clip, 2);
        frames.forEach((b64) => parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } }));
      }
      const res = await callGeminiJson<{
        captions: Array<{ startSec: number; endSec: number; text: string }>;
      }>(apiKey, parts);
      if (res.captions?.length) {
        return {
          captions: res.captions.map((c) => ({
            id: crypto.randomUUID(),
            startSec: Math.max(0, c.startSec),
            endSec: Math.min(totalDurationSec, Math.max(c.startSec + 0.6, c.endSec)),
            text: c.text
          })),
          usedGemini: true
        };
      }
    } catch {
      // Fall back to speech-window synced captions
    }
  }

  const captions: CaptionSegment[] = [];
  let cursor = 0;
  clips.forEach((clip, idx) => {
    const dur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
    const segLen = Math.min(2.5, Math.max(0.9, dur / 2));
    const cleanName = clip.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 26);

    let line = `Part ${idx + 1}: ${cleanName}`;
    if (idx === 0) {
      if (style === 'islamic') {
        line =
          language === 'english'
            ? 'In the name of Allah — Listen closely'
            : language === 'arabic'
            ? 'بِسْمِ اللّٰهِ — تَأَمَّلْ هٰذِهِ التَّذْكِرَة'
            : 'بِسْمِ اللّٰهِ — یہ اہم بات غور سے سنیں';
      } else if (style === 'business') {
        line =
          language === 'urdu' || language === 'bilingual'
            ? 'اہم خبر: مکمل تفصیلات یہاں سنیں'
            : `Breaking Update: ${cleanName}`;
      } else {
        line = language === 'urdu' ? 'اس ویڈیو کو آخر تک ضرور دیکھیں' : `Highlight: ${cleanName}`;
      }
    }

    captions.push({
      id: crypto.randomUUID(),
      startSec: Number(cursor.toFixed(2)),
      endSec: Number(Math.min(cursor + segLen, cursor + dur).toFixed(2)),
      text: line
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

  if (apiKey && clips.length > 0) {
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

      const res = await callGeminiJson<{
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
      }>(apiKey, parts);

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
      // Fall through to local audio/metadata copyright scanner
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
        : 'Ready for Instagram Reels & TikTok.',
    youtubeReadiness:
      overallLevel === 'safe'
        ? 'Ready for YouTube & Shorts monetization checks.'
        : 'Verify background audio before YouTube monetization.',
    findings,
    analyzedWithGemini: false,
    scannedAt: Date.now()
  };
}
