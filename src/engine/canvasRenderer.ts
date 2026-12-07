import { CaptionSegment, ColorFilter, TextOverlay, TransitionType } from '../types/editor';

export function getCssFilter(filter: ColorFilter): string {
  switch (filter) {
    case 'vibrant':
      return 'saturate(1.32) contrast(1.08) brightness(1.03)';
    case 'cinemaWarm':
      return 'sepia(0.18) saturate(1.18) contrast(1.12)';
    case 'crispCool':
      return 'hue-rotate(-8deg) saturate(1.12) contrast(1.08) brightness(1.04)';
    case 'punchy':
      return 'contrast(1.26) saturate(1.15)';
    case 'bw':
      return 'grayscale(1) contrast(1.18)';
    case 'natural':
    default:
      return 'none';
  }
}

export function drawVideoFitted(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  canvasW: number,
  canvasH: number,
  cropToFill: boolean,
  filter: ColorFilter,
  alpha = 1,
  offsetX = 0,
  zoomScale = 1
) {
  const vw = video.videoWidth || canvasW;
  const vh = video.videoHeight || canvasH;
  if (vw === 0 || vh === 0) return;

  const scale = cropToFill
    ? Math.max(canvasW / vw, canvasH / vh) * zoomScale
    : Math.min(canvasW / vw, canvasH / vh) * zoomScale;

  const drawW = vw * scale;
  const drawH = vh * scale;
  const dx = (canvasW - drawW) / 2 + offsetX;
  const dy = (canvasH - drawH) / 2;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.filter = getCssFilter(filter);
  ctx.drawImage(video, dx, dy, drawW, drawH);
  ctx.restore();
}

export function drawTransitionEffect(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  canvasW: number,
  canvasH: number,
  cropToFill: boolean,
  filter: ColorFilter,
  transition: TransitionType,
  progress: number // 0..1 into clip start
) {
  const p = Math.max(0, Math.min(1, progress));
  switch (transition) {
    case 'crossfade':
      drawVideoFitted(ctx, video, canvasW, canvasH, cropToFill, filter, p);
      break;
    case 'fadeBlack':
      drawVideoFitted(ctx, video, canvasW, canvasH, cropToFill, filter, 1);
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${1 - p})`;
      ctx.fillRect(0, 0, canvasW, canvasH);
      ctx.restore();
      break;
    case 'slideLeft':
      drawVideoFitted(ctx, video, canvasW, canvasH, cropToFill, filter, 1, (1 - p) * canvasW * 0.45);
      break;
    case 'zoomPop':
      drawVideoFitted(ctx, video, canvasW, canvasH, cropToFill, filter, Math.min(1, p * 1.4), 0, 1.18 - p * 0.18);
      break;
    case 'none':
    default:
      drawVideoFitted(ctx, video, canvasW, canvasH, cropToFill, filter, 1);
      break;
  }
}

export function drawTextOverlaysAndCaptions(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  overlays: TextOverlay[],
  captions: CaptionSegment[],
  burnCaptions: boolean
) {
  const scaleFactor = canvasW / 720;

  // Draw user text overlays
  for (const ov of overlays) {
    if (globalTimeSec < ov.startSec || globalTimeSec > ov.endSec) continue;
    const fontPx = Math.round(ov.fontSize * scaleFactor);
    ctx.save();
    ctx.font = `700 ${fontPx}px "Space Grotesk", "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const cx = ov.x * canvasW;
    const cy = ov.y * canvasH;
    const metrics = ctx.measureText(ov.text);
    const padX = 22 * scaleFactor;
    const padY = 12 * scaleFactor;
    const boxW = metrics.width + padX * 2;
    const boxH = fontPx + padY * 2;

    if (ov.style === 'pill') {
      ctx.fillStyle = ov.bgColor;
      roundRect(ctx, cx - boxW / 2, cy - boxH / 2, boxW, boxH, 16 * scaleFactor);
      ctx.fill();
      ctx.fillStyle = ov.color;
      ctx.fillText(ov.text, cx, cy);
    } else if (ov.style === 'neon') {
      ctx.shadowColor = '#ff5e3a';
      ctx.shadowBlur = 18 * scaleFactor;
      ctx.fillStyle = ov.color;
      ctx.fillText(ov.text, cx, cy);
    } else if (ov.style === 'outline') {
      ctx.lineWidth = 6 * scaleFactor;
      ctx.strokeStyle = '#000000';
      ctx.strokeText(ov.text, cx, cy);
      ctx.fillStyle = ov.color;
      ctx.fillText(ov.text, cx, cy);
    } else {
      ctx.fillStyle = ov.color;
      ctx.fillText(ov.text, cx, cy);
    }
    ctx.restore();
  }

  // Draw active AI Caption subtitle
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
      const centerY = canvasH * 0.83;

      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const boxW = Math.min(canvasW * 0.9, widest + 34 * scaleFactor);

      ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
      roundRect(ctx, canvasW / 2 - boxW / 2, centerY - totalH / 2, boxW, totalH, 14 * scaleFactor);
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

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
