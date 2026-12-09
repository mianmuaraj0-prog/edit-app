import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  ColorFilter,
  FONT_FAMILIES,
  HeadlineBannerConfig,
  ImageOverlay,
  ParticleEffectType,
  StickerOverlay,
  TextOverlay,
  VideoClip,
  WatermarkConfig
} from '../types/editor';

export function hasRtlChars(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

export function buildFilterString(clip: VideoClip, autoColor: boolean): string {
  const b = autoColor ? clip.brightnessBoost : 1;
  const c = autoColor ? clip.contrastBoost : 1;
  const s = autoColor ? clip.saturationBoost : 1;
  const autoPart = autoColor
    ? `brightness(${b.toFixed(2)}) contrast(${c.toFixed(2)}) saturate(${s.toFixed(2)}) `
    : '';

  const look: Record<ColorFilter, string> = {
    natural: '',
    vibrant: 'saturate(1.28) contrast(1.08)',
    cinemaWarm: 'sepia(0.18) saturate(1.16) contrast(1.14)',
    crispCool: 'hue-rotate(-8deg) saturate(1.12) contrast(1.08)',
    punchy: 'contrast(1.25) saturate(1.15)',
    islamicGold: 'sepia(0.16) brightness(1.04) saturate(1.14) contrast(1.06)',
    gamingNeon: 'saturate(1.38) contrast(1.22)',
    bw: 'grayscale(1) contrast(1.2)'
  };

  const combined = `${autoPart}${look[clip.filter] || ''}`.trim();
  return combined || 'none';
}

export function drawTemplateBackground(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement | null,
  canvasW: number,
  canvasH: number,
  bg: BackgroundConfig,
  bgImageEl: HTMLImageElement | null
) {
  ctx.save();
  if (bg.mode === 'image' && bgImageEl && bgImageEl.complete && bgImageEl.naturalWidth > 0) {
    const iw = bgImageEl.naturalWidth;
    const ih = bgImageEl.naturalHeight;
    const scale = Math.max(canvasW / iw, canvasH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(bgImageEl, (canvasW - dw) / 2, (canvasH - dh) / 2, dw, dh);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
    return;
  }

  if (bg.mode === 'blur_video' && video && video.readyState >= 2 && video.videoWidth > 0) {
    const scale = Math.max(canvasW / video.videoWidth, canvasH / video.videoHeight) * 1.08;
    const dw = video.videoWidth * scale;
    const dh = video.videoHeight * scale;
    ctx.filter = 'blur(22px) brightness(0.45) saturate(1.2)';
    ctx.drawImage(video, (canvasW - dw) / 2, (canvasH - dh) / 2, dw, dh);
    ctx.filter = 'none';
    ctx.restore();
    return;
  }

  if (bg.mode === 'solid') {
    ctx.fillStyle = bg.solidColor || '#0b0d12';
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
    return;
  }

  // Gradient mode (default fallback)
  const rad = ((bg.gradientAngle || 170) * Math.PI) / 180;
  const x2 = canvasW * 0.5 + Math.cos(rad) * canvasW * 0.6;
  const y2 = canvasH * 0.5 + Math.sin(rad) * canvasH * 0.6;
  const grad = ctx.createLinearGradient(canvasW * 0.5 - (x2 - canvasW * 0.5), canvasH * 0.5 - (y2 - canvasH * 0.5), x2, y2);
  grad.addColorStop(0, bg.gradientStart || '#062c22');
  grad.addColorStop(1, bg.gradientEnd || '#0b0d12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.restore();
}

export function drawEnhancedFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  clip: VideoClip,
  canvasW: number,
  canvasH: number,
  cropToFill: boolean,
  enhancements: AiEnhancementSettings,
  localElapsedSec: number,
  clipEffectiveDurSec: number,
  globalTimeSec: number,
  background?: BackgroundConfig
) {
  const vw = video.videoWidth || canvasW;
  const vh = video.videoHeight || canvasH;
  if (vw === 0 || vh === 0) return;

  const scaleFactor = canvasW / 720;
  const vScale = background ? Math.max(0.5, Math.min(1, background.videoScale)) : 1;
  const vOffsetY = background ? background.videoOffsetY * canvasH : 0;
  const boxW = canvasW * vScale;
  const boxH = vScale >= 0.99 ? canvasH : canvasH * Math.min(0.84, vScale * 0.88);
  const boxX = (canvasW - boxW) / 2;
  const boxY = (canvasH - boxH) / 2 + vOffsetY;
  const cornerR = background && vScale < 0.99 ? background.videoCornerRadius * scaleFactor : 0;

  const transDur = Math.min(clip.transitionDuration, clipEffectiveDurSec * 0.6);
  const transP =
    clip.transitionIn === 'none' || transDur <= 0 ? 1 : Math.min(1, localElapsedSec / transDur);

  // Zoom effect calculation
  let zoomScale = 1;
  const clipProgress = Math.min(1, localElapsedSec / Math.max(0.2, clipEffectiveDurSec));
  if (enhancements.zoomEffect === 'pushIn') {
    zoomScale = 1 + clipProgress * 0.1;
  } else if (enhancements.zoomEffect === 'zoomOut') {
    zoomScale = 1.12 - clipProgress * 0.12;
  } else if (enhancements.zoomEffect === 'zoomPunch') {
    const punchPhase = Math.max(0, 1 - localElapsedSec / 0.35);
    zoomScale = 1 + punchPhase * 0.16;
  }

  // Transition transform
  let alpha = 1;
  let slideOffsetX = 0;
  if (clip.transitionIn === 'crossfade') {
    alpha = transP;
  } else if (clip.transitionIn === 'slideLeft') {
    slideOffsetX = (1 - transP) * boxW * 0.42;
  } else if (clip.transitionIn === 'zoomPop') {
    zoomScale *= 1.18 - transP * 0.18;
    alpha = Math.min(1, transP * 1.4);
  }

  // Shake effect
  let shakeX = 0;
  let shakeY = 0;
  if (enhancements.shakeEffect && localElapsedSec < 0.45) {
    const decay = 1 - localElapsedSec / 0.45;
    shakeX = Math.sin(globalTimeSec * 55) * 10 * decay;
    shakeY = Math.cos(globalTimeSec * 48) * 7 * decay;
  }

  const baseScale = cropToFill
    ? Math.max(boxW / vw, boxH / vh) * zoomScale
    : Math.min(boxW / vw, boxH / vh) * zoomScale;

  const drawW = vw * baseScale;
  const drawH = vh * baseScale;

  // Speaker/subject focus tracking inside template viewport
  const fx = enhancements.autoFaceFocus ? clip.focusX : 0.5;
  const fy = enhancements.autoFaceFocus ? clip.focusY : 0.5;
  let dx = boxX + boxW / 2 - fx * drawW + slideOffsetX + shakeX;
  let dy = boxY + boxH / 2 - fy * drawH + shakeY;

  if (cropToFill) {
    dx = Math.min(boxX, Math.max(boxX + boxW - drawW, dx)) + slideOffsetX + shakeX;
    dy = Math.min(boxY, Math.max(boxY + boxH - drawH, dy)) + shakeY;
  }

  ctx.save();
  if (cornerR > 0) {
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, cornerR);
    ctx.clip();
  } else if (vScale < 0.99) {
    ctx.beginPath();
    ctx.rect(boxX, boxY, boxW, boxH);
    ctx.clip();
  }

  ctx.globalAlpha = alpha;
  ctx.filter = buildFilterString(clip, enhancements.autoColorGrade);
  ctx.drawImage(video, dx, dy, drawW, drawH);

  // Subtle motion blur ghost during fast entry / transitions
  if (enhancements.motionBlur && (transP < 0.9 || enhancements.shakeEffect)) {
    ctx.globalAlpha = 0.22 * alpha;
    ctx.drawImage(video, dx - 12, dy, drawW, drawH);
    ctx.drawImage(video, dx + 12, dy, drawW, drawH);
  }
  ctx.restore();

  // Optional template border frame around video viewport
  if (background && vScale < 0.99 && background.videoBorderWidth > 0) {
    ctx.save();
    ctx.strokeStyle = background.videoBorderColor || '#d4af37';
    ctx.lineWidth = background.videoBorderWidth * scaleFactor;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, cornerR);
    ctx.stroke();
    ctx.restore();
  }

  // Fade black transition
  if (clip.transitionIn === 'fadeBlack' && transP < 1) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${1 - transP})`;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.restore();
  }

  // Flash effect at clip entry
  if ((enhancements.flashEffect || clip.transitionIn === 'flashCut') && localElapsedSec < 0.22) {
    const flashAlpha = (1 - localElapsedSec / 0.22) * 0.65;
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
  }

  // Particle effects
  if (enhancements.particles !== 'none') {
    drawParticles(ctx, canvasW, canvasH, globalTimeSec, enhancements.particles);
  }
}

function drawParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  type: ParticleEffectType
) {
  ctx.save();
  const count = type === 'speedLines' ? 14 : 18;
  for (let i = 0; i < count; i++) {
    const seed = (i * 137.5) % 100;
    const x = ((seed * 19.3 + t * (type === 'confetti' ? 35 : 18)) % 100) * 0.01 * w;
    const y = (((seed * 31.7 + t * (type === 'embers' ? -65 : 55)) % 100) + 100) % 100 * 0.01 * h;

    if (type === 'sparkles' || type === 'crescentGlow') {
      const pulse = 0.35 + 0.55 * Math.abs(Math.sin(t * 3.5 + i));
      ctx.fillStyle =
        type === 'crescentGlow'
          ? `rgba(24, 214, 155, ${pulse * 0.75})`
          : `rgba(255, 232, 165, ${pulse * 0.8})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'confetti') {
      const colors = ['#ff5e3a', '#f5b731', '#2ad4e8', '#18d69b', '#7b88ff'];
      ctx.fillStyle = colors[i % colors.length];
      ctx.translate(x, y);
      ctx.rotate(t * 3 + i);
      ctx.fillRect(-5, -3, 10, 6);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else if (type === 'embers') {
      ctx.fillStyle = `rgba(255, ${100 + (i % 80)}, 40, 0.75)`;
      ctx.beginPath();
      ctx.arc(x, y, 2.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'speedLines') {
      ctx.strokeStyle = 'rgba(123, 136, 255, 0.24)';
      ctx.lineWidth = 2;
      const angle = (i / count) * Math.PI * 2;
      const r1 = Math.min(w, h) * 0.36;
      const r2 = Math.max(w, h) * 0.65;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(angle) * r1, h / 2 + Math.sin(angle) * r1);
      ctx.lineTo(w / 2 + Math.cos(angle) * r2, h / 2 + Math.sin(angle) * r2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawHeadlineBanners(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  topBanner: HeadlineBannerConfig,
  bottomBanner: HeadlineBannerConfig
) {
  const scaleFactor = canvasW / 720;

  if (topBanner.enabled && (topBanner.text.trim() || topBanner.tag.trim())) {
    drawSingleBanner(ctx, canvasW, canvasH, scaleFactor, globalTimeSec, topBanner, 'top');
  }

  if (bottomBanner.enabled && (bottomBanner.text.trim() || bottomBanner.tag.trim())) {
    drawSingleBanner(ctx, canvasW, canvasH, scaleFactor, globalTimeSec, bottomBanner, 'bottom');
  }
}

function drawSingleBanner(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scaleFactor: number,
  globalTimeSec: number,
  banner: HeadlineBannerConfig,
  position: 'top' | 'bottom'
) {
  const isTop = position === 'top';
  const fontSpec = FONT_FAMILIES[banner.fontFamily] || FONT_FAMILIES.english_bold;
  const fontPx = Math.round(banner.fontSize * scaleFactor);
  const tagFontPx = Math.round(16 * scaleFactor);
  const marginX = 24 * scaleFactor;
  const boxW = canvasW - marginX * 2;

  ctx.save();
  ctx.font = `700 ${fontPx}px ${fontSpec.css}`;
  const isRtl = hasRtlChars(banner.text) || Boolean(fontSpec.rtlDefault);
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const lines = banner.tickerScroll
    ? [banner.text]
    : wrapText(ctx, banner.text, boxW - 36 * scaleFactor, 2);

  const lineH = fontPx * (isRtl ? 1.65 : 1.24);
  const tagPad = banner.tag.trim() ? 30 * scaleFactor : 8 * scaleFactor;
  const boxH = Math.max(76 * scaleFactor, lines.length * lineH + tagPad + 20 * scaleFactor);
  const boxY = isTop ? 22 * scaleFactor : canvasH - boxH - 22 * scaleFactor;

  // Banner card background
  ctx.fillStyle = banner.bgColor || '#131722';
  ctx.beginPath();
  ctx.roundRect(marginX, boxY, boxW, boxH, 16 * scaleFactor);
  ctx.fill();

  // Accent bar on edge
  ctx.fillStyle = banner.accentColor || '#ff5e3a';
  ctx.beginPath();
  ctx.roundRect(marginX, isTop ? boxY : boxY + boxH - 5 * scaleFactor, boxW, 5 * scaleFactor, 4 * scaleFactor);
  ctx.fill();

  // Tag pill
  let textCenterY = boxY + boxH / 2;
  if (banner.tag.trim()) {
    const tagRtl = hasRtlChars(banner.tag);
    ctx.save();
    ctx.font = `700 ${tagFontPx}px ${tagRtl ? FONT_FAMILIES.arabic.css : FONT_FAMILIES.english_bold.css}`;
    ctx.direction = tagRtl ? 'rtl' : 'ltr';
    const tagW = Math.min(boxW * 0.72, ctx.measureText(banner.tag).width + 26 * scaleFactor);
    const tagH = 26 * scaleFactor;
    const tagX = canvasW / 2 - tagW / 2;
    const tagY = boxY + 10 * scaleFactor;

    ctx.fillStyle = banner.accentColor || '#ff5e3a';
    ctx.beginPath();
    ctx.roundRect(tagX, tagY, tagW, tagH, 999);
    ctx.fill();

    ctx.fillStyle = '#090b10';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(banner.tag, canvasW / 2, tagY + tagH / 2);
    ctx.restore();

    textCenterY = boxY + 42 * scaleFactor + (boxH - 46 * scaleFactor) / 2;
  }

  // Headline text (static wrapped or scrolling ticker)
  ctx.font = `700 ${fontPx}px ${fontSpec.css}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textBaseline = 'middle';

  if (banner.shadowBlur > 0) {
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = banner.shadowBlur * scaleFactor;
  }

  if (banner.tickerScroll) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(marginX + 12 * scaleFactor, boxY, boxW - 24 * scaleFactor, boxH, 12 * scaleFactor);
    ctx.clip();
    const textW = ctx.measureText(banner.text).width;
    const travel = boxW + textW + 60 * scaleFactor;
    const offset = ((globalTimeSec * 95 * scaleFactor) % travel);
    const drawX = isRtl
      ? marginX - textW * 0.5 + offset
      : marginX + boxW + textW * 0.5 - offset;
    ctx.textAlign = 'center';
    if (banner.strokeWidth > 0) {
      ctx.lineWidth = banner.strokeWidth * scaleFactor;
      ctx.strokeStyle = banner.strokeColor || '#000000';
      ctx.strokeText(banner.text, drawX, textCenterY);
    }
    ctx.fillStyle = banner.textColor || '#ffffff';
    ctx.fillText(banner.text, drawX, textCenterY);
    ctx.restore();
  } else {
    ctx.textAlign = 'center';
    lines.forEach((line, idx) => {
      const y = textCenterY - ((lines.length - 1) * lineH) / 2 + idx * lineH;
      if (banner.strokeWidth > 0) {
        ctx.lineWidth = banner.strokeWidth * scaleFactor;
        ctx.strokeStyle = banner.strokeColor || '#000000';
        ctx.strokeText(line, canvasW / 2, y);
      }
      ctx.fillStyle = banner.textColor || '#ffffff';
      ctx.fillText(line, canvasW / 2, y);
    });
  }

  ctx.restore();
}

export function drawImageOverlaysAndWatermark(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  imageOverlays: ImageOverlay[],
  imageMap: Map<string, HTMLImageElement>,
  watermark: WatermarkConfig
) {
  const scaleFactor = canvasW / 720;

  for (const imgOv of imageOverlays) {
    if (globalTimeSec < imgOv.startSec || globalTimeSec > imgOv.endSec) continue;
    const imgEl = imageMap.get(imgOv.url);
    if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) continue;

    const targetW = imgOv.scale * canvasW;
    const aspect = imgEl.naturalHeight / imgEl.naturalWidth;
    const targetH = targetW * aspect;
    const dx = imgOv.x * canvasW - targetW / 2;
    const dy = imgOv.y * canvasH - targetH / 2;

    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, imgOv.opacity));
    ctx.drawImage(imgEl, dx, dy, targetW, targetH);
    ctx.restore();
  }

  if (watermark.enabled && watermark.text.trim()) {
    const px = Math.round(watermark.fontSize * scaleFactor);
    const rtl = hasRtlChars(watermark.text);
    ctx.save();
    ctx.globalAlpha = Math.max(0.1, Math.min(1, watermark.opacity));
    ctx.font = `700 ${px}px ${rtl ? FONT_FAMILIES.arabic.css : FONT_FAMILIES.english_bold.css}`;
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 6 * scaleFactor;
    ctx.fillStyle = watermark.color || '#ffffff';
    ctx.fillText(watermark.text, watermark.x * canvasW, watermark.y * canvasH);
    ctx.restore();
  }
}

export function drawOverlaysCaptionsAndBar(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  totalDurationSec: number,
  overlays: TextOverlay[],
  stickers: StickerOverlay[],
  captions: CaptionSegment[],
  burnCaptions: boolean,
  showViralBar: boolean,
  bottomBannerEnabled = false,
  selectedOverlayId?: string | null
) {
  const scaleFactor = canvasW / 720;

  // Viral top progress bar
  if (showViralBar && totalDurationSec > 0) {
    const pct = Math.min(1, Math.max(0, globalTimeSec / totalDurationSec));
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(0, 0, canvasW, 6 * scaleFactor);
    ctx.fillStyle = '#ff5e3a';
    ctx.fillRect(0, 0, canvasW * pct, 6 * scaleFactor);
    ctx.restore();
  }

  // Animated Draggable Text Overlays
  for (const ov of overlays) {
    if (globalTimeSec < ov.startSec || globalTimeSec > ov.endSec) continue;
    const elapsed = globalTimeSec - ov.startSec;
    let alpha = 1;
    let scaleAnim = 1;
    let offsetY = 0;
    let displayTxt = ov.text;

    if (ov.animation === 'pop' && elapsed < 0.25) {
      scaleAnim = 0.65 + (elapsed / 0.25) * 0.42;
    } else if (ov.animation === 'slideUp' && elapsed < 0.3) {
      offsetY = (1 - elapsed / 0.3) * 26 * scaleFactor;
      alpha = elapsed / 0.3;
    } else if (ov.animation === 'fadeGlow') {
      alpha = Math.min(1, elapsed / 0.35);
    } else if (ov.animation === 'typewriter') {
      const chars = Math.max(
        1,
        Math.floor((elapsed / Math.max(0.6, (ov.endSec - ov.startSec) * 0.5)) * ov.text.length)
      );
      displayTxt = ov.text.slice(0, chars);
    }

    const fontSpec = FONT_FAMILIES[ov.fontFamily] || FONT_FAMILIES.english_bold;
    const isRtl = hasRtlChars(displayTxt) || Boolean(fontSpec.rtlDefault);
    const fontPx = Math.round(ov.fontSize * scaleFactor * scaleAnim);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${fontPx}px ${fontSpec.css}`;
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cx = ov.x * canvasW;
    const cy = ov.y * canvasH + offsetY;
    const metrics = ctx.measureText(displayTxt);
    const padX = 22 * scaleFactor;
    const padY = 12 * scaleFactor;
    const boxW = metrics.width + padX * 2;
    const boxH = fontPx * (isRtl ? 1.45 : 1.15) + padY * 2;

    if (ov.shadowBlur > 0) {
      ctx.shadowColor = ov.shadowColor || 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = ov.shadowBlur * scaleFactor;
    }

    if (ov.style === 'pill') {
      ctx.fillStyle = ov.bgColor;
      ctx.beginPath();
      ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 16 * scaleFactor);
      ctx.fill();
    } else if (ov.style === 'neon') {
      ctx.shadowColor = ov.shadowColor || '#ff5e3a';
      ctx.shadowBlur = Math.max(16, ov.shadowBlur) * scaleFactor;
    }

    if (ov.strokeWidth > 0 || ov.style === 'outline') {
      ctx.lineWidth = Math.max(ov.style === 'outline' ? 5 : 0, ov.strokeWidth) * scaleFactor;
      ctx.strokeStyle = ov.strokeColor || '#000000';
      ctx.strokeText(displayTxt, cx, cy);
    }

    ctx.fillStyle = ov.color;
    ctx.fillText(displayTxt, cx, cy);

    // Selection guide handle in preview when user selects/drags an overlay
    if (selectedOverlayId && selectedOverlayId === ov.id) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#2ad4e8';
      ctx.lineWidth = 2 * scaleFactor;
      ctx.setLineDash([6 * scaleFactor, 4 * scaleFactor]);
      ctx.strokeRect(cx - boxW / 2 - 4, cy - boxH / 2 - 4, boxW + 8, boxH + 8);
    }
    ctx.restore();
  }

  // Stickers
  for (const st of stickers) {
    if (globalTimeSec < st.startSec || globalTimeSec > st.endSec) continue;
    const bounce = st.bounce ? 1 + Math.sin(globalTimeSec * 8) * 0.08 : 1;
    const px = Math.round(st.size * scaleFactor * bounce);
    ctx.save();
    ctx.font = `${px}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.emoji, st.x * canvasW, st.y * canvasH);
    ctx.restore();
  }

  // Synced AI Captions (lifts cleanly above bottom headline banner if active)
  if (burnCaptions) {
    const activeCaption = captions.find(
      (c) => globalTimeSec >= c.startSec && globalTimeSec <= c.endSec
    );
    if (activeCaption) {
      const isRtl = hasRtlChars(activeCaption.text);
      const fontPx = Math.round((isRtl ? 27 : 26) * scaleFactor);
      ctx.save();
      ctx.font = `700 ${fontPx}px ${isRtl ? FONT_FAMILIES.urdu.css : FONT_FAMILIES.english_clean.css}`;
      ctx.direction = isRtl ? 'rtl' : 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const maxWidth = canvasW * 0.84;
      const lines = wrapText(ctx, activeCaption.text, maxWidth, 3);
      const lineHeight = fontPx * (isRtl ? 1.58 : 1.28);
      const totalH = lines.length * lineHeight + 18 * scaleFactor;
      const centerY = bottomBannerEnabled ? canvasH * 0.72 : canvasH * 0.83;

      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const boxW = Math.min(canvasW * 0.9, widest + 34 * scaleFactor);

      ctx.fillStyle = 'rgba(10, 12, 18, 0.84)';
      ctx.beginPath();
      ctx.roundRect(canvasW / 2 - boxW / 2, centerY - totalH / 2, boxW, totalH, 14 * scaleFactor);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      lines.forEach((line, idx) => {
        const y = centerY - ((lines.length - 1) * lineHeight) / 2 + idx * lineHeight;
        ctx.fillText(line, canvasW / 2, y);
      });
      ctx.restore();
    }
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}
