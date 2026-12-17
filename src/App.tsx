import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Layers, PanelBottom, PanelTop, Subtitles, Upload, X } from 'lucide-react';
import { JacketStudioControls, StudioToolTab } from './components/JacketStudioControls';
import { JacketStudioPage } from './components/JacketStudioPage';
import { SimpleReelPreview } from './components/SimpleReelPreview';
import { generateReelAiContent } from './engine/reelAutoGenerator';
import { exportTimelineVideo } from './engine/videoExporter';
import { createFastInitialClip, isSupportedVideoFile } from './engine/videoInspect';
import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  DEFAULT_PROGRESS_BAR,
  ExportQuality,
  ExportResult,
  FrameSystemConfig,
  HeadlineBannerConfig,
  ProgressBarConfig,
  VideoClip
} from './types/editor';
import {
  buildFrameFromJacket,
  CAPTION_LANGUAGES,
  CaptionLanguage,
  JACKET_PRESETS
} from './types/jackets';
import { getEffectiveClipDuration } from './utils/formatters';

const DEFAULT_JACKET = JACKET_PRESETS[0];

const DEFAULT_EXPORT_ENHANCEMENTS: AiEnhancementSettings = {
  autoCutSilence: false,
  autoColorGrade: true,
  autoAudioCleanup: true,
  noiseReduction: true,
  voiceIsolation: false,
  autoDucking: false,
  autoFaceFocus: true,
  motionBlur: false,
  shakeEffect: false,
  flashEffect: false,
  viralProgressBar: false,
  particles: 'none',
  zoomEffect: 'none'
};

export function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const createdBlobUrlsRef = useRef<Set<string>>(new Set());
  const hydratedClipIdsRef = useRef<Set<string>>(new Set());

  const [studioMode, setStudioMode] = useState<'video_reel' | 'jacket_studio'>('video_reel');
  const [activeTab, setActiveTab] = useState<StudioToolTab>('top_jacket');
  const [clip, setClip] = useState<VideoClip | null>(null);
  const [cropToFill, setCropToFill] = useState(true);

  const [frame, setFrame] = useState<FrameSystemConfig>(() => buildFrameFromJacket(DEFAULT_JACKET));
  const [background, setBackground] = useState<BackgroundConfig>(() => ({ ...DEFAULT_JACKET.background }));
  const [captionLanguage, setCaptionLanguage] = useState<CaptionLanguage>('urdu');
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleConfig>(() => ({ ...DEFAULT_JACKET.captionStyle }));
  const [progressBar] = useState<ProgressBarConfig>(() => ({ ...DEFAULT_PROGRESS_BAR }));
  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [showCaptions, setShowCaptions] = useState(true);

  const [isAiBusy, setIsAiBusy] = useState(false);
  const [aiStatusText, setAiStatusText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const [exportQuality, setExportQuality] = useState<ExportQuality>('hd');
  const [exportProgress, setExportProgress] = useState({ active: false, percent: 0, stage: '' });
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);

  // Revoke any tracked blob URLs only when the app unmounts
  useEffect(() => {
    const urls = createdBlobUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  const totalDurationSec = useMemo(() => {
    if (!clip) return 0;
    return getEffectiveClipDuration(clip.trimStart, Math.max(clip.trimEnd, clip.durationSec), clip.speed);
  }, [clip]);

  const generateCaptionsForClip = useCallback(
    async (targetClip: VideoClip, lang: CaptionLanguage) => {
      setIsAiBusy(true);
      setAiStatusText('Generating auto captions...');
      try {
        const res = await generateReelAiContent(targetClip, lang, DEFAULT_JACKET.id);
        setCaptions(res.captions);
        setShowCaptions(true);
      } catch {
        // Non-fatal: video preview still works even if caption generation fails
      } finally {
        setIsAiBusy(false);
        setAiStatusText('');
      }
    },
    []
  );

  const handleVideoFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const file = files[0];
      if (!isSupportedVideoFile(file)) {
        setNotice(`Unsupported file "${file.name}". Please upload an MP4, MOV, or WebM video.`);
        return;
      }

      setNotice(null);
      setExportResult((prev) => {
        if (prev?.blobUrl) {
          URL.revokeObjectURL(prev.blobUrl);
        }
        return null;
      });

      const objectUrl = URL.createObjectURL(file);
      createdBlobUrlsRef.current.add(objectUrl);

      setClip((prev) => {
        if (prev?.url && prev.url !== objectUrl && createdBlobUrlsRef.current.has(prev.url)) {
          URL.revokeObjectURL(prev.url);
          createdBlobUrlsRef.current.delete(prev.url);
        }
        return createFastInitialClip(file, objectUrl);
      });
    },
    []
  );

  const handleVideoMetadataLoaded = useCallback(
    (clipId: string, durationSec: number, width: number, height: number) => {
      let updatedClip: VideoClip | null = null;
      setClip((prev) => {
        if (!prev || prev.id !== clipId) return prev;
        const safeDur = durationSec > 0 ? durationSec : prev.durationSec || 5;
        const next: VideoClip = {
          ...prev,
          durationSec: safeDur,
          width: width > 0 ? width : prev.width,
          height: height > 0 ? height : prev.height,
          trimEnd: prev.trimEnd > 0 ? prev.trimEnd : safeDur
        };
        updatedClip = next;
        return next;
      });

      if (!hydratedClipIdsRef.current.has(clipId) && updatedClip) {
        hydratedClipIdsRef.current.add(clipId);
        void generateCaptionsForClip(updatedClip, captionLanguage);
      }
    },
    [captionLanguage, generateCaptionsForClip]
  );

  const handleVideoError = useCallback((_clipId: string, message: string) => {
    setNotice(message);
  }, []);

  const triggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  // Strictly independent updates for Top Jacket or Bottom Jacket
  const handleUpdateBanner = useCallback(
    (section: 'top' | 'bottom', patch: Partial<HeadlineBannerConfig>) => {
      setFrame((prev) =>
        section === 'top'
          ? { ...prev, topBanner: { ...prev.topBanner, ...patch } }
          : { ...prev, bottomBanner: { ...prev.bottomBanner, ...patch } }
      );
    },
    []
  );

  const handleResetBannerLayout = useCallback((section: 'top' | 'bottom') => {
    setFrame((prev) =>
      section === 'top'
        ? { ...prev, topBanner: { ...prev.topBanner, heightRatio: 0.175, offsetY: 0 } }
        : { ...prev, bottomBanner: { ...prev.bottomBanner, heightRatio: 0.175, offsetY: 0 } }
    );
  }, []);

  const handleUpdateBackground = useCallback((patch: Partial<BackgroundConfig>) => {
    setBackground((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetVideoArea = useCallback(() => {
    setBackground((prev) => ({
      ...prev,
      videoScale: 1,
      videoHeightScale: 1,
      videoZoom: 1,
      videoOffsetX: 0,
      videoOffsetY: 0
    }));
  }, []);

  const handleSelectLanguage = async (lang: CaptionLanguage) => {
    setCaptionLanguage(lang);
    const langFont = CAPTION_LANGUAGES.find((l) => l.id === lang)?.font || 'urdu';
    setCaptionStyle((prev) => ({ ...prev, fontFamily: langFont }));

    if (clip) {
      await generateCaptionsForClip(clip, lang);
    }
  };

  const handleRegenerateCaptions = async () => {
    if (!clip) return;
    await generateCaptionsForClip(clip, captionLanguage);
  };

  const handleStartExport = async () => {
    if (!clip) return;
    setNotice(null);
    setExportResult((prev) => {
      if (prev?.blobUrl) URL.revokeObjectURL(prev.blobUrl);
      return null;
    });
    const abort = new AbortController();
    exportAbortRef.current = abort;
    setExportProgress({ active: true, percent: 2, stage: 'Preparing 9:16 Reel...' });

    try {
      const result = await exportTimelineVideo({
        clips: [clip],
        platform: 'reels',
        quality: exportQuality,
        cropToFill,
        enhancements: DEFAULT_EXPORT_ENHANCEMENTS,
        background,
        frame,
        overlays: [],
        videoOverlays: [],
        imageOverlays: [],
        motionGraphics: [],
        stickers: [],
        captions,
        captionStyle,
        progressBar,
        customFonts: [],
        burnCaptions: showCaptions,
        sfxEvents: [],
        music: null,
        onProgress: (percent, stage) => setExportProgress({ active: true, percent, stage }),
        signal: abort.signal
      });
      setExportResult(result);
    } catch (err) {
      if (!(err instanceof Error && err.message === 'Export cancelled.')) {
        setNotice(err instanceof Error ? err.message : 'Export failed.');
      }
    } finally {
      exportAbortRef.current = null;
      setExportProgress({ active: false, percent: 0, stage: '' });
    }
  };

  const handleUseJacketInVideoEditor = useCallback((transparentPngUrl: string, projectName: string) => {
    createdBlobUrlsRef.current.add(transparentPngUrl);
    setFrame((prev) => {
      if (prev.customFrameUrl && createdBlobUrlsRef.current.has(prev.customFrameUrl)) {
        URL.revokeObjectURL(prev.customFrameUrl);
        createdBlobUrlsRef.current.delete(prev.customFrameUrl);
      }
      return {
        ...prev,
        customFrameUrl: transparentPngUrl,
        customFrameOpacity: 1,
        topBanner: { ...prev.topBanner, enabled: false },
        bottomBanner: { ...prev.bottomBanner, enabled: false }
      };
    });
    setStudioMode('video_reel');
    setNotice(`Applied "${projectName}" transparent PNG jacket to Video Studio.`);
  }, []);

  const handleClearCustomJacketOverlay = useCallback(() => {
    setFrame((prev) => {
      if (prev.customFrameUrl && createdBlobUrlsRef.current.has(prev.customFrameUrl)) {
        URL.revokeObjectURL(prev.customFrameUrl);
        createdBlobUrlsRef.current.delete(prev.customFrameUrl);
      }
      return {
        ...prev,
        customFrameUrl: null,
        topBanner: { ...prev.topBanner, enabled: true },
        bottomBanner: { ...prev.bottomBanner, enabled: true }
      };
    });
  }, []);

  if (studioMode === 'jacket_studio') {
    return (
      <JacketStudioPage
        onExitToVideoEditor={() => setStudioMode('video_reel')}
        onUseJacketInVideoEditor={handleUseJacketInVideoEditor}
      />
    );
  }

  return (
    <div
      className="simple-shell"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        handleVideoFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
        style={{ display: 'none' }}
        onChange={(e) => handleVideoFiles(e.target.files)}
      />

      {/* Clean Top Bar: Brand + CREATE JACKET ONLY + 5 Main Reel Actions */}
      <header className="simple-topbar">
        <div className="simple-brand">
          <img src="/icons/icon-192.png" alt="ClipCraft AI" className="brand-icon" />
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.1 }}>ClipCraft AI</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>9:16 Reel Jacket Studio</div>
          </div>
        </div>

        <nav className="five-btn-bar" aria-label="Main Studio Actions">
          <button
            type="button"
            className="five-btn jacket-maker"
            data-testid="create-jacket-only-btn"
            onClick={() => setStudioMode('jacket_studio')}
          >
            <Layers size={16} />
            <span>CREATE JACKET ONLY</span>
          </button>

          <button
            type="button"
            className="five-btn upload"
            onClick={triggerUpload}
          >
            <Upload size={16} />
            <span>Upload Video</span>
          </button>

          <button
            type="button"
            className={`five-btn ${activeTab === 'top_jacket' ? 'active' : ''}`}
            onClick={() => {
              if (frame.customFrameUrl) handleClearCustomJacketOverlay();
              setActiveTab('top_jacket');
            }}
          >
            <PanelTop size={16} />
            <span>Edit Top Jacket</span>
          </button>

          <button
            type="button"
            className={`five-btn ${activeTab === 'bottom_jacket' ? 'active' : ''}`}
            onClick={() => {
              if (frame.customFrameUrl) handleClearCustomJacketOverlay();
              setActiveTab('bottom_jacket');
            }}
          >
            <PanelBottom size={16} />
            <span>Edit Bottom Jacket</span>
          </button>

          <button
            type="button"
            className={`five-btn ${activeTab === 'captions' ? 'active' : ''}`}
            onClick={() => setActiveTab('captions')}
          >
            <Subtitles size={16} />
            <span>Auto Captions</span>
          </button>

          <button
            type="button"
            className={`five-btn export ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            <Download size={16} />
            <span>Export Reel</span>
          </button>
        </nav>
      </header>

      {frame.customFrameUrl && (
        <div className="simple-notice" role="status">
          <span>
            Custom Transparent PNG Jacket overlay is active. Video plays through the transparent center.
          </span>
          <div className="wrap-row">
            <button
              type="button"
              className="chip active"
              onClick={() => setStudioMode('jacket_studio')}
            >
              Edit in Jacket Studio
            </button>
            <button
              type="button"
              className="chip"
              onClick={handleClearCustomJacketOverlay}
            >
              <X size={13} /> Switch to Classic Banners
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div className="simple-notice" role="status">
          <span>{notice}</span>
          <button type="button" className="chip" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Two-Column Stage: Center 9:16 Preview + Independent Active Editor */}
      <main className="simple-main">
        <section className="simple-preview-col">
          <SimpleReelPreview
            clip={clip}
            frame={frame}
            background={background}
            captionStyle={captionStyle}
            progressBar={progressBar}
            captions={captions}
            showCaptions={showCaptions}
            cropToFill={cropToFill}
            isAiBusy={isAiBusy}
            aiStatusText={aiStatusText}
            onToggleCropToFill={() => setCropToFill((v) => !v)}
            onUploadClick={triggerUpload}
            onSelectJacketSection={(section) =>
              setActiveTab(section === 'top' ? 'top_jacket' : 'bottom_jacket')
            }
            onUpdateBanner={handleUpdateBanner}
            onUpdateBackground={handleUpdateBackground}
            onResetVideoArea={handleResetVideoArea}
            onVideoMetadataLoaded={handleVideoMetadataLoaded}
            onVideoError={handleVideoError}
          />
        </section>

        <section className="simple-controls-col">
          <JacketStudioControls
            activeTab={activeTab}
            frame={frame}
            captionLanguage={captionLanguage}
            captions={captions}
            captionStyle={captionStyle}
            showCaptions={showCaptions}
            clipCount={clip ? 1 : 0}
            totalDurationSec={totalDurationSec}
            isAiBusy={isAiBusy}
            exportQuality={exportQuality}
            exportProgress={exportProgress}
            exportResult={exportResult}
            onUploadClick={triggerUpload}
            onUpdateBanner={handleUpdateBanner}
            onResetBannerLayout={handleResetBannerLayout}
            onSelectLanguage={handleSelectLanguage}
            onToggleCaptions={() => setShowCaptions((v) => !v)}
            onRegenerateCaptions={handleRegenerateCaptions}
            onUpdateCaptionText={(id, nextText) =>
              setCaptions((prev) =>
                prev.map((c) =>
                  c.id === id
                    ? {
                        ...c,
                        text: nextText,
                        urduText: captionLanguage !== 'english' ? nextText : undefined
                      }
                    : c
                )
              )
            }
            onUpdateCaptionStyle={(patch) => setCaptionStyle((prev) => ({ ...prev, ...patch }))}
            onSelectExportQuality={setExportQuality}
            onStartExport={handleStartExport}
            onCancelExport={() => exportAbortRef.current?.abort()}
          />
        </section>
      </main>
    </div>
  );
}

export default App;
