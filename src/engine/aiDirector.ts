import {
  AiAutoEditSummary,
  CaptionSegment,
  ColorFilter,
  CopyrightCheckReport,
  EditVibe,
  EnergyPoint,
  HighlightSegment,
  PLATFORM_SPECS,
  TargetPlatform,
  TransitionType,
  VideoClip
} from '../types/editor';
import { getEffectiveClipDuration } from '../utils/formatters';
import { analyzeClipMotionAndAudio, extractClipKeyframesBase64 } from './videoInspect';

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
          temperature: 0.4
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

    // Pick top 1-2 peak windows per clip
    const sorted = [...pts].sort((a, b) => b.combinedScore - a.combinedScore);
    const best = sorted[0];
    if (best) {
      const winHalf = Math.min(2.0, clip.durationSec * 0.25);
      const startSec = Math.max(0, best.timeSec - winHalf);
      const endSec = Math.min(clip.durationSec, best.timeSec + winHalf);
      const reason =
        best.motionScore >= best.audioScore
          ? `High visual motion spike (${best.motionScore}%)`
          : `Strong audio energy peak (${best.audioScore}%)`;
      highlights.push({
        id: crypto.randomUUID(),
        clipId: clip.id,
        clipIndex: idx,
        clipName: clip.name,
        startSec,
        endSec: Math.max(startSec + 0.8, endSec),
        score: best.combinedScore,
        label: best.combinedScore >= 70 ? 'Peak Moment' : 'Action Beat',
        reason
      });
    }

    runningOffset += clipEffective;
  }

  highlights.sort((a, b) => b.score - a.score);
  return { timelinePoints, highlights };
}

export async function runAiAutoEdit(
  clips: VideoClip[],
  platform: TargetPlatform,
  vibe: EditVibe
): Promise<{
  updatedClips: VideoClip[];
  summary: AiAutoEditSummary;
  suggestedOverlays: Array<{ text: string; startSec: number; endSec: number }>;
}> {
  const spec = PLATFORM_SPECS[platform];
  const apiKey = getStoredGeminiKey();

  // Always run real local motion/audio inspection first
  const clipAnalyses = await Promise.all(
    clips.map(async (c) => {
      const pts = await analyzeClipMotionAndAudio(c, 10);
      const peak = pts.reduce((acc, cur) => (cur.combinedScore > acc.combinedScore ? cur : acc), pts[0]);
      return { clip: c, pts, peak };
    })
  );

  if (apiKey) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text:
            `You are ClipCraft AI Director. Auto-edit ${clips.length} video clip(s) for ${spec.label} (${spec.ratioLabel}, max ${spec.maxRecommendedSec}s) in "${vibe}" style.\n` +
            `Return strict JSON: {"title": string, "hook": string, "caption": string, "hashtags": string[], "pacingSummary": string, ` +
            `"directives": [{"clipIndex": number, "trimStart": number, "trimEnd": number, "speed": number, "filter": "natural"|"vibrant"|"cinemaWarm"|"crispCool"|"punchy"|"bw", "transitionIn": "none"|"crossfade"|"fadeBlack"|"slideLeft"|"zoomPop", "note": string}]}.`
        }
      ];

      for (let i = 0; i < clipAnalyses.length; i++) {
        const { clip, peak } = clipAnalyses[i];
        parts.push({
          text: `Clip #${i}: name=${clip.name}, duration=${clip.durationSec.toFixed(2)}s, res=${clip.width}x${clip.height}, peakActivityAt=${peak?.timeSec.toFixed(2) ?? 0}s`
        });
        const frames = await extractClipKeyframesBase64(clip, 2);
        frames.forEach((b64) => parts.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } }));
      }

      const aiRes = await callGeminiJson<{
        title: string;
        hook: string;
        caption: string;
        hashtags: string[];
        pacingSummary: string;
        directives: Array<{
          clipIndex: number;
          trimStart: number;
          trimEnd: number;
          speed: number;
          filter: ColorFilter;
          transitionIn: TransitionType;
          note: string;
        }>;
      }>(apiKey, parts);

      const updatedClips = clips.map((c, idx) => {
        const d = aiRes.directives?.find((x) => x.clipIndex === idx);
        if (!d) return c;
        const safeStart = Math.max(0, Math.min(c.durationSec - 0.6, d.trimStart));
        const safeEnd = Math.max(safeStart + 0.5, Math.min(c.durationSec, d.trimEnd));
        return {
          ...c,
          trimStart: safeStart,
          trimEnd: safeEnd,
          speed: [0.75, 1, 1.25, 1.5].includes(d.speed) ? d.speed : 1,
          filter: d.filter || 'vibrant',
          transitionIn: d.transitionIn || 'crossfade',
          aiNote: d.note || 'AI paced cut'
        };
      });

      return {
        updatedClips,
        summary: {
          title: aiRes.title || `${spec.shortLabel} Highlight`,
          hook: aiRes.hook || 'Watch till the end!',
          caption: aiRes.caption || 'Auto-edited with ClipCraft AI.',
          hashtags: (aiRes.hashtags || ['#reels', '#clipcraft']).map((h) =>
            h.startsWith('#') ? h : `#${h}`
          ),
          pacingSummary: aiRes.pacingSummary || 'Clips trimmed around peak visual energy.',
          analyzedWithGemini: true
        },
        suggestedOverlays: [{ text: aiRes.hook || 'WATCH THIS', startSec: 0.2, endSec: 2.6 }]
      };
    } catch {
      // Fall through cleanly to on-device analyzer below if user's custom key fails
    }
  }

  // On-device smart energy-based auto-editor (works offline / zero-config)
  const targetClipLength =
    platform === 'reels' || platform === 'shorts'
      ? vibe === 'viral'
        ? 3.2
        : 4.5
      : vibe === 'cinematic'
      ? 7.5
      : 5.5;

  const vibeFilter: ColorFilter =
    vibe === 'cinematic'
      ? 'cinemaWarm'
      : vibe === 'viral'
      ? 'vibrant'
      : vibe === 'montage'
      ? 'punchy'
      : 'crispCool';

  const vibeTransition: TransitionType =
    vibe === 'viral'
      ? 'zoomPop'
      : vibe === 'montage'
      ? 'slideLeft'
      : vibe === 'cinematic'
      ? 'fadeBlack'
      : 'crossfade';

  const updatedClips: VideoClip[] = clipAnalyses.map(({ clip, peak }, idx) => {
    const center = peak?.timeSec ?? clip.durationSec / 2;
    const half = Math.min(clip.durationSec / 2, targetClipLength / 2);
    let trimStart = Math.max(0, center - half);
    let trimEnd = Math.min(clip.durationSec, trimStart + targetClipLength);
    if (trimEnd - trimStart < Math.min(clip.durationSec, targetClipLength)) {
      trimStart = Math.max(0, trimEnd - targetClipLength);
    }
    const speed = vibe === 'viral' && clip.durationSec > 5 ? 1.25 : 1;

    return {
      ...clip,
      trimStart,
      trimEnd,
      speed,
      filter: vibeFilter,
      transitionIn: idx === 0 ? 'fadeBlack' : vibeTransition,
      transitionDuration: vibe === 'viral' ? 0.35 : 0.55,
      aiNote: `Centered on ${Math.round(peak?.combinedScore ?? 65)}% energy peak at ${center.toFixed(1)}s`
    };
  });

  const hookText =
    platform === 'youtube'
      ? 'Top Highlights & Story Cut'
      : vibe === 'viral'
      ? 'Wait for the best part!'
      : 'Edited in seconds';

  return {
    updatedClips,
    summary: {
      title: `${spec.shortLabel} Auto-Edit (${vibe})`,
      hook: hookText,
      caption: `Auto-resized to ${spec.ratioLabel} (${spec.widthHd}×${spec.heightHd}) with ${vibe} pacing and transitions.`,
      hashtags:
        platform === 'youtube'
          ? ['#YouTube', '#VideoEdit', '#ClipCraft']
          : ['#Reels', '#Shorts', '#AutoEdit', '#ClipCraft'],
      pacingSummary: `Scanned ${clips.length} clip(s), centered trims on peak motion & audio frames, applied ${vibeFilter} color grade and ${vibeTransition} transitions.`,
      analyzedWithGemini: false
    },
    suggestedOverlays: [{ text: hookText.toUpperCase(), startSec: 0.2, endSec: 2.5 }]
  };
}

export async function runAiCaptions(
  clips: VideoClip[],
  totalDurationSec: number
): Promise<{ captions: CaptionSegment[]; usedGemini: boolean }> {
  const apiKey = getStoredGeminiKey();

  if (apiKey && clips.length > 0) {
    try {
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
        {
          text:
            `Generate 4 to 8 short, punchy video captions timed across 0s to ${totalDurationSec.toFixed(1)}s ` +
            `based on these clips. Return JSON: {"captions": [{"startSec": number, "endSec": number, "text": string}]}.`
        }
      ];
      for (const clip of clips.slice(0, 4)) {
        parts.push({ text: `Clip: ${clip.name} (${getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed).toFixed(1)}s)` });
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
      // Fallback to energy-timed captions
    }
  }

  // Generate cleanly timed editable caption slots aligned with clip boundaries
  const captions: CaptionSegment[] = [];
  let cursor = 0;
  clips.forEach((clip, idx) => {
    const dur = getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
    const segLen = Math.min(2.6, Math.max(1.0, dur / 2));
    const cleanName = clip.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    captions.push({
      id: crypto.randomUUID(),
      startSec: Number(cursor.toFixed(2)),
      endSec: Number(Math.min(cursor + segLen, cursor + dur).toFixed(2)),
      text: idx === 0 ? `Watch this highlight (${cleanName})` : `Scene ${idx + 1}: ${cleanName}`
    });
    if (dur > 3.2) {
      captions.push({
        id: crypto.randomUUID(),
        startSec: Number((cursor + segLen + 0.1).toFixed(2)),
        endSec: Number((cursor + dur).toFixed(2)),
        text: 'Tap to customize or dictate live voiceover'
      });
    }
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

  // On-device audio & metadata risk check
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

      const hasActiveLoudAudio = !c.muted && c.volume > 0.1 && avgAudio > 28;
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
          ? `Sustained audio track detected (avg energy ${Math.round(avgAudio)}%). Check for background songs.`
          : 'Low/ambient audio level detected.',
        visualNote: watermarkHint
          ? 'Filename suggests downloaded social video — check frames for TikTok/platform watermarks.'
          : 'No platform watermark patterns flagged in clip metadata.',
        recommendation: watermarkHint
          ? 'Crop or trim out any third-party watermarks & mute original audio.'
          : hasActiveLoudAudio
          ? 'If background commercial music is playing, mute clip audio and use a royalty-free studio track.'
          : 'Safe to publish.',
        shouldMuteAudio: !c.muted && (hasActiveLoudAudio || watermarkHint)
      };
    })
  );

  const highCount = findings.filter((f) => f.riskLevel === 'high_risk').length;
  const cautionCount = findings.filter((f) => f.riskLevel === 'caution').length;
  const overallLevel = highCount > 0 ? 'high_risk' : cautionCount > 0 ? 'caution' : 'safe';
  const score = highCount > 0 ? 74 : cautionCount > 0 ? 38 : 12;

  return {
    overallLevel,
    score,
    summary:
      overallLevel === 'safe'
        ? 'Low copyright risk: clean visuals and muted/royalty-free audio.'
        : overallLevel === 'high_risk'
        ? 'Potential third-party watermark or unverified audio detected — review before posting.'
        : 'Active audio track detected. Ensure any background song is licensed or swap for ClipCraft royalty-free music.',
    audioRiskNote: hasCustomMusic
      ? 'Uploaded custom music is active — confirm you hold rights, or switch to a built-in royalty-free preset.'
      : findings.some((f) => f.shouldMuteAudio)
      ? 'One or more clips contain active audio. Mute flagged clips to eliminate audio Content ID claims.'
      : 'Audio track is muted or using ClipCraft royalty-free synth audio.',
    visualRiskNote: watermarkHintText(highCount),
    reelsReadiness:
      overallLevel === 'high_risk'
        ? 'Avoid posting with third-party watermarks (Reels reduces reach).'
        : 'Good framing & format readiness for Instagram Reels.',
    youtubeReadiness:
      overallLevel === 'safe'
        ? 'Clean for YouTube & Shorts monetization checks.'
        : 'Review audio tracks before enabling YouTube monetization.',
    findings,
    analyzedWithGemini: false,
    scannedAt: Date.now()
  };
}

function watermarkHintText(highCount: number): string {
  return highCount > 0
    ? 'Possible reposted social media clip detected — verify no watermarks are visible.'
    : 'Original framing looks clean. Add your Gemini key in AI Settings for deep frame-by-frame brand/song inspection.';
}
