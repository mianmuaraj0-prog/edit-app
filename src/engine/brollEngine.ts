import {
  ReelTemplateId,
  SavedReelTemplate,
  TopicVisualSuggestion
} from '../types/editor';

const SAVED_TEMPLATES_STORAGE_PREFIX = 'clipcraft_saved_templates_v1';

function tplKey(userId?: string): string {
  return userId ? `${SAVED_TEMPLATES_STORAGE_PREFIX}_${userId}` : SAVED_TEMPLATES_STORAGE_PREFIX;
}

export function loadSavedTemplates(userId?: string): SavedReelTemplate[] {
  try {
    const raw = window.localStorage.getItem(tplKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedReelTemplate[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplate(tpl: SavedReelTemplate, userId?: string): SavedReelTemplate[] {
  const existing = loadSavedTemplates(userId).filter((t) => t.id !== tpl.id);
  const next = [tpl, ...existing].slice(0, 25);
  try {
    window.localStorage.setItem(tplKey(userId), JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteCustomTemplate(id: string, userId?: string): SavedReelTemplate[] {
  const next = loadSavedTemplates(userId).filter((t) => t.id !== id);
  try {
    window.localStorage.setItem(tplKey(userId), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function buildStudioVisualPlateUrl(
  title: string,
  subtitle: string,
  bgA: string,
  bgB: string,
  accent: string,
  glyph: string,
  badge = 'AUTO B-ROLL'
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgA}"/>
        <stop offset="100%" stop-color="${bgB}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" rx="28" fill="url(#g)"/>
    <rect x="8" y="8" width="624" height="344" rx="22" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.78"/>
    <circle cx="520" cy="96" r="78" fill="${accent}" fill-opacity="0.16"/>
    <text x="520" y="116" font-size="72" text-anchor="middle">${glyph}</text>
    <rect x="34" y="40" width="174" height="34" rx="17" fill="${accent}"/>
    <text x="121" y="62" font-family="sans-serif" font-size="14" font-weight="700" fill="#090b10" text-anchor="middle">${escapeXml(badge)}</text>
    <text x="36" y="232" font-family="sans-serif" font-size="30" font-weight="700" fill="#ffffff">${escapeXml(title.slice(0, 34))}</text>
    <text x="36" y="274" font-family="sans-serif" font-size="20" fill="${accent}">${escapeXml(subtitle.slice(0, 44))}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

interface TopicCategoryMatch {
  category: 'pakistan' | 'india' | 'cricket' | 'politics' | 'islamic' | 'technology' | 'sports' | 'general';
  wikimediaQuery: string;
}

export function classifySpokenTopic(topic: string, templateId: ReelTemplateId): TopicCategoryMatch {
  const t = topic.toLowerCase();
  if (/cricket|babar|kohli|psl|ipl|wicket|match|stadium|bat|bowl/.test(t)) {
    return { category: 'cricket', wikimediaQuery: `${topic} cricket stadium match` };
  }
  if (/pakistan|karachi|lahore|islamabad|pak\b|minar/.test(t)) {
    return { category: 'pakistan', wikimediaQuery: 'Pakistan Faisal Mosque Lahore Badshahi' };
  }
  if (/india|delhi|mumbai|bharat|taj mahal/.test(t)) {
    return { category: 'india', wikimediaQuery: 'India Gate New Delhi Taj Mahal' };
  }
  if (/islam|quran|namaz|allah|dua|bayan|ramadan|mosque|madina|makkah|hadith|sunnah/.test(t) || templateId === 'islamic_lecture') {
    return { category: 'islamic', wikimediaQuery: 'mosque islamic architecture lantern' };
  }
  if (/tech|ai\b|coding|phone|mobile|computer|software|robot|internet|app/.test(t)) {
    return { category: 'technology', wikimediaQuery: 'computer processor technology circuit' };
  }
  if (/sport|football|fifa|olympic|goal|gym|fitness|boxing/.test(t)) {
    return { category: 'sports', wikimediaQuery: 'football stadium sports arena' };
  }
  if (/politic|election|govt|parliament|minister|pm\b|president|news/.test(t) || templateId === 'breaking_news' || templateId === 'political_news') {
    return { category: 'politics', wikimediaQuery: `${topic} parliament press conference` };
  }
  return { category: 'general', wikimediaQuery: topic };
}

/**
 * Finds topic-matched supporting images & visual B-roll plates for:
 * Pakistan, India, Cricket, Politics, Islamic topics, Technology, Sports & general topics.
 */
export async function findTopicSupportingVisuals(
  topic: string,
  templateId: ReelTemplateId,
  totalDurationSec: number
): Promise<TopicVisualSuggestion[]> {
  const dur = Math.max(4, totalDurationSec || 12);
  const suggestions: TopicVisualSuggestion[] = [];
  const { category, wikimediaQuery } = classifySpokenTopic(topic, templateId);

  const s1 = Number(Math.min(dur * 0.22, 2.0).toFixed(1));
  const e1 = Number(Math.min(dur, s1 + 2.8).toFixed(1));
  const s2 = Number(Math.max(0.6, dur * 0.58).toFixed(1));
  const e2 = Number(Math.min(dur, s2 + 2.6).toFixed(1));

  if (category === 'pakistan') {
    suggestions.push(
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Pakistan Spotlight Graphic',
        topic: 'Pakistan',
        url: buildStudioVisualPlateUrl(
          'PAKISTAN FOCUS 🇵🇰',
          topic.slice(0, 40) || 'پاکستان کی اہم اپڈیٹ',
          '#01411c',
          '#071b10',
          '#18d69b',
          '🇵🇰',
          'PAKISTAN'
        ),
        sourceLabel: 'Auto Content Pack',
        suggestedStartSec: s1,
        suggestedEndSec: e1
      },
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'National Report Card',
        topic: 'Pakistan',
        url: buildStudioVisualPlateUrl(
          'قومی رپورٹ • KEY DETAILS',
          'مکمل حقائق اور تجزیہ',
          '#064e3b',
          '#090d16',
          '#facc15',
          '🏛️',
          'B-ROLL'
        ),
        sourceLabel: 'Auto Content Pack',
        suggestedStartSec: s2,
        suggestedEndSec: e2
      }
    );
  } else if (category === 'india') {
    suggestions.push({
      id: crypto.randomUUID(),
      kind: 'motion_plate',
      title: 'India Spotlight Graphic',
      topic: 'India',
      url: buildStudioVisualPlateUrl(
        'INDIA UPDATE 🇮🇳',
        topic.slice(0, 40) || 'Major Story & Insights',
        '#7c2d12',
        '#0f172a',
        '#fb923c',
        '🇮🇳',
        'INDIA'
      ),
      sourceLabel: 'Auto Content Pack',
      suggestedStartSec: s1,
      suggestedEndSec: e1
    });
  } else if (category === 'cricket') {
    suggestions.push(
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Cricket Match Scorecard',
        topic: 'Cricket',
        url: buildStudioVisualPlateUrl(
          'CRICKET BREAKDOWN 🏏',
          topic.slice(0, 40) || 'Match Turning Point!',
          '#064e3b',
          '#0f172a',
          '#2ad4e8',
          '🏏',
          'CRICKET'
        ),
        sourceLabel: 'Sports Graphics Pack',
        suggestedStartSec: s1,
        suggestedEndSec: e1
      },
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Stadium Highlights Card',
        topic: 'Cricket',
        url: buildStudioVisualPlateUrl(
          'BIGGEST OVER / WICKET',
          'شائقین کے لیے بڑی خبر',
          '#1e3a8a',
          '#090d16',
          '#f5b731',
          '🏆',
          'HIGHLIGHT'
        ),
        sourceLabel: 'Sports Graphics Pack',
        suggestedStartSec: s2,
        suggestedEndSec: e2
      }
    );
  } else if (category === 'technology') {
    suggestions.push({
      id: crypto.randomUUID(),
      kind: 'motion_plate',
      title: 'Tech & AI Visual Card',
      topic: 'Technology',
      url: buildStudioVisualPlateUrl(
        'TECH & AI SPOTLIGHT',
        topic.slice(0, 40) || 'Future Innovation Explained',
        '#1e1b4b',
        '#090d16',
        '#2ad4e8',
        '🤖',
        'TECH B-ROLL'
      ),
      sourceLabel: 'Tech Visual Pack',
      suggestedStartSec: s1,
      suggestedEndSec: e1
    });
  } else if (category === 'sports') {
    suggestions.push({
      id: crypto.randomUUID(),
      kind: 'motion_plate',
      title: 'Sports Action Card',
      topic: 'Sports',
      url: buildStudioVisualPlateUrl(
        'SPORTS HIGHLIGHT',
        topic.slice(0, 40) || 'Game-Changing Moment',
        '#0f172a',
        '#111827',
        '#ff5e3a',
        '⚽',
        'SPORTS'
      ),
      sourceLabel: 'Sports Pack',
      suggestedStartSec: s1,
      suggestedEndSec: e1
    });
  } else if (category === 'islamic') {
    suggestions.push(
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Quranic / Dua Reflection Card',
        topic: 'Islamic',
        url: buildStudioVisualPlateUrl(
          'ذِكْرُ اللّٰهِ تَطْمَئِنُّ الْقُلُوبُ',
          'In the remembrance of Allah do hearts find peace',
          '#062c22',
          '#0d1f1a',
          '#d4af37',
          '🌙',
          'ISLAMIC'
        ),
        sourceLabel: 'Studio Islamic Pack',
        suggestedStartSec: s1,
        suggestedEndSec: e1
      },
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Masjid Noor Callout Overlay',
        topic: 'Islamic',
        url: buildStudioVisualPlateUrl(
          'Sadaqah Jariyah • Share',
          'صدقہ جاریہ کے لیے آگے شیئر کریں',
          '#0c3b2e',
          '#081814',
          '#18d69b',
          '🕌',
          'BAYAN'
        ),
        sourceLabel: 'Studio Islamic Pack',
        suggestedStartSec: s2,
        suggestedEndSec: e2
      }
    );
  } else if (category === 'politics') {
    suggestions.push(
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Breaking News Live Radar Card',
        topic: 'Politics & News',
        url: buildStudioVisualPlateUrl(
          'BREAKING REPORT',
          topic.slice(0, 38) || 'Latest Verified Update',
          '#450a0a',
          '#111827',
          '#facc15',
          '📡',
          'NEWS DESK'
        ),
        sourceLabel: 'Broadcast News Pack',
        suggestedStartSec: s1,
        suggestedEndSec: e1
      },
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Key Fact Highlight Card',
        topic: 'Politics & News',
        url: buildStudioVisualPlateUrl(
          'KEY FACTS & TIMELINE',
          'اہم نکات اور مکمل تفصیل',
          '#0f172a',
          '#1e293b',
          '#38bdf8',
          '📰',
          'POLITICS'
        ),
        sourceLabel: 'Broadcast News Pack',
        suggestedStartSec: s2,
        suggestedEndSec: e2
      }
    );
  } else {
    suggestions.push({
      id: crypto.randomUUID(),
      kind: 'motion_plate',
      title: `Topic Card: ${topic.slice(0, 22)}`,
      topic,
      url: buildStudioVisualPlateUrl(
        topic || 'Featured Insight',
        'Key Takeaway • Listen Closely',
        '#1e1b4b',
        '#0b0d12',
        '#2ad4e8',
        '🎙️'
      ),
      sourceLabel: 'Studio Visual Pack',
      suggestedStartSec: s1,
      suggestedEndSec: e1
    });
  }

  // Live Wikimedia Commons CORS photo fetch for authentic B-roll
  try {
    const query = encodeURIComponent(wikimediaQuery);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${query}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`,
      { signal: controller.signal }
    );
    clearTimeout(timer);

    if (resp.ok) {
      const data = await resp.json();
      const pages = Object.values(data?.query?.pages || {}) as Array<{
        title?: string;
        imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
      }>;

      let slot = 0;
      for (const p of pages) {
        const info = p.imageinfo?.[0];
        const imgUrl = info?.thumburl || info?.url;
        if (imgUrl && info?.mime?.startsWith('image/') && !info.mime.includes('svg')) {
          const sTime = Number(Math.min(dur * 0.72, 2.0 + slot * 2.4).toFixed(1));
          suggestions.push({
            id: crypto.randomUUID(),
            kind: 'image',
            title: (p.title || topic).replace(/^File:/, '').replace(/\.[^.]+$/, '').slice(0, 34),
            topic,
            url: imgUrl,
            sourceLabel: 'Wikimedia Commons',
            suggestedStartSec: sTime,
            suggestedEndSec: Number(Math.min(dur, sTime + 2.6).toFixed(1))
          });
          slot++;
          if (slot >= 3) break;
        }
      }
    }
  } catch {
    // Offline fallback -> Studio B-roll plates already included
  }

  // Attach alternate replacement pool & default approval state
  const pool = suggestions.map((s) => ({
    title: s.title,
    url: s.url,
    sourceLabel: s.sourceLabel
  }));

  return suggestions.map((s, idx) => ({
    ...s,
    status: 'pending' as const,
    alternates: pool.filter((_, j) => j !== idx)
  }));
}
