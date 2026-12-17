import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  getJacketPanelRect,
  JacketSnapGuide,
  renderJacketDesignCanvas,
  RenderedLayerBounds
} from '../engine/jacketCanvasRenderer';
import {
  JacketDesignProject,
  JacketSelectedItem
} from '../types/jacketStudio';

interface JacketDesignerCanvasProps {
  project: JacketDesignProject;
  selectedItem: JacketSelectedItem;
  showGrid: boolean;
  previewOverSampleVideo: boolean;
  onSelectItem: (item: JacketSelectedItem) => void;
  onChangeProjectLive: (updater: (prev: JacketDesignProject) => JacketDesignProject) => void;
  onCommitDragHistory: (snapshotBeforeDrag: JacketDesignProject) => void;
}

const CANVAS_W = 540;
const CANVAS_H = 960;

type CanvasDragMode =
  | 'move-layer'
  | 'resize-layer'
  | 'rotate-layer'
  | 'resize-top'
  | 'move-top'
  | 'resize-bottom'
  | 'move-bottom';

interface CanvasDragState {
  mode: CanvasDragMode;
  layerId?: string;
  startCx: number;
  startCy: number;
  moved: boolean;
  snapshotBefore: JacketDesignProject;
  initX: number;
  initY: number;
  initScaleOrSize: number;
  initHeightRatio: number;
  initOffsetY: number;
  initRotation: number;
}

export const JacketDesignerCanvas: React.FC<JacketDesignerCanvasProps> = ({
  project,
  selectedItem,
  showGrid,
  previewOverSampleVideo,
  onSelectItem,
  onChangeProjectLive,
  onCommitDragHistory
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const boundsMapRef = useRef<Map<string, RenderedLayerBounds>>(new Map());
  const dragRef = useRef<CanvasDragState | null>(null);
  const [snapGuides, setSnapGuides] = useState<JacketSnapGuide[]>([]);
  const [imageTick, setImageTick] = useState(0);

  // Collect all image URLs used by jackets and photo layers
  const urls: string[] = [];
  if (project.topJacket.bgImageUrl) urls.push(project.topJacket.bgImageUrl);
  if (project.bottomJacket.bgImageUrl) urls.push(project.bottomJacket.bgImageUrl);
  for (const p of project.photos) {
    urls.push(p.originalUrl);
    if (p.cutoutUrl) urls.push(p.cutoutUrl);
  }
  const urlKey = urls.join('|');

  useEffect(() => {
    let cancelled = false;
    urls.forEach((url) => {
      if (!url || imageMapRef.current.has(url)) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) {
          imageMapRef.current.set(url, img);
          setImageTick((n) => n + 1);
        }
      };
      img.src = url;
    });
    return () => {
      cancelled = true;
    };
  }, [urlKey]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    boundsMapRef.current = renderJacketDesignCanvas({
      ctx,
      canvasW: CANVAS_W,
      canvasH: CANVAS_H,
      project,
      imageMap: imageMapRef.current,
      mode: 'editor_preview',
      selectedItem,
      showGrid,
      snapGuides
    });
  }, [project, selectedItem, showGrid, snapGuides]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas, imageTick]);

  // Also redraw after fonts settle
  useEffect(() => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => drawCanvas()).catch(() => undefined);
    }
  }, [drawCanvas]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      cx: ((e.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W,
      cy: ((e.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { cx, cy } = toCanvasCoords(e);

    // 1. Check active layer's rotate / resize handles first
    if (selectedItem?.type === 'layer') {
      const b = boundsMapRef.current.get(selectedItem.id);
      const isPhoto = project.photos.some((p) => p.id === selectedItem.id);
      const targetLayer =
        project.photos.find((p) => p.id === selectedItem.id) ||
        project.texts.find((t) => t.id === selectedItem.id);

      if (b && targetLayer && !targetLayer.locked) {
        const rad = (b.rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        // Local offset of rotate handle (0, -b.h/2 - 24)
        const rotHx = b.cx - (-b.h / 2 - 24) * sin;
        const rotHy = b.cy + (-b.h / 2 - 24) * cos;
        if (Math.hypot(cx - rotHx, cy - rotHy) <= 18) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'rotate-layer',
            layerId: targetLayer.id,
            startCx: cx,
            startCy: cy,
            moved: false,
            snapshotBefore: project,
            initX: targetLayer.x,
            initY: targetLayer.y,
            initScaleOrSize: isPhoto
              ? (targetLayer as typeof project.photos[0]).scale
              : (targetLayer as typeof project.texts[0]).fontSize,
            initHeightRatio: 0,
            initOffsetY: 0,
            initRotation: targetLayer.rotation
          };
          return;
        }

        // Bottom-right corner resize handle
        const resLocalX = b.w / 2 + 4;
        const resLocalY = b.h / 2 + 4;
        const resHx = b.cx + resLocalX * cos - resLocalY * sin;
        const resHy = b.cy + resLocalX * sin + resLocalY * cos;
        if (Math.hypot(cx - resHx, cy - resHy) <= 18) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'resize-layer',
            layerId: targetLayer.id,
            startCx: cx,
            startCy: cy,
            moved: false,
            snapshotBefore: project,
            initX: targetLayer.x,
            initY: targetLayer.y,
            initScaleOrSize: isPhoto
              ? (targetLayer as typeof project.photos[0]).scale
              : (targetLayer as typeof project.texts[0]).fontSize,
            initHeightRatio: 0,
            initOffsetY: 0,
            initRotation: targetLayer.rotation
          };
          return;
        }
      }
    }

    // 2. Hit-test photo & text layers from top-most to bottom-most
    const orderedTopDown = [...project.layerOrder].reverse();
    for (const id of orderedTopDown) {
      const b = boundsMapRef.current.get(id);
      if (!b) continue;
      const rad = -(b.rotation * Math.PI) / 180;
      const dx = cx - b.cx;
      const dy = cy - b.cy;
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      if (Math.abs(lx) <= b.w / 2 + 8 && Math.abs(ly) <= b.h / 2 + 8) {
        onSelectItem({ type: 'layer', id });
        const layer =
          project.photos.find((p) => p.id === id) ||
          project.texts.find((t) => t.id === id);
        if (layer && !layer.locked) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'move-layer',
            layerId: id,
            startCx: cx,
            startCy: cy,
            moved: false,
            snapshotBefore: project,
            initX: layer.x,
            initY: layer.y,
            initScaleOrSize: 0,
            initHeightRatio: 0,
            initOffsetY: 0,
            initRotation: layer.rotation
          };
        }
        return;
      }
    }

    // 3. Hit-test Top & Bottom Jackets and their inner edge resize handles
    if (project.topJacket.visible) {
      const r = getJacketPanelRect(CANVAS_W, CANVAS_H, project.topJacket);
      if (Math.abs(cy - (r.boxY + r.boxH)) <= 16 && cx >= r.boxX && cx <= r.boxX + r.boxW) {
        onSelectItem({ type: 'top' });
        if (!project.topJacket.locked) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'resize-top',
            startCx: cx,
            startCy: cy,
            moved: false,
            snapshotBefore: project,
            initX: project.topJacket.offsetX,
            initY: project.topJacket.offsetY,
            initScaleOrSize: 0,
            initHeightRatio: project.topJacket.heightRatio,
            initOffsetY: project.topJacket.offsetY,
            initRotation: 0
          };
        }
        return;
      }
      if (cx >= r.boxX && cx <= r.boxX + r.boxW && cy >= r.boxY && cy <= r.boxY + r.boxH) {
        onSelectItem({ type: 'top' });
        if (!project.topJacket.locked) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'move-top',
            startCx: cx,
            startCy: cy,
            moved: false,
            snapshotBefore: project,
            initX: project.topJacket.offsetX,
            initY: project.topJacket.offsetY,
            initScaleOrSize: 0,
            initHeightRatio: project.topJacket.heightRatio,
            initOffsetY: project.topJacket.offsetY,
            initRotation: 0
          };
        }
        return;
      }
    }

    if (project.bottomJacket.visible) {
      const r = getJacketPanelRect(CANVAS_W, CANVAS_H, project.bottomJacket);
      if (Math.abs(cy - r.boxY) <= 16 && cx >= r.boxX && cx <= r.boxX + r.boxW) {
        onSelectItem({ type: 'bottom' });
        if (!project.bottomJacket.locked) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'resize-bottom',
            startCx: cx,
            startCy: cy,
            moved: false,
            snapshotBefore: project,
            initX: project.bottomJacket.offsetX,
            initY: project.bottomJacket.offsetY,
            initScaleOrSize: 0,
            initHeightRatio: project.bottomJacket.heightRatio,
            initOffsetY: project.bottomJacket.offsetY,
            initRotation: 0
          };
        }
        return;
      }
      if (cx >= r.boxX && cx <= r.boxX + r.boxW && cy >= r.boxY && cy <= r.boxY + r.boxH) {
        onSelectItem({ type: 'bottom' });
        if (!project.bottomJacket.locked) {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            mode: 'move-bottom',
            startCx: cx,
            startCy: cy,
            moved: false,
            snapshotBefore: project,
            initX: project.bottomJacket.offsetX,
            initY: project.bottomJacket.offsetY,
            initScaleOrSize: 0,
            initHeightRatio: project.bottomJacket.heightRatio,
            initOffsetY: project.bottomJacket.offsetY,
            initRotation: 0
          };
        }
        return;
      }
    }

    onSelectItem(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    const { cx, cy } = toCanvasCoords(e);
    const dx = cx - drag.startCx;
    const dy = cy - drag.startCy;
    if (!drag.moved && Math.hypot(dx, dy) > 4) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    if (drag.mode === 'move-layer' && drag.layerId) {
      let nextX = Math.max(0.04, Math.min(0.96, drag.initX + dx / CANVAS_W));
      let nextY = Math.max(0.03, Math.min(0.97, drag.initY + dy / CANVAS_H));
      const guides: JacketSnapGuide[] = [];

      if (showGrid) {
        nextX = Math.round(nextX * 24) / 24;
        nextY = Math.round(nextY * 40) / 40;
      } else {
        // Smart alignment guides to center X / center Y / jacket centers
        const snapTargetsX = [0.5, 0.25, 0.75];
        for (const tx of snapTargetsX) {
          if (Math.abs(nextX - tx) < 0.018) {
            nextX = tx;
            guides.push({ axis: 'x', pos: tx });
            break;
          }
        }
        const snapTargetsY = [
          0.5,
          project.topJacket.heightRatio / 2,
          1 - project.bottomJacket.heightRatio / 2
        ];
        for (const ty of snapTargetsY) {
          if (Math.abs(nextY - ty) < 0.015) {
            nextY = ty;
            guides.push({ axis: 'y', pos: ty });
            break;
          }
        }
      }
      setSnapGuides(guides);

      onChangeProjectLive((prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.id === drag.layerId ? { ...p, x: Number(nextX.toFixed(3)), y: Number(nextY.toFixed(3)) } : p
        ),
        texts: prev.texts.map((t) =>
          t.id === drag.layerId ? { ...t, x: Number(nextX.toFixed(3)), y: Number(nextY.toFixed(3)) } : t
        )
      }));
    } else if (drag.mode === 'resize-layer' && drag.layerId) {
      const deltaNorm = (dx + dy) / CANVAS_W;
      onChangeProjectLive((prev) => ({
        ...prev,
        photos: prev.photos.map((p) =>
          p.id === drag.layerId
            ? { ...p, scale: Math.max(0.08, Math.min(0.68, Number((drag.initScaleOrSize + deltaNorm).toFixed(3)))) }
            : p
        ),
        texts: prev.texts.map((t) =>
          t.id === drag.layerId
            ? {
                ...t,
                fontSize: Math.max(14, Math.min(92, Math.round(drag.initScaleOrSize + deltaNorm * 90)))
              }
            : t
        )
      }));
    } else if (drag.mode === 'rotate-layer' && drag.layerId) {
      const b = boundsMapRef.current.get(drag.layerId);
      if (b) {
        const angle = (Math.atan2(cy - b.cy, cx - b.cx) * 180) / Math.PI + 90;
        const snapped = Math.abs(angle) < 4 ? 0 : Math.round(angle);
        onChangeProjectLive((prev) => ({
          ...prev,
          photos: prev.photos.map((p) => (p.id === drag.layerId ? { ...p, rotation: snapped } : p)),
          texts: prev.texts.map((t) => (t.id === drag.layerId ? { ...t, rotation: snapped } : t))
        }));
      }
    } else if (drag.mode === 'resize-top') {
      const nextH = Math.max(0.08, Math.min(0.44, Number((drag.initHeightRatio + dy / CANVAS_H).toFixed(3))));
      onChangeProjectLive((prev) => ({
        ...prev,
        topJacket: { ...prev.topJacket, heightRatio: nextH }
      }));
    } else if (drag.mode === 'resize-bottom') {
      const nextH = Math.max(0.08, Math.min(0.44, Number((drag.initHeightRatio - dy / CANVAS_H).toFixed(3))));
      onChangeProjectLive((prev) => ({
        ...prev,
        bottomJacket: { ...prev.bottomJacket, heightRatio: nextH }
      }));
    } else if (drag.mode === 'move-top') {
      const nextX = Math.max(-0.22, Math.min(0.22, Number((drag.initX + dx / CANVAS_W).toFixed(3))));
      const nextY = Math.max(-0.08, Math.min(0.22, Number((drag.initOffsetY + dy / CANVAS_H).toFixed(3))));
      onChangeProjectLive((prev) => ({
        ...prev,
        topJacket: { ...prev.topJacket, offsetX: nextX, offsetY: nextY }
      }));
    } else if (drag.mode === 'move-bottom') {
      const nextX = Math.max(-0.22, Math.min(0.22, Number((drag.initX + dx / CANVAS_W).toFixed(3))));
      const nextY = Math.max(-0.22, Math.min(0.08, Number((drag.initOffsetY + dy / CANVAS_H).toFixed(3))));
      onChangeProjectLive((prev) => ({
        ...prev,
        bottomJacket: { ...prev.bottomJacket, offsetX: nextX, offsetY: nextY }
      }));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setSnapGuides([]);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag?.moved) {
      onCommitDragHistory(drag.snapshotBefore);
    }
  };

  return (
    <div className={`jacket-canvas-stage ${previewOverSampleVideo ? 'sample-backdrop' : 'checkerboard-bg'}`}>
      {previewOverSampleVideo && (
        <div className="jacket-sample-video-sim" aria-hidden="true">
          <div className="jacket-sample-glow" />
          <div className="jacket-sample-label">Sample Underlying Video Preview (Center is 100% Transparent in PNG)</div>
        </div>
      )}

      {!previewOverSampleVideo && (
        <div className="jacket-transparent-tag" aria-hidden="true">
          TRANSPARENT CENTER AREA (1080 × 1920)
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="jacket-canvas-el"
      />
    </div>
  );
};
