import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bot,
  Download,
  FilePlus2,
  Frame,
  LayoutTemplate,
  LogIn,
  Redo2,
  Save,
  Scissors,
  Settings,
  Shield,
  Sparkles,
  Undo2,
  Upload,
  User,
  X
} from 'lucide-react';
import { FloatingWindow } from './components/FloatingWindow';
import { FrameSystemPanel } from './components/FrameSystemPanel';
import { ProTimeline } from './components/ProTimeline';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import { UltimateSidebar } from './components/UltimateSidebar';
import { StageSelectedItem, VideoPreviewStage } from './components/VideoPreviewStage';
import { interpretAssistantCommand } from './engine/aiAssistant';
import {
  buildTemplateClipsForCount,
  getDefaultEnhancementsForStyle,
  getStoredGeminiKey,
  runAiCaptions,
  runAutoBeatSync,
  runCopyrightShieldCheck,
  runHighlightDetection,
  runMasterAutoEdit,
  setSessionGeminiKey
} from './engine/aiDirector';
import {
  BUILTIN_MUSIC_PRESETS,
  detectActiveAudioSegments,
  synthesizePresetMusicUrl
} from './engine/audioEngine';
import {
  deleteCustomTemplate,
  findTopicSupportingVisuals,
  loadSavedTemplates,
  saveCustomTemplate
} from './engine/brollEngine';
import { exportTimelineVideo } from './engine/videoExporter';
import { analyzeFrameColorAndFocus, inspectUploadedVideo } from './engine/videoInspect';
import {
  loadBrandKit,
  saveBrandKit,
  trackAutoEditRun,
  trackExportCompleted,
  trackFeatureUsage,
  trackTemplateUsage
} from './services/analyticsService';
import {
  completeTikTokOAuthFromCallback,
  deleteSavedProject,
  getActiveUser,
  loadExportHistory,
  loadSavedProjects,
  loadUserSettings,
  recordExportHistory,
  saveProjectSnapshot,
  saveUserSettings,
  signOutUser
} from './services/authService';
import { sendExportCompleteEmail } from './services/emailService';
import {
  importCustomFontFile,
  loadCustomFonts,
  removeCustomFont
} from './services/fontService';
import {
  AiAutoEditSummary,
  AiEnhancementSettings,
  AssistantChatItem,
  BackgroundConfig,
  BrandKitConfig,
  CaptionSegment,
  CaptionStyleConfig,
  CopyrightCheckReport,
  CustomFontAsset,
  DEFAULT_CAPTION_STYLE,
  EditorStyleMode,
  EnergyPoint,
  ExportHistoryItem,
  ExportQuality,
  ExportResult,
  FrameSystemConfig,
  HeadlineLanguage,
  HighlightSegment,
  ImageOverlay,
  LeftPanelTab,
  MotionGraphicItem,
  MusicTrack,
  ProxyQuality,
  REEL_TEMPLATES,
  ReelTemplateId,
  ReelVersion,
  RightInspectorTab,
  SavedProjectSnapshot,
  SavedReelTemplate,
  SfxEvent,
  StickerOverlay,
  TargetPlatform,
  TemplateClipCount,
  TextOverlay,
  TikTokMediaItem,
  TimelineToolMode,
  TopicVisualSuggestion,
  UserProfile,
  UserSettings,
  VideoClip,
  VideoOverlayClip
} from './types/editor';
import { formatTime, getEffectiveClipDuration } from './utils/formatters';

const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const ExportPage = lazy(() => import('./pages/ExportPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));

type WorkspaceView = 'editor' | 'export' | 'account';
type FloatingWindowMode = 'none' | 'frame';

interface EditorSnapshot {
  clips: VideoClip[];
  selectedClipId: string | null;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  overlays: TextOverlay[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  motionGraphics: MotionGraphicItem[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  captionStyle: CaptionStyleConfig;
  sfxEvents: SfxEvent[];
  music: MusicTrack | null;
  enhancements: AiEnhancementSettings;
  styleMode: EditorStyleMode;
  selectedTemplateId: ReelTemplateId;
  cropToFill: boolean;
}

const DEFAULT_TEMPLATE = REEL_TEMPLATES[0];

function cloneFrame(src: FrameSystemConfig): FrameSystemConfig {
  return {
    topBanner: { ...src.topBanner },
    bottomBanner: { ...src.bottomBanner },
    leftOverlay: { ...src.leftOverlay },
    rightOverlay: { ...src.rightOverlay },
    logoArea: { ...src.logoArea },
    watermark: { ...src.watermark },
    customFrameUrl: src.customFrameUrl,
    customFrameOpacity: src.customFrameOpacity
  };
}

export function App() {
  const initialUser = getActiveUser();
  const initialSettings = loadUserSettings(initialUser?.id);

  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [userSettings, setUserSettings] = useState<UserSettings>(initialSettings);
  const [savedProjects, setSavedProjects] = useState<SavedProjectSnapshot[]>(() =>
    loadSavedProjects(initialUser?.id)
  );
  const [exportsHistory, setExportsHistory] = useState<ExportHistoryItem[]>(() =>
    loadExportHistory(initialUser?.id)
  );
  const [savedTemplates, setSavedTemplates] = useState<SavedReelTemplate[]>(() =>
    loadSavedTemplates(initialUser?.id)
  );
  const [customFonts, setCustomFonts] = useState<CustomFontAsset[]>(() => loadCustomFonts());
  const [brandKit, setBrandKit] = useState<BrandKitConfig>(() => loadBrandKit(initialUser?.id));
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0);

  // Workspace Navigation & Resizable 4-Zone Desktop Panes
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('editor');
  const [leftTab, setLeftTab] = useState<LeftPanelTab>('media');
  const [rightTab, setRightTab] = useState<RightInspectorTab>('properties');
  const [floatingWindow, setFloatingWindow] = useState<FloatingWindowMode>('none');
  const [leftPaneWidth, setLeftPaneWidth] = useState(395);
  const [rightPaneWidth, setRightPaneWidth] = useState(305);
  const [timelineHeight, setTimelineHeight] = useState(245);
  const [selectedStageItem, setSelectedStageItem] = useState<StageSelectedItem | null>(null);

  // Project Media & Timeline Tooling
  const [sourceClips, setSourceClips] = useState<VideoClip[]>([]);
  const [clips, setClips] = useState<VideoClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [selectedClipIds, setSelectedClipIds] = useState<string[]>([]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [clipboardClip, setClipboardClip] = useState<VideoClip | null>(null);
  const [activeTool, setActiveTool] = useState<TimelineToolMode>('select');
  const [snapEnabled, setSnapEnabled] = useState<boolean>(initialSettings.snapTimeline ?? true);
  const [timelineZoom, setTimelineZoom] = useState(1);
  const [proxyQuality, setProxyQuality] = useState<ProxyQuality>(initialSettings.proxyQuality ?? '360p');

  // Template, Frame, Grading, Captions, Audio
  const [selectedTemplateId, setSelectedTemplateId] = useState<ReelTemplateId>(DEFAULT_TEMPLATE.id);
  const [headlineLanguage, setHeadlineLanguage] = useState<HeadlineLanguage>(initialSettings.defaultLanguage);
  const [platform, setPlatform] = useState<TargetPlatform>(initialSettings.defaultPlatform);
  const [quality, setQuality] = useState<ExportQuality>(initialSettings.defaultQuality);
  const [cropToFill, setCropToFill] = useState(true);
  const [styleMode, setStyleMode] = useState<EditorStyleMode>(DEFAULT_TEMPLATE.recommendedStyle);
  const [topicHint, setTopicHint] = useState('');
  const [enhancements, setEnhancements] = useState<AiEnhancementSettings>(() => ({
    ...getDefaultEnhancementsForStyle(DEFAULT_TEMPLATE.recommendedStyle),
    autoDucking: initialSettings.autoDucking
  }));

  const [frame, setFrame] = useState<FrameSystemConfig>(() => cloneFrame(DEFAULT_TEMPLATE.frame));
  const [background, setBackground] = useState<BackgroundConfig>(() => ({ ...DEFAULT_TEMPLATE.background }));
  const [captionStyle, setCaptionStyle] = useState<CaptionStyleConfig>(() => ({ ...DEFAULT_CAPTION_STYLE }));

  const [reelVersions, setReelVersions] = useState<ReelVersion[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string | null>(null);

  const [overlays, setOverlays] = useState<TextOverlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [videoOverlays, setVideoOverlays] = useState<VideoOverlayClip[]>([]);
  const [imageOverlays, setImageOverlays] = useState<ImageOverlay[]>([]);
  const [motionGraphics, setMotionGraphics] = useState<MotionGraphicItem[]>([]);
  const [stickers, setStickers] = useState<StickerOverlay[]>([]);

  const [captions, setCaptions] = useState<CaptionSegment[]>([]);
  const [burnCaptions, setBurnCaptions] = useState(initialSettings.burnCaptionsByDefault);
  const [sfxEvents, setSfxEvents] = useState<SfxEvent[]>([]);
  const [music, setMusic] = useState<MusicTrack | null>(null);

  const [playheadSec, setPlayheadSec] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [isAutoEditing, setIsAutoEditing] = useState(false);
  const [isGeneratingCaptions, setIsGeneratingCaptions] = useState(false);
  const [isScanningHighlights, setIsScanningHighlights] = useState(false);
  const [isCheckingCopyright, setIsCheckingCopyright] = useState(false);

  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState<AssistantChatItem[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: 'Assalam-o-Alaikum! Upload clips and type or speak what you want — e.g. "Islamic reel banao", "Cinematic color grading lagao", "Red frame lagao", or "Auto captions Urdu mein banao".',
      timestamp: Date.now()
    }
  ]);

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

  // Modals
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveNameDraft, setSaveNameDraft] = useState('My Reel Project');
  const [keyDraft, setKeyDraft] = useState(getStoredGeminiKey());

  const exportAbortRef = useRef<AbortController | null>(null);
  const quickUploadInputRef = useRef<HTMLInputElement | null>(null);

  // Undo / Redo Snapshot Stack
  const historyPastRef = useRef<EditorSnapshot[]>([]);
  const historyFutureRef = useRef<EditorSnapshot[]>([]);
  const [historyCounts, setHistoryCounts] = useState({ past: 0, future: 0 });

  const captureSnapshot = useCallback((): EditorSnapshot => ({
    clips: clips.map((c) => ({ ...c, chromaKey: { ...c.chromaKey } })),
    selectedClipId,
    frame: cloneFrame(frame),
    background: { ...background },
    overlays: overlays.map((o) => ({ ...o })),
    videoOverlays: videoOverlays.map((v) => ({ ...v, chromaKey: { ...v.chromaKey } })),
    imageOverlays: imageOverlays.map((i) => ({ ...i })),
    motionGraphics: motionGraphics.map((m) => ({ ...m })),
    stickers: stickers.map((s) => ({ ...s })),
    captions: captions.map((c) => ({ ...c })),
    captionStyle: { ...captionStyle },
    sfxEvents: sfxEvents.map((s) => ({ ...s })),
    music: music ? { ...music } : null,
    enhancements: { ...enhancements },
    styleMode,
    selectedTemplateId,
    cropToFill
  }), [
    clips,
    selectedClipId,
    frame,
    background,
    overlays,
    videoOverlays,
    imageOverlays,
    motionGraphics,
    stickers,
    captions,
    captionStyle,
    sfxEvents,
    music,
    enhancements,
    styleMode,
    selectedTemplateId,
    cropToFill
  ]);

  const applySnapshot = useCallback((snap: EditorSnapshot) => {
    setClips(snap.clips);
    setSelectedClipId(snap.selectedClipId);
    setSelectedClipIds(snap.selectedClipId ? [snap.selectedClipId] : []);
    setFrame(cloneFrame(snap.frame));
    setBackground({ ...snap.background });
    setOverlays(snap.overlays);
    setVideoOverlays(snap.videoOverlays);
    setImageOverlays(snap.imageOverlays);
    setMotionGraphics(snap.motionGraphics);
    setStickers(snap.stickers);
    setCaptions(snap.captions);
    setCaptionStyle({ ...snap.captionStyle });
    setSfxEvents(snap.sfxEvents);
    setMusic(snap.music);
    setEnhancements({ ...snap.enhancements });
    setStyleMode(snap.styleMode);
    setSelectedTemplateId(snap.selectedTemplateId);
    setCropToFill(snap.cropToFill);
  }, []);

  const pushHistory = useCallback(() => {
    historyPastRef.current = [...historyPastRef.current.slice(-24), captureSnapshot()];
    historyFutureRef.current = [];
    setHistoryCounts({ past: historyPastRef.current.length, future: 0 });
  }, [captureSnapshot]);

  const handleUndo = useCallback(() => {
    const past = historyPastRef.current;
    if (past.length === 0) return;
    const prevSnap = past[past.length - 1];
    historyPastRef.current = past.slice(0, -1);
    historyFutureRef.current = [captureSnapshot(), ...historyFutureRef.current.slice(0, 24)];
    applySnapshot(prevSnap);
    setHistoryCounts({ past: historyPastRef.current.length, future: historyFutureRef.current.length });
    setStatusMessage('Undid last action.');
  }, [applySnapshot, captureSnapshot]);

  const handleRedo = useCallback(() => {
    const future = historyFutureRef.current;
    if (future.length === 0) return;
    const nextSnap = future[0];
    historyFutureRef.current = future.slice(1);
    historyPastRef.current = [...historyPastRef.current.slice(-24), captureSnapshot()];
    applySnapshot(nextSnap);
    setHistoryCounts({ past: historyPastRef.current.length, future: historyFutureRef.current.length });
    setStatusMessage('Redid action.');
  }, [applySnapshot, captureSnapshot]);

  const syncUserCollections = (nextUser: UserProfile | null) => {
    setSavedProjects(loadSavedProjects(nextUser?.id));
    setExportsHistory(loadExportHistory(nextUser?.id));
    setSavedTemplates(loadSavedTemplates(nextUser?.id));
    setBrandKit(loadBrandKit(nextUser?.id));
    setAnalyticsRefreshKey((k) => k + 1);
    const loaded = loadUserSettings(nextUser?.id);
    setUserSettings(loaded);
    setPlatform(loaded.defaultPlatform);
    setQuality(loaded.defaultQuality);
    setHeadlineLanguage(loaded.defaultLanguage);
    setBurnCaptions(loaded.burnCaptionsByDefault);
    setProxyQuality(loaded.proxyQuality ?? '360p');
    setSnapEnabled(loaded.snapTimeline ?? true);
    setEnhancements((prev) => ({ ...prev, autoDucking: loaded.autoDucking }));
  };

  useEffect(() => {
    completeTikTokOAuthFromCallback()
      .then((tiktokUser) => {
        if (tiktokUser) {
          setUser(tiktokUser);
          syncUserCollections(tiktokUser);
          setWorkspaceView('account');
          setStatusMessage(`Signed in with TikTok as ${tiktokUser.name}!`);
        }
      })
      .catch((err) => {
        setStatusMessage(err instanceof Error ? err.message : 'TikTok sign-in failed.');
      });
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

  // Desktop Resizable Splitters (Pointer Drag)
  const startResizeLeftPane = (e: React.PointerEvent<HTMLDivElement>) => {
    const startX = e.clientX;
    const startW = leftPaneWidth;
    const onMove = (ev: PointerEvent) => {
      const next = Math.max(320, Math.min(540, startW + (ev.clientX - startX)));
      setLeftPaneWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResizeRightPane = (e: React.PointerEvent<HTMLDivElement>) => {
    const startX = e.clientX;
    const startW = rightPaneWidth;
    const onMove = (ev: PointerEvent) => {
      const next = Math.max(255, Math.min(440, startW - (ev.clientX - startX)));
      setRightPaneWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startResizeTimeline = (e: React.PointerEvent<HTMLDivElement>) => {
    const startY = e.clientY;
    const startH = timelineHeight;
    const onMove = (ev: PointerEvent) => {
      const next = Math.max(205, Math.min(430, startH - (ev.clientY - startY)));
      setTimelineHeight(next);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSelectLeftTab = (tab: LeftPanelTab) => {
    setWorkspaceView('editor');
    setLeftTab(tab);
  };

  const handleRotateStageItem = (item: StageSelectedItem, deltaDeg: number) => {
    const wrapDeg = (v: number) => Math.max(-180, Math.min(180, Math.round(v)));
    switch (item.kind) {
      case 'videoBox':
        setBackground((prev) => ({
          ...prev,
          videoRotation: wrapDeg((prev.videoRotation ?? 0) + deltaDeg)
        }));
        break;
      case 'topBanner':
        setFrame((prev) => ({
          ...prev,
          topBanner: { ...prev.topBanner, rotation: wrapDeg((prev.topBanner.rotation ?? 0) + deltaDeg) }
        }));
        break;
      case 'bottomBanner':
        setFrame((prev) => ({
          ...prev,
          bottomBanner: { ...prev.bottomBanner, rotation: wrapDeg((prev.bottomBanner.rotation ?? 0) + deltaDeg) }
        }));
        break;
      case 'leftOverlay':
        setFrame((prev) => ({
          ...prev,
          leftOverlay: { ...prev.leftOverlay, rotation: wrapDeg((prev.leftOverlay.rotation ?? 0) + deltaDeg) }
        }));
        break;
      case 'rightOverlay':
        setFrame((prev) => ({
          ...prev,
          rightOverlay: { ...prev.rightOverlay, rotation: wrapDeg((prev.rightOverlay.rotation ?? 0) + deltaDeg) }
        }));
        break;
      case 'logo':
        setFrame((prev) => ({
          ...prev,
          logoArea: { ...prev.logoArea, rotation: wrapDeg((prev.logoArea.rotation ?? 0) + deltaDeg) }
        }));
        break;
      case 'watermark':
        setFrame((prev) => ({
          ...prev,
          watermark: { ...prev.watermark, rotation: wrapDeg((prev.watermark.rotation ?? 0) + deltaDeg) }
        }));
        break;
      case 'text':
        setOverlays((prev) =>
          prev.map((o) => (o.id === item.id ? { ...o, rotation: wrapDeg((o.rotation ?? 0) + deltaDeg) } : o))
        );
        break;
      case 'image':
        setImageOverlays((prev) =>
          prev.map((img) => (img.id === item.id ? { ...img, rotation: wrapDeg((img.rotation ?? 0) + deltaDeg) } : img))
        );
        break;
      case 'videoOverlay':
        setVideoOverlays((prev) =>
          prev.map((v) => (v.id === item.id ? { ...v, rotation: wrapDeg((v.rotation ?? 0) + deltaDeg) } : v))
        );
        break;
      case 'sticker':
        setStickers((prev) =>
          prev.map((st) => (st.id === item.id ? { ...st, rotation: wrapDeg((st.rotation ?? 0) + deltaDeg) } : st))
        );
        break;
    }
  };

  const handleSaveBrandKit = () => {
    const saved = saveBrandKit(brandKit, user?.id);
    setBrandKit(saved);
    trackFeatureUsage('Brand Kit', user?.name, saved.brandName);
    setAnalyticsRefreshKey((k) => k + 1);
    setStatusMessage(`Saved Brand Kit "${saved.brandName}".`);
  };

  const handleApplyBrandKit = () => {
    pushHistory();
    const saved = saveBrandKit(brandKit, user?.id);
    setBrandKit(saved);
    setFrame((prev) => ({
      ...prev,
      topBanner: {
        ...prev.topBanner,
        enabled: true,
        bgColor: saved.primaryColor,
        accentColor: saved.accentColor,
        fontFamily: saved.preferredFont
      },
      bottomBanner: {
        ...prev.bottomBanner,
        enabled: true,
        bgColor: saved.secondaryColor,
        accentColor: saved.accentColor,
        fontFamily: saved.preferredFont
      },
      logoArea: {
        ...prev.logoArea,
        enabled: true,
        text: saved.brandName || prev.logoArea.text,
        imageUrl: saved.logoUrl ?? prev.logoArea.imageUrl,
        bgColor: saved.primaryColor
      },
      watermark: {
        ...prev.watermark,
        enabled: true,
        text: saved.watermarkHandle || prev.watermark.text,
        color: saved.accentColor
      }
    }));
    setCaptionStyle((prev) => ({ ...prev, fontFamily: saved.preferredFont }));
    trackFeatureUsage('Brand Kit', user?.name, `Applied ${saved.brandName}`);
    setAnalyticsRefreshKey((k) => k + 1);
    setStatusMessage(`Applied Brand Kit "${saved.brandName}" to frame, logo & watermark!`);
  };

  // Core Project & Editing Actions
  const handleNewProject = () => {
    pushHistory();
    setSourceClips([]);
    setClips([]);
    setSelectedClipId(null);
    setSelectedClipIds([]);
    setOverlays([]);
    setVideoOverlays([]);
    setImageOverlays([]);
    setMotionGraphics([]);
    setStickers([]);
    setCaptions([]);
    setSfxEvents([]);
    setMusic(null);
    setAiSummary(null);
    setHighlights([]);
    setEnergyCurve([]);
    setReelVersions([]);
    setActiveVersionId(null);
    setPlayheadSec(0);
    setSelectedTemplateId(DEFAULT_TEMPLATE.id);
    setFrame(cloneFrame(DEFAULT_TEMPLATE.frame));
    setBackground({ ...DEFAULT_TEMPLATE.background });
    setWorkspaceView('editor');
    setStatusMessage('Started a new project.');
  };

  const handleSelectTemplate = (id: ReelTemplateId) => {
    const tpl = REEL_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    pushHistory();
    setSelectedTemplateId(tpl.id);
    setStyleMode(tpl.recommendedStyle);
    setPlatform(tpl.recommendedPlatform);
    setEnhancements((prev) => ({
      ...getDefaultEnhancementsForStyle(tpl.recommendedStyle),
      autoDucking: prev.autoDucking
    }));
    setFrame(cloneFrame(tpl.frame));
    setBackground((prev) => ({
      ...tpl.background,
      imageUrl: prev.mode === 'image' ? prev.imageUrl : tpl.background.imageUrl
    }));
    trackTemplateUsage(tpl.label, user?.name);
    setAnalyticsRefreshKey((k) => k + 1);
    setStatusMessage(`Applied ${tpl.label} template.`);
  };

  const handleApplySavedTemplate = (tpl: SavedReelTemplate) => {
    pushHistory();
    setPlatform(tpl.platform);
    setStyleMode(tpl.styleMode);
    setFrame(cloneFrame(tpl.frame));
    setBackground({ ...tpl.background });
    setStatusMessage(`Loaded saved template "${tpl.name}".`);
  };

  const handleSaveCustomTemplate = (name: string) => {
    const item: SavedReelTemplate = {
      id: crypto.randomUUID(),
      name,
      savedAt: Date.now(),
      platform,
      styleMode,
      frame: cloneFrame(frame),
      background: { ...background }
    };
    setSavedTemplates(saveCustomTemplate(item, user?.id));
    setStatusMessage(`Saved template "${name}".`);
  };

  const handleDeleteCustomTemplate = (id: string) => {
    setSavedTemplates(deleteCustomTemplate(id, user?.id));
  };

  const handleSelectStyleMode = (nextStyle: EditorStyleMode) => {
    pushHistory();
    setStyleMode(nextStyle);
    setEnhancements((prev) => ({
      ...getDefaultEnhancementsForStyle(nextStyle),
      autoDucking: prev.autoDucking
    }));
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
      pushHistory();
      setSourceClips((prev) => [...prev, ...inspected]);
      setClips((prev) => {
        const next = [...prev, ...inspected];
        if (!selectedClipId && next[0]) setSelectedClipId(next[0].id);
        return next;
      });
      setStatusMessage(`Imported ${inspected.length} clip(s) with ${proxyQuality} proxy caching!`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to import video.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleSelectClip = (id: string, additive = false) => {
    setSelectedClipId(id);
    if (additive) {
      setSelectedClipIds((prev) =>
        prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
      );
    } else {
      setSelectedClipIds([id]);
    }
  };

  const handleSplitClipAtTime = useCallback(
    (clipId: string, splitSourceSec: number) => {
      const idx = clips.findIndex((c) => c.id === clipId);
      if (idx < 0) return;
      const orig = clips[idx];
      if (orig.trimEnd - orig.trimStart < 0.7) {
        setStatusMessage('Clip is too short to split further.');
        return;
      }
      pushHistory();
      const safeSplit = Math.max(orig.trimStart + 0.3, Math.min(orig.trimEnd - 0.3, splitSourceSec));
      const partA: VideoClip = { ...orig, trimEnd: Number(safeSplit.toFixed(2)) };
      const partB: VideoClip = {
        ...orig,
        id: crypto.randomUUID(),
        name: `${orig.name} (Part 2)`,
        trimStart: Number(safeSplit.toFixed(2))
      };
      setClips((prev) => {
        const next = [...prev];
        next.splice(idx, 1, partA, partB);
        return next;
      });
      setSelectedClipId(partB.id);
      setSelectedClipIds([partB.id]);
      setStatusMessage(`Sliced clip at ${formatTime(safeSplit, true)}.`);
    },
    [clips, pushHistory]
  );

  const handleSplitAtPlayhead = useCallback(() => {
    if (clips.length === 0) return;
    let cursor = 0;
    for (let i = 0; i < clips.length; i++) {
      const c = clips[i];
      const eff = getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed);
      if (playheadSec <= cursor + eff || i === clips.length - 1) {
        const localElapsed = Math.max(0.25, Math.min(eff - 0.25, playheadSec - cursor));
        const splitSourceSec = c.trimStart + localElapsed * c.speed;
        handleSplitClipAtTime(c.id, splitSourceSec);
        return;
      }
      cursor += eff;
    }
  }, [clips, handleSplitClipAtTime, playheadSec]);

  const handleRippleDelete = useCallback(() => {
    const targets = new Set(
      selectedClipIds.length > 0 ? selectedClipIds : selectedClipId ? [selectedClipId] : []
    );
    if (targets.size === 0) return;
    pushHistory();
    setClips((prev) => {
      const next = prev.filter((c) => !targets.has(c.id));
      const nextId = next[0]?.id ?? null;
      setSelectedClipId(nextId);
      setSelectedClipIds(nextId ? [nextId] : []);
      return next;
    });
    setStatusMessage(`Ripple deleted ${targets.size} clip(s).`);
  }, [pushHistory, selectedClipId, selectedClipIds]);

  const handleCopySelected = useCallback(() => {
    const target = clips.find((c) => c.id === selectedClipId);
    if (!target) return;
    setClipboardClip({ ...target });
    setStatusMessage(`Copied "${target.name}". Press Ctrl+V to paste.`);
  }, [clips, selectedClipId]);

  const handlePasteClipboard = useCallback(() => {
    if (!clipboardClip) return;
    pushHistory();
    const copy: VideoClip = {
      ...clipboardClip,
      id: crypto.randomUUID(),
      name: `${clipboardClip.name} (Copy)`
    };
    setClips((prev) => {
      const idx = prev.findIndex((c) => c.id === selectedClipId);
      if (idx < 0) return [...prev, copy];
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
    setSelectedClipId(copy.id);
    setSelectedClipIds([copy.id]);
    setStatusMessage(`Pasted "${copy.name}".`);
  }, [clipboardClip, pushHistory, selectedClipId]);

  const handleDuplicateClip = useCallback(
    (targetId?: string) => {
      const idToDup = targetId || selectedClipId;
      const target = clips.find((c) => c.id === idToDup);
      if (!target) return;
      pushHistory();
      const copy: VideoClip = {
        ...target,
        id: crypto.randomUUID(),
        name: `${target.name} (Dup)`
      };
      setClips((prev) => {
        const idx = prev.findIndex((c) => c.id === target.id);
        const next = [...prev];
        next.splice(idx + 1, 0, copy);
        return next;
      });
      setSelectedClipId(copy.id);
      setSelectedClipIds([copy.id]);
      setStatusMessage(`Duplicated "${target.name}".`);
    },
    [clips, pushHistory, selectedClipId]
  );

  // Global Premiere Keyboard Shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+K, Ctrl+C, Ctrl+V, Ctrl+D, Del, V, C, S)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();

      if (mod && k === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((mod && k === 'y') || (mod && e.shiftKey && k === 'z')) {
        e.preventDefault();
        handleRedo();
      } else if (mod && k === 'k') {
        e.preventDefault();
        handleSplitAtPlayhead();
      } else if (mod && k === 'c') {
        e.preventDefault();
        handleCopySelected();
      } else if (mod && k === 'v') {
        e.preventDefault();
        handlePasteClipboard();
      } else if (mod && k === 'd') {
        e.preventDefault();
        handleDuplicateClip();
      } else if (!mod && (e.key === 'Delete' || e.key === 'Backspace')) {
        if (workspaceView === 'editor') {
          e.preventDefault();
          handleRippleDelete();
        }
      } else if (!mod && k === 'v') {
        setActiveTool('select');
      } else if (!mod && k === 'c') {
        setActiveTool('razor');
      } else if (!mod && k === 's') {
        setSnapEnabled((s) => !s);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleSplitAtPlayhead,
    handleCopySelected,
    handlePasteClipboard,
    handleDuplicateClip,
    handleRippleDelete,
    workspaceView
  ]);

  const handleRemoveClip = (id: string) => {
    pushHistory();
    setClips((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (selectedClipId === id) {
        const nextId = next[0]?.id ?? null;
        setSelectedClipId(nextId);
        setSelectedClipIds(nextId ? [nextId] : []);
      }
      return next;
    });
  };

  const handleUpdateClip = (id: string, patch: Partial<VideoClip>) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const handleEnhanceAllClips = async (
    mode: 'cinematic' | 'auto_balance' | 'apply_current' | 'reset',
    referenceClip?: VideoClip
  ) => {
    if (clips.length === 0) return;
    pushHistory();

    if (mode === 'apply_current' && referenceClip) {
      const patch = {
        filter: referenceClip.filter,
        brightnessBoost: referenceClip.brightnessBoost,
        contrastBoost: referenceClip.contrastBoost,
        saturationBoost: referenceClip.saturationBoost
      };
      setClips((prev) => prev.map((c) => ({ ...c, ...patch })));
      setSourceClips((prev) => prev.map((c) => ({ ...c, ...patch })));
      setEnhancements((prev) => ({ ...prev, autoColorGrade: true }));
      setStatusMessage(`Applied ${referenceClip.filter} color grade to all clips.`);
      return;
    }

    if (mode === 'reset') {
      const resetPatch = {
        filter: 'natural' as const,
        brightnessBoost: 1,
        contrastBoost: 1,
        saturationBoost: 1
      };
      setClips((prev) => prev.map((c) => ({ ...c, ...resetPatch })));
      setSourceClips((prev) => prev.map((c) => ({ ...c, ...resetPatch })));
      setStatusMessage('Reset color grade on all clips.');
      return;
    }

    setStatusMessage('Balancing brightness, contrast & cinematic color across all clips...');
    const analyzedById = new Map<
      string,
      { brightnessBoost: number; contrastBoost: number; saturationBoost: number; focusX: number; focusY: number }
    >();
    await Promise.all(
      clips.map(async (c) => {
        const res = await analyzeFrameColorAndFocus(c);
        analyzedById.set(c.id, res);
      })
    );

    const applyEnhancement = (c: VideoClip): VideoClip => {
      const stats = analyzedById.get(c.id);
      return {
        ...c,
        filter: mode === 'cinematic' ? 'cinemaWarm' : c.filter,
        focusX: stats?.focusX ?? c.focusX,
        focusY: stats?.focusY ?? c.focusY,
        brightnessBoost: Number(
          Math.min(1.38, (stats?.brightnessBoost ?? 1.05) + (mode === 'cinematic' ? 0.02 : 0)).toFixed(2)
        ),
        contrastBoost: Number(
          Math.min(1.42, (stats?.contrastBoost ?? 1.12) + (mode === 'cinematic' ? 0.04 : 0)).toFixed(2)
        ),
        saturationBoost: Number(
          Math.min(1.38, (stats?.saturationBoost ?? 1.12) + (mode === 'cinematic' ? 0.03 : 0)).toFixed(2)
        )
      };
    };

    setClips((prev) => prev.map(applyEnhancement));
    setSourceClips((prev) => prev.map(applyEnhancement));
    setEnhancements((prev) => ({ ...prev, autoColorGrade: true }));
    setStatusMessage('Applied cinematic color grading, brightness & contrast to all clips!');
  };

  const applyReelVersion = (ver: ReelVersion) => {
    setActiveVersionId(ver.id);
    setClips(ver.clips);
    const firstId = ver.clips[0]?.id ?? null;
    setSelectedClipId(firstId);
    setSelectedClipIds(firstId ? [firstId] : []);
    setOverlays(ver.overlays);
    setImageOverlays(ver.imageOverlays);
    setMotionGraphics(ver.motionGraphics);
    setStickers(ver.stickers);
    setCaptions(ver.captions);
    setSfxEvents(ver.sfxEvents);
    setMusic(ver.music);
    setEnhancements(ver.enhancements);
    setFrame(cloneFrame(ver.frame));
    setPlayheadSec(0);
  };

  const handleRunMasterAutoEdit = async (override?: {
    template?: ReelTemplateId;
    style?: EditorStyleMode;
    language?: HeadlineLanguage;
    platform?: TargetPlatform;
  }) => {
    const baseInput = sourceClips.length > 0 ? sourceClips : clips;
    if (baseInput.length === 0) return;
    pushHistory();

    const targetTplId = override?.template || selectedTemplateId;
    const targetTpl = REEL_TEMPLATES.find((t) => t.id === targetTplId) || activeTemplateSpec;
    const targetStyle = override?.style || styleMode;
    const targetLang = override?.language || headlineLanguage;
    const targetPlatform = override?.platform || platform;

    setIsAutoEditing(true);
    setStatusMessage(null);
    try {
      const res = await runMasterAutoEdit(
        baseInput,
        targetPlatform,
        targetStyle,
        enhancements,
        targetTpl,
        targetLang,
        frame,
        topicHint,
        true
      );
      setReelVersions(res.versions);
      if (res.versions[0]) {
        applyReelVersion(res.versions[0]);
      }
      setFrame(cloneFrame(res.frame));
      setAiSummary(res.summary);
      setEnergyCurve(res.energyCurve);
      setHighlights(res.highlights);
      trackAutoEditRun(targetTpl.label, user?.name);
      setAnalyticsRefreshKey((k) => k + 1);
      setStatusMessage(
        `Built "${res.summary.detectedTopic}" reel with banners, captions & beat-synced music!`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'AI Auto-Edit failed.');
    } finally {
      setIsAutoEditing(false);
    }
  };

  const handleAutoBuildTemplateCount = async (targetCount: TemplateClipCount) => {
    const baseInput = sourceClips.length > 0 ? sourceClips : clips;
    if (baseInput.length === 0) return;
    pushHistory();
    setIsAutoEditing(true);
    try {
      const res = await buildTemplateClipsForCount(
        baseInput,
        targetCount,
        platform,
        styleMode,
        enhancements,
        activeTemplateSpec,
        headlineLanguage,
        frame
      );
      setReelVersions(res.versions);
      if (res.versions[0]) {
        applyReelVersion(res.versions[0]);
      }
      setFrame(cloneFrame(res.frame));
      setAiSummary(res.summary);
      setEnergyCurve(res.energyCurve);
      setHighlights(res.highlights);
      trackAutoEditRun(`${targetCount}-Clip ${activeTemplateSpec.label}`, user?.name);
      setAnalyticsRefreshKey((k) => k + 1);
      setWorkspaceView('editor');
      setLeftTab('media');
      setStatusMessage(
        `Built ${targetCount}-Clip ${activeTemplateSpec.label} reel with beat-aligned cuts & transitions!`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Template auto-build failed.');
    } finally {
      setIsAutoEditing(false);
    }
  };

  const handleAutoBeatSync = () => {
    if (clips.length === 0) return;
    pushHistory();
    const bpm = music?.bpm || 104;
    const synced = runAutoBeatSync(clips, bpm);
    setClips(synced);
    setEnhancements((prev) => ({ ...prev, beatSync: true }));
    setStatusMessage(`Beat-synced ${synced.length} clip(s) to ${bpm} BPM.`);
  };

  const handleAutoCutSilence = async () => {
    if (clips.length === 0) return;
    pushHistory();
    setStatusMessage('Detecting and cutting silent pauses...');
    const nextClips: VideoClip[] = [];
    let removedSec = 0;
    for (const c of clips) {
      const sil = await detectActiveAudioSegments(c.file, c.durationSec);
      removedSec += sil.silentSecondsRemoved;
      sil.activeWindows.slice(0, 3).forEach((w, idx) => {
        nextClips.push({
          ...c,
          id: idx === 0 ? c.id : crypto.randomUUID(),
          name: sil.activeWindows.length > 1 ? `${c.name} · Cut ${idx + 1}` : c.name,
          trimStart: w.startSec,
          trimEnd: w.endSec
        });
      });
    }
    setClips(nextClips);
    setStatusMessage(`Cut silent pauses (${removedSec.toFixed(1)}s removed).`);
  };

  const handleAutoReframe = async () => {
    if (clips.length === 0) return;
    pushHistory();
    setCropToFill(true);
    setEnhancements((prev) => ({ ...prev, autoFaceFocus: true }));
    const updated = await Promise.all(
      clips.map(async (c) => {
        const res = await analyzeFrameColorAndFocus(c);
        return { ...c, focusX: res.focusX, focusY: res.focusY };
      })
    );
    setClips(updated);
    setStatusMessage('Auto-reframed speaker position across clips!');
  };

  const handlePlaceSuggestedVisual = (sv: TopicVisualSuggestion) => {
    pushHistory();
    const start = Math.min(sv.suggestedStartSec, Math.max(0, totalDurationSec - 1));
    const end = Math.min(Math.max(start + 2.4, sv.suggestedEndSec), Math.max(3, totalDurationSec || 6));
    setImageOverlays((prev) => {
      if (prev.some((img) => img.id === `sv-${sv.id}`)) return prev;
      return [
        ...prev,
        {
          id: `sv-${sv.id}`,
          name: sv.title,
          url: sv.url,
          startSec: start,
          endSec: end,
          x: 0.72,
          y: 0.34,
          scale: 0.36,
          opacity: 0.96,
          topicTag: sv.topic
        }
      ];
    });
    setAiSummary((prev) =>
      prev
        ? {
            ...prev,
            suggestedVisuals: prev.suggestedVisuals.map((item) =>
              item.id === sv.id ? { ...item, status: 'approved' } : item
            )
          }
        : prev
    );
    setStatusMessage(`Placed "${sv.title}" onto Overlay Track.`);
  };

  const handleReplaceSuggestedVisual = (id: string) => {
    let replacedTitle = '';
    let nextUrl = '';
    setAiSummary((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        suggestedVisuals: prev.suggestedVisuals.map((item) => {
          if (item.id !== id) return item;
          const pool = item.alternates || [];
          if (pool.length === 0) return item;
          const curIdx = pool.findIndex((alt) => alt.url === item.url);
          const nextAlt = pool[(curIdx + 1) % pool.length];
          replacedTitle = nextAlt.title;
          nextUrl = nextAlt.url;
          return { ...item, title: nextAlt.title, url: nextAlt.url };
        })
      };
    });
    if (nextUrl) {
      setImageOverlays((prev) =>
        prev.map((img) => (img.id === `sv-${id}` ? { ...img, name: replacedTitle, url: nextUrl } : img))
      );
      setStatusMessage(`Swapped visual to "${replacedTitle}".`);
    }
  };

  const handleRemoveSuggestedVisual = (id: string) => {
    setAiSummary((prev) =>
      prev
        ? {
            ...prev,
            suggestedVisuals: prev.suggestedVisuals.map((item) =>
              item.id === id ? { ...item, status: 'rejected' } : item
            )
          }
        : prev
    );
    setImageOverlays((prev) => prev.filter((img) => img.id !== `sv-${id}`));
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
    pushHistory();
    handleUpdateClip(h.clipId, {
      trimStart: h.startSec,
      trimEnd: h.endSec,
      aiNote: `Trimmed to ${h.score}% peak`
    });
    setSelectedClipId(h.clipId);
    setStatusMessage(`Trimmed ${h.clipName} to peak highlight.`);
  };

  const handleGenerateCaptions = async (langOverride?: HeadlineLanguage) => {
    if (clips.length === 0) return;
    pushHistory();
    setIsGeneratingCaptions(true);
    try {
      const res = await runAiCaptions(
        clips,
        totalDurationSec,
        styleMode,
        langOverride || headlineLanguage,
        topicHint || aiSummary?.detectedTopic
      );
      setCaptions(res.captions);
      setBurnCaptions(true);
      trackFeatureUsage('Auto Captions', user?.name, `${res.captions.length} segments`);
      setAnalyticsRefreshKey((k) => k + 1);
      setStatusMessage(`Synced ${res.captions.length} captions onto Subtitle Track.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Caption generation failed.');
    } finally {
      setIsGeneratingCaptions(false);
    }
  };

  const handleAssistantCommand = async (command: string) => {
    const userMsg: AssistantChatItem = {
      id: crypto.randomUUID(),
      role: 'user',
      text: command,
      timestamp: Date.now()
    };
    setAssistantMessages((prev) => [...prev, userMsg]);
    setAssistantBusy(true);

    try {
      const plan = await interpretAssistantCommand(command, {
        hasClips: clips.length > 0,
        platform,
        styleMode
      });

      let nextTemplate = selectedTemplateId;
      let nextStyle = styleMode;
      let nextPlatform = platform;
      let nextLang = headlineLanguage;

      if (plan.setTemplate) {
        nextTemplate = plan.setTemplate;
        handleSelectTemplate(plan.setTemplate);
      }
      if (plan.setStyle) {
        nextStyle = plan.setStyle;
        handleSelectStyleMode(plan.setStyle);
      }
      if (plan.setPlatform) {
        nextPlatform = plan.setPlatform;
        setPlatform(plan.setPlatform);
      }
      if (plan.setLanguage) {
        nextLang = plan.setLanguage;
        setHeadlineLanguage(plan.setLanguage);
      }
      if (plan.framePatch) {
        const fp = plan.framePatch;
        setFrame((prev) => ({
          ...prev,
          topBanner: {
            ...prev.topBanner,
            enabled: true,
            bgColor: fp.bannerBgColor || prev.topBanner.bgColor,
            fontSize: Math.max(18, Math.min(52, prev.topBanner.fontSize + (fp.topFontDelta || 0))),
            heightScale: Math.max(0.7, Math.min(1.8, (prev.topBanner.heightScale ?? 1) + (fp.topHeightDelta || 0))),
            fullWidthStretch: fp.stretchBanners ?? prev.topBanner.fullWidthStretch,
            text: fp.topText || prev.topBanner.text
          },
          bottomBanner: {
            ...prev.bottomBanner,
            enabled: true,
            bgColor: fp.bannerBgColor || prev.bottomBanner.bgColor,
            fontSize: Math.max(18, Math.min(52, prev.bottomBanner.fontSize + (fp.bottomFontDelta || 0))),
            heightScale: Math.max(0.7, Math.min(1.8, (prev.bottomBanner.heightScale ?? 1) + (fp.bottomHeightDelta || 0))),
            fullWidthStretch: fp.stretchBanners ?? prev.bottomBanner.fullWidthStretch,
            text: fp.bottomText || prev.bottomBanner.text
          }
        }));
      }
      if (plan.backgroundPatch) {
        setBackground((prev) => ({ ...prev, ...plan.backgroundPatch }));
      }
      if (plan.captionStylePatch) {
        setCaptionStyle((prev) => ({ ...prev, ...plan.captionStylePatch }));
      }
      if (plan.musicPatch) {
        const mp = plan.musicPatch;
        if (music) {
          setMusic((prev) =>
            prev
              ? {
                  ...prev,
                  volume:
                    typeof mp.volumeDelta === 'number'
                      ? Math.max(0.05, Math.min(1, Number((prev.volume + mp.volumeDelta).toFixed(2))))
                      : prev.volume,
                  playbackRate:
                    typeof mp.playbackRate === 'number' ? mp.playbackRate : prev.playbackRate
                }
              : null
          );
        } else if (mp.ensureTrackStyle) {
          const preset =
            BUILTIN_MUSIC_PRESETS.find((p) => p.style === mp.ensureTrackStyle) ||
            BUILTIN_MUSIC_PRESETS[0];
          if (preset) {
            const url = synthesizePresetMusicUrl(preset);
            setMusic({
              id: crypto.randomUUID(),
              name: preset.name,
              sourceType: 'builtin',
              url,
              durationSec: 36,
              volume: 0.36,
              startOffsetSec: 0,
              bpm: preset.bpm,
              playbackRate: mp.playbackRate ?? 1
            });
          }
        }
      }
      if (plan.topicToPlace) {
        setTopicHint(plan.topicToPlace);
        const visuals = await findTopicSupportingVisuals(
          plan.topicToPlace,
          nextTemplate,
          Math.max(5, totalDurationSec || 10)
        );
        visuals.slice(0, 2).forEach(handlePlaceSuggestedVisual);
      }
      if (plan.enhanceAllCinematic && clips.length > 0) {
        await handleEnhanceAllClips('cinematic');
      }
      if (plan.triggerAutoEdit && clips.length > 0) {
        await handleRunMasterAutoEdit({
          template: nextTemplate,
          style: nextStyle,
          language: nextLang,
          platform: nextPlatform
        });
      } else if (plan.triggerCaptions && clips.length > 0) {
        await handleGenerateCaptions(nextLang);
      }

      trackFeatureUsage('Super AI & Voice', user?.name, command);
      setAnalyticsRefreshKey((k) => k + 1);

      const replyNote =
        plan.triggerAutoEdit && clips.length === 0
          ? `${plan.reply} (Upload your video clip anytime!)`
          : plan.reply;

      setAssistantMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: replyNote,
          actionsTaken: plan.actionsTaken,
          timestamp: Date.now()
        }
      ]);
      setStatusMessage(replyNote);
    } finally {
      setAssistantBusy(false);
    }
  };

  const handleRunCopyrightCheck = async () => {
    if (clips.length === 0) return;
    setIsCheckingCopyright(true);
    try {
      const report = await runCopyrightShieldCheck(clips, music?.sourceType === 'upload', platform);
      setCopyrightReport(report);
      setStatusMessage(`Copyright Shield: ${report.overallLevel.toUpperCase()} (${report.score}/100)`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Copyright check failed.');
    } finally {
      setIsCheckingCopyright(false);
    }
  };

  const handleMuteFlaggedAudio = () => {
    if (!copyrightReport) return;
    pushHistory();
    const flaggedIds = new Set(copyrightReport.findings.filter((f) => f.shouldMuteAudio).map((f) => f.clipId));
    setClips((prev) => prev.map((c) => (flaggedIds.has(c.id) ? { ...c, muted: true } : c)));
    setCopyrightReport((prev) =>
      prev
        ? {
            ...prev,
            overallLevel: 'safe',
            score: 14,
            audioRiskNote: 'Flagged clip audio muted.',
            findings: prev.findings.map((f) =>
              flaggedIds.has(f.clipId) ? { ...f, riskLevel: 'safe', shouldMuteAudio: false } : f
            )
          }
        : null
    );
    setStatusMessage('Muted flagged clip audio.');
  };

  const handleImportFont = async (file: File) => {
    try {
      const { asset, allFonts } = await importCustomFontFile(file);
      setCustomFonts(allFonts);
      setStatusMessage(`Imported font "${asset.name}"!`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Font import failed.');
    }
  };

  const handleSaveProject = (name: string) => {
    const snap: SavedProjectSnapshot = {
      id: crypto.randomUUID(),
      name,
      savedAt: Date.now(),
      platform,
      quality,
      styleMode,
      selectedTemplateId,
      headlineLanguage,
      topicHint,
      frame: cloneFrame(frame),
      background: { ...background },
      captionStyle: { ...captionStyle },
      overlays,
      captions,
      stickers,
      motionGraphics
    };
    setSavedProjects(saveProjectSnapshot(snap, user?.id));
    setStatusMessage(`Saved project "${name}".`);
  };

  const handleLoadProject = (p: SavedProjectSnapshot) => {
    pushHistory();
    setPlatform(p.platform);
    setQuality(p.quality);
    setStyleMode(p.styleMode);
    setSelectedTemplateId(p.selectedTemplateId);
    setHeadlineLanguage(p.headlineLanguage);
    setTopicHint(p.topicHint);
    setFrame(cloneFrame(p.frame));
    setBackground({ ...p.background });
    setCaptionStyle({ ...p.captionStyle });
    setOverlays(p.overlays);
    setCaptions(p.captions);
    setStickers(p.stickers);
    setMotionGraphics(p.motionGraphics);
    setWorkspaceView('editor');
    setStatusMessage(`Loaded project "${p.name}".`);
  };

  const handleSaveSettings = (nextSettings: UserSettings) => {
    const saved = saveUserSettings(nextSettings, user?.id);
    setUserSettings(saved);
    setPlatform(saved.defaultPlatform);
    setQuality(saved.defaultQuality);
    setHeadlineLanguage(saved.defaultLanguage);
    setBurnCaptions(saved.burnCaptionsByDefault);
    setProxyQuality(saved.proxyQuality ?? '360p');
    setSnapEnabled(saved.snapTimeline ?? true);
    setEnhancements((prev) => ({ ...prev, autoDucking: saved.autoDucking }));
    setStatusMessage('Saved studio settings.');
  };

  const handleImportTikTokCover = (item: TikTokMediaItem) => {
    if (!item.coverImageUrl) return;
    pushHistory();
    setImageOverlays((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: item.title || 'TikTok Cover',
        url: item.coverImageUrl!,
        startSec: playheadSec,
        endSec: Math.min(Math.max(3, totalDurationSec || 6), playheadSec + 3.5),
        x: 0.72,
        y: 0.35,
        scale: 0.38,
        opacity: 0.96,
        topicTag: 'tiktok'
      }
    ]);
    setWorkspaceView('editor');
    setLeftTab('overlays');
    setStatusMessage(`Added "${item.title}" to Overlay Track.`);
  };

  const handleExport = async () => {
    if (clips.length === 0) {
      setWorkspaceView('export');
      setStatusMessage('Please upload at least one video clip first.');
      return;
    }
    setWorkspaceView('export');
    const controller = new AbortController();
    exportAbortRef.current = controller;
    setExportResult(null);
    setExportProgress({
      active: true,
      percent: 0,
      stage: `Rendering full ${quality.toUpperCase()} master reel...`
    });

    try {
      const result = await exportTimelineVideo({
        clips,
        platform,
        quality,
        cropToFill,
        enhancements,
        background,
        frame,
        overlays,
        videoOverlays,
        imageOverlays,
        motionGraphics,
        stickers,
        captions,
        captionStyle,
        customFonts,
        burnCaptions,
        sfxEvents,
        music,
        onProgress: (percent, stage) => setExportProgress({ active: true, percent, stage }),
        signal: controller.signal
      });
      setExportProgress({ active: false, percent: 100, stage: '' });
      setExportResult(result);

      let emailNotified = false;
      if (user) {
        await sendExportCompleteEmail({
          email: user.email,
          name: user.name,
          fileName: result.fileName,
          platform,
          quality,
          durationSec: result.durationSec
        }).catch(() => undefined);
        emailNotified = true;
      }

      const nextHistory = recordExportHistory(
        {
          id: crypto.randomUUID(),
          fileName: result.fileName,
          platform,
          quality,
          durationSec: result.durationSec,
          sizeBytes: result.sizeBytes,
          exportedAt: Date.now(),
          emailNotified
        },
        user?.id
      );
      setExportsHistory(nextHistory);
      trackExportCompleted(quality, platform, user?.name);
      setAnalyticsRefreshKey((k) => k + 1);
      setStatusMessage('Full-quality export ready to download!');
    } catch (err) {
      setExportProgress({ active: false, percent: 0, stage: '' });
      setStatusMessage(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const isFullWorkspaceTab =
    leftTab === 'templates' || leftTab === 'analytics' || leftTab === 'admin';
  const selectedClipObj = clips.find((c) => c.id === selectedClipId) || clips[0] || null;

  return (
    <div className="pro-shell">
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

      {/* Premiere + CapCut Top Action Bar */}
      <header className="pro-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div
            className="brand-row"
            onClick={() => {
              setWorkspaceView('editor');
              if (isFullWorkspaceTab) setLeftTab('media');
            }}
          >
            <img src="/icons/icon-192.png" alt="ClipCraft AI Ultimate" className="brand-icon" />
            <div>
              <h1 style={{ fontSize: 15.5, lineHeight: 1.1 }}>ClipCraft AI Ultimate</h1>
              <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                {proxyQuality.toUpperCase()} Proxy · {quality.toUpperCase()} Export
              </div>
            </div>
          </div>

          <div className="pro-topbar-group">
            <button type="button" className="tool-btn" onClick={handleNewProject} title="Start New Project">
              <FilePlus2 size={13} /> <span>New</span>
            </button>
            <button
              type="button"
              className="tool-btn"
              onClick={() => setShowSaveModal(true)}
              title="Save Project Snapshot"
            >
              <Save size={13} /> <span>Save</span>
            </button>
            <button
              type="button"
              className="tool-btn"
              disabled={historyCounts.past === 0}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 size={13} /> <span>Undo</span>
            </button>
            <button
              type="button"
              className="tool-btn"
              disabled={historyCounts.future === 0}
              onClick={handleRedo}
              title="Redo (Ctrl+Y)"
            >
              <Redo2 size={13} /> <span>Redo</span>
            </button>
          </div>
        </div>

        {/* Workspace View Switcher */}
        <div className="pro-topbar-group">
          <button
            type="button"
            className={`tool-btn ${workspaceView === 'editor' && !isFullWorkspaceTab ? 'active' : ''}`}
            onClick={() => {
              setWorkspaceView('editor');
              if (isFullWorkspaceTab) setLeftTab('media');
            }}
          >
            <Scissors size={13} /> <span>Editor</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${workspaceView === 'editor' && leftTab === 'templates' ? 'active' : ''}`}
            onClick={() => handleSelectLeftTab('templates')}
          >
            <LayoutTemplate size={13} /> <span>Templates</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${floatingWindow === 'frame' ? 'active-indigo' : ''}`}
            onClick={() => setFloatingWindow((w) => (w === 'frame' ? 'none' : 'frame'))}
          >
            <Frame size={13} /> <span>Frames</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${workspaceView === 'editor' && leftTab === 'assistant' ? 'active-indigo' : ''}`}
            onClick={() => handleSelectLeftTab('assistant')}
          >
            <Bot size={13} /> <span>Super AI</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${workspaceView === 'editor' && leftTab === 'analytics' ? 'active-indigo' : ''}`}
            onClick={() => handleSelectLeftTab('analytics')}
          >
            <BarChart3 size={13} /> <span>Analytics</span>
          </button>
          <button
            type="button"
            className={`tool-btn ${workspaceView === 'editor' && leftTab === 'admin' ? 'active-indigo' : ''}`}
            onClick={() => handleSelectLeftTab('admin')}
          >
            <Shield size={13} /> <span>Admin</span>
          </button>
        </div>

        {/* Right Utility Actions */}
        <div className="pro-topbar-group">
          {statusMessage && (
            <span
              className="badge"
              style={{
                maxWidth: 230,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: 'var(--cyan)',
                background: 'var(--surface-2)'
              }}
              title={statusMessage}
            >
              {statusMessage}
            </span>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => quickUploadInputRef.current?.click()}
            disabled={isImporting}
            style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
          >
            <Upload size={13} /> Upload
          </button>
          {clips.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isAutoEditing}
              onClick={() => handleRunMasterAutoEdit()}
              style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
            >
              <Sparkles size={13} /> {isAutoEditing ? 'Editing...' : 'Auto Reel'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setWorkspaceView('account')}
            style={{ minHeight: 32, padding: '4px 9px', fontSize: 12 }}
          >
            {user ? (
              <>
                <User size={13} style={{ color: 'var(--safe)' }} /> {user.name.split(' ')[0]}
              </>
            ) : (
              <>
                <LogIn size={13} /> Account
              </>
            )}
          </button>
          <button
            type="button"
            className="tool-btn"
            onClick={() => setShowSettingsModal(true)}
            title="Studio & Proxy Settings"
            aria-label="Settings"
          >
            <Settings size={14} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setWorkspaceView('export')}
            style={{ minHeight: 32, padding: '4px 12px', fontSize: 12 }}
          >
            <Download size={13} /> Export
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      {workspaceView === 'editor' ? (
        <div
          className="pro-desktop-workspace"
          style={
            {
              '--left-pane-w': `${leftPaneWidth}px`,
              '--right-pane-w': `${rightPaneWidth}px`,
              '--timeline-h': `${timelineHeight}px`
            } as React.CSSProperties
          }
        >
          {/* Upper Workstation Row: 13-Section Left Sidebar + (Full Workspace Page OR Preview + Right Inspector) */}
          <div className="pro-upper-split">
            <aside
              className={`pro-left-pane ${isFullWorkspaceTab ? 'rail-only' : ''}`}
              aria-label="Studio sidebar and tools"
            >
              <UltimateSidebar
                activeTab={leftTab}
                isFullWorkspaceTab={isFullWorkspaceTab}
                onSelectTab={handleSelectLeftTab}
                clips={clips}
                selectedClipId={selectedClipId}
                isImporting={isImporting}
                isAutoEditing={isAutoEditing}
                isGeneratingCaptions={isGeneratingCaptions}
                isScanningHighlights={isScanningHighlights}
                isCheckingCopyright={isCheckingCopyright}
                proxyQuality={proxyQuality}
                platform={platform}
                styleMode={styleMode}
                selectedTemplateId={selectedTemplateId}
                headlineLanguage={headlineLanguage}
                cropToFill={cropToFill}
                enhancements={enhancements}
                frame={frame}
                background={background}
                brandKit={brandKit}
                savedTemplates={savedTemplates}
                customFonts={customFonts}
                overlays={overlays}
                videoOverlays={videoOverlays}
                imageOverlays={imageOverlays}
                motionGraphics={motionGraphics}
                stickers={stickers}
                captions={captions}
                captionStyle={captionStyle}
                burnCaptions={burnCaptions}
                music={music}
                sfxEvents={sfxEvents}
                playheadSec={playheadSec}
                totalDurationSec={totalDurationSec}
                assistantMessages={assistantMessages}
                assistantBusy={assistantBusy}
                aiSummary={aiSummary}
                highlights={highlights}
                copyrightReport={copyrightReport}
                onUploadFiles={handleUploadFiles}
                onSelectClip={(id) => handleSelectClip(id, multiSelectMode)}
                onUpdateClip={handleUpdateClip}
                onRemoveClip={handleRemoveClip}
                onDuplicateClip={(id) => handleDuplicateClip(id)}
                onToggleCropToFill={() => setCropToFill((c) => !c)}
                onAutoReframe={handleAutoReframe}
                onRunAutoEdit={() => handleRunMasterAutoEdit()}
                onAutoBeatSync={handleAutoBeatSync}
                onUpdateEnhancements={(patch) => setEnhancements((prev) => ({ ...prev, ...patch }))}
                onEnhanceAllClips={handleEnhanceAllClips}
                onSelectStyleMode={handleSelectStyleMode}
                onSelectTemplate={handleSelectTemplate}
                onApplySavedTemplate={handleApplySavedTemplate}
                onSaveCustomTemplate={handleSaveCustomTemplate}
                onDeleteCustomTemplate={handleDeleteCustomTemplate}
                onUpdateFrame={(patch) => setFrame((prev) => ({ ...prev, ...patch }))}
                onUpdateTopBanner={(patch) =>
                  setFrame((prev) => ({ ...prev, topBanner: { ...prev.topBanner, ...patch } }))
                }
                onUpdateBottomBanner={(patch) =>
                  setFrame((prev) => ({ ...prev, bottomBanner: { ...prev.bottomBanner, ...patch } }))
                }
                onUpdateLeftOverlay={(patch) =>
                  setFrame((prev) => ({ ...prev, leftOverlay: { ...prev.leftOverlay, ...patch } }))
                }
                onUpdateRightOverlay={(patch) =>
                  setFrame((prev) => ({ ...prev, rightOverlay: { ...prev.rightOverlay, ...patch } }))
                }
                onUpdateBackground={(patch) => setBackground((prev) => ({ ...prev, ...patch }))}
                onUpdateBrandKit={(patch) => setBrandKit((prev) => ({ ...prev, ...patch }))}
                onSaveBrandKit={handleSaveBrandKit}
                onApplyBrandKit={handleApplyBrandKit}
                onSetMusic={setMusic}
                onUpdateMusic={(patch) => setMusic((prev) => (prev ? { ...prev, ...patch } : null))}
                onAddSfx={(sfx) => setSfxEvents((prev) => [...prev, sfx])}
                onRemoveSfx={(id) => setSfxEvents((prev) => prev.filter((s) => s.id !== id))}
                onSelectLanguage={setHeadlineLanguage}
                onAddOverlay={(ov) => {
                  pushHistory();
                  setOverlays((prev) => [...prev, ov]);
                  setSelectedOverlayId(ov.id);
                }}
                onRemoveOverlay={(id) => {
                  pushHistory();
                  setOverlays((prev) => prev.filter((o) => o.id !== id));
                  if (selectedOverlayId === id) setSelectedOverlayId(null);
                }}
                onAddVideoOverlay={(vOv) => {
                  pushHistory();
                  setVideoOverlays((prev) => [...prev, vOv]);
                }}
                onUpdateVideoOverlay={(id, patch) =>
                  setVideoOverlays((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)))
                }
                onRemoveVideoOverlay={(id) => {
                  pushHistory();
                  setVideoOverlays((prev) => prev.filter((v) => v.id !== id));
                }}
                onAddImageOverlay={(img) => {
                  pushHistory();
                  setImageOverlays((prev) => [...prev, img]);
                }}
                onUpdateImageOverlay={(id, patch) =>
                  setImageOverlays((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))
                }
                onRemoveImageOverlay={(id) => {
                  pushHistory();
                  setImageOverlays((prev) => prev.filter((i) => i.id !== id));
                }}
                onAddMotionGraphic={(mg) => {
                  pushHistory();
                  setMotionGraphics((prev) => [...prev, mg]);
                }}
                onRemoveMotionGraphic={(id) => {
                  pushHistory();
                  setMotionGraphics((prev) => prev.filter((m) => m.id !== id));
                }}
                onAddSticker={(st) => {
                  pushHistory();
                  setStickers((prev) => [...prev, st]);
                }}
                onRemoveSticker={(id) => {
                  pushHistory();
                  setStickers((prev) => prev.filter((s) => s.id !== id));
                }}
                onGenerateAiCaptions={() => handleGenerateCaptions()}
                onUpdateCaption={(id, patch) =>
                  setCaptions((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
                }
                onUpdateCaptionStyle={(patch) => setCaptionStyle((prev) => ({ ...prev, ...patch }))}
                onImportCustomFont={handleImportFont}
                onRemoveCustomFont={(id) => setCustomFonts(removeCustomFont(id))}
                onAddCaption={(cap) => {
                  pushHistory();
                  setCaptions((prev) => [...prev, cap]);
                }}
                onRemoveCaption={(id) => {
                  pushHistory();
                  setCaptions((prev) => prev.filter((c) => c.id !== id));
                }}
                onToggleBurnCaptions={() => setBurnCaptions((b) => !b)}
                onSendAssistantCommand={handleAssistantCommand}
                onPlaceSuggestedVisual={handlePlaceSuggestedVisual}
                onReplaceSuggestedVisual={handleReplaceSuggestedVisual}
                onRemoveSuggestedVisual={handleRemoveSuggestedVisual}
                onRunHighlights={handleRunHighlights}
                onTrimToHighlight={handleTrimToHighlight}
                onRunCopyrightCheck={handleRunCopyrightCheck}
                onMuteFlaggedAudio={handleMuteFlaggedAudio}
                onOpenFrameWindow={() => setFloatingWindow('frame')}
              />
            </aside>

            {isFullWorkspaceTab ? (
              <main className="pro-full-page-host">
                <Suspense
                  fallback={
                    <div className="panel-card" style={{ padding: 24, maxWidth: 640, margin: '24px auto', color: 'var(--text-muted)' }}>
                      Loading studio page...
                    </div>
                  }
                >
                  {leftTab === 'templates' && (
                    <TemplatesPage
                      clipCount={clips.length}
                      isAutoBuilding={isAutoEditing}
                      isImporting={isImporting}
                      selectedTemplateId={selectedTemplateId}
                      savedTemplates={savedTemplates}
                      customFonts={customFonts}
                      frame={frame}
                      background={background}
                      onUploadFiles={handleUploadFiles}
                      onAutoBuildTemplateCount={handleAutoBuildTemplateCount}
                      onSelectTemplate={(id) => {
                        handleSelectTemplate(id);
                      }}
                      onApplySavedTemplate={handleApplySavedTemplate}
                      onSaveCustomTemplate={handleSaveCustomTemplate}
                      onDeleteCustomTemplate={handleDeleteCustomTemplate}
                      onUpdateFrame={(patch) => setFrame((prev) => ({ ...prev, ...patch }))}
                      onUpdateTopBanner={(patch) =>
                        setFrame((prev) => ({ ...prev, topBanner: { ...prev.topBanner, ...patch } }))
                      }
                      onUpdateBottomBanner={(patch) =>
                        setFrame((prev) => ({ ...prev, bottomBanner: { ...prev.bottomBanner, ...patch } }))
                      }
                      onUpdateLeftOverlay={(patch) =>
                        setFrame((prev) => ({ ...prev, leftOverlay: { ...prev.leftOverlay, ...patch } }))
                      }
                      onUpdateRightOverlay={(patch) =>
                        setFrame((prev) => ({ ...prev, rightOverlay: { ...prev.rightOverlay, ...patch } }))
                      }
                      onUpdateBackground={(patch) => setBackground((prev) => ({ ...prev, ...patch }))}
                      onOpenFrameWindow={() => setFloatingWindow('frame')}
                      onReturnToEditor={() => setLeftTab('media')}
                    />
                  )}

                  {leftTab === 'analytics' && (
                    <AnalyticsPage
                      user={user}
                      refreshKey={analyticsRefreshKey}
                      onRefresh={() => setAnalyticsRefreshKey((k) => k + 1)}
                      onReturnToEditor={() => setLeftTab('media')}
                    />
                  )}

                  {leftTab === 'admin' && (
                    <AdminDashboardPage
                      user={user}
                      refreshKey={analyticsRefreshKey}
                      onRefresh={() => setAnalyticsRefreshKey((k) => k + 1)}
                      onReturnToEditor={() => setLeftTab('media')}
                    />
                  )}
                </Suspense>
              </main>
            ) : (
              <>
                <div
                  className="resize-handle-x"
                  onPointerDown={startResizeLeftPane}
                  title="Drag to resize left sidebar"
                  role="separator"
                  aria-orientation="vertical"
                />

                <main className="pro-center-stage" aria-label="Video preview window">
                  <VideoPreviewStage
                    clips={clips}
                    platform={platform}
                    quality={quality}
                    proxyQuality={proxyQuality}
                    activeTool={activeTool}
                    styleMode={styleMode}
                    activeVersionName={activeVersionName}
                    cropToFill={cropToFill}
                    enhancements={enhancements}
                    background={background}
                    frame={frame}
                    overlays={overlays}
                    videoOverlays={videoOverlays}
                    imageOverlays={imageOverlays}
                    motionGraphics={motionGraphics}
                    stickers={stickers}
                    captions={captions}
                    captionStyle={captionStyle}
                    customFonts={customFonts}
                    burnCaptions={burnCaptions}
                    sfxEvents={sfxEvents}
                    music={music}
                    energyCurve={energyCurve}
                    playheadSec={playheadSec}
                    selectedOverlayId={selectedOverlayId}
                    selectedStageItem={selectedStageItem}
                    onSelectStageItem={setSelectedStageItem}
                    onRotateStageItem={handleRotateStageItem}
                    onSelectOverlay={setSelectedOverlayId}
                    onMoveTextOverlay={(id, x, y) =>
                      setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, x, y } : o)))
                    }
                    onResizeTextOverlay={(id, delta) =>
                      setOverlays((prev) =>
                        prev.map((o) =>
                          o.id === id ? { ...o, fontSize: Math.max(18, Math.min(64, o.fontSize + delta)) } : o
                        )
                      )
                    }
                    onMoveVideoOverlay={(id, x, y) =>
                      setVideoOverlays((prev) => prev.map((v) => (v.id === id ? { ...v, x, y } : v)))
                    }
                    onResizeVideoOverlay={(id, delta) =>
                      setVideoOverlays((prev) =>
                        prev.map((v) =>
                          v.id === id ? { ...v, scale: Math.max(0.15, Math.min(0.95, v.scale + delta)) } : v
                        )
                      )
                    }
                    onMoveImageOverlay={(id, x, y) =>
                      setImageOverlays((prev) => prev.map((img) => (img.id === id ? { ...img, x, y } : img)))
                    }
                    onResizeImageOverlay={(id, delta) =>
                      setImageOverlays((prev) =>
                        prev.map((img) =>
                          img.id === id ? { ...img, scale: Math.max(0.12, Math.min(0.9, img.scale + delta)) } : img
                        )
                      )
                    }
                    onMoveSticker={(id, x, y) =>
                      setStickers((prev) => prev.map((st) => (st.id === id ? { ...st, x, y } : st)))
                    }
                    onResizeSticker={(id, delta) =>
                      setStickers((prev) =>
                        prev.map((st) =>
                          st.id === id ? { ...st, size: Math.max(24, Math.min(110, st.size + delta)) } : st
                        )
                      )
                    }
                    onMoveLogo={(x, y) =>
                      setFrame((prev) => ({ ...prev, logoArea: { ...prev.logoArea, x, y } }))
                    }
                    onResizeLogo={(delta) =>
                      setFrame((prev) => ({
                        ...prev,
                        logoArea: { ...prev.logoArea, size: Math.max(28, Math.min(130, prev.logoArea.size + delta)) }
                      }))
                    }
                    onMoveWatermark={(x, y) =>
                      setFrame((prev) => ({ ...prev, watermark: { ...prev.watermark, x, y } }))
                    }
                    onResizeWatermark={(delta) =>
                      setFrame((prev) => ({
                        ...prev,
                        watermark: {
                          ...prev.watermark,
                          fontSize: Math.max(12, Math.min(44, prev.watermark.fontSize + delta))
                        }
                      }))
                    }
                    onMoveSideOverlay={(side, x, y) =>
                      setFrame((prev) =>
                        side === 'left'
                          ? { ...prev, leftOverlay: { ...prev.leftOverlay, x, y } }
                          : { ...prev, rightOverlay: { ...prev.rightOverlay, x, y } }
                      )
                    }
                    onResizeSideOverlay={(side, delta) =>
                      setFrame((prev) =>
                        side === 'left'
                          ? {
                              ...prev,
                              leftOverlay: {
                                ...prev.leftOverlay,
                                scale: Math.max(0.6, Math.min(2, (prev.leftOverlay.scale ?? 1) + delta))
                              }
                            }
                          : {
                              ...prev,
                              rightOverlay: {
                                ...prev.rightOverlay,
                                scale: Math.max(0.6, Math.min(2, (prev.rightOverlay.scale ?? 1) + delta))
                              }
                            }
                      )
                    }
                    onMoveBanner={(pos, offsetY) =>
                      setFrame((prev) =>
                        pos === 'top'
                          ? { ...prev, topBanner: { ...prev.topBanner, offsetY } }
                          : { ...prev, bottomBanner: { ...prev.bottomBanner, offsetY } }
                      )
                    }
                    onResizeBanner={(pos, dir) =>
                      setFrame((prev) =>
                        pos === 'top'
                          ? {
                              ...prev,
                              topBanner: {
                                ...prev.topBanner,
                                fontSize: Math.max(18, Math.min(52, prev.topBanner.fontSize + dir * 2)),
                                heightScale: Math.max(0.7, Math.min(1.8, (prev.topBanner.heightScale ?? 1) + dir * 0.1))
                              }
                            }
                          : {
                              ...prev,
                              bottomBanner: {
                                ...prev.bottomBanner,
                                fontSize: Math.max(18, Math.min(52, prev.bottomBanner.fontSize + dir * 2)),
                                heightScale: Math.max(
                                  0.7,
                                  Math.min(1.8, (prev.bottomBanner.heightScale ?? 1) + dir * 0.1)
                                )
                              }
                            }
                      )
                    }
                    onMoveVideoArea={(videoOffsetX, videoOffsetY) =>
                      setBackground((prev) => ({ ...prev, videoOffsetX, videoOffsetY }))
                    }
                    onResizeVideoArea={(delta) =>
                      setBackground((prev) => ({
                        ...prev,
                        videoScale: Math.max(0.4, Math.min(1, Number((prev.videoScale + delta).toFixed(2))))
                      }))
                    }
                    onPlayheadChange={setPlayheadSec}
                    onSplitAtPlayhead={handleSplitAtPlayhead}
                    onToggleCropToFill={() => setCropToFill((c) => !c)}
                    onAutoReframe={handleAutoReframe}
                    onOpenFrameDesigner={() => setFloatingWindow('frame')}
                  />
                </main>

                <div
                  className="resize-handle-x"
                  onPointerDown={startResizeRightPane}
                  title="Drag to resize right inspector"
                  role="separator"
                  aria-orientation="vertical"
                />

                <aside className="pro-right-pane" aria-label="Inspector properties panel">
                  <RightInspectorPanel
                    activeTab={rightTab}
                    onSelectTab={setRightTab}
                    selectedStageItem={selectedStageItem}
                    onClearStageSelection={() => setSelectedStageItem(null)}
                    clips={clips}
                    selectedClip={selectedClipObj}
                    cropToFill={cropToFill}
                    enhancements={enhancements}
                    frame={frame}
                    background={background}
                    overlays={overlays}
                    imageOverlays={imageOverlays}
                    videoOverlays={videoOverlays}
                    stickers={stickers}
                    music={music}
                    headlineLanguage={headlineLanguage}
                    captionStyle={captionStyle}
                    customFonts={customFonts}
                    burnCaptions={burnCaptions}
                    isGeneratingCaptions={isGeneratingCaptions}
                    onToggleCropToFill={() => setCropToFill((c) => !c)}
                    onAutoReframe={handleAutoReframe}
                    onUpdateClip={handleUpdateClip}
                    onUpdateEnhancements={(patch) => setEnhancements((prev) => ({ ...prev, ...patch }))}
                    onEnhanceAllClips={handleEnhanceAllClips}
                    onUpdateFrame={(patch) => setFrame((prev) => ({ ...prev, ...patch }))}
                    onUpdateTopBanner={(patch) =>
                      setFrame((prev) => ({ ...prev, topBanner: { ...prev.topBanner, ...patch } }))
                    }
                    onUpdateBottomBanner={(patch) =>
                      setFrame((prev) => ({ ...prev, bottomBanner: { ...prev.bottomBanner, ...patch } }))
                    }
                    onUpdateLeftOverlay={(patch) =>
                      setFrame((prev) => ({ ...prev, leftOverlay: { ...prev.leftOverlay, ...patch } }))
                    }
                    onUpdateRightOverlay={(patch) =>
                      setFrame((prev) => ({ ...prev, rightOverlay: { ...prev.rightOverlay, ...patch } }))
                    }
                    onUpdateBackground={(patch) => setBackground((prev) => ({ ...prev, ...patch }))}
                    onUpdateTextOverlay={(id, patch) =>
                      setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)))
                    }
                    onRemoveTextOverlay={(id) =>
                      setOverlays((prev) => prev.filter((o) => o.id !== id))
                    }
                    onUpdateImageOverlay={(id, patch) =>
                      setImageOverlays((prev) => prev.map((img) => (img.id === id ? { ...img, ...patch } : img)))
                    }
                    onRemoveImageOverlay={(id) =>
                      setImageOverlays((prev) => prev.filter((img) => img.id !== id))
                    }
                    onUpdateVideoOverlay={(id, patch) =>
                      setVideoOverlays((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)))
                    }
                    onRemoveVideoOverlay={(id) =>
                      setVideoOverlays((prev) => prev.filter((v) => v.id !== id))
                    }
                    onUpdateSticker={(id, patch) =>
                      setStickers((prev) => prev.map((st) => (st.id === id ? { ...st, ...patch } : st)))
                    }
                    onRemoveSticker={(id) =>
                      setStickers((prev) => prev.filter((st) => st.id !== id))
                    }
                    onUpdateMusic={(patch) =>
                      setMusic((prev) => (prev ? { ...prev, ...patch } : null))
                    }
                    onSetMusic={setMusic}
                    onAutoBeatSync={handleAutoBeatSync}
                    onSelectLanguage={setHeadlineLanguage}
                    onUpdateCaptionStyle={(patch) => setCaptionStyle((prev) => ({ ...prev, ...patch }))}
                    onToggleBurnCaptions={() => setBurnCaptions((b) => !b)}
                    onGenerateAiCaptions={() => handleGenerateCaptions()}
                    onOpenMusicStudio={() => setLeftTab('music')}
                  />
                </aside>
              </>
            )}
          </div>

          {!isFullWorkspaceTab && (
            <>
              <div
                className="resize-handle-y"
                onPointerDown={startResizeTimeline}
                title="Drag to resize timeline height"
                role="separator"
                aria-orientation="horizontal"
              />

              {/* Bottom Premiere Pro 6-Track Virtualized Timeline */}
              <section className="pro-bottom-timeline" aria-label="Multi-track timeline">
                <ProTimeline
                  clips={clips}
                  videoOverlays={videoOverlays}
                  imageOverlays={imageOverlays}
                  overlays={overlays}
                  stickers={stickers}
                  motionGraphics={motionGraphics}
                  captions={captions}
                  music={music}
                  sfxEvents={sfxEvents}
                  enhancements={enhancements}
                  playheadSec={playheadSec}
                  totalDurationSec={totalDurationSec}
                  selectedClipId={selectedClipId}
                  selectedClipIds={selectedClipIds}
                  multiSelectMode={multiSelectMode}
                  activeTool={activeTool}
                  snapEnabled={snapEnabled}
                  timelineZoom={timelineZoom}
                  hasClipboard={Boolean(clipboardClip)}
                  onSeek={setPlayheadSec}
                  onSelectClip={handleSelectClip}
                  onSetTool={setActiveTool}
                  onToggleMultiSelect={() => setMultiSelectMode((m) => !m)}
                  onToggleSnap={() => setSnapEnabled((s) => !s)}
                  onChangeZoom={setTimelineZoom}
                  onSplitAtPlayhead={handleSplitAtPlayhead}
                  onSplitClipAtTime={handleSplitClipAtTime}
                  onRippleDelete={handleRippleDelete}
                  onCopySelected={handleCopySelected}
                  onPasteClipboard={handlePasteClipboard}
                  onDuplicateSelected={() => handleDuplicateClip()}
                  onJumpLeftTab={setLeftTab}
                  onAutoCaptions={() => handleGenerateCaptions()}
                  onAutoCutSilence={handleAutoCutSilence}
                  onAutoBeatSync={handleAutoBeatSync}
                  onAutoHighlights={handleRunHighlights}
                  onAutoReframe={handleAutoReframe}
                />
              </section>
            </>
          )}
        </div>
      ) : (
        <div className="pro-workspace-scroll">
          <Suspense
            fallback={
              <div className="panel-card" style={{ padding: 24, maxWidth: 640, margin: '24px auto', color: 'var(--text-muted)' }}>
                Loading studio view...
              </div>
            }
          >
            {workspaceView === 'export' && (
              <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: 19 }}>Export Master Video (Full Quality)</h2>
                  <button type="button" className="btn btn-ghost" onClick={() => setWorkspaceView('editor')}>
                    Back to Editor
                  </button>
                </div>
                <ExportPage
                  clipCount={clips.length}
                  totalDurationSec={totalDurationSec}
                  platform={platform}
                  quality={quality}
                  burnCaptions={burnCaptions}
                  exportProgress={exportProgress}
                  exportResult={exportResult}
                  exportsHistory={exportsHistory}
                  userEmail={user?.email}
                  onSelectPlatform={setPlatform}
                  onSelectQuality={setQuality}
                  onToggleBurnCaptions={() => setBurnCaptions((b) => !b)}
                  onStartExport={handleExport}
                  onCancelExport={() => exportAbortRef.current?.abort()}
                  onUploadClick={() => quickUploadInputRef.current?.click()}
                />
              </div>
            )}

            {workspaceView === 'account' && (
              <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontSize: 19 }}>Creator Account &amp; Saved Projects</h2>
                  <button type="button" className="btn btn-ghost" onClick={() => setWorkspaceView('editor')}>
                    Back to Editor
                  </button>
                </div>
                <AccountPage
                  user={user}
                  projects={savedProjects}
                  templates={savedTemplates}
                  exportsHistory={exportsHistory}
                  settings={userSettings}
                  onAuthenticated={(nextUser, msg) => {
                    setUser(nextUser);
                    syncUserCollections(nextUser);
                    setStatusMessage(msg);
                  }}
                  onUserUpdated={(updated) => setUser(updated)}
                  onSignOut={() => {
                    signOutUser();
                    setUser(null);
                    syncUserCollections(null);
                    setStatusMessage('Signed out.');
                  }}
                  onSaveCurrentProject={handleSaveProject}
                  onLoadProject={handleLoadProject}
                  onDeleteProject={(id) => setSavedProjects(deleteSavedProject(id, user?.id))}
                  onApplyTemplate={handleApplySavedTemplate}
                  onSaveSettings={handleSaveSettings}
                  onImportTikTokCover={handleImportTikTokCover}
                />
              </div>
            )}
          </Suspense>
        </div>
      )}

      {/* Draggable Floating Frame / Jacket Designer Window */}
      {floatingWindow === 'frame' && (
        <FloatingWindow
          title="Frame & Jacket Designer"
          subtitle="Drag window header to position · Live updates preview"
          width={480}
          onClose={() => setFloatingWindow('none')}
        >
          <FrameSystemPanel
            section="all"
            selectedTemplateId={selectedTemplateId}
            savedTemplates={savedTemplates}
            customFonts={customFonts}
            frame={frame}
            background={background}
            onSelectTemplate={handleSelectTemplate}
            onApplySavedTemplate={handleApplySavedTemplate}
            onSaveCustomTemplate={handleSaveCustomTemplate}
            onDeleteCustomTemplate={handleDeleteCustomTemplate}
            onUpdateFrame={(patch) => setFrame((prev) => ({ ...prev, ...patch }))}
            onUpdateTopBanner={(patch) =>
              setFrame((prev) => ({ ...prev, topBanner: { ...prev.topBanner, ...patch } }))
            }
            onUpdateBottomBanner={(patch) =>
              setFrame((prev) => ({ ...prev, bottomBanner: { ...prev.bottomBanner, ...patch } }))
            }
            onUpdateLeftOverlay={(patch) =>
              setFrame((prev) => ({ ...prev, leftOverlay: { ...prev.leftOverlay, ...patch } }))
            }
            onUpdateRightOverlay={(patch) =>
              setFrame((prev) => ({ ...prev, rightOverlay: { ...prev.rightOverlay, ...patch } }))
            }
            onUpdateBackground={(patch) => setBackground((prev) => ({ ...prev, ...patch }))}
          />
        </FloatingWindow>
      )}

      {/* Save Project Modal */}
      {showSaveModal && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16 }}>Save Studio Project</h3>
              <button type="button" className="tool-btn" onClick={() => setShowSaveModal(false)}>
                <X size={14} />
              </button>
            </div>
            <input
              type="text"
              className="input-field"
              value={saveNameDraft}
              onChange={(e) => setSaveNameDraft(e.target.value)}
              placeholder="Project name..."
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setShowSaveModal(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!saveNameDraft.trim()}
                onClick={() => {
                  handleSaveProject(saveNameDraft.trim());
                  setShowSaveModal(false);
                }}
              >
                <Save size={14} /> Save Snapshot
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Studio & Performance Settings Modal */}
      {showSettingsModal && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>Performance, Proxy &amp; AI Settings</h3>
              <button type="button" className="tool-btn" onClick={() => setShowSettingsModal(false)}>
                <X size={15} />
              </button>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Editing Proxy Quality (Full quality renders during Export)
              </div>
              <div className="wrap-row">
                {(['360p', '480p', '720p'] as ProxyQuality[]).map((pq) => (
                  <button
                    key={pq}
                    type="button"
                    className={`chip ${proxyQuality === pq ? 'active' : ''}`}
                    onClick={() => setProxyQuality(pq)}
                  >
                    {pq.toUpperCase()} {pq === '360p' ? '(Fastest)' : pq === '480p' ? '(Balanced)' : '(Sharp)'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Default Platform &amp; Export</div>
              <div className="wrap-row">
                {(['reels', 'tiktok', 'shorts', 'facebook', 'youtube'] as TargetPlatform[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip indigo ${platform === p ? 'active' : ''}`}
                    onClick={() => setPlatform(p)}
                  >
                    {p.toUpperCase()}
                  </button>
                ))}
                {(['hd', 'fhd', 'qhd', '4k'] as ExportQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    className={`chip ${quality === q ? 'active' : ''}`}
                    onClick={() => setQuality(q)}
                  >
                    {q.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="wrap-row">
              <button
                type="button"
                className={`chip indigo ${snapEnabled ? 'active' : ''}`}
                onClick={() => setSnapEnabled((s) => !s)}
              >
                Timeline Snap: {snapEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                className={`chip ${enhancements.autoDucking ? 'active' : ''}`}
                onClick={() => setEnhancements((prev) => ({ ...prev, autoDucking: !prev.autoDucking }))}
              >
                Auto Ducking: {enhancements.autoDucking ? 'ON' : 'OFF'}
              </button>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Online Gemini AI Key (Optional)</div>
              <p style={{ margin: '0 0 6px', fontSize: 11, color: 'var(--text-muted)' }}>
                Uses server proxy on Vercel when configured, or paste a browser-session key:
              </p>
              <input
                type="password"
                className="input-field"
                placeholder="Paste optional Gemini API Key..."
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setKeyDraft('');
                  setSessionGeminiKey('');
                  setShowSettingsModal(false);
                }}
              >
                Clear Key
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSessionGeminiKey(keyDraft);
                  handleSaveSettings({
                    ...userSettings,
                    defaultPlatform: platform,
                    defaultQuality: quality,
                    defaultLanguage: headlineLanguage,
                    autoDucking: enhancements.autoDucking,
                    burnCaptionsByDefault: burnCaptions,
                    proxyQuality,
                    snapTimeline: snapEnabled
                  });
                  setShowSettingsModal(false);
                }}
              >
                Apply &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
