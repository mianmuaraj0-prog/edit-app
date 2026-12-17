import { JACKET_STUDIO_TEMPLATES, instantiateJacketTemplate } from '../data/jacketTemplates';
import { JacketDesignProject, JacketTextLayer } from '../types/jacketStudio';

export interface AiJacketResult {
  project: JacketDesignProject;
  summary: string;
}

function cloneProject(p: JacketDesignProject): JacketDesignProject {
  return {
    ...p,
    updatedAt: Date.now(),
    topJacket: { ...p.topJacket },
    bottomJacket: { ...p.bottomJacket },
    photos: p.photos.map((ph) => ({ ...ph })),
    texts: p.texts.map((t) => ({ ...t })),
    layerOrder: [...p.layerOrder]
  };
}

interface AiPatchResponse {
  summary?: string;
  templateId?: string;
  topJacketPatch?: Partial<JacketDesignProject['topJacket']>;
  bottomJacketPatch?: Partial<JacketDesignProject['bottomJacket']>;
  addText?: {
    text: string;
    language?: JacketTextLayer['language'];
    position?: 'top' | 'bottom';
    color?: string;
  };
  moveHostPhoto?: 'left' | 'right' | 'center' | 'top' | 'bottom';
  moveGuestPhoto?: 'left' | 'right' | 'center' | 'top' | 'bottom';
}

async function tryGeminiDesignAssist(
  prompt: string,
  project: JacketDesignProject
): Promise<AiPatchResponse | null> {
  try {
    const templateIds = JACKET_STUDIO_TEMPLATES.map((t) => `${t.id} (${t.category})`).join(', ');
    const sysPrompt =
      `You are an AI Reel Jacket Frame Designer. The user gives a command in Urdu, Roman Urdu, or English.\n` +
      `Current state: topJacket bg="${project.topJacket.bgColor}", height=${project.topJacket.heightRatio}, bottomJacket bg="${project.bottomJacket.bgColor}", height=${project.bottomJacket.heightRatio}, photos=${project.photos.map((p) => p.role).join(',') || 'none'}.\n` +
      `Available templates: ${templateIds}.\n` +
      `Return ONLY strict JSON matching:\n` +
      `{"summary": string, "templateId"?: string, "topJacketPatch"?: {"bgColor"?: string, "gradientColor1"?: string, "gradientColor2"?: string, "gradientEnabled"?: boolean, "accentColor"?: string, "borderColor"?: string, "glowEnabled"?: boolean, "glowColor"?: string, "islamicPattern"?: "none"|"geometric"|"arabesque_arch"|"star_lattice", "heightRatio"?: number}, "bottomJacketPatch"?: {...}, "addText"?: {"text": string, "language": "urdu"|"english"|"arabic"|"punjabi"|"hindi", "position": "top"|"bottom", "color"?: string}, "moveHostPhoto"?: "left"|"right"|"center"|"top"|"bottom", "moveGuestPhoto"?: "left"|"right"|"center"|"top"|"bottom"}\n` +
      `User command: "${prompt}"`;

    const resp = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ parts: [{ text: sysPrompt }], temperature: 0.35 })
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as { ok?: boolean; result?: AiPatchResponse };
    if (!data?.ok || !data.result) return null;
    return data.result;
  } catch {
    return null;
  }
}

export async function runAiJacketDesigner(
  command: string,
  current: JacketDesignProject
): Promise<AiJacketResult> {
  const clean = command.trim();
  const lower = clean.toLowerCase();
  if (!clean) {
    return { project: current, summary: 'Please enter a design instruction.' };
  }

  let next = cloneProject(current);
  const actions: string[] = [];

  // 1. Optional live Gemini structured design assist (if configured on server)
  const remote = await tryGeminiDesignAssist(clean, current);
  if (remote) {
    if (remote.templateId) {
      const tpl = JACKET_STUDIO_TEMPLATES.find((t) => t.id === remote.templateId);
      if (tpl) {
        next = instantiateJacketTemplate(tpl, next.photos);
        actions.push(`Applied ${tpl.name}`);
      }
    }
    if (remote.topJacketPatch) {
      next.topJacket = { ...next.topJacket, ...remote.topJacketPatch };
      actions.push('Updated Top Jacket');
    }
    if (remote.bottomJacketPatch) {
      next.bottomJacket = { ...next.bottomJacket, ...remote.bottomJacketPatch };
      actions.push('Updated Bottom Jacket');
    }
    if (remote.addText?.text) {
      const lang = remote.addText.language || 'urdu';
      const font =
        lang === 'arabic'
          ? 'arabic'
          : lang === 'english'
          ? 'english_bold'
          : lang === 'hindi'
          ? 'hindi'
          : 'urdu';
      const newText: JacketTextLayer = {
        id: crypto.randomUUID(),
        kind: 'text',
        name: 'AI Headline',
        role: 'headline',
        language: lang,
        text: remote.addText.text,
        visible: true,
        locked: false,
        x: 0.5,
        y: remote.addText.position === 'bottom' ? 0.9 : 0.09,
        maxWidthRatio: 0.88,
        fontFamily: font,
        fontSize: 30,
        bold: true,
        italic: false,
        align: 'center',
        color: remote.addText.color || '#fef3c7',
        gradientEnabled: false,
        gradientStart: '#ffffff',
        gradientEnd: '#facc15',
        strokeWidth: 2,
        strokeColor: '#000000',
        shadowBlur: 8,
        shadowColor: 'rgba(0,0,0,0.85)',
        bgPillEnabled: false,
        bgPillColor: '#dc2626',
        rotation: 0,
        opacity: 1
      };
      next.texts.push(newText);
      next.layerOrder.push(newText.id);
      actions.push('Added headline text');
    }
    const placePhoto = (role: 'host' | 'guest', pos: string) => {
      next.photos = next.photos.map((ph) => {
        if (ph.role !== role) return ph;
        return {
          ...ph,
          x: pos === 'left' ? 0.16 : pos === 'right' ? 0.84 : pos === 'center' ? 0.5 : ph.x,
          y: pos === 'top' ? 0.12 : pos === 'bottom' ? 0.88 : ph.y
        };
      });
    };
    if (remote.moveHostPhoto) {
      placePhoto('host', remote.moveHostPhoto);
      actions.push(`Moved host photo ${remote.moveHostPhoto}`);
    }
    if (remote.moveGuestPhoto) {
      placePhoto('guest', remote.moveGuestPhoto);
      actions.push(`Moved guest photo ${remote.moveGuestPhoto}`);
    }
    if (actions.length > 0) {
      return { project: next, summary: remote.summary || actions.join(' • ') };
    }
  }

  // 2. Deterministic Roman Urdu / Urdu / English command engine
  const isRed = /\b(red|crimson|laal|lal|surkh)\b|لال|سرخ/.test(lower);
  const isGreen = /\b(green|emerald|sabz|hara)\b|سبز/.test(lower);
  const isGold = /\b(gold|golden|sunehri|sunehra)\b|سنہری/.test(lower);
  const isBlue = /\b(blue|navy|neela|nila)\b|نیلا/.test(lower);
  const isBlack = /\b(black|dark|kala|podcast)\b|کالا/.test(lower);
  const isIslamic = /\b(islam|islamic|bayan|munazra|debate|noor|quran)\b|اسلام/.test(lower);
  const isNews = /\b(news|breaking|khabar|akhbar|anchor)\b|خبر|بریکنگ/.test(lower);
  const isCricket = /\b(cricket|psl|match|babar|ipl)\b/.test(lower);
  const isFootball = /\b(football|soccer|goal|fifa)\b/.test(lower);

  if (isIslamic && isRed) {
    const tpl = JACKET_STUDIO_TEMPLATES.find((t) => t.id === 'islamic_crimson_royal')!;
    next = instantiateJacketTemplate(tpl, next.photos);
    actions.push('Applied Red Islamic Jacket with golden patterns');
  } else if (isIslamic) {
    const tpl = JACKET_STUDIO_TEMPLATES.find((t) => t.id === 'islamic_emerald_gold')!;
    next = instantiateJacketTemplate(tpl, next.photos);
    if (isGold) {
      next.topJacket.glowEnabled = true;
      next.topJacket.borderColor = '#fbbf24';
      next.bottomJacket.borderColor = '#fbbf24';
    }
    actions.push('Applied Islamic Jacket with golden calligraphy');
  } else if (isNews && isGold) {
    const tpl = JACKET_STUDIO_TEMPLATES.find((t) => t.id === 'news_studio_blue')!;
    next = instantiateJacketTemplate(tpl, next.photos);
    next.topJacket = {
      ...next.topJacket,
      bgColor: '#78350f',
      gradientEnabled: true,
      gradientColor1: '#92400e',
      gradientColor2: '#291505',
      accentColor: '#fbbf24',
      borderColor: '#fbbf24',
      glowEnabled: true,
      glowColor: '#fbbf24'
    };
    next.bottomJacket = {
      ...next.bottomJacket,
      bgColor: '#1c1204',
      gradientEnabled: true,
      gradientColor1: '#451a03',
      gradientColor2: '#0c0802',
      accentColor: '#fbbf24',
      borderColor: '#fbbf24'
    };
    actions.push('Created Golden News Frame');
  } else if (isNews) {
    const tpl = JACKET_STUDIO_TEMPLATES.find((t) =>
      isBlue ? t.id === 'news_studio_blue' : t.id === 'breaking_red_alert'
    )!;
    next = instantiateJacketTemplate(tpl, next.photos);
    actions.push(`Applied ${tpl.name}`);
  } else if (isCricket) {
    const tpl = JACKET_STUDIO_TEMPLATES.find((t) => t.id === 'cricket_pitch_green')!;
    next = instantiateJacketTemplate(tpl, next.photos);
    actions.push('Applied Cricket News Jacket');
  } else if (isFootball) {
    const tpl = JACKET_STUDIO_TEMPLATES.find((t) => t.id === 'football_stadium_neon')!;
    next = instantiateJacketTemplate(tpl, next.photos);
    actions.push('Applied Football News Jacket');
  } else if (isRed || isGreen || isGold || isBlue || isBlack) {
    const targets: Array<'topJacket' | 'bottomJacket'> =
      /\b(bottom|neech|nich|down)\b/.test(lower)
        ? ['bottomJacket']
        : /\b(top|upar|upper)\b/.test(lower)
        ? ['topJacket']
        : ['topJacket', 'bottomJacket'];

    const palette = isRed
      ? { c1: '#991b1b', c2: '#450a0a', acc: '#facc15' }
      : isGreen
      ? { c1: '#065f46', c2: '#022c22', acc: '#34d399' }
      : isGold
      ? { c1: '#92400e', c2: '#291505', acc: '#fbbf24' }
      : isBlue
      ? { c1: '#1d4ed8', c2: '#0f172a', acc: '#38bdf8' }
      : { c1: '#18181b', c2: '#09090b', acc: '#a855f7' };

    for (const key of targets) {
      next[key] = {
        ...next[key],
        bgColor: palette.c1,
        gradientEnabled: true,
        gradientColor1: palette.c1,
        gradientColor2: palette.c2,
        accentColor: palette.acc,
        borderColor: palette.acc
      };
    }
    actions.push('Updated jacket colors');
  }

  // Size adjustments ("Bottom jacket bara karo", "Top jacket chota karo")
  const wantsBigger = /\b(bara|barha|bada|bigger|tall|taller|increase|large|expand)\b|بڑا/.test(lower);
  const wantsSmaller = /\b(chota|smaller|short|shorter|compact|decrease|reduce)\b|چھوٹا/.test(lower);
  if (wantsBigger || wantsSmaller) {
    const delta = wantsBigger ? 0.06 : -0.05;
    if (/\b(bottom|neech|nich)\b|نیچ/.test(lower)) {
      next.bottomJacket.heightRatio = Math.max(0.1, Math.min(0.4, next.bottomJacket.heightRatio + delta));
      actions.push(`Adjusted Bottom Jacket height (${Math.round(next.bottomJacket.heightRatio * 100)}%)`);
    } else if (/\b(top|upar|upper)\b|اوپر/.test(lower)) {
      next.topJacket.heightRatio = Math.max(0.1, Math.min(0.4, next.topJacket.heightRatio + delta));
      actions.push(`Adjusted Top Jacket height (${Math.round(next.topJacket.heightRatio * 100)}%)`);
    } else {
      next.topJacket.heightRatio = Math.max(0.1, Math.min(0.36, next.topJacket.heightRatio + delta));
      next.bottomJacket.heightRatio = Math.max(0.1, Math.min(0.36, next.bottomJacket.heightRatio + delta));
      actions.push('Resized Top and Bottom Jackets');
    }
  }

  // Host & Guest photo positioning ("Host ki picture left par lagao", "Guest ki picture right par lagao")
  const mentionsHost = /\b(host|anchor|mezban|speaker)\b|میزبان/.test(lower);
  const mentionsGuest = /\b(guest|mehman)\b|مہمان/.test(lower);
  const wantsLeft = /\b(left|bayan|baen)\b|بائیں/.test(lower);
  const wantsRight = /\b(right|dayan|daen)\b|دائیں/.test(lower);
  const wantsCenter = /\b(center|centre|beech|middle)\b/.test(lower);
  const wantsTop = /\b(top|upar)\b/.test(lower);
  const wantsBottom = /\b(bottom|neech|nich)\b/.test(lower);

  if (mentionsHost || mentionsGuest) {
    const targetRole = mentionsHost ? 'host' : 'guest';
    const matching = next.photos.filter((p) => p.role === targetRole);
    if (matching.length > 0) {
      next.photos = next.photos.map((p) => {
        if (p.role !== targetRole) return p;
        return {
          ...p,
          x: wantsLeft ? 0.16 : wantsRight ? 0.84 : wantsCenter ? 0.5 : p.x,
          y: wantsTop ? 0.12 : wantsBottom ? 0.88 : p.y
        };
      });
      actions.push(`Positioned ${targetRole} photo`);
    } else if (next.photos.length > 0) {
      const idx = mentionsGuest && next.photos.length > 1 ? 1 : 0;
      next.photos[idx] = {
        ...next.photos[idx],
        role: targetRole,
        x: wantsLeft ? 0.16 : wantsRight ? 0.84 : wantsCenter ? 0.5 : next.photos[idx].x,
        y: wantsTop ? 0.12 : wantsBottom ? 0.88 : next.photos[idx].y
      };
      actions.push(`Positioned photo as ${targetRole}`);
    } else {
      actions.push(`No ${targetRole} photo uploaded yet — upload one in Add Host / Guest Photos`);
    }
  }

  // Add Urdu / Arabic / English headline ("Urdu headline add karo")
  const wantsHeadline = /\b(headline|title|text|likho|add)\b|ہیڈلائن/.test(lower);
  if (wantsHeadline) {
    const isUrdu = /\b(urdu)\b|اردو/.test(lower);
    const isArabic = /\b(arabic|arabi)\b|عربی/.test(lower);
    const quoted = clean.match(/["“']([^"”']+)["”']/);
    const textValue = quoted
      ? quoted[1]
      : isArabic
      ? 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ • تَذْكِرَةٌ هَامَّةٌ'
      : isUrdu
      ? 'اہم پیغام • اس ویڈیو کو آخر تک ضرور دیکھیں'
      : 'BREAKING UPDATE • WATCH TILL END';

    const newLayer: JacketTextLayer = {
      id: crypto.randomUUID(),
      kind: 'text',
      name: isUrdu ? 'Urdu Headline' : isArabic ? 'Arabic Title' : 'Headline',
      role: 'headline',
      language: isArabic ? 'arabic' : isUrdu ? 'urdu' : 'english',
      text: textValue,
      visible: true,
      locked: false,
      x: 0.5,
      y: wantsBottom ? 0.89 : 0.09,
      maxWidthRatio: 0.86,
      fontFamily: isArabic ? 'arabic' : isUrdu ? 'urdu' : 'english_bold',
      fontSize: 31,
      bold: true,
      italic: false,
      align: 'center',
      color: '#fef3c7',
      gradientEnabled: false,
      gradientStart: '#ffffff',
      gradientEnd: '#facc15',
      strokeWidth: 2,
      strokeColor: '#000000',
      shadowBlur: 8,
      shadowColor: 'rgba(0,0,0,0.85)',
      bgPillEnabled: false,
      bgPillColor: '#dc2626',
      rotation: 0,
      opacity: 1
    };
    next.texts.push(newLayer);
    next.layerOrder.push(newLayer.id);
    actions.push(`Added ${isArabic ? 'Arabic' : isUrdu ? 'Urdu' : 'English'} headline`);
  }

  // Pattern / Glow ("pattern lagao", "glow add karo")
  if (/\b(pattern|islamic pattern|naqsh)\b/.test(lower)) {
    next.topJacket.islamicPattern = 'star_lattice';
    next.bottomJacket.islamicPattern = 'geometric';
    actions.push('Added golden Islamic geometric patterns');
  }
  if (/\b(glow|shine|chamak)\b/.test(lower)) {
    next.topJacket.glowEnabled = true;
    next.bottomJacket.glowEnabled = true;
    actions.push('Enabled glowing borders');
  }

  if (actions.length === 0) {
    return {
      project: next,
      summary:
        'Try commands like "Red Islamic jacket banao", "Golden news frame banao", "Host ki picture left par lagao", "Bottom jacket bara karo", or "Urdu headline add karo".'
    };
  }

  return {
    project: next,
    summary: actions.join(' • ')
  };
}
