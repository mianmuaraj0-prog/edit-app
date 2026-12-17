export interface BackgroundRemovalResult {
  originalDataUrl: string;
  cutoutDataUrl: string;
  methodLabel: string;
}

interface MediaPipeMask {
  width: number;
  height: number;
  getAsFloat32Array?: () => Float32Array;
  getAsUint8Array?: () => Uint8Array;
}

interface MediaPipeSegmenter {
  segment: (image: HTMLImageElement | HTMLCanvasElement) => {
    confidenceMasks?: MediaPipeMask[];
    categoryMask?: MediaPipeMask;
    close?: () => void;
  };
}

let cachedSegmenterPromise: Promise<MediaPipeSegmenter | null> | null = null;

async function getMediaPipeSegmenter(): Promise<MediaPipeSegmenter | null> {
  if (cachedSegmenterPromise) return cachedSegmenterPromise;

  cachedSegmenterPromise = (async () => {
    try {
      const visionUrl = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm';
      const visionMod = (await import(/* @vite-ignore */ visionUrl)) as {
        FilesetResolver: {
          forVisionTasks: (wasmPath: string) => Promise<unknown>;
        };
        ImageSegmenter: {
          createFromOptions: (
            wasmFileset: unknown,
            options: Record<string, unknown>
          ) => Promise<MediaPipeSegmenter>;
        };
      };

      const wasmFileset = await visionMod.FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );

      const segmenter = await visionMod.ImageSegmenter.createFromOptions(wasmFileset, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
          delegate: 'GPU'
        },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true
      });

      return segmenter;
    } catch {
      // Try CPU delegate before falling back to local CV matting
      try {
        const visionUrl = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm';
        const visionMod = (await import(/* @vite-ignore */ visionUrl)) as {
          FilesetResolver: {
            forVisionTasks: (wasmPath: string) => Promise<unknown>;
          };
          ImageSegmenter: {
            createFromOptions: (
              wasmFileset: unknown,
              options: Record<string, unknown>
            ) => Promise<MediaPipeSegmenter>;
          };
        };
        const wasmFileset = await visionMod.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        return await visionMod.ImageSegmenter.createFromOptions(wasmFileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
            delegate: 'CPU'
          },
          runningMode: 'IMAGE',
          outputCategoryMask: false,
          outputConfidenceMasks: true
        });
      } catch {
        return null;
      }
    }
  })();

  return cachedSegmenterPromise;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode uploaded photo.'));
    img.src = src;
  });
}

export async function fileToNormalizedDataUrl(file: File, maxEdge = 1280): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function trimTransparentBounds(source: HTMLCanvasElement): string {
  const w = source.width;
  const h = source.height;
  const ctx = source.getContext('2d', { willReadFrequently: true });
  if (!ctx) return source.toDataURL('image/png');
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = data[(y * w + x) * 4 + 3];
      if (a > 16) {
        found = true;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!found) return source.toDataURL('image/png');
  const pad = Math.round(Math.max(w, h) * 0.02);
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(w - 1, maxX + pad);
  maxY = Math.min(h - 1, maxY + pad);

  const cw = Math.max(1, maxX - minX + 1);
  const ch = Math.max(1, maxY - minY + 1);
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const outCtx = out.getContext('2d');
  if (!outCtx) return source.toDataURL('image/png');
  outCtx.drawImage(source, minX, minY, cw, ch, 0, 0, cw, ch);
  return out.toDataURL('image/png');
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Real foreground border-flood + portrait prior alpha matting fallback when offline / WASM unavailable.
 */
function segmentPortraitFallback(img: HTMLImageElement, edgeTightness: number): string {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return img.src;
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // Sample outer border pixels to build background palette clusters
  const bgSamples: Array<[number, number, number]> = [];
  const sampleStep = Math.max(1, Math.floor(Math.min(w, h) / 48));
  for (let x = 0; x < w; x += sampleStep) {
    const topIdx = x * 4;
    const botIdx = ((h - 1) * w + x) * 4;
    bgSamples.push([data[topIdx], data[topIdx + 1], data[topIdx + 2]]);
    bgSamples.push([data[botIdx], data[botIdx + 1], data[botIdx + 2]]);
  }
  for (let y = 0; y < h; y += sampleStep) {
    const leftIdx = y * w * 4;
    const rightIdx = (y * w + (w - 1)) * 4;
    bgSamples.push([data[leftIdx], data[leftIdx + 1], data[leftIdx + 2]]);
    bgSamples.push([data[rightIdx], data[rightIdx + 1], data[rightIdx + 2]]);
  }

  const distThreshold = 58 - edgeTightness * 22;
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const minBgDist = (r: number, g: number, b: number) => {
    let best = 999;
    for (let i = 0; i < bgSamples.length; i++) {
      const s = bgSamples[i];
      const d = Math.hypot(r - s[0], g - s[1], b - s[2]);
      if (d < best) best = d;
    }
    return best;
  };

  // Seed flood fill from outer edges
  const tryPush = (px: number, py: number) => {
    if (px < 0 || py < 0 || px >= w || py >= h) return;
    const p = py * w + px;
    if (visited[p]) return;
    visited[p] = 1;
    const i4 = p * 4;
    const r = data[i4];
    const g = data[i4 + 1];
    const b = data[i4 + 2];

    // Protect skin tones near center
    const cxNorm = Math.abs(px / w - 0.5);
    const cyNorm = Math.abs(py / h - 0.45);
    const inCenterZone = cxNorm < 0.28 && cyNorm < 0.35;
    const isSkin = r > 85 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 12;

    const d = minBgDist(r, g, b);
    const thresh = inCenterZone && isSkin ? distThreshold * 0.45 : distThreshold;
    if (d <= thresh) {
      isBg[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    const px = p % w;
    const py = (p - px) / w;
    tryPush(px + 1, py);
    tryPush(px - 1, py);
    tryPush(px, py + 1);
    tryPush(px, py - 1);
  }

  // Apply alpha + soft 1px feather around foreground edges
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (isBg[p]) {
        data[p * 4 + 3] = 0;
      } else {
        let bgNeighbors = 0;
        if (x > 0 && isBg[p - 1]) bgNeighbors++;
        if (x < w - 1 && isBg[p + 1]) bgNeighbors++;
        if (y > 0 && isBg[p - w]) bgNeighbors++;
        if (y < h - 1 && isBg[p + w]) bgNeighbors++;
        if (bgNeighbors > 0) {
          data[p * 4 + 3] = Math.round(255 * (1 - bgNeighbors * 0.16));
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return trimTransparentBounds(canvas);
}

export async function removePhotoBackground(
  sourceDataUrl: string,
  edgeTightness = 0.45
): Promise<{ cutoutDataUrl: string; methodLabel: string }> {
  const img = await loadImage(sourceDataUrl);
  const w = img.naturalWidth;
  const h = img.naturalHeight;

  const segmenter = await getMediaPipeSegmenter();
  if (segmenter) {
    try {
      const res = segmenter.segment(img);
      const mask = res.confidenceMasks?.[0] || res.categoryMask;
      if (mask) {
        const floatArr = mask.getAsFloat32Array ? mask.getAsFloat32Array() : null;
        const uintArr = !floatArr && mask.getAsUint8Array ? mask.getAsUint8Array() : null;

        if (floatArr || uintArr) {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const px = imgData.data;

            const lowEdge = 0.22 + edgeTightness * 0.25;
            const highEdge = Math.min(0.92, lowEdge + 0.3);

            const mw = mask.width;
            const mh = mask.height;

            for (let y = 0; y < h; y++) {
              const my = Math.min(mh - 1, Math.floor((y / h) * mh));
              for (let x = 0; x < w; x++) {
                const mx = Math.min(mw - 1, Math.floor((x / w) * mw));
                const mIdx = my * mw + mx;
                const conf = floatArr ? floatArr[mIdx] : uintArr![mIdx] > 0 ? 1 : 0;
                const alpha = smoothstep(lowEdge, highEdge, conf);
                const pIdx = (y * w + x) * 4;
                px[pIdx + 3] = Math.round(px[pIdx + 3] * alpha);
              }
            }

            ctx.putImageData(imgData, 0, 0);
            res.close?.();
            return {
              cutoutDataUrl: trimTransparentBounds(canvas),
              methodLabel: 'MediaPipe AI Selfie Segmentation'
            };
          }
        }
      }
      res.close?.();
    } catch {
      // Fallback below
    }
  }

  return {
    cutoutDataUrl: segmentPortraitFallback(img, edgeTightness),
    methodLabel: 'Edge-Aware Portrait Cutout'
  };
}
