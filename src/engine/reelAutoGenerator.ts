import { CaptionSegment, VideoClip } from '../types/editor';
import { CaptionLanguage, JACKET_PRESETS, JacketStyleId } from '../types/jackets';
import { getEffectiveClipDuration } from '../utils/formatters';
import { detectActiveAudioSegments } from './audioEngine';
import { extractClipKeyframesBase64 } from './videoInspect';

async function callGeminiJsonAny<T>(
  parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>
): Promise<T> {
  const envKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GEMINI_API_KEY?.trim();
  const sessionKey =
    typeof window !== 'undefined' ? window.sessionStorage.getItem('clipcraft_gemini_key')?.trim() || '' : '';
  const apiKey = envKey || sessionKey;

  if (apiKey) {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.45 }
        })
      }
    );
    if (!resp.ok) throw new Error(`Gemini error (${resp.status})`);
    const data = await resp.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) throw new Error('Empty Gemini JSON');
    return JSON.parse(raw) as T;
  }

  const proxyResp = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ parts, temperature: 0.45 })
  });
  if (!proxyResp.ok) throw new Error('Gemini proxy unavailable');
  const proxyData = (await proxyResp.json()) as { ok?: boolean; result?: T };
  if (!proxyData?.ok || !proxyData.result) throw new Error('Empty proxy response');
  return proxyData.result;
}

export interface ReelAiResult {
  detectedTopic: string;
  topHeadline: string;
  bottomHeadline: string;
  captions: CaptionSegment[];
  suggestedJacketId: JacketStyleId;
  usedGemini: boolean;
}

type TopicBucket = 'islamic' | 'news' | 'cricket' | 'podcast' | 'motivation' | 'funny' | 'general';

function inferTopicFromName(fileName: string, jacketId: JacketStyleId): {
  bucket: TopicBucket;
  label: string;
  suggestedJacketId: JacketStyleId;
} {
  const lower = fileName.toLowerCase();
  if (/islam|bayan|quran|naat|ramadan|dua|namaz|jumma|allah|hadees|hadith|molana|tariq|madina|makkah/.test(lower)) {
    return { bucket: 'islamic', label: 'Islamic Reminder & Bayan', suggestedJacketId: 'green_islamic' };
  }
  if (/news|breaking|live|geo|ary|samaa|anchor|report|press|politic|pm|govt|update/.test(lower)) {
    return { bucket: 'news', label: 'Breaking News & Update', suggestedJacketId: 'red_breaking_news' };
  }
  if (/cricket|match|psl|ipl|babar|shaheen|kohli|wicket|six|goal|sport|football/.test(lower)) {
    return { bucket: 'cricket', label: 'Sports & Cricket Highlights', suggestedJacketId: 'blue_news' };
  }
  if (/podcast|interview|talk|mic|studio|episode|clip|host/.test(lower)) {
    return { bucket: 'podcast', label: 'Podcast Conversation', suggestedJacketId: 'black_podcast' };
  }
  if (/motiv|success|mindset|hustle|business|money|advice|lesson|life/.test(lower)) {
    return { bucket: 'motivation', label: 'Mindset & Life Lesson', suggestedJacketId: 'youtube_style' };
  }
  if (/funny|comedy|prank|meme|laugh|viral|reaction|tiktok/.test(lower)) {
    return { bucket: 'funny', label: 'Viral & Entertaining Clip', suggestedJacketId: 'tiktok_style' };
  }

  if (jacketId === 'red_islamic' || jacketId === 'green_islamic' || jacketId === 'golden_islamic') {
    return { bucket: 'islamic', label: 'Islamic Message', suggestedJacketId: jacketId };
  }
  if (jacketId === 'blue_news' || jacketId === 'red_breaking_news') {
    return { bucket: 'news', label: 'News Story', suggestedJacketId: jacketId };
  }
  if (jacketId === 'black_podcast') {
    return { bucket: 'podcast', label: 'Podcast Clip', suggestedJacketId: jacketId };
  }
  return { bucket: 'general', label: 'Creator Reel Video', suggestedJacketId: jacketId };
}

function buildLocalHeadlines(
  bucket: TopicBucket,
  language: CaptionLanguage,
  cleanTitle: string
): { topHeadline: string; bottomHeadline: string } {
  if (language === 'urdu') {
    switch (bucket) {
      case 'islamic':
        return {
          topHeadline: 'دل کو بدل دینے والا بیان • ضرور سنیں',
          bottomHeadline: 'صدقہ جاریہ سمجھ کر آگے شیئر کریں'
        };
      case 'news':
        return {
          topHeadline: 'اہم خبر • بڑا اعلان سامنے آگیا',
          bottomHeadline: 'مکمل تفصیلات اس ویڈیو میں سنیں'
        };
      case 'cricket':
        return {
          topHeadline: 'شاندار لمحہ • میچ کا بڑا موڑ',
          bottomHeadline: 'مزید اسپورٹس ویڈیوز کے لیے فالو کریں'
        };
      case 'podcast':
        return {
          topHeadline: 'ایسی سچائی جو کوئی نہیں بتاتا',
          bottomHeadline: 'اس اہم گفتگو کو آخر تک سنیں'
        };
      case 'motivation':
        return {
          topHeadline: 'کامیابی کا سب سے بڑا راز',
          bottomHeadline: 'یہ بات ہمیشہ یاد رکھیں'
        };
      case 'funny':
        return {
          topHeadline: 'آخر تک دیکھیں • ہنسی نہیں رکے گی',
          bottomHeadline: 'دوستوں کے ساتھ ابھی شیئر کریں'
        };
      default:
        return {
          topHeadline: cleanTitle ? `${cleanTitle} • اہم ویڈیو` : 'اس ویڈیو کو آخر تک ضرور دیکھیں',
          bottomHeadline: 'پسند آئے تو لائک اور شیئر کریں'
        };
    }
  }

  if (language === 'arabic') {
    switch (bucket) {
      case 'islamic':
        return {
          topHeadline: 'تَذْكِرَةٌ تُغَيِّرُ الْقُلُوبَ • اِسْتَمِعْ الْآن',
          bottomHeadline: 'شَارِكْهُ لِتَكُونَ صَدَقَةً جَارِيَةً'
        };
      case 'news':
        return {
          topHeadline: 'خَبَرٌ عَاجِلٌ • تَفَاصِيلُ هَامَّةٌ الْآن',
          bottomHeadline: 'شَاهِدْ التَّفَاصِيلَ الْكَامِلَةَ فِي الْفِيدْيُو'
        };
      default:
        return {
          topHeadline: 'مَقْطَعٌ مُمَيَّزٌ • شَاهِدْ حَتَّى النِّهَايَة',
          bottomHeadline: 'لَا تَنْسَ الْإِعْجَابَ وَالْمُشَارَكَةَ'
        };
    }
  }

  if (language === 'punjabi') {
    switch (bucket) {
      case 'islamic':
        return {
          topHeadline: 'دل نوں ہلا دین والی گل • ضرور سنو',
          bottomHeadline: 'ایس پیغام نوں اگے ضرور شیئر کرو'
        };
      case 'news':
        return {
          topHeadline: 'وڈی خبر • نواں اعلان سامنے آ گیا',
          bottomHeadline: 'پوری گل ایس ویڈیو وچ سنو'
        };
      default:
        return {
          topHeadline: 'آخیر تیکر ویکھو • کمال دی گل',
          bottomHeadline: 'ویڈیو چنگی لگے تے لائک تے شیئر کرو'
        };
    }
  }

  // English
  switch (bucket) {
    case 'islamic':
      return {
        topHeadline: 'HEART-TOUCHING REMINDER • WATCH NOW',
        bottomHeadline: 'Share this reminder for endless reward'
      };
    case 'news':
      return {
        topHeadline: 'BREAKING UPDATE • MUST WATCH NOW',
        bottomHeadline: 'Watch full story till the very end'
      };
    case 'cricket':
      return {
        topHeadline: 'UNBELIEVABLE MATCH MOMENT 🔥',
        bottomHeadline: 'Follow for daily match highlights'
      };
    case 'podcast':
      return {
        topHeadline: 'THE TRUTH NOBODY TELLS YOU',
        bottomHeadline: 'Listen closely to the next 20 seconds'
      };
    case 'motivation':
      return {
        topHeadline: 'THIS LESSON CHANGES EVERYTHING',
        bottomHeadline: 'Save this video for daily motivation'
      };
    case 'funny':
      return {
        topHeadline: 'WAIT FOR THE ENDING 😂',
        bottomHeadline: 'Tag a friend who needs to see this'
      };
    default:
      return {
        topHeadline: cleanTitle ? cleanTitle.toUpperCase().slice(0, 38) : 'WATCH THIS TILL THE END 🔥',
        bottomHeadline: 'Like, Follow & Share for more videos'
      };
  }
}

function buildLocalTimedCaptions(
  bucket: TopicBucket,
  language: CaptionLanguage,
  durationSec: number,
  cleanTitle: string
): CaptionSegment[] {
  const bank: Record<CaptionLanguage, Record<TopicBucket, string[]>> = {
    urdu: {
      islamic: [
        'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
        'اس اہم بات کو دل سے سنیں',
        'اللہ پر بھروسہ ہر مشکل آسان کرتا ہے',
        'اس پیغام کو آگے ضرور شیئر کریں'
      ],
      news: [
        'تازہ ترین اور اہم خبر سامنے آگئی',
        'مکمل صورتحال اس رپورٹ میں دیکھیں',
        'آنے والے دنوں میں بڑا فیصلہ متوقع',
        'مزید خبروں کے لیے ہمارے ساتھ جڑے رہیں'
      ],
      cricket: [
        'میچ کا سب سے سنسنی خیز لمحہ دیکھیں',
        'شاندار کارکردگی نے سب کے دل جیت لیے',
        'آخری اوورز نے پورا کھیل بدل دیا',
        'ایسی مزید ویڈیوز کے لیے فالو کریں'
      ],
      podcast: [
        'یہ بات بہت کم لوگ جانتے ہیں',
        'کامیابی کے لیے سوچ بدلنا ضروری ہے',
        'اگلے لمحے کی بات غور سے سنیں',
        'اس کلپ کو محفوظ کر لیں'
      ],
      motivation: [
        'روز کی چھوٹی محنت بڑا نتیجہ دیتی ہے',
        'کبھی ہار نہ مانیں، وقت ضرور بدلتا ہے',
        'خاموشی سے اپنے مقصد پر کام کریں',
        'یہ پیغام دوسروں تک پہنچائیں'
      ],
      funny: [
        'آج کی سب سے مزے دار ویڈیو دیکھیں',
        'آگے جو ہونے والا ہے وہ حیران کن ہے',
        'یہ لمحہ بار بار دیکھنے والا ہے',
        'اپنے دوستوں کو بھی یہ ویڈیو دکھائیں'
      ],
      general: [
        cleanTitle ? `${cleanTitle} کی اہم جھلک` : 'اس ویڈیو کا آغاز غور سے دیکھیں',
        'یہ حصہ بہت اہم اور خاص ہے',
        'اگلے لمحے کو بالکل مس نہ کریں',
        'پسند آئے تو لائک اور شیئر کریں'
      ]
    },
    english: {
      islamic: [
        'In the name of Allah, listen closely',
        'True peace begins with trusting Allah',
        'Never lose hope in His mercy',
        'Share this reminder with someone today'
      ],
      news: [
        'Here is the latest breaking update',
        'Watch the key details unfold right now',
        'Major developments announced moments ago',
        'Stay tuned and follow for live updates'
      ],
      cricket: [
        'Watch this unbelievable moment unfold',
        'Pure skill under massive match pressure',
        'That single play changed everything',
        'Follow for more viral sports clips'
      ],
      podcast: [
        'Most people completely miss this truth',
        'Here is what actually makes the difference',
        'Listen closely to this next sentence',
        'Save this clip so you never forget'
      ],
      motivation: [
        'Consistency beats motivation every single day',
        'Stay focused even when nobody is watching',
        'Small daily habits build massive results',
        'Share this with someone working hard'
      ],
      funny: [
        'Wait until you see what happens next',
        'Nobody expected that reaction at all',
        'Watch the ending one more time',
        'Send this to a friend right now'
      ],
      general: [
        cleanTitle ? `Highlight: ${cleanTitle}` : 'Watch how this story starts',
        'Pay close attention to this moment',
        'Wait for the best part coming up',
        'Like and share if you enjoyed this'
      ]
    },
    punjabi: {
      islamic: [
        'بِسْمِ اللّٰهِ — ایس سوہنی گل نوں سنو',
        'رب تے بھروسہ ہر کم آسان کر دیندا اے',
        'سچے دل نال کیتی دعا رد نہیں ہوندی',
        'ایس پیغام نوں اگے وی شیئر کرو'
      ],
      news: [
        'ایس ویلے دی سب توں وڈی خبر سنو',
        'پوری تفصیل ایس ویڈیو وچ ویکھو',
        'نواں اعلان سب لئی بہت اہم اے',
        'تازہ اپڈیٹ لئی چینل فالو کرو'
      ],
      cricket: [
        'میچ دا کمال دا سین ویکھو',
        'زبردست شاٹ نال بازی پلٹ گئی',
        'آخیر تک ایہہ مقابلہ ویکھن والا اے',
        'ہور ویڈیوز لئی لائک تے فالو کرو'
      ],
      podcast: [
        'ایہہ بڑی پتے دی گل دسی اے',
        'سوچ بدلو تے زندگی آپے بدل جاندی اے',
        'اگلی گل بڑے دھیان نال سنو',
        'ویڈیو نوں دوستاں نال شیئر کرو'
      ],
      motivation: [
        'سچی محنت کدی ضائع نہیں جاندی',
        'ہمت رکھو، چنگا ویلہ ضرور آؤندا اے',
        'اپنے کم نال لگے رہو، کامیابی مِلسی',
        'ایس گل نوں ہمیشہ یاد رکھنا'
      ],
      funny: [
        'ایہہ سین ویکھ کے ہاسا نکل جائے گا',
        'آخیر تے کمال ہی ہو گیا',
        'دوستاں نوں وی ایہہ ویڈیو گھلو',
        'چنگی لگے تے لائک ضرور کرو'
      ],
      general: [
        'ایس ویڈیو دی شروعات دھیان نال ویکھو',
        'ایہہ حصہ بڑا خاص تے ویکھن والا اے',
        'آخیر تیکر لازمی ویکھنا',
        'لائک تے شیئر کرنا نہ بھلنا'
      ]
    },
    arabic: {
      islamic: [
        'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',
        'اِسْتَمِعْ إِلَى هٰذِهِ التَّذْكِرَةِ الْقَلْبِيَّة',
        'التَّوَكُّلُ عَلَى اللّٰهِ يَفْتَحُ كُلَّ بَاب',
        'شَارِكْ هٰذَا الْخَيْرَ مَعَ مَنْ تُحِبّ'
      ],
      news: [
        'إِلَيْكُمْ أَهَمَّ الْأَنْبَاءِ الْعَاجِلَةِ الْآن',
        'شَاهِدْ التَّفَاصِيلَ الْكَامِلَةَ فِي هٰذَا التَّقْرِير',
        'تَطَوُّرَاتٌ جَدِيدَةٌ تَصْدُرُ مُنْذُ قَلِيل',
        'تَابِعْنَا لِلْمَزِيدِ مِنَ الْأَخْبَارِ الْحَصْرِيَّة'
      ],
      cricket: [
        'شَاهِدْ هٰذِهِ اللَّحْظَةَ الرِّيَاضِيَّةَ الْمُذْهِلَة',
        'مَهَارَةٌ رَائِعَةٌ تَحْسِمُ الْمُبَارَاة',
        'لَقْطَةٌ لَا تُنْسَى حَتَّى الثَّانِيَةِ الْأَخِيرَة',
        'اِشْتَرِكْ لِمُشَاهَدَةِ الْمَزِيد'
      ],
      podcast: [
        'حَقِيقَةٌ مُهِمَّةٌ يَغْفُلُ عَنْهَا الْكَثِيرُون',
        'اِسْتَمِعْ جَيِّدًا إِلَى هٰذِهِ النُّقْطَة',
        'تَغْيِيرُ التَّفْكِيرِ يَبْدَأُ مِنْ هُنَا',
        'اِحْفَظْ هٰذَا الْمَقْطَعَ وَشَارِكْهُ'
      ],
      motivation: [
        'الْاِسْتِمْرَارُ يَصْنَعُ النَّجَاحَ الْحَقِيقِيّ',
        'لَا تَتَوَقَّفْ عَنِ السَّعْيِ أَبَدًا',
        'كُلُّ خُطْوَةٍ صَغِيرَةٍ تُقَرِّبُكَ مِنَ الْهَدَف',
        'شَارِكْ هٰذِهِ الرِّسَالَةَ الْمُلْهِمَة'
      ],
      funny: [
        'شَاهِدْ مَاذَا حَدَثَ فِي النِّهَايَة',
        'لَحْظَةٌ طَرِيفَةٌ لَمْ يَتَوَقَّعْهَا أَحَد',
        'أَعِدْ مُشَاهَدَةَ هٰذَا الْجُزْء',
        'أَرْسِلْهَا إِلَى صَدِيقِكَ الْآن'
      ],
      general: [
        'شَاهِدْ بِدَايَةَ هٰذَا الْمَقْطَعِ الْمُمَيَّز',
        'لَحْظَةٌ رَائِعَةٌ تَسْتَحِقُّ الْمُشَاهَدَة',
        'اِنْتَظِرْ الْجُزْءَ الْأَجْمَلَ حَتَّى النِّهَايَة',
        'لَا تَنْسَ الْإِعْجَابَ وَالْمُشَارَكَة'
      ]
    }
  };

  const lines = bank[language]?.[bucket] || bank[language]?.general || bank.english.general;
  const safeDur = Math.max(2, durationSec);
  const count = safeDur < 5 ? 2 : safeDur < 10 ? 3 : 4;
  const slice = safeDur / count;

  return lines.slice(0, count).map((text, idx) => ({
    id: crypto.randomUUID(),
    startSec: Number((idx * slice + 0.08).toFixed(2)),
    endSec: Number(Math.min(safeDur, (idx + 1) * slice - 0.08).toFixed(2)),
    text,
    urduText: language === 'urdu' || language === 'punjabi' || language === 'arabic' ? text : undefined
  }));
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('AI timeout')), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function generateReelAiContent(
  clip: VideoClip,
  language: CaptionLanguage,
  currentJacketId: JacketStyleId
): Promise<ReelAiResult> {
  const effectiveDur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
  const cleanTitle = clip.name
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b(whatsapp|vid|video|clip|screen|recording|mp4|mov)\b/gi, '')
    .trim();

  const inferred = inferTopicFromName(clip.name, currentJacketId);

  try {
    const keyframes = await extractClipKeyframesBase64(clip, 2);
    const jacketNames = JACKET_PRESETS.map((j) => `${j.id}: ${j.name}`).join(', ');
    const langName =
      language === 'urdu'
        ? 'Urdu (Arabic/Urdu script)'
        : language === 'punjabi'
        ? 'Punjabi (Shahmukhi Urdu script)'
        : language === 'arabic'
        ? 'Arabic script'
        : 'English';

    const prompt =
      `You are an AI Reel Producer. Inspect these keyframes from "${clip.name}" (${effectiveDur.toFixed(1)}s).\n` +
      `1. Detect the main topic in 2-5 words.\n` +
      `2. Suggest a punchy short Top Headline (max 8 words) and Bottom Headline (max 9 words) written in ${langName}.\n` +
      `3. Pick the best jacketId from: [${jacketNames}].\n` +
      `4. Generate 3 to 5 timed captions across 0s to ${effectiveDur.toFixed(1)}s written in ${langName} that fit the video topic and visual scene.\n` +
      `Return strict JSON: {"detectedTopic": string, "topHeadline": string, "bottomHeadline": string, "suggestedJacketId": string, "captions": [{"startSec": number, "endSec": number, "text": string}]}.`;

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
      { text: prompt },
      ...keyframes.map((b64) => ({ inlineData: { mimeType: 'image/jpeg', data: b64 } }))
    ];

    const res = await withTimeout(
      callGeminiJsonAny<{
        detectedTopic?: string;
        topHeadline?: string;
        bottomHeadline?: string;
        suggestedJacketId?: string;
        captions?: Array<{ startSec: number; endSec: number; text: string }>;
      }>(parts),
      7500
    );

    const validJacket = JACKET_PRESETS.some((j) => j.id === res.suggestedJacketId)
      ? (res.suggestedJacketId as JacketStyleId)
      : inferred.suggestedJacketId;

    const validCaptions: CaptionSegment[] =
      Array.isArray(res.captions) && res.captions.length > 0
        ? res.captions
            .filter((c) => c && typeof c.text === 'string' && c.text.trim().length > 0)
            .map((c) => {
              const s = Math.max(0, Number(c.startSec) || 0);
              const e = Math.min(effectiveDur, Math.max(s + 0.6, Number(c.endSec) || s + 1.8));
              return {
                id: crypto.randomUUID(),
                startSec: Number(s.toFixed(2)),
                endSec: Number(e.toFixed(2)),
                text: c.text.trim(),
                urduText: language !== 'english' ? c.text.trim() : undefined
              };
            })
        : buildLocalTimedCaptions(inferred.bucket, language, effectiveDur, cleanTitle);

    const fallbackHeadlines = buildLocalHeadlines(inferred.bucket, language, cleanTitle);

    return {
      detectedTopic: res.detectedTopic?.trim() || inferred.label,
      topHeadline: res.topHeadline?.trim() || fallbackHeadlines.topHeadline,
      bottomHeadline: res.bottomHeadline?.trim() || fallbackHeadlines.bottomHeadline,
      captions: validCaptions,
      suggestedJacketId: validJacket,
      usedGemini: true
    };
  } catch {
    const fallbackHeadlines = buildLocalHeadlines(inferred.bucket, language, cleanTitle);
    const captions = buildLocalTimedCaptions(inferred.bucket, language, effectiveDur, cleanTitle);
    return {
      detectedTopic: inferred.label,
      topHeadline: fallbackHeadlines.topHeadline,
      bottomHeadline: fallbackHeadlines.bottomHeadline,
      captions,
      suggestedJacketId: inferred.suggestedJacketId,
      usedGemini: false
    };
  }
}

export async function runQuickAutoReelBuild(
  clip: VideoClip,
  language: CaptionLanguage,
  jacketId: JacketStyleId
): Promise<{
  trimmedClip: VideoClip;
  silencesCutCount: number;
  aiContent: ReelAiResult;
}> {
  let trimmedClip: VideoClip = {
    ...clip,
    filter: jacketId === 'red_islamic' || jacketId === 'green_islamic' || jacketId === 'golden_islamic'
      ? 'islamicGold'
      : 'cinemaWarm',
    brightnessBoost: Math.max(1.04, clip.brightnessBoost),
    contrastBoost: Math.max(1.12, clip.contrastBoost),
    saturationBoost: Math.max(1.12, clip.saturationBoost)
  };
  let silencesCutCount = 0;

  try {
    const segs = await withTimeout(detectActiveAudioSegments(clip.file, clip.durationSec), 4500);
    if (segs.activeWindows.length > 0) {
      const firstActive = segs.activeWindows[0];
      const lastActive = segs.activeWindows[segs.activeWindows.length - 1];
      const maxEnd = Math.min(lastActive.endSec, firstActive.startSec + 58);
      if (maxEnd - firstActive.startSec >= 1.2) {
        trimmedClip = {
          ...trimmedClip,
          trimStart: Number(firstActive.startSec.toFixed(2)),
          trimEnd: Number(maxEnd.toFixed(2))
        };
        silencesCutCount = segs.silenceSegmentsCount;
      }
    }
  } catch {
    if (trimmedClip.durationSec > 58) {
      trimmedClip = { ...trimmedClip, trimStart: 0, trimEnd: 58 };
    }
  }

  const aiContent = await generateReelAiContent(trimmedClip, language, jacketId);
  return { trimmedClip, silencesCutCount, aiContent };
}
