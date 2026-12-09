import {
  ReelTemplateId,
  SavedReelTemplate,
  TopicVisualSuggestion
} from '../types/editor';

const SAVED_TEMPLATES_STORAGE_KEY = 'clipcraft_saved_templates_v1';

export function loadSavedTemplates(): SavedReelTemplate[] {
  try {
    const raw = window.localStorage.getItem(SAVED_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedReelTemplate[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplate(tpl: SavedReelTemplate): SavedReelTemplate[] {
  const existing = loadSavedTemplates().filter((t) => t.id !== tpl.id);
  const next = [tpl, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(SAVED_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteCustomTemplate(id: string): SavedReelTemplate[] {
  const next = loadSavedTemplates().filter((t) => t.id !== id);
  try {
    window.localStorage.setItem(SAVED_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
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
  glyph: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgA}"/>
        <stop offset="100%" stop-color="${bgB}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="360" rx="28" fill="url(#g)"/>
    <rect x="8" y="8" width="624" height="344" rx="22" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.75"/>
    <circle cx="520" cy="95" r="78" fill="${accent}" fill-opacity="0.14"/>
    <text x="520" y="114" font-size="72" text-anchor="middle">${glyph}</text>
    <rect x="34" y="42" width="170" height="34" rx="17" fill="${accent}"/>
    <text x="119" y="64" font-family="sans-serif" font-size="14" font-weight="700" fill="#090b10" text-anchor="middle">TOPIC VISUAL</text>
    <text x="36" y="232" font-family="sans-serif" font-size="30" font-weight="700" fill="#ffffff">${escapeXml(title.slice(0, 34))}</text>
    <text x="36" y="274" font-family="sans-serif" font-size="20" fill="${accent}">${escapeXml(subtitle.slice(0, 44))}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Finds topic-matched supporting images & visual overlays:
 * 1) Queries Wikimedia Commons CORS API when online for authentic documentary/news/mosque photos
 * 2) Always includes crisp offline-ready topic visual plates matched to the detected topic/template
 */
export async function findTopicSupportingVisuals(
  topic: string,
  templateId: ReelTemplateId,
  totalDurationSec: number
): Promise<TopicVisualSuggestion[]> {
  const dur = Math.max(4, totalDurationSec || 12);
  const suggestions: TopicVisualSuggestion[] = [];

  // 1. Offline-guaranteed high-resolution topic visual plates
  if (templateId === 'islamic_lecture' || /islam|quran|namaz|allah|dua|bayan|ramadan|mosque/i.test(topic)) {
    suggestions.push(
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Quranic / Dua Reflection Card',
        topic,
        url: buildStudioVisualPlateUrl(
          'ذِكْرُ اللّٰهِ تَطْمَئِنُّ الْقُلُوبُ',
          'In the remembrance of Allah do hearts find peace',
          '#062c22',
          '#0d1f1a',
          '#d4af37',
          '🌙'
        ),
        sourceLabel: 'Studio Islamic Pack',
        suggestedStartSec: Number(Math.min(dur * 0.25, 2.2).toFixed(1)),
        suggestedEndSec: Number(Math.min(dur, Math.min(dur * 0.25, 2.2) + 2.8).toFixed(1))
      },
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Masjid Noor Callout Overlay',
        topic,
        url: buildStudioVisualPlateUrl(
          'Sadaqah Jariyah • Share',
          'صدقہ جاریہ کے لیے آگے شیئر کریں',
          '#0c3b2e',
          '#081814',
          '#18d69b',
          '🕌'
        ),
        sourceLabel: 'Studio Islamic Pack',
        suggestedStartSec: Number(Math.max(0.5, dur * 0.62).toFixed(1)),
        suggestedEndSec: Number(Math.min(dur, dur * 0.62 + 2.6).toFixed(1))
      }
    );
  } else if (templateId === 'breaking_news' || templateId === 'political_news' || /news|politic|election|govt|economy|crisis/i.test(topic)) {
    suggestions.push(
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Breaking News Live Radar Card',
        topic,
        url: buildStudioVisualPlateUrl(
          'BREAKING REPORT',
          topic.slice(0, 38) || 'Latest Verified Update',
          '#450a0a',
          '#111827',
          '#facc15',
          '📡'
        ),
        sourceLabel: 'Broadcast News Pack',
        suggestedStartSec: Number(Math.min(dur * 0.2, 2.0).toFixed(1)),
        suggestedEndSec: Number(Math.min(dur, Math.min(dur * 0.2, 2.0) + 2.8).toFixed(1))
      },
      {
        id: crypto.randomUUID(),
        kind: 'motion_plate',
        title: 'Key Fact Highlight Card',
        topic,
        url: buildStudioVisualPlateUrl(
          'KEY FACTS & TIMELINE',
          'اہم نکات اور مکمل تفصیل',
          '#0f172a',
          '#1e293b',
          '#38bdf8',
          '📰'
        ),
        sourceLabel: 'Broadcast News Pack',
        suggestedStartSec: Number(Math.max(0.5, dur * 0.58).toFixed(1)),
        suggestedEndSec: Number(Math.min(dur, dur * 0.58 + 2.6).toFixed(1))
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
      suggestedStartSec: Number(Math.min(dur * 0.3, 2.5).toFixed(1)),
      suggestedEndSec: Number(Math.min(dur, Math.min(dur * 0.3, 2.5) + 2.6).toFixed(1))
    });
  }

  // 2. Live Wikimedia Commons search for real topic photography (graceful offline fallback)
  try {
    const query = encodeURIComponent(
      templateId === 'islamic_lecture'
        ? `${topic} mosque architecture`
        : templateId === 'breaking_news' || templateId === 'political_news'
        ? `${topic} press conference parliament`
        : topic
    );
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch(
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${query}&gsrnamespace=6&gsrlimit=4&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`,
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
          const sTime = Number(Math.min(dur * 0.72, 2.2 + slot * 2.5).toFixed(1));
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
    // Offline or network timeout -> local studio plates already returned cleanly
  }

  return suggestions;
}
