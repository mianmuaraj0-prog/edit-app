import {
  JACKET_STUDIO_FONTS,
  JacketDesignProject,
  JacketFontKey,
  JacketPanelConfig,
  JacketPhotoLayer,
  JacketSelectedItem,
  JacketTextLayer
} from '../types/jacketStudio';
import { hasRtlChars } from './canvasRenderer';

export type JacketRenderMode = 'editor_preview' | 'transparent_png' | 'jpg_preview';

export interface JacketSnapGuide {
  axis: 'x' | 'y';
  pos: number; // normalized 0..1
}

export interface RenderedLayerBounds {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  rotation: number;
}

export function getJacketPanelRect(
  canvasW: number,
  canvasH: number,
  panel: JacketPanelConfig
) {
  const widthRatio = Math.max(0.55, Math.min(1, panel.widthRatio));
  const heightRatio = Math.max(0.08, Math.min(0.44, panel.heightRatio));
  const boxW = canvasW * widthRatio;
  const boxH = canvasH * heightRatio;
  const baseX = (canvasW - boxW) / 2 + panel.offsetX * canvasW;
  const baseY =
    panel.id === 'top'
      ? panel.offsetY * canvasH
      : canvasH - boxH + panel.offsetY * canvasH;

  return {
    boxX: Math.max(-boxW * 0.2, Math.min(canvasW - boxW * 0.8, baseX)),
    boxY: Math.max(0, Math.min(canvasH - boxH, baseY)),
    boxW,
    boxH
  };
}

function buildPanelShapePath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  panel: JacketPanelConfig,
  scaleFactor: number
) {
  ctx.beginPath();
  if (panel.shapeStyle === 'rounded') {
    const r = Math.max(14, panel.cornerRadius || 24) * scaleFactor;
    ctx.roundRect(x, y, w, h, r);
  } else if (panel.shapeStyle === 'angled_news') {
    const cut = Math.min(48 * scaleFactor, w * 0.08);
    if (panel.id === 'top') {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h - cut * 0.45);
      ctx.lineTo(x + w - cut, y + h);
      ctx.lineTo(x + cut, y + h);
      ctx.lineTo(x, y + h - cut * 0.45);
      ctx.closePath();
    } else {
      ctx.moveTo(x + cut, y);
      ctx.lineTo(x + w - cut, y);
      ctx.lineTo(x + w, y + cut * 0.45);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + cut * 0.45);
      ctx.closePath();
    }
  } else if (panel.shapeStyle === 'arch_islamic') {
    const dip = Math.min(34 * scaleFactor, h * 0.2);
    if (panel.id === 'top') {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h - dip);
      ctx.quadraticCurveTo(x + w * 0.75, y + h + dip * 0.4, x + w * 0.5, y + h - dip * 0.2);
      ctx.quadraticCurveTo(x + w * 0.25, y + h + dip * 0.4, x, y + h - dip);
      ctx.closePath();
    } else {
      ctx.moveTo(x, y + dip);
      ctx.quadraticCurveTo(x + w * 0.25, y - dip * 0.4, x + w * 0.5, y + dip * 0.2);
      ctx.quadraticCurveTo(x + w * 0.75, y - dip * 0.4, x + w, y + dip);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    }
  } else if (panel.shapeStyle === 'ribbon') {
    const r = 18 * scaleFactor;
    const inset = 10 * scaleFactor;
    ctx.roundRect(x + inset, y + (panel.id === 'top' ? inset : 0), w - inset * 2, h - inset, r);
  } else {
    const r = (panel.cornerRadius || 0) * scaleFactor;
    if (r > 0) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  }
}

function drawIslamicPatternOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  panel: JacketPanelConfig,
  scaleFactor: number
) {
  if (panel.islamicPattern === 'none') return;
  ctx.save();
  ctx.strokeStyle = panel.patternColor || '#fbbf24';
  ctx.fillStyle = panel.patternColor || '#fbbf24';
  ctx.globalAlpha = Math.max(0.04, Math.min(0.65, panel.patternOpacity));
  ctx.lineWidth = 1.6 * scaleFactor;

  const tile = 54 * scaleFactor;

  if (panel.islamicPattern === 'geometric' || panel.islamicPattern === 'star_lattice') {
    for (let gy = y + tile * 0.4; gy < y + h; gy += tile) {
      for (let gx = x + tile * 0.4; gx < x + w; gx += tile) {
        const r = tile * 0.34;
        // 8-point Islamic Khatam star (two rotated squares)
        ctx.save();
        ctx.translate(gx, gy);
        ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        if (panel.islamicPattern === 'star_lattice') {
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  } else if (panel.islamicPattern === 'arabesque_arch') {
    const archW = 72 * scaleFactor;
    for (let gx = x; gx < x + w + archW; gx += archW) {
      ctx.beginPath();
      ctx.moveTo(gx, y + h);
      ctx.quadraticCurveTo(gx + archW * 0.5, y + h * 0.15, gx + archW, y + h);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(gx + archW * 0.5, y + h * 0.45, 7 * scaleFactor, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawSingleJacketPanel(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  panel: JacketPanelConfig,
  imageMap: Map<string, HTMLImageElement>,
  scaleFactor: number
) {
  if (!panel.visible) return;
  const { boxX, boxY, boxW, boxH } = getJacketPanelRect(canvasW, canvasH, panel);

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, panel.opacity));

  if (panel.glowEnabled && panel.glowBlur > 0) {
    ctx.shadowColor = panel.glowColor || panel.accentColor;
    ctx.shadowBlur = panel.glowBlur * scaleFactor;
  }

  buildPanelShapePath(ctx, boxX, boxY, boxW, boxH, panel, scaleFactor);

  if (panel.gradientEnabled) {
    const rad = ((panel.gradientAngle || 135) * Math.PI) / 180;
    const cx = boxX + boxW / 2;
    const cy = boxY + boxH / 2;
    const dx = Math.cos(rad) * boxW * 0.55;
    const dy = Math.sin(rad) * boxH * 0.65;
    const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    grad.addColorStop(0, panel.gradientColor1 || panel.bgColor);
    grad.addColorStop(1, panel.gradientColor2 || panel.bgColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = panel.bgColor;
  }
  ctx.fill();

  // Clip interior decorations cleanly to the jacket shape
  ctx.save();
  ctx.shadowBlur = 0;
  buildPanelShapePath(ctx, boxX, boxY, boxW, boxH, panel, scaleFactor);
  ctx.clip();

  if (panel.bgImageUrl) {
    const bgImg = imageMap.get(panel.bgImageUrl);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha *= Math.max(0.1, Math.min(1, panel.bgImageOpacity));
      const scale = Math.max(boxW / bgImg.naturalWidth, boxH / bgImg.naturalHeight);
      const dw = bgImg.naturalWidth * scale;
      const dh = bgImg.naturalHeight * scale;
      ctx.drawImage(bgImg, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
      ctx.restore();
    }
  }

  drawIslamicPatternOverlay(ctx, boxX, boxY, boxW, boxH, panel, scaleFactor);

  // Inner edge accent bar
  if (panel.accentBarWidth > 0) {
    ctx.fillStyle = panel.accentColor || '#fbbf24';
    const barH = panel.accentBarWidth * scaleFactor;
    const barY = panel.id === 'top' ? boxY + boxH - barH : boxY;
    ctx.fillRect(boxX, barY, boxW, barH);
  }
  ctx.restore();

  // Outer border
  if (panel.borderWidth > 0) {
    ctx.shadowBlur = 0;
    ctx.strokeStyle = panel.borderColor || panel.accentColor;
    ctx.lineWidth = panel.borderWidth * scaleFactor;
    buildPanelShapePath(ctx, boxX, boxY, boxW, boxH, panel, scaleFactor);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPhotoLayer(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  layer: JacketPhotoLayer,
  imageMap: Map<string, HTMLImageElement>,
  scaleFactor: number
): RenderedLayerBounds | null {
  if (!layer.visible) return null;
  const activeUrl = layer.useCutout && layer.cutoutUrl ? layer.cutoutUrl : layer.originalUrl;
  const img = imageMap.get(activeUrl) || imageMap.get(layer.originalUrl);
  if (!img || !img.complete || img.naturalWidth === 0) {
    const cx = layer.x * canvasW;
    const cy = layer.y * canvasH;
    const w = layer.scale * canvasW;
    return { id: layer.id, cx, cy, w, h: w, rotation: layer.rotation };
  }

  const sx = Math.max(0, layer.cropLeft) * img.naturalWidth;
  const sy = Math.max(0, layer.cropTop) * img.naturalHeight;
  const sw = Math.max(10, img.naturalWidth * (1 - layer.cropLeft - layer.cropRight));
  const sh = Math.max(10, img.naturalHeight * (1 - layer.cropTop - layer.cropBottom));

  const targetW = layer.scale * canvasW;
  const targetH = targetW * (sh / sw);
  const cx = layer.x * canvasW;
  const cy = layer.y * canvasH;

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, layer.opacity));
  ctx.translate(cx, cy);
  if (Math.abs(layer.rotation) > 0.1) {
    ctx.rotate((layer.rotation * Math.PI) / 180);
  }
  if (layer.flipX) {
    ctx.scale(-1, 1);
  }

  if (layer.glowEnabled && layer.glowBlur > 0) {
    ctx.shadowColor = layer.glowColor || '#facc15';
    ctx.shadowBlur = layer.glowBlur * scaleFactor;
  } else if (layer.shadowBlur > 0) {
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = layer.shadowBlur * scaleFactor;
    ctx.shadowOffsetY = 4 * scaleFactor;
  }

  const dx = -targetW / 2;
  const dy = -targetH / 2;

  if (layer.cropShape === 'circle') {
    const radius = Math.min(targetW, targetH) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, targetW, targetH);
    ctx.restore();

    if (layer.outlineWidth > 0) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = layer.outlineColor || '#ffffff';
      ctx.lineWidth = layer.outlineWidth * scaleFactor;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (layer.cropShape === 'rounded') {
    const r = 18 * scaleFactor;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(dx, dy, targetW, targetH, r);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, targetW, targetH);
    ctx.restore();

    if (layer.outlineWidth > 0) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = layer.outlineColor || '#ffffff';
      ctx.lineWidth = layer.outlineWidth * scaleFactor;
      ctx.beginPath();
      ctx.roundRect(dx, dy, targetW, targetH, r);
      ctx.stroke();
    }
  } else {
    // Free cutout: optionally stroke multi-offset silhouette outline if outlineWidth > 0
    if (layer.outlineWidth > 0) {
      ctx.save();
      const oPx = layer.outlineWidth * scaleFactor;
      ctx.shadowColor = layer.outlineColor || '#ffffff';
      ctx.shadowBlur = Math.max(2, oPx * 1.4);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      for (let a = 0; a < 4; a++) {
        const ox = Math.cos((a * Math.PI) / 2) * (oPx * 0.45);
        const oy = Math.sin((a * Math.PI) / 2) * (oPx * 0.45);
        ctx.drawImage(img, sx, sy, sw, sh, dx + ox, dy + oy, targetW, targetH);
      }
      ctx.restore();
    }
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, targetW, targetH);
  }

  ctx.restore();
  return { id: layer.id, cx, cy, w: targetW, h: targetH, rotation: layer.rotation };
}

function resolveJacketFontCss(fontKey: JacketFontKey): { css: string; rtlDefault?: boolean } {
  const found = JACKET_STUDIO_FONTS.find((f) => f.id === fontKey);
  return found || JACKET_STUDIO_FONTS[0];
}

function wrapStudioText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const out: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      out.push('');
      continue;
    }
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) out.push(line);
  }
  return out.length > 0 ? out : [''];
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  layer: JacketTextLayer,
  scaleFactor: number
): RenderedLayerBounds | null {
  if (!layer.visible || !layer.text.trim()) return null;

  const fontSpec = resolveJacketFontCss(layer.fontFamily);
  const isRtl = hasRtlChars(layer.text) || Boolean(fontSpec.rtlDefault);
  const fontPx = Math.round(layer.fontSize * scaleFactor);
  const fontStyle = `${layer.italic ? 'italic ' : ''}${layer.bold ? '700' : '400'}`;
  const maxW = Math.max(120 * scaleFactor, layer.maxWidthRatio * canvasW);

  ctx.save();
  ctx.font = `${fontStyle} ${fontPx}px ${fontSpec.css}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';

  const lines = wrapStudioText(ctx, layer.text, maxW);
  const lineHeight = fontPx * (isRtl ? 1.52 : 1.24);
  const widestLine = Math.max(40 * scaleFactor, ...lines.map((l) => ctx.measureText(l).width));
  const boxW = Math.min(maxW + 28 * scaleFactor, widestLine + (layer.bgPillEnabled ? 34 : 18) * scaleFactor);
  const boxH = lines.length * lineHeight + (layer.bgPillEnabled ? 18 : 10) * scaleFactor;

  const cx = layer.x * canvasW;
  const cy = layer.y * canvasH;

  ctx.globalAlpha = Math.max(0.05, Math.min(1, layer.opacity));
  ctx.translate(cx, cy);
  if (Math.abs(layer.rotation) > 0.1) {
    ctx.rotate((layer.rotation * Math.PI) / 180);
  }

  if (layer.bgPillEnabled) {
    ctx.save();
    ctx.fillStyle = layer.bgPillColor || '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 14 * scaleFactor);
    ctx.fill();
    ctx.restore();
  }

  if (layer.shadowBlur > 0) {
    ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = layer.shadowBlur * scaleFactor;
    ctx.shadowOffsetY = 2 * scaleFactor;
  }

  ctx.textAlign = layer.align;
  ctx.textBaseline = 'middle';
  const anchorX =
    layer.align === 'left'
      ? -boxW / 2 + 12 * scaleFactor
      : layer.align === 'right'
      ? boxW / 2 - 12 * scaleFactor
      : 0;

  let fillStyle: string | CanvasGradient = layer.color || '#ffffff';
  if (layer.gradientEnabled) {
    const grad = ctx.createLinearGradient(-boxW / 2, -boxH / 2, boxW / 2, boxH / 2);
    grad.addColorStop(0, layer.gradientStart || '#ffffff');
    grad.addColorStop(1, layer.gradientEnd || '#facc15');
    fillStyle = grad;
  }

  lines.forEach((line, idx) => {
    const ly = -((lines.length - 1) * lineHeight) / 2 + idx * lineHeight;
    if (layer.strokeWidth > 0) {
      ctx.lineWidth = layer.strokeWidth * scaleFactor;
      ctx.strokeStyle = layer.strokeColor || '#000000';
      ctx.lineJoin = 'round';
      ctx.strokeText(line, anchorX, ly);
    }
    ctx.fillStyle = fillStyle;
    ctx.fillText(line, anchorX, ly);
  });

  ctx.restore();
  return { id: layer.id, cx, cy, w: boxW, h: boxH, rotation: layer.rotation };
}

export function renderJacketDesignCanvas(opts: {
  ctx: CanvasRenderingContext2D;
  canvasW: number;
  canvasH: number;
  project: JacketDesignProject;
  imageMap: Map<string, HTMLImageElement>;
  mode: JacketRenderMode;
  selectedItem?: JacketSelectedItem;
  showGrid?: boolean;
  snapGuides?: JacketSnapGuide[];
}): Map<string, RenderedLayerBounds> {
  const { ctx, canvasW, canvasH, project, imageMap, mode, selectedItem, showGrid, snapGuides } = opts;
  const scaleFactor = canvasW / 720;
  const boundsMap = new Map<string, RenderedLayerBounds>();

  // 1. CRITICAL: Always clear canvas to pure alpha 0 first!
  ctx.clearRect(0, 0, canvasW, canvasH);

  // Only fill background when explicitly exporting a JPG preview
  if (mode === 'jpg_preview') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(0.5, '#1e293b');
    bgGrad.addColorStop(1, '#090b10');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Helpful label inside center preview of JPG export
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.font = `600 ${Math.round(22 * scaleFactor)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TRANSPARENT VIDEO AREA IN PNG', canvasW / 2, canvasH / 2);
    ctx.restore();
  }

  // Optional editor-only snap grid overlay
  if (mode === 'editor_preview' && showGrid) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    const cols = 12;
    const rows = 20;
    for (let i = 1; i < cols; i++) {
      const gx = (canvasW * i) / cols;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, canvasH);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const gy = (canvasH * j) / rows;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(canvasW, gy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Top & Bottom Jackets
  drawSingleJacketPanel(ctx, canvasW, canvasH, project.topJacket, imageMap, scaleFactor);
  drawSingleJacketPanel(ctx, canvasW, canvasH, project.bottomJacket, imageMap, scaleFactor);

  // 3. Photo & Text Layers in explicit layerOrder
  const photoMap = new Map(project.photos.map((p) => [p.id, p]));
  const textMap = new Map(project.texts.map((t) => [t.id, t]));
  const orderedIds = [
    ...project.layerOrder,
    ...project.photos.map((p) => p.id).filter((id) => !project.layerOrder.includes(id)),
    ...project.texts.map((t) => t.id).filter((id) => !project.layerOrder.includes(id))
  ];

  for (const id of orderedIds) {
    const photo = photoMap.get(id);
    if (photo) {
      const b = drawPhotoLayer(ctx, canvasW, canvasH, photo, imageMap, scaleFactor);
      if (b) boundsMap.set(id, b);
      continue;
    }
    const textLayer = textMap.get(id);
    if (textLayer) {
      const b = drawTextLayer(ctx, canvasW, canvasH, textLayer, scaleFactor);
      if (b) boundsMap.set(id, b);
    }
  }

  // 4. Editor-only selection handles & alignment snap guides (never exported!)
  if (mode === 'editor_preview') {
    if (snapGuides && snapGuides.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#2ad4e8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      for (const g of snapGuides) {
        ctx.beginPath();
        if (g.axis === 'x') {
          ctx.moveTo(g.pos * canvasW, 0);
          ctx.lineTo(g.pos * canvasW, canvasH);
        } else {
          ctx.moveTo(0, g.pos * canvasH);
          ctx.lineTo(canvasW, g.pos * canvasH);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    if (selectedItem?.type === 'top' && project.topJacket.visible) {
      const r = getJacketPanelRect(canvasW, canvasH, project.topJacket);
      ctx.save();
      ctx.strokeStyle = '#ff5e3a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(r.boxX + 1, r.boxY + 1, r.boxW - 2, r.boxH - 2);
      ctx.fillStyle = '#ff5e3a';
      ctx.beginPath();
      ctx.roundRect(r.boxX + r.boxW / 2 - 26, r.boxY + r.boxH - 6, 52, 6, 99);
      ctx.fill();
      ctx.restore();
    } else if (selectedItem?.type === 'bottom' && project.bottomJacket.visible) {
      const r = getJacketPanelRect(canvasW, canvasH, project.bottomJacket);
      ctx.save();
      ctx.strokeStyle = '#2ad4e8';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(r.boxX + 1, r.boxY + 1, r.boxW - 2, r.boxH - 2);
      ctx.fillStyle = '#2ad4e8';
      ctx.beginPath();
      ctx.roundRect(r.boxX + r.boxW / 2 - 26, r.boxY, 52, 6, 99);
      ctx.fill();
      ctx.restore();
    } else if (selectedItem?.type === 'layer') {
      const b = boundsMap.get(selectedItem.id);
      if (b) {
        ctx.save();
        ctx.translate(b.cx, b.cy);
        if (Math.abs(b.rotation) > 0.1) ctx.rotate((b.rotation * Math.PI) / 180);
        ctx.strokeStyle = '#2ad4e8';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(-b.w / 2 - 4, -b.h / 2 - 4, b.w + 8, b.h + 8);
        ctx.setLineDash([]);

        // Corner resize handle (bottom-right)
        ctx.fillStyle = '#2ad4e8';
        ctx.beginPath();
        ctx.arc(b.w / 2 + 4, b.h / 2 + 4, 7, 0, Math.PI * 2);
        ctx.fill();

        // Top rotate handle
        ctx.beginPath();
        ctx.moveTo(0, -b.h / 2 - 4);
        ctx.lineTo(0, -b.h / 2 - 22);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(0, -b.h / 2 - 24, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  return boundsMap;
}

export async function exportJacketImageBlob(opts: {
  project: JacketDesignProject;
  width: number;
  height: number;
  format: 'png' | 'jpg';
}): Promise<{ blob: Blob; url: string; fileName: string }> {
  const { project, width, height, format } = opts;

  const urls = new Set<string>();
  if (project.topJacket.bgImageUrl) urls.add(project.topJacket.bgImageUrl);
  if (project.bottomJacket.bgImageUrl) urls.add(project.bottomJacket.bgImageUrl);
  for (const p of project.photos) {
    if (p.visible) {
      urls.add(p.useCutout && p.cutoutUrl ? p.cutoutUrl : p.originalUrl);
    }
  }

  const imageMap = new Map<string, HTMLImageElement>();
  await Promise.all(
    Array.from(urls).map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            imageMap.set(url, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  );

  // Ensure Google fonts are ready before drawing final export resolution
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: format === 'png' });
  if (!ctx) throw new Error('Could not create export canvas.');

  renderJacketDesignCanvas({
    ctx,
    canvasW: width,
    canvasH: height,
    project,
    imageMap,
    mode: format === 'png' ? 'transparent_png' : 'jpg_preview'
  });

  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Failed to encode ${format.toUpperCase()} image.`))),
      mime,
      format === 'jpg' ? 0.94 : undefined
    );
  });

  const safeName = (project.name || 'ClipCraft_Jacket')
    .replace(/[^a-z0-9_-]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);

  return {
    blob,
    url: URL.createObjectURL(blob),
    fileName: `${safeName || 'ClipCraft_Jacket'}_${width}x${height}.${format}`
  };
}
