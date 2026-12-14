import {
  BackgroundConfig,
  CaptionStyleConfig,
  EditorStyleMode,
  FrameSystemConfig,
  HeadlineLanguage,
  ReelTemplateId,
  TargetPlatform
} from '../types/editor';
import { callGeminiJsonAny } from './aiDirector';

export interface AssistantActionResult {
  reply: string;
  actionsTaken: string[];
  setTemplate?: ReelTemplateId;
  setStyle?: EditorStyleMode;
  setPlatform?: TargetPlatform;
  setLanguage?: HeadlineLanguage;
  framePatch?: {
    bannerBgColor?: string;
    topFontDelta?: number;
    bottomFontDelta?: number;
    topHeightDelta?: number;
    bottomHeightDelta?: number;
    stretchBanners?: boolean;
    topText?: string;
    bottomText?: string;
  };
  backgroundPatch?: Partial<BackgroundConfig>;
  captionStylePatch?: Partial<CaptionStyleConfig>;
  musicPatch?: {
    volumeDelta?: number;
    playbackRate?: number;
    ensureTrackStyle?: EditorStyleMode;
  };
  topicToPlace?: string;
  triggerAutoEdit?: boolean;
  triggerCaptions?: boolean;
  enhanceAllCinematic?: boolean;
}

const COLOR_MAP: Record<string, { bg: string; border: string; accent: string; textHex: string; label: string }> = {
  red: { bg: '#b91c1c', border: '#ef4444', accent: '#facc15', textHex: '#ef4444', label: 'Red' },
  lal: { bg: '#b91c1c', border: '#ef4444', accent: '#facc15', textHex: '#ef4444', label: 'Red' },
  crimson: { bg: '#991b1b', border: '#ef4444', accent: '#ffffff', textHex: '#ff4d6a', label: 'Crimson' },
  green: { bg: '#0c3b2e', border: '#18d69b', accent: '#d4af37', textHex: '#18d69b', label: 'Emerald Green' },
  emerald: { bg: '#0c3b2e', border: '#18d69b', accent: '#d4af37', textHex: '#18d69b', label: 'Emerald Green' },
  hara: { bg: '#0c3b2e', border: '#18d69b', accent: '#d4af37', textHex: '#18d69b', label: 'Green' },
  blue: { bg: '#1e3a8a', border: '#38bdf8', accent: '#38bdf8', textHex: '#38bdf8', label: 'Royal Blue' },
  neela: { bg: '#1e3a8a', border: '#38bdf8', accent: '#38bdf8', textHex: '#38bdf8', label: 'Blue' },
  yellow: { bg: '#713f12', border: '#facc15', accent: '#facc15', textHex: '#facc15', label: 'Yellow' },
  peela: { bg: '#713f12', border: '#facc15', accent: '#facc15', textHex: '#facc15', label: 'Yellow' },
  gold: { bg: '#422006', border: '#d4af37', accent: '#facc15', textHex: '#fde68a', label: 'Royal Gold' },
  golden: { bg: '#422006', border: '#d4af37', accent: '#facc15', textHex: '#fde68a', label: 'Gold' },
  white: { bg: '#1e293b', border: '#ffffff', accent: '#ffffff', textHex: '#ffffff', label: 'White' },
  safed: { bg: '#1e293b', border: '#ffffff', accent: '#ffffff', textHex: '#ffffff', label: 'White' },
  black: { bg: '#090b10', border: '#334155', accent: '#ff5e3a', textHex: '#ffffff', label: 'Dark Black' },
  kala: { bg: '#090b10', border: '#334155', accent: '#ff5e3a', textHex: '#ffffff', label: 'Black' },
  purple: { bg: '#3b0764', border: '#a855f7', accent: '#e879f9', textHex: '#e879f9', label: 'Purple' }
};

function runDeterministicAssistant(command: string): AssistantActionResult {
  const raw = command.trim();
  const c = raw.toLowerCase();
  const actionsTaken: string[] = [];
  const res: AssistantActionResult = {
    reply: '',
    actionsTaken
  };

  const hasAutoIntent = /banao|bana do|bana\s*do|kar do|kardo|create|make|auto|edit|reel|video/.test(c);

  // 1. Template & Style matching (Roman Urdu + English + Urdu across all 13 Mega Templates)
  if (/islamic|bayan|quran|naat|deen|nasheed|اسلا|بیان/.test(c)) {
    res.setTemplate = 'islamic_lecture';
    res.setStyle = 'islamic';
    actionsTaken.push('Islamic Lecture template & style');
    if (hasAutoIntent && !/style laga/.test(c)) res.triggerAutoEdit = true;
  } else if (/politic|siyasat|سیاس/.test(c)) {
    res.setTemplate = 'political_news';
    res.setStyle = 'business';
    actionsTaken.push('Political News frame & style');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/breaking|khabar|news|بریکنگ|خبر/.test(c)) {
    res.setTemplate = 'breaking_news';
    res.setStyle = 'business';
    actionsTaken.push('Breaking News frame & broadcast style');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/cricket|babar|psl|ipl|wicket/.test(c)) {
    res.setTemplate = 'cricket';
    res.setStyle = 'business';
    actionsTaken.push('Cricket scoreboard & style');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/football|soccer|fifa|ucl|goal/.test(c)) {
    res.setTemplate = 'football';
    res.setStyle = 'gaming';
    actionsTaken.push('Football matchday template');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/sports|match|stadium|gym/.test(c)) {
    res.setTemplate = 'sports';
    res.setStyle = 'gaming';
    actionsTaken.push('Sports Arena template');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/motiv|inspire|hustle|mindset|success/.test(c)) {
    res.setTemplate = 'motivational';
    res.setStyle = 'cinematic';
    actionsTaken.push('Motivational mindset template');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/business|startup|finance|marketing|money/.test(c)) {
    res.setTemplate = 'business';
    res.setStyle = 'business';
    actionsTaken.push('Executive Business template');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/funny|comedy|meme|mazah|ہنسی/.test(c)) {
    res.setTemplate = 'instagram_reels';
    res.setStyle = 'funny';
    actionsTaken.push('Funny / Viral style');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/gaming|game|pubg|free fire|ff|viral/.test(c)) {
    res.setTemplate = 'tiktok_reels';
    res.setStyle = 'gaming';
    actionsTaken.push('TikTok Viral High-Energy style');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/podcast|interview|vlog/.test(c)) {
    res.setTemplate = 'podcast';
    res.setStyle = 'vlog';
    actionsTaken.push('Podcast / Vlog template');
    if (hasAutoIntent) res.triggerAutoEdit = true;
  } else if (/cinema|cinematic|film|movie|color\s*grad|brightness|contrast|brighter|roshni/.test(c)) {
    if (/cinema|cinematic|film|movie/.test(c)) {
      res.setStyle = 'cinematic';
    }
    res.enhanceAllCinematic = true;
    actionsTaken.push('Enhanced cinematic color grading, brightness & contrast on all clips');
    if (hasAutoIntent && !/color/.test(c)) res.triggerAutoEdit = true;
  }

  // 2. Platform target
  if (/youtube short|shorts/.test(c)) {
    res.setPlatform = 'shorts';
    actionsTaken.push('9:16 YouTube Shorts format');
  } else if (/youtube\b/.test(c)) {
    res.setPlatform = 'youtube';
    actionsTaken.push('16:9 YouTube widescreen format');
  } else if (/tiktok/.test(c)) {
    res.setPlatform = 'tiktok';
    if (!res.setTemplate) res.setTemplate = 'tiktok_reels';
    actionsTaken.push('9:16 TikTok format');
  } else if (/facebook|fb/.test(c)) {
    res.setPlatform = 'facebook';
    if (!res.setTemplate) res.setTemplate = 'facebook_reels';
    actionsTaken.push('9:16 Facebook Reels format');
  } else if (/instagram|ig/.test(c)) {
    res.setPlatform = 'reels';
    if (!res.setTemplate) res.setTemplate = 'instagram_reels';
    actionsTaken.push('9:16 Instagram Reels format');
  }

  // 3. Caption styling / color commands ("caption yellow kar do") vs Frame/Banner Color ("red banner bara karo")
  const hasCaptionWord = /caption|subtitle|subtitles|likh/.test(c);
  const hasBannerOrFrameWord = /banner|frame|jacket|border|patti/.test(c);

  for (const [word, spec] of Object.entries(COLOR_MAP)) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(c)) {
      if (hasCaptionWord && !hasBannerOrFrameWord) {
        res.captionStylePatch = { ...(res.captionStylePatch || {}), color: spec.textHex };
        actionsTaken.push(`Set caption color to ${spec.label}`);
      } else {
        res.framePatch = { ...(res.framePatch || {}), bannerBgColor: spec.bg };
        res.backgroundPatch = {
          ...(res.backgroundPatch || {}),
          videoBorderColor: spec.border,
          gradientStart: spec.bg
        };
        actionsTaken.push(`${spec.label} banner & frame color`);
      }
      break;
    }
  }

  // 4. Banner resize / stretch ("Bottom banner bara karo", "red banner bara karo", "Top banner chhota karo")
  const isBottom = /bottom|neeche|nichla|lower/.test(c);
  const isTop = /top|upar|uppar|upper/.test(c);
  const genericBanner = hasBannerOrFrameWord && !isBottom && !isTop;
  const makeBigger = /bara|bada|bigger|large|increase|tall|lamba/.test(c);
  const makeSmaller = /chota|chhota|small|smaller|decrease|kam/.test(c);
  const stretch = /stretch|full|wide|phaila/.test(c);

  if (isBottom || isTop || genericBanner || stretch) {
    res.framePatch = res.framePatch || {};
    if (stretch) {
      res.framePatch.stretchBanners = true;
      actionsTaken.push('Stretched banners edge-to-edge');
    }
    if ((isBottom || genericBanner) && makeBigger) {
      res.framePatch.bottomFontDelta = 6;
      res.framePatch.bottomHeightDelta = 0.25;
      actionsTaken.push('Made bottom banner larger');
    } else if ((isBottom || genericBanner) && makeSmaller) {
      res.framePatch.bottomFontDelta = -4;
      res.framePatch.bottomHeightDelta = -0.2;
      actionsTaken.push('Made bottom banner smaller');
    }
    if ((isTop || genericBanner) && makeBigger) {
      res.framePatch.topFontDelta = 6;
      res.framePatch.topHeightDelta = 0.25;
      actionsTaken.push('Made top banner larger');
    } else if ((isTop || genericBanner) && makeSmaller) {
      res.framePatch.topFontDelta = -4;
      res.framePatch.topHeightDelta = -0.2;
      actionsTaken.push('Made top banner smaller');
    }
  }

  // 5. Music volume & tempo ("music slow kar do", "music kam kar do", "music tez kar do")
  if (/music|gana|nasheed|bg audio|background/.test(c)) {
    if (/slow|ahista|halka|dheema/.test(c)) {
      res.musicPatch = { volumeDelta: -0.14, playbackRate: 0.82 };
      actionsTaken.push('Slowed & softened background music');
    } else if (/kam|low|down|quiet|soft/.test(c)) {
      res.musicPatch = { volumeDelta: -0.16 };
      actionsTaken.push('Lowered background music volume');
    } else if (/fast|tez|loud|high|up/.test(c)) {
      res.musicPatch = { volumeDelta: 0.14, playbackRate: 1.15 };
      actionsTaken.push('Boosted background music tempo & volume');
    }
  }

  // 6. Video area move / resize ("Video chhota karo", "Video upar karo")
  if (/video/.test(c) && !/viral video/.test(c)) {
    if (/chota|chhota|small/.test(c)) {
      res.backgroundPatch = { ...(res.backgroundPatch || {}), videoScale: 0.8 };
      actionsTaken.push('Resized video area to 80%');
    } else if (/bara|bada|full|large/.test(c)) {
      res.backgroundPatch = { ...(res.backgroundPatch || {}), videoScale: 0.98 };
      actionsTaken.push('Expanded video area to 98%');
    }
    if (/upar|uppar|up\b/.test(c)) {
      res.backgroundPatch = { ...(res.backgroundPatch || {}), videoOffsetY: -0.08 };
      actionsTaken.push('Moved video area up');
    } else if (/neeche|down\b/.test(c)) {
      res.backgroundPatch = { ...(res.backgroundPatch || {}), videoOffsetY: 0.08 };
      actionsTaken.push('Moved video area down');
    }
  }

  // 7. Auto captions & language
  if (hasCaptionWord) {
    const colorOnlyChange =
      Boolean(res.captionStylePatch?.color) && !/auto|bana|create|generate|likh|urdu|english|punjabi|hindi|arabic/.test(c);
    if (!colorOnlyChange) {
      res.triggerCaptions = true;
    }
    if (/urdu|اردو/.test(c)) {
      res.setLanguage = 'urdu';
      res.captionStylePatch = {
        fontFamily: 'urdu',
        preset: 'islamic_gold',
        color: '#fde68a',
        ...(res.captionStylePatch || {})
      };
      actionsTaken.push('Auto Urdu captions');
    } else if (/punjabi|پنجابی|ਪੰਜਾਬੀ/.test(c)) {
      res.setLanguage = 'punjabi';
      res.captionStylePatch = {
        fontFamily: 'urdu',
        preset: 'tiktok_pop',
        color: '#ffffff',
        ...(res.captionStylePatch || {})
      };
      actionsTaken.push('Auto Punjabi captions');
    } else if (/hindi|ہندی|हिन्दी/.test(c)) {
      res.setLanguage = 'hindi';
      res.captionStylePatch = {
        fontFamily: 'english_bold',
        preset: 'capcut_box',
        color: '#ffffff',
        ...(res.captionStylePatch || {})
      };
      actionsTaken.push('Auto Hindi captions');
    } else if (/arabic|arabi|عربی/.test(c)) {
      res.setLanguage = 'arabic';
      res.captionStylePatch = {
        fontFamily: 'arabic',
        preset: 'islamic_gold',
        ...(res.captionStylePatch || {})
      };
      actionsTaken.push('Auto Arabic captions');
    } else if (/english/.test(c)) {
      res.setLanguage = 'english';
      res.captionStylePatch = {
        fontFamily: 'english_bold',
        preset: 'tiktok_pop',
        ...(res.captionStylePatch || {})
      };
      actionsTaken.push('Auto English captions');
    } else if (res.triggerCaptions) {
      actionsTaken.push('Generated synced captions');
    }
  }

  // 8. Topic visuals ("Pakistan / India / Cricket / Tech / Sports visuals lagao")
  const topicKeywords = ['pakistan', 'india', 'cricket', 'politics', 'islamic', 'technology', 'sports'];
  const matchedTopic = topicKeywords.find((k) => c.includes(k));
  if (matchedTopic && /visual|photo|image|b-roll|broll|clip|lagao|add|find/.test(c)) {
    res.topicToPlace = matchedTopic;
    actionsTaken.push(`Added ${matchedTopic} visuals to timeline`);
  }

  // 9. General Auto-Edit trigger
  if ((/auto edit|generate reel|reel banao|reel bana do|complete reel|sab kuch/.test(c)) && !res.triggerAutoEdit) {
    res.triggerAutoEdit = true;
    actionsTaken.push('Running Super AI 1-Click Creator');
  }

  if (actionsTaken.length > 0) {
    res.reply = `Done! Applied: ${actionsTaken.join(', ')}.`;
  } else {
    res.reply =
      'Try typing or speaking: "Islamic reel bana do", "Funny reel bana do", "Breaking news reel bana do", "caption yellow kar do", or "music slow kar do".';
  }
  return res;
}

export async function interpretAssistantCommand(
  command: string,
  context: {
    hasClips: boolean;
    platform: TargetPlatform;
    styleMode: EditorStyleMode;
  }
): Promise<AssistantActionResult> {
  const deterministic = runDeterministicAssistant(command);

  try {
    const aiPlan = await callGeminiJsonAny<{
      reply: string;
      setTemplate?: ReelTemplateId;
      setStyle?: EditorStyleMode;
      setPlatform?: TargetPlatform;
      setLanguage?: HeadlineLanguage;
      bannerBgColor?: string;
      topText?: string;
      bottomText?: string;
      stretchBanners?: boolean;
      topicToPlace?: string;
      triggerAutoEdit?: boolean;
      triggerCaptions?: boolean;
    }>([
      {
        text:
          `You are ClipCraft AI Ultimate's friendly assistant for video creators (supports English, Roman Urdu, Urdu, Arabic). ` +
          `Current state: hasClips=${context.hasClips}, platform=${context.platform}, style=${context.styleMode}. ` +
          `User said: "${command}". ` +
          `Return strict JSON with only applicable fields: ` +
          `{"reply": string, "setTemplate"?: "islamic_lecture"|"breaking_news"|"political_news"|"podcast"|"motivational"|"sports"|"cricket"|"football"|"business"|"youtube_shorts"|"facebook_reels"|"instagram_reels"|"tiktok_reels", ` +
          `"setStyle"?: "islamic"|"business"|"cinematic"|"vlog"|"funny"|"gaming", ` +
          `"setPlatform"?: "reels"|"tiktok"|"shorts"|"facebook"|"youtube", ` +
          `"setLanguage"?: "bilingual"|"urdu"|"english"|"punjabi"|"arabic"|"hindi", ` +
          `"bannerBgColor"?: hexString, "topText"?: string, "bottomText"?: string, "stretchBanners"?: boolean, ` +
          `"topicToPlace"?: string, "triggerAutoEdit"?: boolean, "triggerCaptions"?: boolean}.`
      }
    ]);

    const mergedActions = [...deterministic.actionsTaken];
    if (aiPlan.setTemplate && !deterministic.setTemplate) mergedActions.push(`Template: ${aiPlan.setTemplate}`);
    if (aiPlan.topText) mergedActions.push('Updated top headline');
    if (aiPlan.bottomText) mergedActions.push('Updated bottom headline');
    if (aiPlan.topicToPlace && !deterministic.topicToPlace) mergedActions.push(`Placed ${aiPlan.topicToPlace} visuals`);

    return {
      reply: deterministic.actionsTaken.length > 0 ? deterministic.reply : aiPlan.reply || deterministic.reply,
      actionsTaken: mergedActions.length > 0 ? mergedActions : ['AI Assistant applied updates'],
      setTemplate: deterministic.setTemplate || aiPlan.setTemplate,
      setStyle: deterministic.setStyle || aiPlan.setStyle,
      setPlatform: deterministic.setPlatform || aiPlan.setPlatform,
      setLanguage: deterministic.setLanguage || aiPlan.setLanguage,
      framePatch: {
        ...(deterministic.framePatch || {}),
        bannerBgColor: deterministic.framePatch?.bannerBgColor || aiPlan.bannerBgColor,
        stretchBanners: deterministic.framePatch?.stretchBanners ?? aiPlan.stretchBanners,
        topText: aiPlan.topText,
        bottomText: aiPlan.bottomText
      },
      backgroundPatch: deterministic.backgroundPatch,
      captionStylePatch: deterministic.captionStylePatch,
      musicPatch: deterministic.musicPatch,
      topicToPlace: deterministic.topicToPlace || aiPlan.topicToPlace,
      triggerAutoEdit: deterministic.triggerAutoEdit || aiPlan.triggerAutoEdit,
      triggerCaptions: deterministic.triggerCaptions || aiPlan.triggerCaptions,
      enhanceAllCinematic: deterministic.enhanceAllCinematic
    };
  } catch {
    return deterministic;
  }
}
