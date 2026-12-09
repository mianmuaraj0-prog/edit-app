import React, { useMemo, useRef, useState } from 'react';
import {
  Captions,
  Download,
  Film,
  KeyRound,
  LayoutTemplate,
  Music,
  Upload,
  Wand2,
  X
} from 'lucide-react';
import { AiStudioPanel } from './components/AiStudioPanel';
import { AudioMusicPanel } from './components/AudioMusicPanel';
import { TemplateBackgroundPanel } from './components/TemplateBackgroundPanel';
import { TextAndCaptionsPanel } from './components/TextAndCaptionsPanel';
import { TimelinePanel } from './components/TimelinePanel';
import { VideoPreviewStage } from './components/VideoPreviewStage';
import {
  getDefaultEnhancementsForStyle,
  getStoredGeminiKey,
  runAiCaptions,
  runCopyrightShieldCheck,
  runHighlightDetection,
  runMasterAutoEdit,
  setSessionGeminiKey
} from './engine/aiDirector';
import { exportTimelineVideo } from './engine/videoExporter';
import { inspectUploadedVideo } from './engine/videoInspect';
import {
  AiAutoEditSummary,
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionSegment,
  CopyrightCheckReport,
  EditorStyleMode,
  EnergyPoint,
  ExportResult,
  HeadlineBannerConfig,
  HeadlineLanguage,
  HighlightSegment,
  ImageOverlay,
  MusicTrack,
  PLATFORM_SPECS,
  REEL_TEMPLATES,
  ReelTemplateId,
  ReelVersion,
  SfxEvent,
  StickerOverlay,
  TargetPlatform,
  TextOverlay,
  VideoClip,
  WatermarkConfig
} from './types/editor';
import { formatBytes, formatTime, getEffectiveClipDuration } from './utils/formatters';

type WorkspaceTab = 'ai' | 'template' | 'clips' | 'text' | 'music';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DEFAULT_TEMPLATE = REEL_TEMPLATES[0]; // Islamic Lecture Template by default

export function App() {
  const [sourceClips, setSourceClips] = useState<VideoClip[]>([]);
  const [clips, setClips] = useState<VideoClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('ai');

  const [selectedTemplateId, setSelectedTemplateId] = useState<ReelTemplateId>(DEFAULT_TEMPLATE.id);
  const [headlineLanguage, setHeadlineLanguage] = useState<HeadlineLanguage>('bilingual');
  const [platform, setPlatform] = useState<TargetPlatform>(DEFAULT_TEMPLATE.recommendedPlatform);
  const [highQuality, setHighQuality] = useState(true);
  const [cropToFill, setCropToFill] = useState(true);
  const [styleMode, setStyleMode] = useState<EditorStyleMode>(DEFAULT_TEMPLATE.recommendedStyle);
  const [enhancements, setEnhancements] = useState<AiEnhancementSettings>(() =>
    getDefaultEnhancementsForStyle(DEFAULT_TEMPLATE.recommendedStyle)
  );

  const [topBanner, setTopBanner] = useState<HeadlineBannerConfig>(() => ({ ...DEFAULT_TEMPLATE.topBanner }));
  const [bottomBanner, setBottomBanner] = useState<HeadlineBannerConfig>(() => ({
    ...DEFAULT_TEMPLATE.bottomBanner
  }));
  const [background, setBackground] = useState<BackgroundConfig>(() => ({ ...DEFAULT_TEMPLATE.background }));

  const [reelVersions, setReelVersions] = useState<ReelVersion[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);

  const [overlays, setOverlays] = useState<TextOverlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [imageOverlays, setImageOverlays] = useState<ImageOverlay[]>([]);
  const [stickers, setStickers] = useState<StickerOverlay[]>([]);
  const [watermark, setWatermark] = useState<WatermarkConfig>({
    enabled: false,
    text: '@ClipCraftStudio',
    x: 0.5,
    y: 0.87,
    fontSize: 18,
    color: '#ffffff',
    opacity: 0.72
  });

  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [burnCaptions, setBurnCaptions] = useState(true);
  const [sfxEvents, setSfxEvents] = useState<SfxEvent[]>([]);
  const [music, setMusic] = useState<MusicTrack | null>(null);

  const [playheadSec, setPlayheadSec] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [isAutoEditing, setIsAutoEditing] = useState(false);
  const [isGeneratingCaptions, setIsGeneratingCaptions] = useState(false);
  const [isScanningHighlights, setIsScanningHighlights] = useState(false);
  const [isCheckingCopyright, setIsCheckingCopyright] = useState(false);

  const [aiSummary, setAiSummary] = useState<AiAutoEditSummary | null>(null);
  const [highlights, setHighlights] = useState<HighlightSegment[]>([]);
  const [energyCurve, setEnergyCurve] = useState<EnergyPoint[]>([]);
  const [copyrightReport, setCopyrightReport] = useState<CopyrightCheckReport | null>(null);

  const [exportProgress, setExportProgress] = useState<{ active: boolean; percent: number; stage: string }>({
    active: false,
    percent: 0,
    stage: ''
  });
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const quickUploadInputRef = useRef<HTMLInputElement | null>(null);

  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState(getStoredGeminiKey());

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  React.useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const totalDurationSec = useMemo(
    () => clips.reduce((sum, c) => sum + getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed), 0),
    [clips]
  );

  const activeVersionName = useMemo(
    () => reelVersions.find((v) => v.id === activeVersionId)?.name,
    [reelVersions, activeVersionId]
  );

  const activeTemplateSpec = useMemo(
    () => REEL_TEMPLATES.find((t) => t.id === selectedTemplateId) || REEL_TEMPLATES[0],
    [selectedTemplateId]
  );

  const handleSelectTemplate = (id: ReelTemplateId) => {
    const tpl = REEL_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setSelectedTemplateId(tpl.id);
    setStyleMode(tpl.recommendedStyle);
    setPlatform(tpl.recommendedPlatform);
    setEnhancements(getDefaultEnhancementsForStyle(tpl.recommendedStyle));
    setTopBanner({ ...tpl.topBanner });
    setBottomBanner({ ...tpl.bottomBanner });
    setBackground((prev) => ({
      ...tpl.background,
      imageUrl: prev.mode === 'image' ? prev.imageUrl : tpl.background.imageUrl
    }));
    setStatusMessage(`Applied ${tpl.label} template.`);
  };

  const handleSelectStyleMode = (nextStyle: EditorStyleMode) => {
    setStyleMode(nextStyle);
    setEnhancements(getDefaultEnhancementsForStyle(nextStyle));
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsImporting(true);
    setStatusMessage(null);
    try {
      const files = Array.from(fileList);
      const inspected: VideoClip[] = [];
      for (const file of files) {
        const clip = await inspectUploadedVideo(file);
        inspected.push(clip);
      }
      setSourceClips((prev) => [...prev, ...inspected]);
      setClips((prev) => {
        const next = [...prev, ...inspected];
        if (!selectedClipId && next[0]) setSelectedClipId(next[0].id);
        return next;
      });
      setActiveTab('ai');
      setStatusMessage(
        `Uploaded ${inspected.length} clip(s). Pick a template & click Auto Generate Reel.`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to import video.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleMoveClip = (id: string, delta: -1 | 1) => {
    setClips((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSplitClip = (targetClipId?: string) => {
    if (clips.length === 0) return;
    let cursor = 0;
    let chosenIdx = -1;
    let splitSourceSec = 0;

    if (targetClipId) {
      chosenIdx = clips.findIndex((c) => c.id === targetClipId);
      if (chosenIdx >= 0) {
        const c = clips[chosenIdx];
        splitSourceSec = c.trimStart + (c.trimEnd - c.trimStart) / 2;
      }
    } else {
      for (let i = 0; i < clips.length; i++) {
        const c = clips[i];
        const eff = getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed);
        if (playheadSec <= cursor + eff || i === clips.length - 1) {
          chosenIdx = i;
          const localElapsed = Math.max(0.3, Math.min(eff - 0.3, playheadSec - cursor));
          splitSourceSec = c.trimStart + localElapsed * c.speed;
          break;
        }
        cursor += eff;
      }
    }

    if (chosenIdx < 0) return;
    const orig = clips[chosenIdx];
    if (orig.trimEnd - orig.trimStart < 0.8) {
      setStatusMessage('Clip is too short to split further.');
      return;
    }

    const safeSplit = Math.max(orig.trimStart + 0.35, Math.min(orig.trimEnd - 0.35, splitSourceSec));
    const partA: VideoClip = { ...orig, trimEnd: safeSplit };
    const partB: VideoClip = {
      ...orig,
      id: crypto.randomUUID(),
      name: `${orig.name} (Part 2)`,
      trimStart: safeSplit
    };

    setClips((prev) => {
      const next = [...prev];
      next.splice(chosenIdx, 1, partA, partB);
      return next;
    });
    setSelectedClipId(partB.id);
    setStatusMessage(`Split clip at ${formatTime(safeSplit, true)}.`);
  };

  const handleRemoveClip = (id: string) => {
    setClips((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (selectedClipId === id) setSelectedClipId(next[0]?.id ?? null);
      return next;
    });
  };

  const handleUpdateClip = (id: string, patch: Partial<VideoClip>) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const applyReelVersion = (ver: ReelVersion) => {
    setActiveVersionId(ver.id);
    setClips(ver.clips);
    setSelectedClipId(ver.clips[0]?.id ?? null);
    setOverlays(ver.overlays);
    setStickers(ver.stickers);
    setCaptions(ver.captions);
    setSfxEvents(ver.sfxEvents);
    setMusic(ver.music);
    setEnhancements(ver.enhancements);
    setTopBanner(ver.topBanner);
    setBottomBanner(ver.bottomBanner);
    setPlayheadSec(0);
  };

  const handleRunMasterAutoEdit = async () => {
    const baseInput = sourceClips.length > 0 ? sourceClips : clips;
    if (baseInput.length === 0) return;

    setIsAutoEditing(true);
    setStatusMessage(null);
    try {
      const res = await runMasterAutoEdit(
        baseInput,
        platform,
        styleMode,
        enhancements,
        activeTemplateSpec,
        headlineLanguage
      );
      setReelVersions(res.versions);
      if (res.versions[0]) {
        applyReelVersion(res.versions[0]);
      }
      setTopBanner(res.topBanner);
      setBottomBanner(res.bottomBanner);
      setAiSummary(res.summary);
      setEnergyCurve(res.energyCurve);
      setHighlights(res.highlights);
      setStatusMessage(
        `${activeTemplateSpec.label} reel generated with Urdu/Arabic/English banners, captions & 3 versions!`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'AI Auto-Edit failed.');
    } finally {
      setIsAutoEditing(false);
    }
  };

  const handleSelectReelVersion = (versionId: string) => {
    const ver = reelVersions.find((v) => v.id === versionId);
    if (!ver) return;
    applyReelVersion(ver);
    setStatusMessage(`Switched preview to ${ver.name}.`);
  };

  const handleRunHighlights = async () => {
    if (clips.length === 0) return;
    setIsScanningHighlights(true);
    try {
      const res = await runHighlightDetection(clips);
      setEnergyCurve(res.timelinePoints);
      setHighlights(res.highlights);
      setStatusMessage(`Detected ${res.highlights.length} highlight peak(s).`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Highlight scan failed.');
    } finally {
      setIsScanningHighlights(false);
    }
  };

  const handleTrimToHighlight = (h: HighlightSegment) => {
    handleUpdateClip(h.clipId, {
      trimStart: h.startSec,
      trimEnd: h.endSec,
      aiNote: `Trimmed to ${h.score}% peak`
    });
    setSelectedClipId(h.clipId);
    setStatusMessage(`Applied highlight cut to ${h.clipName}.`);
  };

  const handleGenerateCaptions = async () => {
    if (clips.length === 0) return;
    setIsGeneratingCaptions(true);
    try {
      const res = await runAiCaptions(clips, totalDurationSec, styleMode, headlineLanguage);
      setCaptions(res.captions);
      setStatusMessage(
        res.usedGemini
          ? `Synced ${res.captions.length} Gemini AI captions.`
          : `Synced ${res.captions.length} timed captions — tap any line to edit.`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Caption generation failed.');
    } finally {
      setIsGeneratingCaptions(false);
    }
  };

  const handleRunCopyrightCheck = async () => {
    if (clips.length === 0) return;
    setIsCheckingCopyright(true);
    try {
      const report = await runCopyrightShieldCheck(
        clips,
        music?.sourceType === 'upload',
        platform
      );
      setCopyrightReport(report);
      setStatusMessage(`Copyright Check: ${report.overallLevel.toUpperCase()} (${report.score}/100)`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Copyright check failed.');
    } finally {
      setIsCheckingCopyright(false);
    }
  };

  const handleMuteFlaggedAudio = () => {
    if (!copyrightReport) return;
    const flaggedIds = new Set(
      copyrightReport.findings.filter((f) => f.shouldMuteAudio).map((f) => f.clipId)
    );
    setClips((prev) => prev.map((c) => (flaggedIds.has(c.id) ? { ...c, muted: true } : c)));
    setCopyrightReport((prev) =>
      prev
        ? {
            ...prev,
            overallLevel: 'safe',
            score: 14,
            audioRiskNote: 'Flagged clip audio muted. Safe to pair with ClipCraft royalty-free music.',
            findings: prev.findings.map((f) =>
              flaggedIds.has(f.clipId) ? { ...f, riskLevel: 'safe', shouldMuteAudio: false } : f
            )
          }
        : null
    );
    setStatusMessage('Muted flagged clip audio.');
  };

  const handleExport = async () => {
    if (clips.length === 0) {
      setStatusMessage('Please upload at least one video clip first.');
      return;
    }
    const controller = new AbortController();
    exportAbortRef.current = controller;
    setExportResult(null);
    setExportProgress({ active: true, percent: 0, stage: 'Preparing 9:16 template, banners & audio mixer...' });

    try {
      const result = await exportTimelineVideo({
        clips,
        platform,
        highQuality,
        cropToFill,
        enhancements,
        background,
        topBanner,
        bottomBanner,
        overlays,
        imageOverlays,
        stickers,
        watermark,
        captions,
        burnCaptions,
        sfxEvents,
        music,
        onProgress: (percent, stage) => setExportProgress({ active: true, percent, stage }),
        signal: controller.signal
      });
      setExportProgress({ active: false, percent: 100, stage: '' });
      setExportResult(result);
    } catch (err) {
      setExportProgress({ active: false, percent: 0, stage: '' });
      setStatusMessage(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  return (
    <div className="studio-shell">
      <input
        ref={quickUploadInputRef}
        type="file"
        accept="video/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Bar */}
      <header className="topbar">
        <div className="brand-row">
          <img src="/icons/icon-192.png" alt="ClipCraft" className="brand-icon" />
          <div>
            <h1 style={{ fontSize: 18, lineHeight: 1.1 }}>ClipCraft AI</h1>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Islamic &amp; News Reel Studio
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          {installPrompt && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                await installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              }}
              style={{ minHeight: 36, padding: '6px 10px', fontSize: 12 }}
            >
              Install App
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => quickUploadInputRef.current?.click()}
            disabled={isImporting}
            style={{ minHeight: 38, padding: '6px 10px' }}
            title="Upload video clips"
          >
            <Upload size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowKeyModal(true)}
            title="Optional Gemini API Key Settings"
            style={{ minHeight: 38, padding: '6px 10px' }}
          >
            <KeyRound size={15} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={clips.length === 0 || exportProgress.active}
            onClick={handleExport}
            style={{ minHeight: 38, padding: '6px 14px' }}
          >
            <Download size={15} />
            Export
          </button>
        </div>
      </header>

      {/* Guided Step Strip */}
      <div
        style={{
          maxWidth: 1440,
          width: '100%',
          margin: '8px auto 0',
          padding: '0 16px'
        }}
      >
        <div className="scroll-row" style={{ gap: 6 }}>
          {[
            { label: '1. Upload Video', done: clips.length > 0 },
            { label: `2. ${activeTemplateSpec.label}`, done: true },
            { label: '3. AI Headlines & Cuts', done: reelVersions.length > 0 },
            { label: '4. Edit Banners & BG', done: reelVersions.length > 0 },
            { label: '5. Export HD', done: Boolean(exportResult) }
          ].map((step) => (
            <span
              key={step.label}
              className="badge"
              style={{
                padding: '5px 10px',
                background: step.done ? 'var(--safe-soft)' : 'var(--surface-2)',
                color: step.done ? 'var(--safe)' : 'var(--text-muted)',
                border: '1px solid var(--border)'
              }}
            >
              {step.label}
            </span>
          ))}
        </div>
      </div>

      {/* Status Toast */}
      {statusMessage && (
        <div
          style={{
            maxWidth: 1440,
            width: '100%',
            margin: '8px auto 0',
            padding: '0 16px'
          }}
        >
          <div
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '8px 12px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 13
            }}
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Studio */}
      <main className="studio-main">
        {/* Left Column: Preview Stage */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {clips.length === 0 ? (
            <div className="panel-card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ position: 'relative', height: 230 }}>
                <img
                  src="/hero-studio.jpg"
                  alt="ClipCraft studio workspace"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(11,13,18,0.18) 0%, rgba(11,13,18,0.96) 100%)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    padding: 18
                  }}
                >
                  <h2 style={{ fontSize: 22 }}>AI Islamic &amp; News Reel Generator</h2>
                  <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                    Upload any lecture, speech, or news clip — AI auto-builds a 9:16 vertical reel with Urdu/Arabic/English banners, captions, speaker tracking, and custom backgrounds.
                  </p>
                </div>
              </div>
              <div style={{ padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, minHeight: 46 }}
                  disabled={isImporting}
                  onClick={() => quickUploadInputRef.current?.click()}
                >
                  <Upload size={16} />
                  {isImporting ? 'Importing...' : 'Upload Video Clips'}
                </button>
              </div>
            </div>
          ) : (
            <VideoPreviewStage
              clips={clips}
              platform={platform}
              styleMode={styleMode}
              activeVersionName={activeVersionName}
              cropToFill={cropToFill}
              highQuality={highQuality}
              enhancements={enhancements}
              background={background}
              topBanner={topBanner}
              bottomBanner={bottomBanner}
              overlays={overlays}
              imageOverlays={imageOverlays}
              stickers={stickers}
              watermark={watermark}
              captions={captions}
              burnCaptions={burnCaptions}
              sfxEvents={sfxEvents}
              music={music}
              energyCurve={energyCurve}
              playheadSec={playheadSec}
              selectedOverlayId={selectedOverlayId}
              onSelectOverlay={setSelectedOverlayId}
              onMoveTextOverlay={(id, x, y) =>
                setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, x, y } : o)))
              }
              onMoveImageOverlay={(id, x, y) =>
                setImageOverlays((prev) => prev.map((img) => (img.id === id ? { ...img, x, y } : img)))
              }
              onMoveSticker={(id, x, y) =>
                setStickers((prev) => prev.map((st) => (st.id === id ? { ...st, x, y } : st)))
              }
              onMoveWatermark={(x, y) => setWatermark((prev) => ({ ...prev, x, y }))}
              onPlayheadChange={setPlayheadSec}
              onSplitAtPlayhead={() => handleSplitClip()}
            />
          )}
        </section>

        {/* Right Column: Tools & Workspace */}
        <section>
          <div className="desktop-tabs">
            <button
              type="button"
              className={`chip ${activeTab === 'ai' ? 'active' : ''}`}
              onClick={() => setActiveTab('ai')}
            >
              <Wand2 size={14} /> AI Generator
            </button>
            <button
              type="button"
              className={`chip ${activeTab === 'template' ? 'active' : ''}`}
              onClick={() => setActiveTab('template')}
            >
              <LayoutTemplate size={14} /> Banners &amp; BG
            </button>
            <button
              type="button"
              className={`chip ${activeTab === 'text' ? 'active' : ''}`}
              onClick={() => setActiveTab('text')}
            >
              <Captions size={14} /> Text, PNG &amp; Captions
            </button>
            <button
              type="button"
              className={`chip ${activeTab === 'clips' ? 'active' : ''}`}
              onClick={() => setActiveTab('clips')}
            >
              <Film size={14} /> Clips ({clips.length})
            </button>
            <button
              type="button"
              className={`chip indigo ${activeTab === 'music' ? 'active' : ''}`}
              onClick={() => setActiveTab('music')}
            >
              <Music size={14} /> Audio &amp; Nasheed
            </button>
          </div>

          {activeTab === 'ai' && (
            <AiStudioPanel
              clipCount={clips.length}
              platform={platform}
              selectedTemplateId={selectedTemplateId}
              headlineLanguage={headlineLanguage}
              highQuality={highQuality}
              cropToFill={cropToFill}
              styleMode={styleMode}
              enhancements={enhancements}
              reelVersions={reelVersions}
              activeVersionId={activeVersionId}
              isAutoEditing={isAutoEditing}
              isScanningHighlights={isScanningHighlights}
              isCheckingCopyright={isCheckingCopyright}
              aiSummary={aiSummary}
              highlights={highlights}
              copyrightReport={copyrightReport}
              onSelectPlatform={setPlatform}
              onSelectTemplate={handleSelectTemplate}
              onSelectLanguage={setHeadlineLanguage}
              onToggleQuality={() => setHighQuality((q) => !q)}
              onToggleCropToFill={() => setCropToFill((c) => !c)}
              onSelectStyleMode={handleSelectStyleMode}
              onUpdateEnhancements={(patch) => setEnhancements((prev) => ({ ...prev, ...patch }))}
              onRunMasterAutoEdit={handleRunMasterAutoEdit}
              onSelectReelVersion={handleSelectReelVersion}
              onRunHighlightDetection={handleRunHighlights}
              onTrimToHighlight={handleTrimToHighlight}
              onRunCopyrightCheck={handleRunCopyrightCheck}
              onMuteFlaggedAudio={handleMuteFlaggedAudio}
            />
          )}

          {activeTab === 'template' && (
            <TemplateBackgroundPanel
              selectedTemplateId={selectedTemplateId}
              topBanner={topBanner}
              bottomBanner={bottomBanner}
              background={background}
              onSelectTemplate={handleSelectTemplate}
              onUpdateTopBanner={(patch) => setTopBanner((prev) => ({ ...prev, ...patch }))}
              onUpdateBottomBanner={(patch) => setBottomBanner((prev) => ({ ...prev, ...patch }))}
              onUpdateBackground={(patch) => setBackground((prev) => ({ ...prev, ...patch }))}
            />
          )}

          {activeTab === 'clips' && (
            <TimelinePanel
              clips={clips}
              selectedClipId={selectedClipId}
              isImporting={isImporting}
              onUploadFiles={handleUploadFiles}
              onSelectClip={setSelectedClipId}
              onMoveClip={handleMoveClip}
              onSplitClip={(id) => handleSplitClip(id)}
              onRemoveClip={handleRemoveClip}
              onUpdateClip={handleUpdateClip}
            />
          )}

          {activeTab === 'text' && (
            <TextAndCaptionsPanel
              totalDurationSec={totalDurationSec}
              playheadSec={playheadSec}
              overlays={overlays}
              imageOverlays={imageOverlays}
              stickers={stickers}
              watermark={watermark}
              captions={captions}
              burnCaptions={burnCaptions}
              isGeneratingCaptions={isGeneratingCaptions}
              onAddOverlay={(ov) => {
                setOverlays((prev) => [...prev, ov]);
                setSelectedOverlayId(ov.id);
              }}
              onRemoveOverlay={(id) => {
                setOverlays((prev) => prev.filter((o) => o.id !== id));
                if (selectedOverlayId === id) setSelectedOverlayId(null);
              }}
              onAddImageOverlay={(img) => setImageOverlays((prev) => [...prev, img])}
              onUpdateImageOverlay={(id, patch) =>
                setImageOverlays((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))
              }
              onRemoveImageOverlay={(id) =>
                setImageOverlays((prev) => prev.filter((i) => i.id !== id))
              }
              onAddSticker={(st) => setStickers((prev) => [...prev, st])}
              onRemoveSticker={(id) => setStickers((prev) => prev.filter((s) => s.id !== id))}
              onUpdateWatermark={(patch) => setWatermark((prev) => ({ ...prev, ...patch }))}
              onGenerateAiCaptions={handleGenerateCaptions}
              onUpdateCaption={(id, patch) =>
                setCaptions((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
              }
              onAddCaption={(cap) => setCaptions((prev) => [...prev, cap])}
              onRemoveCaption={(id) => setCaptions((prev) => prev.filter((c) => c.id !== id))}
              onToggleBurnCaptions={() => setBurnCaptions((b) => !b)}
            />
          )}

          {activeTab === 'music' && (
            <AudioMusicPanel
              music={music}
              sfxEvents={sfxEvents}
              playheadSec={playheadSec}
              autoAudioCleanup={enhancements.autoAudioCleanup}
              onToggleAudioCleanup={() =>
                setEnhancements((prev) => ({ ...prev, autoAudioCleanup: !prev.autoAudioCleanup }))
              }
              onSetMusic={setMusic}
              onUpdateMusic={(patch) => setMusic((prev) => (prev ? { ...prev, ...patch } : null))}
              onAddSfx={(sfx) => setSfxEvents((prev) => [...prev, sfx])}
              onRemoveSfx={(id) => setSfxEvents((prev) => prev.filter((s) => s.id !== id))}
            />
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Editor tools">
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          <Wand2 size={18} />
          AI Reel
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'template' ? 'active' : ''}`}
          onClick={() => setActiveTab('template')}
        >
          <LayoutTemplate size={18} />
          Banners
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'text' ? 'active' : ''}`}
          onClick={() => setActiveTab('text')}
        >
          <Captions size={18} />
          Text/PNG
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'clips' ? 'active' : ''}`}
          onClick={() => setActiveTab('clips')}
        >
          <Film size={18} />
          Clips
        </button>
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'music' ? 'active' : ''}`}
          onClick={() => setActiveTab('music')}
        >
          <Music size={18} />
          Audio
        </button>
      </nav>

      {/* Export Progress Modal */}
      {exportProgress.active && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontSize: 18 }}>Exporting {PLATFORM_SPECS[platform].shortLabel} Video</h3>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{exportProgress.stage}</div>
            <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-3)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${exportProgress.percent}%`,
                  height: '100%',
                  background: 'var(--coral)',
                  transition: 'width 0.2s ease'
                }}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="font-mono" style={{ fontSize: 12 }}>
                {exportProgress.percent}%
              </span>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => exportAbortRef.current?.abort()}
              >
                Cancel Export
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Export Result Modal */}
      {exportResult && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 18 }}>Reel Exported!</h3>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setExportResult(null)}
                style={{ minHeight: 34, padding: '4px 8px' }}
              >
                <X size={16} />
              </button>
            </div>

            <video
              src={exportResult.blobUrl}
              controls
              playsInline
              style={{ width: '100%', maxHeight: 280, borderRadius: 12, background: '#000' }}
            />

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="badge">
                {exportResult.width}×{exportResult.height}
              </span>
              <span className="badge">{formatTime(exportResult.durationSec, true)}</span>
              <span className="badge">{formatBytes(exportResult.sizeBytes)}</span>
            </div>

            <a
              href={exportResult.blobUrl}
              download={exportResult.fileName}
              className="btn btn-primary"
              style={{ textDecoration: 'none' }}
            >
              <Download size={16} />
              Download {exportResult.fileName}
            </a>
          </div>
        </div>
      )}

      {/* Optional Gemini API Key Modal */}
      {showKeyModal && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>AI Engine Settings</h3>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowKeyModal(false)}
                style={{ minHeight: 34, padding: '4px 8px' }}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              On-device silence removal, speaker tracking, Urdu/Arabic/English headline banners, captions, highlights, and thumbnail generation work offline out-of-the-box.
              Optionally add a Gemini API key (stored only in this browser session, or set{' '}
              <code>VITE_GEMINI_API_KEY</code> in Vercel Environment Variables) for cloud multimodal frame &amp; speech headline analysis.
            </p>
            <input
              type="password"
              className="input-field"
              placeholder="Paste optional Gemini API Key..."
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setKeyDraft('');
                  setSessionGeminiKey('');
                  setShowKeyModal(false);
                }}
              >
                Clear
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSessionGeminiKey(keyDraft);
                  setShowKeyModal(false);
                  setStatusMessage(
                    keyDraft.trim() ? 'Gemini multimodal AI key saved for session.' : 'Using on-device AI analyzer.'
                  );
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
