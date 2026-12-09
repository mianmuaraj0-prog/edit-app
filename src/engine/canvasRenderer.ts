import {
  AiEnhancementSettings,
  CaptionSegment,
  ColorFilter,
  ParticleEffectType,
  StickerOverlay,
  TextOverlay,
  VideoClip
} from '../types/editor';

export function buildFilterString(clip: VideoClip, autoColor: boolean): string {
  const b = autoColor ? clip.brightnessBoost : 1;
  const c = autoColor ? clip.contrastBoost : 1;
  const s = autoColor ? clip.saturationBoost : 1;
  const autoPart = autoColor ? `brightness(${b.toFixed(2)}) contrast(${c.toFixed(2)}) saturate(${s.toFixed(2)}) ` : '';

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
  globalTimeSec: number
) {
  const vw = video.videoWidth || canvasW;
  const vh = video.videoHeight || canvasH;
  if (vw === 0 || vh === 0) return;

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
    slideOffsetX = (1 - transP) * canvasW * 0.42;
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
    ? Math.max(canvasW / vw, canvasH / vh) * zoomScale
    : Math.min(canvasW / vw, canvasH / vh) * zoomScale;

  const drawW = vw * baseScale;
  const drawH = vh * baseScale;

  // Subject focus tracking (anchor crop around focusX, focusY without exposing black bars)
  const fx = enhancements.autoFaceFocus ? clip.focusX : 0.5;
  const fy = enhancements.autoFaceFocus ? clip.focusY : 0.5;
  let dx = canvasW / 2 - fx * drawW + slideOffsetX + shakeX;
  let dy = canvasH / 2 - fy * drawH + shakeY;

  if (cropToFill) {
    dx = Math.min(0, Math.max(canvasW - drawW, dx)) + slideOffsetX + shakeX;
    dy = Math.min(0, Math.max(canvasH - drawH, dy)) + shakeY;
  }

  ctx.save();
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

  // Fade black transition
  if (clip.transitionIn === 'fadeBlack' && transP < 1) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${1 - transP})`;
    ctx.fillRect(0, 0, canvasW, canvasH);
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
    const y = ((seed * 31.7 + t * (type === 'embers' ? -65 : 55)) % 100 + 100) % 100 * 0.01 * h;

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
  showViralBar: boolean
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

  // Animated Text Overlays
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
      const chars = Math.max(1, Math.floor((elapsed / Math.max(0.6, (ov.endSec - ov.startSec) * 0.5)) * ov.text.length));
      displayTxt = ov.text.slice(0, chars);
    }

    const fontPx = Math.round(ov.fontSize * scaleFactor * scaleAnim);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${fontPx}px "Space Grotesk", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cx = ov.x * canvasW;
    const cy = ov.y * canvasH + offsetY;
    const metrics = ctx.measureText(displayTxt);
    const padX = 22 * scaleFactor;
    const padY = 12 * scaleFactor;
    const boxW = metrics.width + padX * 2;
    const boxH = fontPx + padY * 2;

    if (ov.style === 'pill') {
      ctx.fillStyle = ov.bgColor;
      ctx.beginPath();
      ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 16 * scaleFactor);
      ctx.fill();
      ctx.fillStyle = ov.color;
      ctx.fillText(displayTxt, cx, cy);
    } else if (ov.style === 'neon') {
      ctx.shadowColor = '#ff5e3a';
      ctx.shadowBlur = 18 * scaleFactor;
      ctx.fillStyle = ov.color;
      ctx.fillText(displayTxt, cx, cy);
    } else if (ov.style === 'outline') {
      ctx.lineWidth = 6 * scaleFactor;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(displayTxt, cx, cy);
      ctx.fillStyle = ov.color;
      ctx.fillText(displayTxt, cx, cy);
    } else {
      ctx.fillStyle = ov.color;
      ctx.fillText(displayTxt, cx, cy);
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

  // Synced AI Captions
  if (burnCaptions) {
    const activeCaption = captions.find(
      (c) => globalTimeSec >= c.startSec && globalTimeSec <= c.endSec
    );
    if (activeCaption) {
      const fontPx = Math.round(28 * scaleFactor);
      ctx.save();
      ctx.font = `700 ${fontPx}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const maxWidth = canvasW * 0.84;
      const lines = wrapText(ctx, activeCaption.text, maxWidth);
      const lineHeight = fontPx * 1.28;
      const totalH = lines.length * lineHeight + 18 * scaleFactor;
      const centerY = canvasH * 0.82;

      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const boxW = Math.min(canvasW * 0.9, widest + 34 * scaleFactor);

      ctx.fillStyle = 'rgba(10, 12, 18, 0.82)';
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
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
  return lines.slice(0, 3);
}
