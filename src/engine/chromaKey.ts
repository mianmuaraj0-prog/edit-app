import { ChromaKeySettings } from '../types/editor';

let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function getScratch(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  if (!scratchCtx) return null;
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  return { canvas: scratchCanvas, ctx: scratchCtx };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0, 210, 0];
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 200;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return [r, g, b];
}

/**
 * Draws a video frame onto a target CanvasRenderingContext2D with real pixel-level
 * Green Screen / Blue Screen / Custom Chroma Key transparency and spill suppression.
 */
export function drawChromaKeyedVideo(
  targetCtx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  dx: number,
  dy: number,
  drawW: number,
  drawH: number,
  chroma: ChromaKeySettings
) {
  const vw = video.videoWidth || 360;
  const vh = video.videoHeight || 640;
  // Cap scratch buffer to keep preview & export snappy on mobile
  const scale = Math.min(1, 360 / Math.max(vw, vh));
  const sw = Math.max(2, Math.round(vw * scale));
  const sh = Math.max(2, Math.round(vh * scale));

  const scratch = getScratch(sw, sh);
  if (!scratch) {
    targetCtx.drawImage(video, dx, dy, drawW, drawH);
    return;
  }

  scratch.ctx.clearRect(0, 0, sw, sh);
  scratch.ctx.drawImage(video, 0, 0, sw, sh);

  const imgData = scratch.ctx.getImageData(0, 0, sw, sh);
  const data = imgData.data;

  let kr = 0;
  let kg = 215;
  let kb = 0;
  if (chroma.keyColor === 'blue') {
    kr = 15;
    kg = 70;
    kb = 225;
  } else if (chroma.keyColor === 'custom') {
    [kr, kg, kb] = hexToRgb(chroma.customHex);
  }

  const sim = Math.max(0.08, Math.min(0.7, chroma.similarity)) * 442; // scaled to Euclidean RGB distance (max ~441.67)
  const smooth = Math.max(0.02, Math.min(0.3, chroma.smoothness)) * 442;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Boost green-dominance discrimination when keying green screen
    const isStrongGreen = chroma.keyColor === 'green' && g > r * 1.15 && g > b * 1.15;
    const dr = r - kr;
    const dg = g - kg;
    const db = b - kb;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);

    if (dist < sim || (isStrongGreen && dist < sim * 1.25)) {
      data[i + 3] = 0;
    } else if (dist < sim + smooth) {
      const alphaFactor = (dist - sim) / smooth;
      data[i + 3] = Math.round(data[i + 3] * Math.max(0, Math.min(1, alphaFactor)));
      // Spill suppression on semi-transparent edges
      if (chroma.keyColor === 'green' && g > Math.max(r, b)) {
        data[i + 1] = Math.round((r + b) * 0.5);
      }
    }
  }

  scratch.ctx.putImageData(imgData, 0, 0);
  targetCtx.drawImage(scratch.canvas, dx, dy, drawW, drawH);
}
