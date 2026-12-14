import React, { useRef, useState } from 'react';
import { GripHorizontal, Maximize2, Minimize2, X } from 'lucide-react';

interface FloatingWindowProps {
  title: string;
  subtitle?: string;
  defaultX?: number;
  defaultY?: number;
  width?: number;
  onClose: () => void;
  children: React.ReactNode;
}

export const FloatingWindow: React.FC<FloatingWindowProps> = ({
  title,
  subtitle,
  defaultX = 360,
  defaultY = 76,
  width = 460,
  onClose,
  children
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    const safeMaxX = typeof window !== 'undefined' ? Math.max(16, window.innerWidth - width - 20) : defaultX;
    return {
      x: Math.max(12, Math.min(defaultX, safeMaxX)),
      y: Math.max(56, defaultY)
    };
  });
  const [minimized, setMinimized] = useState(false);

  const dragOriginRef = useRef<{ ptrX: number; ptrY: number; boxX: number; boxY: number } | null>(null);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragOriginRef.current = {
      ptrX: e.clientX,
      ptrY: e.clientY,
      boxX: pos.x,
      boxY: pos.y
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = e.clientX - origin.ptrX;
    const dy = e.clientY - origin.ptrY;
    const maxX = Math.max(20, window.innerWidth - 220);
    const maxY = Math.max(60, window.innerHeight - 60);
    setPos({
      x: Math.max(8, Math.min(maxX, origin.boxX + dx)),
      y: Math.max(48, Math.min(maxY, origin.boxY + dy))
    });
  };

  const handleHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragOriginRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      className="floating-window"
      role="dialog"
      aria-label={title}
      style={{
        left: pos.x,
        top: pos.y,
        width: `min(${width}px, calc(100vw - 24px))`
      }}
    >
      <div
        className="floating-window-header"
        onPointerDown={handleHeaderPointerDown}
        onPointerMove={handleHeaderPointerMove}
        onPointerUp={handleHeaderPointerUp}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <GripHorizontal size={15} style={{ color: 'var(--cyan)', flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {title}
            </div>
            {subtitle && (
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{subtitle}</div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            type="button"
            className="tool-btn"
            onClick={() => setMinimized((m) => !m)}
            title={minimized ? 'Expand window' : 'Minimize window'}
            aria-label={minimized ? 'Expand window' : 'Minimize window'}
          >
            {minimized ? <Maximize2 size={13} /> : <Minimize2 size={13} />}
          </button>
          <button
            type="button"
            className="tool-btn danger"
            onClick={onClose}
            title="Close window"
            aria-label="Close window"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {!minimized && <div className="floating-window-body">{children}</div>}
    </div>
  );
};
