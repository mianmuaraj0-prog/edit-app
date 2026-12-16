import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Palette, Sparkles, Subtitles, Upload } from 'lucide-react';
import { JacketStudioControls, StudioToolTab } from './components/JacketStudioControls';
import { SimpleReelPreview } from './components/SimpleReelPreview';
import { generateReelAiContent, runQuickAutoReelBuild } from './engine/reelAutoGenerator';
import { exportTimelineVideo } from './engine/videoExporter';
import { inspectUploadedVideo } from './engine/videoInspect';
import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  ExportQuality,
  ExportResult,
  FrameSystemConfig,
  HeadlineBannerConfig,
  VideoClip
} from './types/editor';
import {
  buildFrameFromJacket,
  CAPTION_LANGUAGES,
  CaptionLanguage,
  JACKET_PRESETS,
  JacketStyleId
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

  const [activeTab, setActiveTab] = useState<StudioToolTab>('jackets');
  const [jacketSection, setJacketSection] = useState<'top' | 'bottom'>('top');
  const [selectedJacketId, setSelectedJacketId] = useState<JacketStyleId>(DEFAULT_JACKET.id);
  const [hasCustomJacketPick, setHasCustomJacketPick] = useState(false);

  const [clip, setClip] = useState<VideoClip | null>(null);
  const [cropToFill, setCropToFill] = useState(true);

  const [frame, setFrame] = useState<FrameSystemConfig>(() => buildFrameFromJacket(DEFAULT_JACKET));
  const [background, setBackground] = useState<BackgroundConfig>(() => ({ ...DEFAULT_JACKET.background }));
  const [captionLanguage, setCaptionLanguage] = useState<CaptionLanguage>('urdu');
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleConfig>(() => ({ ...DEFAULT_JACKET.captionStyle }));
  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [showCaptions, setShowCaptions] = useState(true);

  const [detectedTopic, setDetectedTopic] = useState('');
  const [isAiBusy, setIsAiBusy] = useState(false);
  const [aiStatusText, setAiStatusText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const [exportQuality, setExportQuality] = useState<ExportQuality>('hd');
  const [exportProgress, setExportProgress] = useState({ active: false, percent: 0, stage: '' });
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);

  useEffect(() => {
    return () => {
      if (clip?.url) URL.revokeObjectURL(clip.url);
    };
  }, [clip?.url]);

  useEffect(() => {
    return () => {
      if (exportResult?.blobUrl) URL.revokeObjectURL(exportResult.blobUrl);
    };
  }, [exportResult?.blobUrl]);

  const totalDurationSec = useMemo(() => {
    if (!clip) return 0;
    return getEffectiveClipDuration(clip.trimStart, clip.trimEnd, clip.speed);
  }, [clip]);

  const applyJacketPreset = useCallback(
    (id: JacketStyleId, preserveUserText = true, overrideTop?: string, overrideBottom?: string) => {
      const preset = JACKET_PRESETS.find((j) => j.id === id) || DEFAULT_JACKET;
      setSelectedJacketId(preset.id);
      setBackground({ ...preset.background });

      setFrame((prev) => {
        const isPrevDefaultTop = JACKET_PRESETS.some((p) => p.defaultTopText === prev.topBanner.text);
        const isPrevDefaultBottom = JACKET_PRESETS.some((p) => p.defaultBottomText === prev.bottomBanner.text);
        const nextTop =
          overrideTop ?? (preserveUserText && !isPrevDefaultTop && prev.topBanner.text.trim() ? prev.topBanner.text : preset.defaultTopText);
        const nextBottom =
          overrideBottom ?? (preserveUserText && !isPrevDefaultBottom && prev.bottomBanner.text.trim() ? prev.bottomBanner.text : preset.defaultBottomText);
        return buildFrameFromJacket(preset, nextTop, nextBottom);
      });

      setCaptionStyle((prev) => ({
        ...preset.captionStyle,
        fontFamily:
          captionLanguage === 'english'
            ? 'english_bold'
            : captionLanguage === 'arabic'
            ? 'arabic'
            : 'urdu',
        fontSize: prev.fontSize || preset.captionStyle.fontSize
      }));
    },
    [captionLanguage]
  );

  const runAiOnClip = useCallback(
    async (
      targetClip: VideoClip,
      lang: CaptionLanguage,
      jacketId: JacketStyleId,
      allowAutoJacket: boolean
    ) => {
      setIsAiBusy(true);
      setAiStatusText('Detecting topic, headlines & captions...');
      try {
        const res = await generateReelAiContent(targetClip, lang, jacketId);
        setDetectedTopic(res.detectedTopic);
        setCaptions(res.captions);
        setShowCaptions(true);

        const nextJacketId = allowAutoJacket ? res.suggestedJacketId : jacketId;
        const preset = JACKET_PRESETS.find((j) => j.id === nextJacketId) || DEFAULT_JACKET;
        if (allowAutoJacket) {
          setSelectedJacketId(preset.id);
          setBackground({ ...preset.background });
        }

        const langFont = CAPTION_LANGUAGES.find((l) => l.id === lang)?.font || 'urdu';
        setFrame((prev) => ({
          ...buildFrameFromJacket(preset, res.topHeadline, res.bottomHeadline),
          topBanner: {
            ...(allowAutoJacket ? preset.topBanner : prev.topBanner),
            text: res.topHeadline,
            fontFamily: langFont
          },
          bottomBanner: {
            ...(allowAutoJacket ? preset.bottomBanner : prev.bottomBanner),
            text: res.bottomHeadline,
            fontFamily: langFont
          }
        }));
        setCaptionStyle((prev) => ({
          ...(allowAutoJacket ? preset.captionStyle : prev),
          fontFamily: langFont
        }));
      } finally {
        setIsAiBusy(false);
        setAiStatusText('');
      }
    },
    []
  );

  const handleVideoFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const file = files[0];
      if (!file.type.startsWith('video/')) {
        setNotice('Please select a valid video file.');
        return;
      }

      setNotice(null);
      setExportResult(null);
      setIsAiBusy(true);
      setAiStatusText('Loading video...');
      try {
        const inspected = await inspectUploadedVideo(file);
        setClip(inspected);
        await runAiOnClip(inspected, captionLanguage, selectedJacketId, !hasCustomJacketPick);
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Could not load video.');
        setIsAiBusy(false);
        setAiStatusText('');
      }
    },
    [captionLanguage, hasCustomJacketPick, runAiOnClip, selectedJacketId]
  );

  const triggerUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleUpdateBanner = (section: 'top' | 'bottom', patch: Partial<HeadlineBannerConfig>) => {
    setFrame((prev) =>
      section === 'top'
        ? { ...prev, topBanner: { ...prev.topBanner, ...patch } }
        : { ...prev, bottomBanner: { ...prev.bottomBanner, ...patch } }
    );
  };

  const handleSelectLanguage = async (lang: CaptionLanguage) => {
    setCaptionLanguage(lang);
    const langFont = CAPTION_LANGUAGES.find((l) => l.id === lang)?.font || 'urdu';
    setCaptionStyle((prev) => ({ ...prev, fontFamily: langFont }));

    if (clip) {
      await runAiOnClip(clip, lang, selectedJacketId, false);
    }
  };

  const handleRegenerateCaptions = async () => {
    if (!clip) return;
    setIsAiBusy(true);
    setAiStatusText('Generating auto captions...');
    try {
      const res = await generateReelAiContent(clip, captionLanguage, selectedJacketId);
      setCaptions(res.captions);
      setShowCaptions(true);
      if (res.detectedTopic) setDetectedTopic(res.detectedTopic);
    } finally {
      setIsAiBusy(false);
      setAiStatusText('');
    }
  };

  const handleRegenerateHeadlines = async () => {
    if (!clip) return;
    await runAiOnClip(clip, captionLanguage, selectedJacketId, false);
  };

  const handleAutoBuildReel = async () => {
    if (!clip) return;
    setIsAiBusy(true);
    setAiStatusText('Building complete 9:16 reel...');
    try {
      const built = await runQuickAutoReelBuild(clip, captionLanguage, selectedJacketId);
      setClip(built.trimmedClip);
      setDetectedTopic(built.aiContent.detectedTopic);
      setCaptions(built.aiContent.captions);
      setShowCaptions(true);
      const langFont = CAPTION_LANGUAGES.find((l) => l.id === captionLanguage)?.font || 'urdu';
      setFrame((prev) => ({
        ...prev,
        topBanner: {
          ...prev.topBanner,
          text: built.aiContent.topHeadline,
          fontFamily: langFont
        },
        bottomBanner: {
          ...prev.bottomBanner,
          text: built.aiContent.bottomHeadline,
          fontFamily: langFont
        }
      }));
      setNotice(
        built.silencesCutCount > 0
          ? `Auto Reel ready — trimmed ${built.silencesCutCount} silent pause(s) & synced captions.`
          : 'Auto Reel ready — enhanced colors, headlines & captions.'
      );
    } finally {
      setIsAiBusy(false);
      setAiStatusText('');
    }
  };

  const handleStartExport = async () => {
    if (!clip) return;
    setNotice(null);
    setExportResult(null);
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
        accept="video/*"
        style={{ display: 'none' }}
        onChange={(e) => handleVideoFiles(e.target.files)}
      />

      {/* Clean Top Bar: Brand + Strictly 5 Main Buttons */}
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
            className="five-btn upload"
            onClick={triggerUpload}
          >
            <Upload size={16} />
            <span>Upload Video</span>
          </button>

          <button
            type="button"
            className={`five-btn ${activeTab === 'jackets' ? 'active' : ''}`}
            onClick={() => setActiveTab('jackets')}
          >
            <Palette size={16} />
            <span>Choose Jacket</span>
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
            className={`five-btn ${activeTab === 'headlines' ? 'active' : ''}`}
            onClick={() => setActiveTab('headlines')}
          >
            <Sparkles size={16} />
            <span>AI Headlines</span>
          </button>

          <button
            type="button"
            className={`five-btn export ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            <Download size={16} />
            <span>Export</span>
          </button>
        </nav>
      </header>

      {notice && (
        <div className="simple-notice" role="status">
          <span>{notice}</span>
          <button type="button" className="chip" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Lightweight Two-Column Stage: Fixed 9:16 Preview + Clean Active Controls */}
      <main className="simple-main">
        <section className="simple-preview-col">
          <SimpleReelPreview
            clip={clip}
            frame={frame}
            background={background}
            captionStyle={captionStyle}
            captions={captions}
            showCaptions={showCaptions}
            cropToFill={cropToFill}
            isAiBusy={isAiBusy}
            aiStatusText={aiStatusText}
            onToggleCropToFill={() => setCropToFill((v) => !v)}
            onUploadClick={triggerUpload}
            onSelectJacketSection={(section) => {
              setJacketSection(section);
              setActiveTab('jackets');
            }}
          />
        </section>

        <section className="simple-controls-col">
          <JacketStudioControls
            activeTab={activeTab}
            jacketSection={jacketSection}
            onChangeJacketSection={setJacketSection}
            selectedJacketId={selectedJacketId}
            frame={frame}
            captionLanguage={captionLanguage}
            captions={captions}
            captionStyle={captionStyle}
            showCaptions={showCaptions}
            detectedTopic={detectedTopic}
            clipCount={clip ? 1 : 0}
            totalDurationSec={totalDurationSec}
            isAiBusy={isAiBusy}
            exportQuality={exportQuality}
            exportProgress={exportProgress}
            exportResult={exportResult}
            onUploadClick={triggerUpload}
            onSelectJacket={(id) => {
              setHasCustomJacketPick(true);
              applyJacketPreset(id, true);
            }}
            onUpdateBanner={handleUpdateBanner}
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
            onRegenerateHeadlines={handleRegenerateHeadlines}
            onAutoBuildReel={handleAutoBuildReel}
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
