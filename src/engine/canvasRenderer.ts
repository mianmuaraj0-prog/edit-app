import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  ColorFilter,
  CustomFontAsset,
  DEFAULT_CAPTION_STYLE,
  FONT_FAMILIES,
  FrameSystemConfig,
  HeadlineBannerConfig,
  ImageOverlay,
  MotionGraphicItem,
  ParticleEffectType,
  ProgressBarConfig,
  SideOverlaySlotConfig,
  StickerOverlay,
  TextOverlay,
  VideoClip,
  VideoOverlayClip
} from '../types/editor';
import { resolveFontSpec } from '../services/fontService';
import { drawChromaKeyedVideo } from './chromaKey';

export function hasRtlChars(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}

function applyCenterRotation(ctx: CanvasRenderingContext2D, cx: number, cy: number, deg?: number) {
  if (!deg || Math.abs(deg) < 0.1) return;
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.translate(-cx, -cy);
}

export function buildFilterString(clip: VideoClip, autoColor: boolean): string {
  const bBase = clip.brightnessBoost || 1;
  const cBase = clip.contrastBoost || 1;
  const sBase = clip.saturationBoost || 1;

  // When AI Color Grade is enabled, gently lift neutral exposure/contrast/richness for a filmic base
  const b = autoColor ? Math.max(0.8, Math.min(1.45, bBase === 1 ? 1.04 : bBase)) : bBase;
  const c = autoColor ? Math.max(0.85, Math.min(1.5, cBase === 1 ? 1.12 : cBase)) : cBase;
  const s = autoColor ? Math.max(0.65, Math.min(1.5, sBase === 1 ? 1.1 : sBase)) : sBase;

  const basePart =
    Math.abs(b - 1) > 0.005 || Math.abs(c - 1) > 0.005 || Math.abs(s - 1) > 0.005
      ? `brightness(${b.toFixed(2)}) contrast(${c.toFixed(2)}) saturate(${s.toFixed(2)}) `
      : '';

  const look: Record<ColorFilter, string> = {
    natural: autoColor ? 'contrast(1.04) saturate(1.05)' : '',
    vibrant: 'brightness(1.03) saturate(1.28) contrast(1.10)',
    cinemaWarm: 'sepia(0.14) brightness(1.03) saturate(1.16) contrast(1.18)',
    cinemaTeal: 'hue-rotate(-10deg) brightness(1.02) saturate(1.22) contrast(1.20)',
    cinemaHdr: 'brightness(1.05) contrast(1.24) saturate(1.18)',
    crispCool: 'hue-rotate(-7deg) brightness(1.03) saturate(1.14) contrast(1.12)',
    punchy: 'brightness(1.02) contrast(1.26) saturate(1.18)',
    islamicGold: 'sepia(0.15) brightness(1.05) saturate(1.16) contrast(1.10)',
    gamingNeon: 'brightness(1.04) saturate(1.38) contrast(1.24)',
    bw: 'grayscale(1) brightness(1.04) contrast(1.26)'
  };

  const combined = `${basePart}${look[clip.filter] || ''}`.trim();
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

  const rad = ((bg.gradientAngle || 170) * Math.PI) / 180;
  const x2 = canvasW * 0.5 + Math.cos(rad) * canvasW * 0.6;
  const y2 = canvasH * 0.5 + Math.sin(rad) * canvasH * 0.6;
  const grad = ctx.createLinearGradient(
    canvasW * 0.5 - (x2 - canvasW * 0.5),
    canvasH * 0.5 - (y2 - canvasH * 0.5),
    x2,
    y2
  );
  grad.addColorStop(0, bg.gradientStart || '#062c22');
  grad.addColorStop(1, bg.gradientEnd || '#0b0d12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.restore();
}

export function getJacketBoxRect(
  canvasW: number,
  canvasH: number,
  banner: HeadlineBannerConfig,
  position: 'top' | 'bottom'
) {
  const scaleFactor = canvasW / 720;
  const stretch = banner.fullWidthStretch !== false;
  const marginX = stretch ? 0 : 24 * scaleFactor;
  const boxW = canvasW - marginX * 2;
  const edgeOffset = stretch ? 0 : 22 * scaleFactor;
  const ratio = Math.max(
    0.08,
    Math.min(0.38, banner.heightRatio ?? 0.175 * Math.max(0.7, Math.min(1.9, banner.heightScale ?? 1)))
  );
  const boxH = canvasH * ratio;
  const yNudge = (banner.offsetY ?? 0) * canvasH;
  const rawY = position === 'top' ? edgeOffset + yNudge : canvasH - boxH - edgeOffset + yNudge;
  const boxY = Math.max(0, Math.min(canvasH - boxH, rawY));
  return { boxX: marginX, boxY, boxW, boxH, stretch };
}

export function getVideoBoxRect(
  canvasW: number,
  canvasH: number,
  background?: BackgroundConfig,
  frame?: FrameSystemConfig
) {
  const topRect =
    frame?.topBanner?.enabled ? getJacketBoxRect(canvasW, canvasH, frame.topBanner, 'top') : null;
  const bottomRect =
    frame?.bottomBanner?.enabled ? getJacketBoxRect(canvasW, canvasH, frame.bottomBanner, 'bottom') : null;

  const safeTopY = topRect ? Math.min(canvasH * 0.65, topRect.boxY + topRect.boxH) : 0;
  const safeBottomY = bottomRect ? Math.max(safeTopY + canvasH * 0.2, bottomRect.boxY) : canvasH;
  const availH = Math.max(canvasH * 0.2, safeBottomY - safeTopY);
  const availCenterY = safeTopY + availH / 2;

  const vScale = background ? Math.max(0.35, Math.min(1, background.videoScale)) : 1;
  const vHeightMult =
    frame
      ? Math.max(0.35, Math.min(1, background?.videoHeightScale ?? 1))
      : background?.videoHeightScale ?? (vScale >= 0.99 ? 1 : vScale * 0.88);
  const vOffsetX = background ? (background.videoOffsetX || 0) * canvasW : 0;
  const vOffsetY = background ? background.videoOffsetY * canvasH : 0;

  const boxW = canvasW * vScale;
  const boxH = frame
    ? availH * vHeightMult
    : vScale >= 0.99 && !background?.videoHeightScale
    ? canvasH
    : canvasH * Math.max(0.3, Math.min(1, vHeightMult));
  const boxX = (canvasW - boxW) / 2 + vOffsetX;
  const boxY = (frame ? availCenterY : canvasH / 2) - boxH / 2 + vOffsetY;
  return { boxX, boxY, boxW, boxH, vScale, safeTopY, safeBottomY, availH };
}

export interface OutgoingClipSource {
  source: HTMLVideoElement | HTMLCanvasElement;
  clip: VideoClip;
}

function drawFittedClipMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLVideoElement | HTMLCanvasElement,
  clip: VideoClip,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  cropToFill: boolean,
  enhancements: AiEnhancementSettings,
  zoomScale: number,
  offsetX: number,
  offsetY: number
) {
  const mw = media instanceof HTMLVideoElement ? media.videoWidth : media.width;
  const mh = media instanceof HTMLVideoElement ? media.videoHeight : media.height;
  if (!mw || !mh) return;

  const baseScale = cropToFill
    ? Math.max(boxW / mw, boxH / mh) * zoomScale
    : Math.min(boxW / mw, boxH / mh) * zoomScale;

  const drawW = mw * baseScale;
  const drawH = mh * baseScale;
  const fx = enhancements.autoFaceFocus ? clip.focusX : 0.5;
  const fy = enhancements.autoFaceFocus ? clip.focusY : 0.5;
  let dx = boxX + boxW / 2 - fx * drawW;
  let dy = boxY + boxH / 2 - fy * drawH;

  if (cropToFill) {
    dx = Math.min(boxX, Math.max(boxX + boxW - drawW, dx));
    dy = Math.min(boxY, Math.max(boxY + boxH - drawH, dy));
  }
  dx += offsetX;
  dy += offsetY;

  ctx.filter = buildFilterString(clip, enhancements.autoColorGrade);
  if (media instanceof HTMLVideoElement && clip.chromaKey?.enabled) {
    drawChromaKeyedVideo(ctx, media, dx, dy, drawW, drawH, clip.chromaKey);
  } else {
    ctx.drawImage(media, dx, dy, drawW, drawH);
  }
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
  background?: BackgroundConfig,
  isVideoBoxSelected = false,
  outgoing?: OutgoingClipSource | null,
  frame?: FrameSystemConfig
) {
  const vw = video.videoWidth || canvasW;
  const vh = video.videoHeight || canvasH;
  if (vw === 0 || vh === 0) return;

  const scaleFactor = canvasW / 720;
  const { boxX, boxY, boxW, boxH, vScale } = getVideoBoxRect(canvasW, canvasH, background, frame);
  const isFrameBox = Boolean(frame) || vScale < 0.99 || (background?.videoHeightScale ?? 1) < 0.99;
  const cornerR = background && isFrameBox ? background.videoCornerRadius * scaleFactor : 0;

  const transDur = Math.min(clip.transitionDuration, clipEffectiveDurSec * 0.65);
  const rawTransP =
    clip.transitionIn === 'none' || transDur <= 0 ? 1 : Math.min(1, localElapsedSec / transDur);
  const easedP = 1 - Math.pow(1 - rawTransP, 3);

  let zoomScale = Math.max(1, Math.min(2.6, background?.videoZoom ?? 1));
  const clipProgress = Math.min(1, localElapsedSec / Math.max(0.2, clipEffectiveDurSec));
  if (enhancements.zoomEffect === 'pushIn') {
    zoomScale = 1 + clipProgress * 0.1;
  } else if (enhancements.zoomEffect === 'zoomOut') {
    zoomScale = 1.12 - clipProgress * 0.12;
  } else if (enhancements.zoomEffect === 'zoomPunch') {
    const punchPhase = Math.max(0, 1 - localElapsedSec / 0.35);
    zoomScale = 1 + punchPhase * 0.16;
  }

  let alpha = 1;
  let slideOffsetX = 0;
  let slideOffsetY = 0;
  let outOffsetX = 0;
  let outOffsetY = 0;
  let outAlpha = 0;

  if (clip.transitionIn === 'crossfade' || clip.transitionIn === 'cinemaDissolve') {
    const sineP = 0.5 - 0.5 * Math.cos(rawTransP * Math.PI);
    alpha = sineP;
    outAlpha = 1 - sineP;
    if (clip.transitionIn === 'cinemaDissolve' && rawTransP < 1) {
      zoomScale *= 1.03 - sineP * 0.03;
    }
  } else if (clip.transitionIn === 'slideLeft') {
    slideOffsetX = (1 - easedP) * boxW;
    outOffsetX = -easedP * boxW;
    outAlpha = rawTransP < 1 ? 1 : 0;
  } else if (clip.transitionIn === 'slideRight') {
    slideOffsetX = -(1 - easedP) * boxW;
    outOffsetX = easedP * boxW;
    outAlpha = rawTransP < 1 ? 1 : 0;
  } else if (clip.transitionIn === 'slideUp') {
    slideOffsetY = (1 - easedP) * boxH;
    outOffsetY = -easedP * boxH;
    outAlpha = rawTransP < 1 ? 1 : 0;
  } else if (clip.transitionIn === 'slideDown') {
    slideOffsetY = -(1 - easedP) * boxH;
    outOffsetY = easedP * boxH;
    outAlpha = rawTransP < 1 ? 1 : 0;
  } else if (clip.transitionIn === 'zoomPop') {
    zoomScale *= 1.2 - easedP * 0.2;
    alpha = Math.min(1, rawTransP * 1.45);
    outAlpha = Math.max(0, 1 - rawTransP * 1.45);
  } else if (clip.transitionIn === 'glitchRgb' || clip.transitionIn === 'glitchSlice') {
    if (rawTransP < 0.42 && outgoing) {
      alpha = 0;
      outAlpha = 1;
    } else {
      alpha = 1;
      outAlpha = 0;
    }
  }

  let shakeX = 0;
  let shakeY = 0;
  if (enhancements.shakeEffect && localElapsedSec < 0.45) {
    const decay = 1 - localElapsedSec / 0.45;
    shakeX = Math.sin(globalTimeSec * 55) * 10 * decay;
    shakeY = Math.cos(globalTimeSec * 48) * 7 * decay;
  }

  const isGlitching =
    (clip.transitionIn === 'glitchRgb' || clip.transitionIn === 'glitchSlice') && rawTransP < 1;
  if (isGlitching) {
    const gIntensity = Math.sin(rawTransP * Math.PI);
    shakeX += Math.sin(globalTimeSec * 92) * 14 * scaleFactor * gIntensity;
    shakeY += Math.cos(globalTimeSec * 77) * 5 * scaleFactor * gIntensity;
  }

  ctx.save();
  applyCenterRotation(ctx, boxX + boxW / 2, boxY + boxH / 2, background?.videoRotation);
  if (cornerR > 0) {
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, cornerR);
    ctx.clip();
  } else if (isFrameBox) {
    ctx.beginPath();
    ctx.rect(boxX, boxY, boxW, boxH);
    ctx.clip();
  }

  // Draw outgoing clip behind incoming clip during transition overlap
  if (outgoing && rawTransP < 1 && outAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = outAlpha;
    drawFittedClipMedia(
      ctx,
      outgoing.source,
      outgoing.clip,
      boxX,
      boxY,
      boxW,
      boxH,
      cropToFill,
      enhancements,
      1,
      outOffsetX + shakeX,
      outOffsetY + shakeY
    );
    ctx.restore();
  }

  // Draw incoming clip
  const baseScale = cropToFill
    ? Math.max(boxW / vw, boxH / vh) * zoomScale
    : Math.min(boxW / vw, boxH / vh) * zoomScale;

  const drawW = vw * baseScale;
  const drawH = vh * baseScale;

  const fx = enhancements.autoFaceFocus ? clip.focusX : 0.5;
  const fy = enhancements.autoFaceFocus ? clip.focusY : 0.5;
  let dx = boxX + boxW / 2 - fx * drawW;
  let dy = boxY + boxH / 2 - fy * drawH;

  if (cropToFill) {
    dx = Math.min(boxX, Math.max(boxX + boxW - drawW, dx));
    dy = Math.min(boxY, Math.max(boxY + boxH - drawH, dy));
  }
  dx += slideOffsetX + shakeX;
  dy += slideOffsetY + shakeY;

  if (alpha > 0.01) {
    ctx.globalAlpha = alpha;
    const filterStr = buildFilterString(clip, enhancements.autoColorGrade);
    if (filterStr !== 'none') {
      ctx.filter = filterStr;
    }

    if (clip.chromaKey?.enabled) {
      drawChromaKeyedVideo(ctx, video, dx, dy, drawW, drawH, clip.chromaKey);
    } else {
      ctx.drawImage(video, dx, dy, drawW, drawH);
    }
    ctx.filter = 'none';

    if (enhancements.motionBlur && (rawTransP < 0.9 || enhancements.shakeEffect) && !clip.chromaKey?.enabled) {
      ctx.globalAlpha = 0.22 * alpha;
      ctx.drawImage(video, dx - 12, dy, drawW, drawH);
      ctx.drawImage(video, dx + 12, dy, drawW, drawH);
    }
  }

  // Digital RGB / Slice Glitch visual pass
  if (isGlitching) {
    ctx.filter = 'none';
    const pulse = Math.sin(rawTransP * Math.PI);
    const activeMedia = rawTransP < 0.42 && outgoing ? outgoing.source : video;
    const stripCount = clip.transitionIn === 'glitchSlice' ? 9 : 6;

    for (let s = 0; s < stripCount; s++) {
      const seed = Math.sin((s + 1) * 31.7 + Math.floor(globalTimeSec * 45) * 12.3);
      if (Math.abs(seed) < 0.25) continue;
      const syRatio = ((s + 0.15) / stripCount) % 1;
      const sliceH = (boxH / stripCount) * (0.45 + Math.abs(seed) * 0.7);
      const sliceY = boxY + syRatio * (boxH - sliceH);
      const shiftX = seed * (clip.transitionIn === 'glitchSlice' ? 38 : 24) * scaleFactor * pulse;

      ctx.save();
      ctx.beginPath();
      ctx.rect(boxX, sliceY, boxW, sliceH);
      ctx.clip();
      ctx.globalAlpha = 0.55 * pulse;
      if (activeMedia instanceof HTMLVideoElement) {
        ctx.drawImage(activeMedia, dx + shiftX, dy, drawW, drawH);
      } else {
        ctx.drawImage(activeMedia, boxX + shiftX, boxY, boxW, boxH);
      }
      ctx.fillStyle = s % 2 === 0 ? 'rgba(42, 212, 232, 0.22)' : 'rgba(255, 77, 106, 0.24)';
      ctx.fillRect(boxX, sliceY, boxW, Math.max(3 * scaleFactor, sliceH * 0.35));
      ctx.restore();
    }

    // Subtle CRT scanline flash
    ctx.save();
    ctx.globalAlpha = 0.18 * pulse;
    ctx.fillStyle = '#000';
    for (let y = boxY; y < boxY + boxH; y += Math.max(4, Math.round(6 * scaleFactor))) {
      ctx.fillRect(boxX, y, boxW, Math.max(1, Math.round(2 * scaleFactor)));
    }
    ctx.restore();
  }

  // Cinematic Dissolve warm filmic bloom at transition midpoint
  if (clip.transitionIn === 'cinemaDissolve' && rawTransP < 1) {
    const bloom = Math.sin(rawTransP * Math.PI) * 0.24;
    ctx.save();
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = `rgba(255, 214, 150, ${bloom.toFixed(3)})`;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.restore();
  }

  // Cinematic film split-tone & gentle radial vignette inside the clipped video box
  const applyCinematicFinish =
    !clip.chromaKey?.enabled &&
    (enhancements.autoColorGrade ||
      clip.filter === 'cinemaWarm' ||
      clip.filter === 'cinemaTeal' ||
      clip.filter === 'cinemaHdr' ||
      clip.filter === 'islamicGold');

  if (applyCinematicFinish) {
    ctx.filter = 'none';
    ctx.globalAlpha = Math.max(alpha, outAlpha, 0.85);

    // Warm highlight / cool shadow split-tone via soft-light
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const toneGrad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
    if (clip.filter === 'cinemaTeal') {
      toneGrad.addColorStop(0, 'rgba(255, 198, 138, 0.20)');
      toneGrad.addColorStop(1, 'rgba(24, 118, 148, 0.24)');
    } else {
      toneGrad.addColorStop(0, 'rgba(255, 224, 178, 0.16)');
      toneGrad.addColorStop(1, 'rgba(18, 38, 72, 0.20)');
    }
    ctx.fillStyle = toneGrad;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.restore();

    // Subtle cinematic edge vignette that keeps center crystal-clear
    const cx = boxX + boxW / 2;
    const cy = boxY + boxH / 2;
    const rOuter = Math.max(boxW, boxH) * 0.72;
    const vig = ctx.createRadialGradient(cx, cy, rOuter * 0.42, cx, cy, rOuter);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4, 7, 14, 0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(boxX, boxY, boxW, boxH);
  }
  ctx.restore();

  if (background && isFrameBox && background.videoBorderWidth > 0) {
    ctx.save();
    ctx.strokeStyle = background.videoBorderColor || '#d4af37';
    ctx.lineWidth = background.videoBorderWidth * scaleFactor;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, cornerR);
    ctx.stroke();
    ctx.restore();
  }

  if (isVideoBoxSelected) {
    ctx.save();
    ctx.strokeStyle = '#2ad4e8';
    ctx.lineWidth = 3 * scaleFactor;
    ctx.setLineDash([8 * scaleFactor, 5 * scaleFactor]);
    ctx.strokeRect(boxX + 2, boxY + 2, boxW - 4, boxH - 4);
    ctx.restore();
  }

  if (clip.transitionIn === 'fadeBlack' && rawTransP < 1) {
    const blackAlpha = outgoing ? Math.sin(rawTransP * Math.PI) : 1 - rawTransP;
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0, Math.min(1, blackAlpha)).toFixed(3)})`;
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.restore();
  }

  if ((enhancements.flashEffect || clip.transitionIn === 'flashCut') && localElapsedSec < 0.22) {
    const flashAlpha = (1 - localElapsedSec / 0.22) * 0.65;
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.restore();
  }

  if (enhancements.particles !== 'none') {
    drawParticles(ctx, canvasW, canvasH, globalTimeSec, enhancements.particles);
  }
}

export function drawVideoOverlays(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  videoOverlays: VideoOverlayClip[],
  videoElMap: Map<string, HTMLVideoElement>
) {
  const scaleFactor = canvasW / 720;
  for (const ov of videoOverlays) {
    if (globalTimeSec < ov.startSec || globalTimeSec > ov.endSec) continue;
    const vid = videoElMap.get(ov.id);
    if (!vid || vid.readyState < 2 || vid.videoWidth === 0) continue;

    const targetW = ov.scale * canvasW;
    const aspect = vid.videoHeight / vid.videoWidth;
    const targetH = targetW * aspect;
    const dx = ov.x * canvasW - targetW / 2;
    const dy = ov.y * canvasH - targetH / 2;

    ctx.save();
    applyCenterRotation(ctx, ov.x * canvasW, ov.y * canvasH, ov.rotation);
    ctx.globalAlpha = Math.max(0.05, Math.min(1, ov.opacity));
    if (ov.chromaKey.enabled) {
      drawChromaKeyedVideo(ctx, vid, dx, dy, targetW, targetH, ov.chromaKey);
    } else {
      ctx.beginPath();
      ctx.roundRect(dx, dy, targetW, targetH, 16 * scaleFactor);
      ctx.clip();
      ctx.drawImage(vid, dx, dy, targetW, targetH);
    }
    ctx.restore();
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

export function drawFrameSystem(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  frame: FrameSystemConfig,
  imageMap: Map<string, HTMLImageElement>,
  customFonts: CustomFontAsset[] = [],
  entranceProgress = 1
) {
  const scaleFactor = canvasW / 720;

  // 1. Custom Full-Screen Transparent Frame Design PNG
  if (frame.customFrameUrl) {
    const frameImg = imageMap.get(frame.customFrameUrl);
    if (frameImg && frameImg.complete && frameImg.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.1, Math.min(1, frame.customFrameOpacity));
      ctx.drawImage(frameImg, 0, 0, canvasW, canvasH);
      ctx.restore();
    }
  }

  // 2. Top Banner Frame
  if (frame.topBanner.enabled) {
    drawSingleBanner(ctx, canvasW, canvasH, scaleFactor, globalTimeSec, frame.topBanner, 'top', imageMap, customFonts, entranceProgress);
  }

  // 3. Bottom Banner Frame
  if (frame.bottomBanner.enabled) {
    drawSingleBanner(ctx, canvasW, canvasH, scaleFactor, globalTimeSec, frame.bottomBanner, 'bottom', imageMap, customFonts, entranceProgress);
  }

  // 4. Left Overlay Area
  if (frame.leftOverlay.enabled) {
    drawSideOverlaySlot(ctx, canvasW, canvasH, scaleFactor, frame.leftOverlay, 'left', imageMap, customFonts);
  }

  // 5. Right Overlay Area
  if (frame.rightOverlay.enabled) {
    drawSideOverlaySlot(ctx, canvasW, canvasH, scaleFactor, frame.rightOverlay, 'right', imageMap, customFonts);
  }

  // 6. Logo Area
  if (frame.logoArea.enabled) {
    const lx = frame.logoArea.x * canvasW;
    const ly = frame.logoArea.y * canvasH;
    const lSize = frame.logoArea.size * scaleFactor;

    ctx.save();
    applyCenterRotation(ctx, lx, ly, frame.logoArea.rotation);
    ctx.globalAlpha = Math.max(0.1, Math.min(1, frame.logoArea.opacity));
    const logoImg = frame.logoArea.imageUrl ? imageMap.get(frame.logoArea.imageUrl) : null;

    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      const aspect = logoImg.naturalHeight / logoImg.naturalWidth;
      const lw = lSize * 1.4;
      const lh = lw * aspect;
      ctx.drawImage(logoImg, lx - lw / 2, ly - lh / 2, lw, lh);
    } else if (frame.logoArea.text.trim()) {
      ctx.fillStyle = frame.logoArea.bgColor || '#0c3b2e';
      ctx.beginPath();
      ctx.roundRect(lx - lSize * 0.7, ly - lSize * 0.38, lSize * 1.4, lSize * 0.76, 14 * scaleFactor);
      ctx.fill();
      ctx.fillStyle = frame.logoArea.textColor || '#ffffff';
      ctx.font = `700 ${Math.round(lSize * 0.32)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(frame.logoArea.text.slice(0, 10), lx, ly);
    }
    ctx.restore();
  }

  // 7. Watermark Area (Text or Uploaded Watermark Image)
  if (frame.watermark.enabled) {
    const wx = frame.watermark.x * canvasW;
    const wy = frame.watermark.y * canvasH;
    const wmImg = frame.watermark.imageUrl ? imageMap.get(frame.watermark.imageUrl) : null;

    ctx.save();
    applyCenterRotation(ctx, wx, wy, frame.watermark.rotation);
    ctx.globalAlpha = Math.max(0.1, Math.min(1, frame.watermark.opacity));
    if (wmImg && wmImg.complete && wmImg.naturalWidth > 0) {
      const targetW = Math.max(40, frame.watermark.fontSize * 3.8) * scaleFactor;
      const targetH = targetW * (wmImg.naturalHeight / wmImg.naturalWidth);
      ctx.drawImage(wmImg, wx - targetW / 2, wy - targetH / 2, targetW, targetH);
    } else if (frame.watermark.text.trim()) {
      const px = Math.round(frame.watermark.fontSize * scaleFactor);
      const rtl = hasRtlChars(frame.watermark.text);
      ctx.font = `700 ${px}px ${rtl ? FONT_FAMILIES.arabic.css : FONT_FAMILIES.english_bold.css}`;
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 6 * scaleFactor;
      ctx.fillStyle = frame.watermark.color || '#ffffff';
      ctx.fillText(frame.watermark.text, wx, wy);
    }
    ctx.restore();
  }
}

function drawSideOverlaySlot(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scaleFactor: number,
  slot: SideOverlaySlotConfig,
  side: 'left' | 'right',
  imageMap: Map<string, HTMLImageElement>,
  customFonts: CustomFontAsset[]
) {
  const cy = slot.y * canvasH;
  const edgePad = 18 * scaleFactor;
  const slotScale = slot.scale ?? 1;
  const img = slot.imageUrl ? imageMap.get(slot.imageUrl) : null;

  ctx.save();
  if (img && img.complete && img.naturalWidth > 0) {
    const w = 84 * scaleFactor * slotScale;
    const h = w * (img.naturalHeight / img.naturalWidth);
    const dx =
      typeof slot.x === 'number'
        ? slot.x * canvasW - w / 2
        : side === 'left'
        ? edgePad
        : canvasW - edgePad - w;
    applyCenterRotation(ctx, dx + w / 2, cy, slot.rotation);
    ctx.drawImage(img, dx, cy - h / 2, w, h);
    ctx.restore();
    return;
  }

  if (!slot.text.trim()) {
    ctx.restore();
    return;
  }

  const fontSpec = resolveFontSpec(slot.fontFamily, customFonts);
  const isRtl = hasRtlChars(slot.text) || Boolean(fontSpec.rtlDefault);
  const px = Math.round(slot.fontSize * scaleFactor * slotScale);
  ctx.font = `700 ${px}px ${fontSpec.css}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';

  const metrics = ctx.measureText(slot.text);
  const boxW = Math.min(canvasW * 0.45, metrics.width + 26 * scaleFactor);
  const boxH = px * (isRtl ? 1.6 : 1.3) + 14 * scaleFactor;
  const boxX =
    typeof slot.x === 'number'
      ? Math.max(8, Math.min(canvasW - boxW - 8, slot.x * canvasW - boxW / 2))
      : side === 'left'
      ? edgePad
      : canvasW - edgePad - boxW;
  const boxY = cy - boxH / 2;
  applyCenterRotation(ctx, boxX + boxW / 2, cy, slot.rotation);

  if (slot.shadowBlur > 0) {
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = slot.shadowBlur * scaleFactor;
  }

  ctx.fillStyle = slot.bgColor || 'rgba(0,0,0,0.75)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10 * scaleFactor);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (slot.strokeWidth > 0) {
    ctx.lineWidth = slot.strokeWidth * scaleFactor;
    ctx.strokeStyle = slot.strokeColor || '#000000';
    ctx.strokeText(slot.text, boxX + boxW / 2, cy);
  }
  ctx.fillStyle = slot.textColor || '#ffffff';
  ctx.fillText(slot.text, boxX + boxW / 2, cy);
  ctx.restore();
}

function drawSingleBanner(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  scaleFactor: number,
  globalTimeSec: number,
  banner: HeadlineBannerConfig,
  position: 'top' | 'bottom',
  imageMap: Map<string, HTMLImageElement>,
  customFonts: CustomFontAsset[],
  entranceProgress = 1
) {
  const isTop = position === 'top';
  const fontSpec = resolveFontSpec(banner.fontFamily, customFonts);
  const fontPx = Math.round(banner.fontSize * scaleFactor);
  const fontWeight = banner.bold === false ? '400' : '700';
  const tagFontPx = Math.round(16 * scaleFactor);
  const { boxX: marginX, boxY: targetBoxY, boxW, boxH, stretch } = getJacketBoxRect(canvasW, canvasH, banner, position);

  const clampedP = Math.max(0, Math.min(1, entranceProgress));
  const eased = 1 - Math.pow(1 - clampedP, 3);
  const slideDelta =
    clampedP < 1
      ? isTop
        ? -(targetBoxY + boxH + 12 * scaleFactor) * (1 - eased)
        : (canvasH - targetBoxY + 12 * scaleFactor) * (1 - eased)
      : 0;
  const boxY = targetBoxY + slideDelta;

  ctx.save();
  if (clampedP < 1) {
    ctx.globalAlpha = 0.25 + 0.75 * eased;
  }
  ctx.font = `${fontWeight} ${fontPx}px ${fontSpec.css}`;
  const isRtl = hasRtlChars(banner.text) || Boolean(fontSpec.rtlDefault);
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  const lines = banner.tickerScroll
    ? [banner.text]
    : wrapText(ctx, banner.text, boxW - 36 * scaleFactor, 3);

  const lineH = fontPx * (isRtl ? 1.55 : 1.24);

  applyCenterRotation(ctx, marginX + boxW / 2, boxY + boxH / 2, banner.rotation);

  ctx.beginPath();
  ctx.roundRect(marginX, boxY, boxW, boxH, stretch ? 0 : 16 * scaleFactor);
  ctx.fillStyle = banner.bgColor || '#131722';
  ctx.fill();

  const bgImg = banner.bgImageUrl ? imageMap.get(banner.bgImageUrl) : null;
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(marginX, boxY, boxW, boxH, stretch ? 0 : 16 * scaleFactor);
    ctx.clip();
    const imgScale = Math.max(boxW / bgImg.naturalWidth, boxH / bgImg.naturalHeight);
    const dw = bgImg.naturalWidth * imgScale;
    const dh = bgImg.naturalHeight * imgScale;
    ctx.drawImage(bgImg, marginX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(marginX, boxY, boxW, boxH);
    ctx.restore();
  }

  ctx.fillStyle = banner.accentColor || '#ff5e3a';
  ctx.beginPath();
  ctx.roundRect(marginX, isTop ? boxY + boxH - 4 * scaleFactor : boxY, boxW, 4 * scaleFactor, stretch ? 0 : 4 * scaleFactor);
  ctx.fill();

  const ovImg = banner.overlayImageUrl ? imageMap.get(banner.overlayImageUrl) : null;
  if (ovImg && ovImg.complete && ovImg.naturalWidth > 0) {
    const ovScale = Math.max(0.2, Math.min(1.4, banner.overlayImageScale ?? 0.72));
    const targetH = boxH * 0.72 * ovScale;
    const targetW = targetH * (ovImg.naturalWidth / ovImg.naturalHeight);
    const ox = marginX + (banner.overlayImageX ?? 0.12) * boxW;
    const oy = boxY + (banner.overlayImageY ?? 0.5) * boxH;
    ctx.drawImage(ovImg, ox - targetW / 2, oy - targetH / 2, targetW, targetH);
  }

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

  ctx.font = `${fontWeight} ${fontPx}px ${fontSpec.css}`;
  ctx.direction = isRtl ? 'rtl' : 'ltr';
  ctx.textBaseline = 'middle';

  const useShadow = banner.shadowEnabled !== false && banner.shadowBlur > 0;
  if (useShadow) {
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = banner.shadowBlur * scaleFactor;
    ctx.shadowOffsetY = 2 * scaleFactor;
  }

  if (banner.text.trim()) {
    if (banner.tickerScroll) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(marginX + 12 * scaleFactor, boxY, boxW - 24 * scaleFactor, boxH, 12 * scaleFactor);
      ctx.clip();
      const textW = ctx.measureText(banner.text).width;
      const travel = boxW + textW + 60 * scaleFactor;
      const offset = (globalTimeSec * 95 * scaleFactor) % travel;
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
  }

  ctx.restore();
}

export function drawMotionGraphics(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  items: MotionGraphicItem[]
) {
  const scaleFactor = canvasW / 720;

  for (const mg of items) {
    if (globalTimeSec < mg.startSec || globalTimeSec > mg.endSec) continue;
    const cx = mg.x * canvasW;
    const cy = mg.y * canvasH;

    ctx.save();
    if (mg.type === 'live_pulse') {
      const pulse = 0.55 + 0.45 * Math.sin(globalTimeSec * 6);
      ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
      ctx.beginPath();
      ctx.roundRect(cx - 56 * scaleFactor, cy - 18 * scaleFactor, 112 * scaleFactor, 36 * scaleFactor, 999);
      ctx.fill();
      ctx.fillStyle = `rgba(255,255,255,${pulse})`;
      ctx.beginPath();
      ctx.arc(cx - 34 * scaleFactor, cy, 6 * scaleFactor, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(16 * scaleFactor)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LIVE NOW', cx + 10 * scaleFactor, cy);
    } else if (mg.type === 'audio_spectrum') {
      const bars = 12;
      const barW = 7 * scaleFactor;
      const gap = 5 * scaleFactor;
      const startX = cx - ((bars * (barW + gap)) / 2);
      ctx.fillStyle = mg.accentColor || '#2ad4e8';
      for (let i = 0; i < bars; i++) {
        const h = (12 + Math.abs(Math.sin(globalTimeSec * 9 + i * 0.9)) * 34) * scaleFactor;
        ctx.beginPath();
        ctx.roundRect(startX + i * (barW + gap), cy - h / 2, barW, h, 4 * scaleFactor);
        ctx.fill();
      }
    } else if (mg.type === 'islamic_glow') {
      const glow = 0.4 + 0.4 * Math.sin(globalTimeSec * 3);
      ctx.fillStyle = `rgba(212, 175, 55, ${glow * 0.3})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 42 * scaleFactor, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.round(38 * scaleFactor)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🌙', cx, cy);
    } else if (mg.type === 'subscribe_cta') {
      const bob = Math.sin(globalTimeSec * 6) * 4 * scaleFactor;
      ctx.fillStyle = mg.accentColor || '#ff3b30';
      ctx.beginPath();
      ctx.roundRect(cx - 95 * scaleFactor, cy - 22 * scaleFactor + bob, 190 * scaleFactor, 44 * scaleFactor, 999);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 ${Math.round(17 * scaleFactor)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔔 SUBSCRIBE & SHARE', cx, cy + bob);
    } else if (mg.type === 'breaking_alert') {
      const flash = Math.sin(globalTimeSec * 10) > 0 ? '#ef4444' : '#facc15';
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.roundRect(cx - 110 * scaleFactor, cy - 18 * scaleFactor, 220 * scaleFactor, 36 * scaleFactor, 8 * scaleFactor);
      ctx.fill();
      ctx.fillStyle = '#090b10';
      ctx.font = `700 ${Math.round(16 * scaleFactor)}px "Space Grotesk", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡ BREAKING ALERT', cx, cy);
    }
    ctx.restore();
  }
}

export function drawImageOverlays(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  globalTimeSec: number,
  imageOverlays: ImageOverlay[],
  imageMap: Map<string, HTMLImageElement>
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
    applyCenterRotation(ctx, imgOv.x * canvasW, imgOv.y * canvasH, imgOv.rotation);
    ctx.globalAlpha = Math.max(0.05, Math.min(1, imgOv.opacity));
    ctx.beginPath();
    ctx.roundRect(dx, dy, targetW, targetH, 14 * scaleFactor);
    ctx.clip();
    ctx.drawImage(imgEl, dx, dy, targetW, targetH);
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
  selectedOverlayId?: string | null,
  captionStyle: CaptionStyleConfig = DEFAULT_CAPTION_STYLE,
  customFonts: CustomFontAsset[] = [],
  progressBar?: ProgressBarConfig,
  progressRatioOverride?: number,
  frame?: FrameSystemConfig
) {
  const scaleFactor = canvasW / 720;

  const shouldDrawBar = progressBar ? progressBar.enabled : showViralBar;
  if (shouldDrawBar && (totalDurationSec > 0 || progressRatioOverride !== undefined)) {
    const pct =
      progressRatioOverride !== undefined
        ? Math.min(1, Math.max(0, progressRatioOverride))
        : Math.min(1, Math.max(0, globalTimeSec / Math.max(0.01, totalDurationSec)));
    const barH = Math.max(3, Math.min(20, progressBar?.heightPx ?? 7)) * scaleFactor;
    const isBottom = progressBar?.position === 'bottom';
    const barY = isBottom ? canvasH - barH : 0;

    ctx.save();
    ctx.fillStyle = progressBar?.trackColor || 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(0, barY, canvasW, barH);

    if (pct > 0.001) {
      const fillW = canvasW * pct;
      const grad = ctx.createLinearGradient(0, barY, canvasW, barY);
      grad.addColorStop(0, progressBar?.startColor || '#ff5e3a');
      grad.addColorStop(1, progressBar?.endColor || '#facc15');
      ctx.fillStyle = grad;
      ctx.fillRect(0, barY, fillW, barH);
    }
    ctx.restore();
  }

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

    const fontSpec = resolveFontSpec(ov.fontFamily, customFonts);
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
    applyCenterRotation(ctx, cx, cy, ov.rotation);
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

    if (selectedOverlayId && selectedOverlayId === ov.id) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#2ad4e8';
      ctx.lineWidth = 2 * scaleFactor;
      ctx.setLineDash([6 * scaleFactor, 4 * scaleFactor]);
      ctx.strokeRect(cx - boxW / 2 - 4, cy - boxH / 2 - 4, boxW + 8, boxH + 8);
    }
    ctx.restore();
  }

  for (const st of stickers) {
    if (globalTimeSec < st.startSec || globalTimeSec > st.endSec) continue;
    const bounce = st.bounce ? 1 + Math.sin(globalTimeSec * 8) * 0.08 : 1;
    const px = Math.round(st.size * scaleFactor * bounce);
    ctx.save();
    applyCenterRotation(ctx, st.x * canvasW, st.y * canvasH, st.rotation);
    ctx.font = `${px}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.emoji, st.x * canvasW, st.y * canvasH);
    ctx.restore();
  }

  if (burnCaptions) {
    const activeCaption = captions.find(
      (c) => globalTimeSec >= c.startSec && globalTimeSec <= c.endSec
    );
    if (activeCaption) {
      const rawLine = activeCaption.urduText || activeCaption.text;
      const isRtl = hasRtlChars(rawLine);
      const fontSpec = resolveFontSpec(
        isRtl && captionStyle.fontFamily !== 'arabic' && !customFonts.some((f) => f.id === captionStyle.fontFamily)
          ? 'urdu'
          : captionStyle.fontFamily,
        customFonts
      );
      const elapsed = globalTimeSec - activeCaption.startSec;
      const segDur = Math.max(0.4, activeCaption.endSec - activeCaption.startSec);
      const anim = captionStyle.animation || 'pop';

      let displayLine = rawLine;
      let popScale = 1;
      let yOffset = 0;
      let animAlpha = 1;

      if (anim === 'pop' || (captionStyle.preset === 'tiktok_pop' && anim !== 'none')) {
        popScale = elapsed < 0.22 ? 0.76 + (elapsed / 0.22) * 0.28 : 1;
      } else if (anim === 'slideUp') {
        if (elapsed < 0.24) {
          yOffset = (1 - elapsed / 0.24) * 22 * scaleFactor;
          animAlpha = elapsed / 0.24;
        }
      } else if (anim === 'typewriter') {
        const charCount = Math.max(1, Math.floor((elapsed / (segDur * 0.75)) * rawLine.length));
        displayLine = rawLine.slice(0, charCount);
      }

      const fontPx = Math.round(captionStyle.fontSize * scaleFactor * popScale);

      ctx.save();
      ctx.globalAlpha = animAlpha;
      ctx.font = `700 ${fontPx}px ${fontSpec.css}`;
      ctx.direction = isRtl ? 'rtl' : 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const maxWidth = canvasW * 0.84;
      const lines = wrapText(ctx, displayLine, maxWidth, 2);
      const lineHeight = fontPx * (isRtl ? 1.58 : 1.28);
      const totalH = lines.length * lineHeight + 16 * scaleFactor;
      const safeBounds = frame ? getVideoBoxRect(canvasW, canvasH, undefined, frame) : null;
      const basePos = bottomBannerEnabled ? Math.min(0.74, captionStyle.positionY) : captionStyle.positionY;
      const rawCenterY = canvasH * basePos + yOffset;
      const centerY = safeBounds
        ? Math.max(
            safeBounds.safeTopY + totalH / 2 + 12 * scaleFactor,
            Math.min(safeBounds.safeBottomY - totalH / 2 - 14 * scaleFactor, rawCenterY)
          )
        : rawCenterY;

      const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
      const boxW = Math.min(canvasW * 0.9, widest + 34 * scaleFactor);

      if (captionStyle.preset === 'capcut_box') {
        ctx.fillStyle = captionStyle.bgColor;
        ctx.beginPath();
        ctx.roundRect(canvasW / 2 - boxW / 2, centerY - totalH / 2, boxW, totalH, 14 * scaleFactor);
        ctx.fill();
      } else if (captionStyle.preset === 'islamic_gold') {
        ctx.fillStyle = 'rgba(6, 44, 34, 0.92)';
        ctx.beginPath();
        ctx.roundRect(canvasW / 2 - boxW / 2, centerY - totalH / 2, boxW, totalH, 14 * scaleFactor);
        ctx.fill();
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2 * scaleFactor;
        ctx.stroke();
      } else if (captionStyle.preset === 'news_ticker') {
        ctx.fillStyle = 'rgba(185, 28, 28, 0.94)';
        ctx.beginPath();
        ctx.roundRect(canvasW / 2 - boxW / 2, centerY - totalH / 2, boxW, totalH, 8 * scaleFactor);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(canvasW / 2 - boxW / 2, centerY - totalH / 2, 7 * scaleFactor, totalH);
      } else if (captionStyle.preset === 'podcast_glow') {
        ctx.fillStyle = 'rgba(30, 27, 75, 0.9)';
        ctx.beginPath();
        ctx.roundRect(canvasW / 2 - boxW / 2, centerY - totalH / 2, boxW, totalH, 18 * scaleFactor);
        ctx.fill();
      }

      if (captionStyle.shadowBlur > 0 || captionStyle.preset === 'podcast_glow') {
        ctx.shadowColor =
          captionStyle.preset === 'podcast_glow'
            ? '#7b88ff'
            : anim === 'karaoke'
            ? '#ff5e3a'
            : 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = Math.max(captionStyle.preset === 'podcast_glow' ? 14 : 0, captionStyle.shadowBlur) * scaleFactor;
      }

      lines.forEach((line, idx) => {
        const y = centerY - ((lines.length - 1) * lineHeight) / 2 + idx * lineHeight;
        if (captionStyle.strokeWidth > 0) {
          ctx.lineWidth = captionStyle.strokeWidth * scaleFactor;
          ctx.strokeStyle = captionStyle.strokeColor || '#000000';
          ctx.strokeText(line, canvasW / 2, y);
        }
        const karaokeHighlight =
          anim === 'karaoke' && Math.floor((elapsed / segDur) * 3) % 2 === 1;
        ctx.fillStyle =
          captionStyle.preset === 'islamic_gold'
            ? '#fde68a'
            : captionStyle.preset === 'news_ticker'
            ? '#ffffff'
            : karaokeHighlight
            ? '#facc15'
            : captionStyle.color;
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
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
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
  }
  return lines.slice(0, maxLines);
}
