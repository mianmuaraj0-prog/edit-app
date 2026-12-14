import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioWaveform,
  Captions,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Crop,
  Flame,
  Layers,
  Magnet,
  Minus,
  MousePointer,
  Music,
  Plus,
  ScanFace,
  Scissors,
  Sparkles,
  SquareCheckBig,
  Trash2,
  Video,
  VolumeX,
  Zap
} from 'lucide-react';
import {
  generateCachedThumbStrip,
  getCachedThumbStrip
} from '../engine/proxyEngine';
import {
  AiEnhancementSettings,
  CaptionSegment,
  ImageOverlay,
  LeftPanelTab,
  MotionGraphicItem,
  MusicTrack,
  SfxEvent,
  StickerOverlay,
  TextOverlay,
  TimelineToolMode,
  VideoClip,
  VideoOverlayClip
} from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';

interface ProTimelineProps {
  clips: VideoClip[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  overlays: TextOverlay[];
  stickers: StickerOverlay[];
  motionGraphics: MotionGraphicItem[];
  captions: CaptionSegment[];
  music: MusicTrack | null;
  sfxEvents: SfxEvent[];
  enhancements: AiEnhancementSettings;
  playheadSec: number;
  totalDurationSec: number;
  selectedClipId: string | null;
  selectedClipIds: string[];
  multiSelectMode: boolean;
  activeTool: TimelineToolMode;
  snapEnabled: boolean;
  timelineZoom: number;
  hasClipboard: boolean;
  onSeek: (sec: number) => void;
  onSelectClip: (id: string, additive?: boolean) => void;
  onSetTool: (tool: TimelineToolMode) => void;
  onToggleMultiSelect: () => void;
  onToggleSnap: () => void;
  onChangeZoom: (nextZoom: number) => void;
  onSplitAtPlayhead: () => void;
  onSplitClipAtTime: (clipId: string, sourceSec: number) => void;
  onRippleDelete: () => void;
  onCopySelected: () => void;
  onPasteClipboard: () => void;
  onDuplicateSelected: () => void;
  onJumpLeftTab: (tab: LeftPanelTab) => void;
  onAutoCaptions: () => void;
  onAutoCutSilence: () => void;
  onAutoBeatSync: () => void;
  onAutoHighlights: () => void;
  onAutoReframe: () => void;
}

export const ProTimeline: React.FC<ProTimelineProps> = ({
  clips,
  videoOverlays,
  imageOverlays,
  overlays,
  stickers,
  motionGraphics,
  captions,
  music,
  sfxEvents,
  enhancements,
  playheadSec,
  totalDurationSec,
  selectedClipId,
  selectedClipIds,
  multiSelectMode,
  activeTool,
  snapEnabled,
  timelineZoom,
  hasClipboard,
  onSeek,
  onSelectClip,
  onSetTool,
  onToggleMultiSelect,
  onToggleSnap,
  onChangeZoom,
  onSplitAtPlayhead,
  onSplitClipAtTime,
  onRippleDelete,
  onCopySelected,
  onPasteClipboard,
  onDuplicateSelected,
  onJumpLeftTab,
  onAutoCaptions,
  onAutoCutSilence,
  onAutoBeatSync,
  onAutoHighlights,
  onAutoReframe
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollLeftPx, setScrollLeftPx] = useState(0);
  const [viewportWidthPx, setViewportWidthPx] = useState(900);
  const [thumbVersion, setThumbVersion] = useState(0);

  // Cache low-res filmstrip thumbnails asynchronously per clip URL
  useEffect(() => {
    let active = true;
    const uniqueByUrl = new Map<string, VideoClip>();
    for (const c of clips) {
      if (!uniqueByUrl.has(c.url)) uniqueByUrl.set(c.url, c);
    }
    uniqueByUrl.forEach((clip) => {
      generateCachedThumbStrip(clip, 4).then(() => {
        if (active) setThumbVersion((v) => v + 1);
      });
    });
    return () => {
      active = false;
    };
  }, [clips]);

  // Measure horizontal scroll viewport for virtualized rendering
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateSize = () => setViewportWidthPx(Math.max(300, el.clientWidth));
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const safeTotal = Math.max(1, totalDurationSec);
  const trackTotalWidthPx = Math.max(viewportWidthPx - 12, Math.round((viewportWidthPx - 12) * timelineZoom));

  // Virtualized visible time window (with 1.5s buffer on both sides)
  const visibleStartSec = Math.max(
    0,
    (scrollLeftPx / Math.max(1, trackTotalWidthPx)) * safeTotal - 1.5
  );
  const visibleEndSec = Math.min(
    safeTotal,
    ((scrollLeftPx + viewportWidthPx) / Math.max(1, trackTotalWidthPx)) * safeTotal + 1.5
  );

  const isInViewport = (startSec: number, endSec: number) =>
    endSec >= visibleStartSec && startSec <= visibleEndSec;

  const clipSegments = useMemo(() => {
    let cursor = 0;
    return clips.map((c) => {
      const eff = getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed);
      const seg = { clip: c, startSec: cursor, endSec: cursor + eff, effDur: eff };
      cursor += eff;
      return seg;
    });
  }, [clips]);

  // Snap playhead to nearest clip boundary or beat marker if Snap is enabled
  const snapTime = (rawSec: number): number => {
    if (!snapEnabled) return Number(rawSec.toFixed(2));
    const snapThreshold = Math.max(0.12, safeTotal * 0.015);
    const snapPoints: number[] = [0, safeTotal];
    clipSegments.forEach((s) => {
      snapPoints.push(s.startSec, s.endSec);
    });
    if (music) {
      const beatSec = 60 / Math.max(60, music.bpm || 104);
      for (let t = 0; t <= safeTotal; t += beatSec) {
        snapPoints.push(t);
      }
    }
    let best = rawSec;
    let bestDist = snapThreshold;
    for (const pt of snapPoints) {
      const d = Math.abs(pt - rawSec);
      if (d < bestDist) {
        bestDist = d;
        best = pt;
      }
    }
    return Number(best.toFixed(2));
  };

  const handleTrackSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(snapTime(ratio * safeTotal));
  };

  const pctSpan = (startSec: number, endSec: number) => {
    const left = Math.min(99, Math.max(0, (startSec / safeTotal) * 100));
    const width = Math.max(1.2, Math.min(100 - left, ((endSec - startSec) / safeTotal) * 100));
    return { left: `${left}%`, width: `${width}%` };
  };

  const playheadPct = Math.min(100, Math.max(0, (playheadSec / safeTotal) * 100));
  const beatTicks = useMemo(() => {
    if (!music || totalDurationSec <= 0) return [];
    const beatSec = 60 / Math.max(60, music.bpm || 104);
    const ticks: number[] = [];
    for (let t = beatSec; t < totalDurationSec && ticks.length < 180; t += beatSec) {
      if (isInViewport(t, t)) ticks.push(t);
    }
    return ticks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [music, totalDurationSec, visibleStartSec, visibleEndSec]);

  // Collect Effect markers (clip filters, zoom/particles, motion graphics, SFX)
  const effectMarkers = useMemo(() => {
    const list: Array<{ id: string; label: string; startSec: number; endSec: number; kind: 'fx' | 'sfx' }> = [];
    motionGraphics.forEach((mg) => {
      list.push({ id: mg.id, label: mg.label, startSec: mg.startSec, endSec: mg.endSec, kind: 'fx' });
    });
    sfxEvents.forEach((sfx) => {
      list.push({ id: sfx.id, label: `SFX: ${sfx.label}`, startSec: sfx.atSec, endSec: Math.min(safeTotal, sfx.atSec + 0.6), kind: 'sfx' });
    });
    if (enhancements.zoomEffect !== 'none' || enhancements.particles !== 'none' || enhancements.motionBlur) {
      clipSegments.forEach((seg, idx) => {
        if (idx === 0 || seg.clip.transitionIn !== 'none') {
          list.push({
            id: `fx-${seg.clip.id}`,
            label: `${seg.clip.filter}${enhancements.motionBlur ? ' · Blur' : ''}`,
            startSec: seg.startSec,
            endSec: seg.endSec,
            kind: 'fx'
          });
        }
      });
    }
    return list;
  }, [motionGraphics, sfxEvents, enhancements, clipSegments, safeTotal]);

  // Overlay Track items (PNG images, video overlays, stickers, text)
  const overlayTrackItems = useMemo(() => {
    const list: Array<{ id: string; label: string; startSec: number; endSec: number; color: string }> = [];
    videoOverlays.forEach((v) =>
      list.push({ id: v.id, label: `${v.chromaKey.enabled ? 'GS ' : ''}${v.name}`, startSec: v.startSec, endSec: v.endSec, color: 'var(--safe)' })
    );
    imageOverlays.forEach((img) =>
      list.push({ id: img.id, label: `PNG: ${img.name}`, startSec: img.startSec, endSec: img.endSec, color: 'var(--cyan)' })
    );
    overlays.forEach((ov) =>
      list.push({ id: ov.id, label: `T: ${ov.text}`, startSec: ov.startSec, endSec: ov.endSec, color: 'var(--amber)' })
    );
    stickers.forEach((st) =>
      list.push({ id: st.id, label: `${st.emoji} Sticker`, startSec: st.startSec, endSec: st.endSec, color: 'var(--coral)' })
    );
    return list;
  }, [videoOverlays, imageOverlays, overlays, stickers]);

  return (
    <div className="pro-timeline-shell" data-thumb-v={thumbVersion}>
      {/* Premiere Pro + CapCut Toolbar */}
      <div className="pro-timeline-toolbar">
        <div className="wrap-row" style={{ gap: 4 }}>
          <button
            type="button"
            className={`tool-btn ${activeTool === 'select' ? 'active' : ''}`}
            onClick={() => onSetTool('select')}
            title="Selection Tool (V)"
          >
            <MousePointer size={13} /> <span>Select</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${activeTool === 'razor' ? 'active' : ''}`}
            onClick={() => onSetTool('razor')}
            title="Razor Tool (C) — Click a clip to slice"
          >
            <Scissors size={13} /> <span>Razor</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${activeTool === 'crop' ? 'active' : ''}`}
            onClick={() => onSetTool(activeTool === 'crop' ? 'select' : 'crop')}
            title="Crop & Reframe Tool"
          >
            <Crop size={13} /> <span>Crop</span>
          </button>

          <span className="toolbar-divider" />

          <button
            type="button"
            className="tool-btn"
            disabled={clips.length === 0}
            onClick={onSplitAtPlayhead}
            title="Split at Playhead (Ctrl+K)"
          >
            <Scissors size={13} /> <span>Split</span>
          </button>
          <button
            type="button"
            className="tool-btn danger"
            disabled={!selectedClipId && selectedClipIds.length === 0}
            onClick={onRippleDelete}
            title="Ripple Delete (Del)"
          >
            <Trash2 size={13} /> <span>Ripple Del</span>
          </button>
          <button
            type="button"
            className="tool-btn"
            disabled={!selectedClipId}
            onClick={onCopySelected}
            title="Copy Clip (Ctrl+C)"
          >
            <Copy size={13} />
          </button>
          <button
            type="button"
            className="tool-btn"
            disabled={!hasClipboard}
            onClick={onPasteClipboard}
            title="Paste Clip (Ctrl+V)"
          >
            <ClipboardPaste size={13} />
          </button>
          <button
            type="button"
            className="tool-btn"
            disabled={!selectedClipId}
            onClick={onDuplicateSelected}
            title="Duplicate Clip (Ctrl+D)"
          >
            <CopyPlus size={13} />
          </button>
          <button
            type="button"
            className={`tool-btn ${multiSelectMode ? 'active-indigo' : ''}`}
            onClick={onToggleMultiSelect}
            title="Multi-Select Clips"
          >
            <SquareCheckBig size={13} />
            <span>{selectedClipIds.length > 1 ? `Multi (${selectedClipIds.length})` : 'Multi'}</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${snapEnabled ? 'active-indigo' : ''}`}
            onClick={onToggleSnap}
            title="Snap Timeline (S)"
          >
            <Magnet size={13} /> <span>Snap</span>
          </button>
        </div>

        {/* CapCut AI Quick Actions + Timeline Zoom */}
        <div className="wrap-row" style={{ gap: 4 }}>
          <button type="button" className="tool-btn ai" disabled={clips.length === 0} onClick={onAutoCutSilence}>
            <VolumeX size={12} /> <span>Cut Silence</span>
          </button>
          <button type="button" className="tool-btn ai" disabled={clips.length === 0} onClick={onAutoCaptions}>
            <Captions size={12} /> <span>Auto Captions</span>
          </button>
          <button type="button" className="tool-btn ai" disabled={clips.length === 0} onClick={onAutoBeatSync}>
            <Zap size={12} /> <span>Beat Sync</span>
          </button>
          <button type="button" className="tool-btn ai" disabled={clips.length === 0} onClick={onAutoHighlights}>
            <Flame size={12} /> <span>Highlights</span>
          </button>
          <button type="button" className="tool-btn ai" disabled={clips.length === 0} onClick={onAutoReframe}>
            <ScanFace size={12} /> <span>Auto Reframe</span>
          </button>

          <span className="toolbar-divider" />

          <div className="timeline-zoom-group">
            <button
              type="button"
              className="tool-btn"
              disabled={timelineZoom <= 1}
              onClick={() => onChangeZoom(Math.max(1, Number((timelineZoom - 0.5).toFixed(1))))}
              aria-label="Zoom out timeline"
            >
              <Minus size={12} />
            </button>
            <span className="font-mono" style={{ fontSize: 11, minWidth: 34, textAlign: 'center', color: 'var(--text-muted)' }}>
              {timelineZoom.toFixed(1)}x
            </span>
            <button
              type="button"
              className="tool-btn"
              disabled={timelineZoom >= 8}
              onClick={() => onChangeZoom(Math.min(8, Number((timelineZoom + 0.5).toFixed(1))))}
              aria-label="Zoom in timeline"
            >
              <Plus size={12} />
            </button>
          </div>

          <span className="font-mono" style={{ fontSize: 11, color: 'var(--cyan)', marginLeft: 4 }}>
            {formatTime(playheadSec, true)} / {formatTime(totalDurationSec, true)}
          </span>
        </div>
      </div>

      {/* 6-Track Virtualized Timeline Canvas */}
      <div className="pro-timeline-body">
        {/* Sticky Track Labels Column */}
        <div className="pro-track-labels">
          <button type="button" className="track-label-btn video" onClick={() => onJumpLeftTab('media')}>
            <Video size={12} /> Video
          </button>
          <button type="button" className="track-label-btn audio" onClick={() => onJumpLeftTab('voice')}>
            <AudioWaveform size={12} /> Audio
          </button>
          <button type="button" className="track-label-btn music" onClick={() => onJumpLeftTab('music')}>
            <Music size={12} /> Music
          </button>
          <button type="button" className="track-label-btn sub" onClick={() => onJumpLeftTab('captions')}>
            <Captions size={12} /> Subtitle
          </button>
          <button type="button" className="track-label-btn fx" onClick={() => onJumpLeftTab('effects')}>
            <Sparkles size={12} /> Effects
          </button>
          <button type="button" className="track-label-btn overlay" onClick={() => onJumpLeftTab('overlays')}>
            <Layers size={12} /> Overlay
          </button>
        </div>

        {/* Scrollable Virtualized Track Lanes */}
        <div
          ref={scrollContainerRef}
          className="pro-track-scroll"
          onScroll={(e) => setScrollLeftPx(e.currentTarget.scrollLeft)}
        >
          <div
            onClick={handleTrackSeekClick}
            style={{
              position: 'relative',
              width: `${trackTotalWidthPx}px`,
              minWidth: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              padding: '4px 0',
              cursor: activeTool === 'razor' ? 'crosshair' : 'pointer'
            }}
          >
            {/* Playhead Needle */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${playheadPct}%`,
                width: 2,
                background: 'var(--coral)',
                zIndex: 12,
                pointerEvents: 'none',
                boxShadow: '0 0 8px rgba(255, 94, 58, 0.7)'
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -2,
                  left: -4,
                  width: 10,
                  height: 8,
                  borderRadius: 2,
                  background: 'var(--coral)'
                }}
              />
            </div>

            {/* 1. Video Track (Virtualized + Cached Filmstrip) */}
            <div className="pro-lane" style={{ height: 42 }}>
              {clipSegments
                .filter((seg) => isInViewport(seg.startSec, seg.endSec))
                .map((seg, idx) => {
                  const pos = pctSpan(seg.startSec, seg.endSec);
                  const isSelected =
                    seg.clip.id === selectedClipId || selectedClipIds.includes(seg.clip.id);
                  const thumbs = getCachedThumbStrip(seg.clip);
                  return (
                    <div
                      key={seg.clip.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (activeTool === 'razor') {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const localRatio = Math.min(
                            0.95,
                            Math.max(0.05, (e.clientX - rect.left) / Math.max(1, rect.width))
                          );
                          const srcSlice =
                            seg.clip.trimStart +
                            localRatio * (seg.clip.trimEnd - seg.clip.trimStart);
                          onSplitClipAtTime(seg.clip.id, srcSlice);
                          return;
                        }
                        onSelectClip(seg.clip.id, multiSelectMode || e.shiftKey || e.ctrlKey || e.metaKey);
                        onSeek(seg.startSec);
                      }}
                      style={{
                        position: 'absolute',
                        top: 2,
                        bottom: 2,
                        ...pos,
                        borderRadius: 6,
                        overflow: 'hidden',
                        border: isSelected ? '2px solid var(--coral)' : '1px solid var(--indigo)',
                        background: 'var(--surface-2)',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                    >
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', opacity: 0.45 }}>
                        {thumbs.map((t, ti) => (
                          <img
                            key={ti}
                            src={t}
                            alt=""
                            style={{ flex: 1, height: '100%', objectFit: 'cover', minWidth: 0 }}
                          />
                        ))}
                      </div>
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          padding: '0 6px',
                          fontSize: 10,
                          fontWeight: 700,
                          color: '#fff',
                          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        #{idx + 1} {seg.clip.name}
                        {seg.clip.speedRamp && seg.clip.speedRamp !== 'none' ? ` · ${seg.clip.speedRamp}` : ''}
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* 2. Audio Track (Clip Audio Waveforms) */}
            <div className="pro-lane" style={{ height: 26 }}>
              {clipSegments
                .filter((seg) => isInViewport(seg.startSec, seg.endSec))
                .map((seg) => {
                  const pos = pctSpan(seg.startSec, seg.endSec);
                  return (
                    <div
                      key={`a-${seg.clip.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectClip(seg.clip.id);
                        onSeek(seg.startSec);
                      }}
                      style={{
                        position: 'absolute',
                        top: 2,
                        bottom: 2,
                        ...pos,
                        borderRadius: 5,
                        background: seg.clip.muted ? 'rgba(255,77,106,0.16)' : 'rgba(42,212,232,0.2)',
                        border: seg.clip.muted ? '1px solid rgba(255,77,106,0.45)' : '1px solid rgba(42,212,232,0.55)',
                        padding: '0 6px',
                        fontSize: 9.5,
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        overflow: 'hidden',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <span>{seg.clip.muted ? 'Muted Audio' : `Voice (${Math.round(seg.clip.volume * 100)}%)`}</span>
                    </div>
                  );
                })}
            </div>

            {/* 3. Music Track + Beat Sync Grid */}
            <div className="pro-lane" style={{ height: 24 }}>
              {music && (
                <div
                  style={{
                    position: 'absolute',
                    inset: '2px 0',
                    background: 'rgba(24, 214, 155, 0.2)',
                    border: '1px solid rgba(24, 214, 155, 0.5)',
                    borderRadius: 5,
                    padding: '0 8px',
                    fontSize: 10,
                    fontWeight: 600,
                    color: '#a7f3d0',
                    display: 'flex',
                    alignItems: 'center',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap'
                  }}
                >
                  🎵 {music.name} · {music.bpm || 104} BPM {enhancements.beatSync ? '· Beat Synced' : ''}
                </div>
              )}
              {beatTicks.map((t, bi) => (
                <div
                  key={bi}
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${(t / safeTotal) * 100}%`,
                    width: 1,
                    background: 'rgba(24, 214, 155, 0.45)',
                    pointerEvents: 'none'
                  }}
                />
              ))}
            </div>

            {/* 4. Subtitle Track (Virtualized) */}
            <div className="pro-lane" style={{ height: 22 }}>
              {captions
                .filter((c) => isInViewport(c.startSec, c.endSec))
                .map((c) => (
                  <div
                    key={c.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSeek(c.startSec);
                      onJumpLeftTab('captions');
                    }}
                    style={{
                      position: 'absolute',
                      top: 2,
                      bottom: 2,
                      ...pctSpan(c.startSec, c.endSec),
                      background: 'rgba(123, 136, 255, 0.24)',
                      border: '1px solid rgba(123, 136, 255, 0.55)',
                      borderRadius: 4,
                      fontSize: 9.5,
                      padding: '0 5px',
                      display: 'flex',
                      alignItems: 'center',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {c.urduText || c.text}
                  </div>
                ))}
            </div>

            {/* 5. Effects Track (Virtualized) */}
            <div className="pro-lane" style={{ height: 22 }}>
              {effectMarkers
                .filter((fx) => isInViewport(fx.startSec, fx.endSec))
                .map((fx) => (
                  <div
                    key={fx.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSeek(fx.startSec);
                      onJumpLeftTab('effects');
                    }}
                    style={{
                      position: 'absolute',
                      top: 2,
                      bottom: 2,
                      ...pctSpan(fx.startSec, fx.endSec),
                      background: fx.kind === 'sfx' ? 'rgba(245, 183, 49, 0.28)' : 'rgba(255, 94, 58, 0.22)',
                      border: fx.kind === 'sfx' ? '1px solid var(--amber)' : '1px solid var(--coral)',
                      borderRadius: 4,
                      fontSize: 9.5,
                      padding: '0 5px',
                      display: 'flex',
                      alignItems: 'center',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {fx.label}
                  </div>
                ))}
            </div>

            {/* 6. Overlay Track (Virtualized) */}
            <div className="pro-lane" style={{ height: 22 }}>
              {overlayTrackItems
                .filter((ov) => isInViewport(ov.startSec, ov.endSec))
                .map((ov) => (
                  <div
                    key={ov.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSeek(ov.startSec);
                      onJumpLeftTab('overlays');
                    }}
                    style={{
                      position: 'absolute',
                      top: 2,
                      bottom: 2,
                      ...pctSpan(ov.startSec, ov.endSec),
                      background: 'rgba(26, 32, 48, 0.85)',
                      border: `1px solid ${ov.color}`,
                      borderRadius: 4,
                      fontSize: 9.5,
                      padding: '0 5px',
                      display: 'flex',
                      alignItems: 'center',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {ov.label}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
