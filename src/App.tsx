import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Captions,
  Download,
  Frame,
  Home,
  KeyRound,
  LayoutTemplate,
  LogIn,
  Music,
  Scissors,
  Sparkles,
  Upload,
  User,
  Wand2,
  X
} from 'lucide-react';
import { MultiTrackTimeline } from './components/MultiTrackTimeline';
import { VideoPreviewStage } from './components/VideoPreviewStage';
import { interpretAssistantCommand } from './engine/aiAssistant';
import {
  getDefaultEnhancementsForStyle,
  getStoredGeminiKey,
  runAiCaptions,
  runCopyrightShieldCheck,
  runHighlightDetection,
  runMasterAutoEdit,
  setSessionGeminiKey
} from './engine/aiDirector';
import {
  deleteCustomTemplate,
  findTopicSupportingVisuals,
  loadSavedTemplates,
  saveCustomTemplate
} from './engine/brollEngine';
import { exportTimelineVideo } from './engine/videoExporter';
import { analyzeFrameColorAndFocus, inspectUploadedVideo } from './engine/videoInspect';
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
  MotionGraphicItem,
  MusicTrack,
  REEL_TEMPLATES,
  ReelTemplateId,
  ReelVersion,
  SavedProjectSnapshot,
  SavedReelTemplate,
  SfxEvent,
  StickerOverlay,
  TargetPlatform,
  TextOverlay,
  TikTokMediaItem,
  TopicVisualSuggestion,
  UserProfile,
  UserSettings,
  VideoClip,
  VideoOverlayClip
} from './types/editor';
import { formatTime, getEffectiveClipDuration } from './utils/formatters';
import type { StudioPageId } from './pages/HomePage';

const HomePage = lazy(() => import('./pages/HomePage'));
const AutoReelPage = lazy(() => import('./pages/AutoReelPage'));
const EditPage = lazy(() => import('./pages/EditPage'));
const CaptionsPage = lazy(() => import('./pages/CaptionsPage'));
const AudioStudioPage = lazy(() => import('./pages/AudioStudioPage'));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const FramesPage = lazy(() => import('./pages/FramesPage'));
const AiAssistantPage = lazy(() => import('./pages/AiAssistantPage'));
const ExportPage = lazy(() => import('./pages/ExportPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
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

const NAV_ITEMS: Array<{ id: StudioPageId; label: string; icon: React.ReactNode }> = [
  { id: 'home', label: 'Home', icon: <Home size={16} /> },
  { id: 'auto_reel', label: 'Auto Reel', icon: <Wand2 size={16} /> },
  { id: 'edit', label: 'Edit', icon: <Scissors size={16} /> },
  { id: 'captions', label: 'Captions', icon: <Captions size={16} /> },
  { id: 'music', label: 'Music', icon: <Music size={16} /> },
  { id: 'templates', label: 'Templates', icon: <LayoutTemplate size={16} /> },
  { id: 'frames', label: 'Frames', icon: <Frame size={16} /> },
  { id: 'assistant', label: 'AI Assistant', icon: <Bot size={16} /> },
  { id: 'export', label: 'Export', icon: <Download size={16} /> },
  { id: 'account', label: 'Account', icon: <User size={16} /> }
];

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

  const [sourceClips, setSourceClips] = useState<VideoClip[]>([]);
  const [clips, setClips] = useState<VideoClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<StudioPageId>('home');

  const [selectedTemplateId, setSelectedTemplateId] = useState<ReelTemplateId>(DEFAULT_TEMPLATE.id);
  const [headlineLanguage, setHeadlineLanguage] = useState<HeadlineLanguage>(initialSettings.defaultLanguage);
  const [platform, setPlatform] = useState<TargetPlatform>(initialSettings.defaultPlatform);
  const [quality, setQuality] = useState<ExportQuality>(initialSettings.defaultQuality);
  const [cropToFill, setCropToFill] = useState(true);
  const [styleMode, setStyleMode] = useState<EditorStyleMode>(DEFAULT_TEMPLATE.recommendedStyle);
  const [topicHint, setTopicHint] = useState('');
  const [autoPlaceVisuals, setAutoPlaceVisuals] = useState(true);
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
      text: 'Assalam-o-Alaikum! Upload clips and type or speak what you want — e.g. "Islamic reel banao", "Funny reel banao", "Red frame lagao", or "Auto captions Urdu mein banao".',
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
  const exportAbortRef = useRef<AbortController | null>(null);
  const quickUploadInputRef = useRef<HTMLInputElement | null>(null);

  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState(getStoredGeminiKey());
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const syncUserCollections = (nextUser: UserProfile | null) => {
    setSavedProjects(loadSavedProjects(nextUser?.id));
    setExportsHistory(loadExportHistory(nextUser?.id));
    setSavedTemplates(loadSavedTemplates(nextUser?.id));
    const loaded = loadUserSettings(nextUser?.id);
    setUserSettings(loaded);
    setPlatform(loaded.defaultPlatform);
    setQuality(loaded.defaultQuality);
    setHeadlineLanguage(loaded.defaultLanguage);
    setBurnCaptions(loaded.burnCaptionsByDefault);
    setEnhancements((prev) => ({ ...prev, autoDucking: loaded.autoDucking }));
  };

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);

    completeTikTokOAuthFromCallback()
      .then((tiktokUser) => {
        if (tiktokUser) {
          setUser(tiktokUser);
          syncUserCollections(tiktokUser);
          setActivePage('account');
          setStatusMessage(`Signed in with TikTok as ${tiktokUser.name}!`);
        }
      })
      .catch((err) => {
        setStatusMessage(err instanceof Error ? err.message : 'TikTok sign-in failed.');
      });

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
    setEnhancements((prev) => ({
      ...getDefaultEnhancementsForStyle(tpl.recommendedStyle),
      autoDucking: prev.autoDucking
    }));
    setFrame(cloneFrame(tpl.frame));
    setBackground((prev) => ({
      ...tpl.background,
      imageUrl: prev.mode === 'image' ? prev.imageUrl : tpl.background.imageUrl
    }));
    setStatusMessage(`Applied ${tpl.label} template.`);
  };

  const handleApplySavedTemplate = (tpl: SavedReelTemplate) => {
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
      setSourceClips((prev) => [...prev, ...inspected]);
      setClips((prev) => {
        const next = [...prev, ...inspected];
        if (!selectedClipId && next[0]) setSelectedClipId(next[0].id);
        return next;
      });
      if (activePage === 'home') {
        setActivePage('auto_reel');
      }
      setStatusMessage(`Uploaded ${inspected.length} clip(s). Tap "Generate Reel" for instant AI edit!`);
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

  const handleEnhanceAllClips = async (
    mode: 'cinematic' | 'auto_balance' | 'apply_current' | 'reset',
    referenceClip?: VideoClip
  ) => {
    if (clips.length === 0) return;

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
      setStatusMessage(`Applied ${referenceClip.filter} color grade & exposure to all clips.`);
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

    setStatusMessage('Analyzing lighting, contrast & cinematic color across all clips...');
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
    setStatusMessage(
      mode === 'cinematic'
        ? 'Applied cinematic color grading, brightness & contrast to all clips!'
        : 'Auto-balanced brightness, contrast & color across all clips!'
    );
  };

  const applyReelVersion = (ver: ReelVersion) => {
    setActiveVersionId(ver.id);
    setClips(ver.clips);
    setSelectedClipId(ver.clips[0]?.id ?? null);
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
        autoPlaceVisuals
      );
      setReelVersions(res.versions);
      if (res.versions[0]) {
        applyReelVersion(res.versions[0]);
      }
      setFrame(cloneFrame(res.frame));
      setAiSummary(res.summary);
      setEnergyCurve(res.energyCurve);
      setHighlights(res.highlights);
      setStatusMessage(
        `Generated "${res.summary.detectedTopic}" reel with banners, captions & ${res.versions[0]?.imageOverlays.length || 0} B-roll visual(s)!`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'AI Auto-Edit failed.');
    } finally {
      setIsAutoEditing(false);
    }
  };

  // AI Visual Assistant: Approve, Replace, Remove
  const handlePlaceSuggestedVisual = (sv: TopicVisualSuggestion) => {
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
    setStatusMessage(`Approved "${sv.title}" onto Track V2.`);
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
        prev.map((img) =>
          img.id === `sv-${id}` ? { ...img, name: replacedTitle, url: nextUrl } : img
        )
      );
      setStatusMessage(`Replaced visual with "${replacedTitle}".`);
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
    setStatusMessage('Removed suggested visual.');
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

  const handleGenerateCaptions = async (langOverride?: HeadlineLanguage) => {
    if (clips.length === 0) return;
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
      setStatusMessage(`Synced ${res.captions.length} captions.`);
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

      const replyNote =
        plan.triggerAutoEdit && clips.length === 0
          ? `${plan.reply} (Upload your video clip anytime and tap Generate Reel!)`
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
      setStatusMessage(`Imported font "${asset.name}" for banners, text & captions!`);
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
    setStatusMessage(`Saved project "${name}" to your account.`);
  };

  const handleLoadProject = (p: SavedProjectSnapshot) => {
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
    setStatusMessage(`Loaded project "${p.name}".`);
  };

  const handleSaveSettings = (nextSettings: UserSettings) => {
    const saved = saveUserSettings(nextSettings, user?.id);
    setUserSettings(saved);
    setPlatform(saved.defaultPlatform);
    setQuality(saved.defaultQuality);
    setHeadlineLanguage(saved.defaultLanguage);
    setBurnCaptions(saved.burnCaptionsByDefault);
    setEnhancements((prev) => ({ ...prev, autoDucking: saved.autoDucking }));
    setStatusMessage('Saved studio preferences.');
  };

  const handleImportTikTokCover = (item: TikTokMediaItem) => {
    if (!item.coverImageUrl) return;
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
    setActivePage('edit');
    setStatusMessage(`Added "${item.title}" cover to Track V2.`);
  };

  const handleExport = async () => {
    if (clips.length === 0) {
      setActivePage('export');
      setStatusMessage('Please upload at least one video clip first.');
      return;
    }
    setActivePage('export');
    const controller = new AbortController();
    exportAbortRef.current = controller;
    setExportResult(null);
    setExportProgress({
      active: true,
      percent: 0,
      stage: `Rendering ${quality.toUpperCase()} reel & multi-track mixer...`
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
      if (emailNotified && user) {
        setStatusMessage(`Export complete! Notice queued for ${user.email}.`);
      } else {
        setStatusMessage('Export ready! Tap Download to save your video.');
      }
    } catch (err) {
      setExportProgress({ active: false, percent: 0, stage: '' });
      setStatusMessage(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const showLiveStage =
    activePage !== 'home' &&
    activePage !== 'export' &&
    activePage !== 'account' &&
    (clips.length > 0 || activePage === 'frames' || activePage === 'templates');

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
        <div className="brand-row" onClick={() => setActivePage('home')}>
          <img src="/icons/icon-192.png" alt="ClipCraft" className="brand-icon" />
          <div>
            <h1 style={{ fontSize: 17, lineHeight: 1.1 }}>ClipCraft AI</h1>
            <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
              Easiest AI Reel Studio · 1-Click Edit · 4K
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          {statusMessage && (
            <span
              className="badge"
              style={{
                maxWidth: 300,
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
          {installPrompt && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                await installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              }}
              style={{ minHeight: 36, padding: '5px 10px', fontSize: 12 }}
            >
              Install App
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => quickUploadInputRef.current?.click()}
            disabled={isImporting}
            style={{ minHeight: 36, padding: '5px 11px' }}
          >
            <Upload size={14} /> Upload
          </button>
          {clips.length > 0 && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isAutoEditing}
              onClick={() => handleRunMasterAutoEdit()}
              style={{ minHeight: 36, padding: '5px 11px' }}
            >
              <Sparkles size={14} /> {isAutoEditing ? 'Creating...' : 'Generate Reel'}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setActivePage('account')}
            style={{ minHeight: 36, padding: '5px 10px' }}
          >
            {user ? (
              <>
                <User size={14} style={{ color: 'var(--safe)' }} /> {user.name.split(' ')[0]}
              </>
            ) : (
              <>
                <LogIn size={14} /> Sign In
              </>
            )}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setShowKeyModal(true)}
            title="Gemini API Key Settings"
            style={{ minHeight: 36, padding: '5px 9px' }}
          >
            <KeyRound size={14} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setActivePage('export')}
            style={{ minHeight: 36, padding: '5px 13px' }}
          >
            <Download size={14} /> Export {quality.toUpperCase()}
          </button>
        </div>
      </header>

      {/* Main Studio Shell: Left Navigation Rail (Desktop) + Active Clean Page + Right Live Preview */}
      <div className="studio-body">
        <nav className="capcut-dock-bar" aria-label="Studio navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`dock-tool-btn ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className={`studio-main-grid ${showLiveStage ? '' : 'full-page'}`}>
          <main className="studio-page-col" aria-label="Active studio page">
            <Suspense
              fallback={
                <div className="panel-card" style={{ padding: 20, fontSize: 13, color: 'var(--text-muted)' }}>
                  Loading studio page...
                </div>
              }
            >
              {activePage === 'home' && (
                <HomePage
                  clipCount={clips.length}
                  styleMode={styleMode}
                  selectedTemplateId={selectedTemplateId}
                  isImporting={isImporting}
                  isAutoEditing={isAutoEditing}
                  savedProjects={savedProjects}
                  onUploadClick={() => quickUploadInputRef.current?.click()}
                  onSelectStyle={handleSelectStyleMode}
                  onSelectTemplate={handleSelectTemplate}
                  onGenerateReel={() => handleRunMasterAutoEdit()}
                  onNavigate={setActivePage}
                  onLoadProject={handleLoadProject}
                />
              )}

              {activePage === 'auto_reel' && (
                <AutoReelPage
                  clipCount={clips.length}
                  platform={platform}
                  quality={quality}
                  selectedTemplateId={selectedTemplateId}
                  headlineLanguage={headlineLanguage}
                  cropToFill={cropToFill}
                  styleMode={styleMode}
                  topicHint={topicHint}
                  autoPlaceVisuals={autoPlaceVisuals}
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
                  onSelectQuality={setQuality}
                  onSelectTemplate={handleSelectTemplate}
                  onSelectLanguage={setHeadlineLanguage}
                  onToggleCropToFill={() => setCropToFill((c) => !c)}
                  onSelectStyleMode={handleSelectStyleMode}
                  onChangeTopicHint={setTopicHint}
                  onToggleAutoPlaceVisuals={() => setAutoPlaceVisuals((v) => !v)}
                  onUpdateEnhancements={(patch) => setEnhancements((prev) => ({ ...prev, ...patch }))}
                  onRunMasterAutoEdit={() => handleRunMasterAutoEdit()}
                  onSelectReelVersion={handleSelectReelVersion}
                  onPlaceSuggestedVisual={handlePlaceSuggestedVisual}
                  onReplaceSuggestedVisual={handleReplaceSuggestedVisual}
                  onRemoveSuggestedVisual={handleRemoveSuggestedVisual}
                  onRunHighlightDetection={handleRunHighlights}
                  onTrimToHighlight={handleTrimToHighlight}
                  onRunCopyrightCheck={handleRunCopyrightCheck}
                  onMuteFlaggedAudio={handleMuteFlaggedAudio}
                  onEnhanceAllClips={handleEnhanceAllClips}
                />
              )}

              {activePage === 'edit' && (
                <EditPage
                  clips={clips}
                  selectedClipId={selectedClipId}
                  isImporting={isImporting}
                  onUploadFiles={handleUploadFiles}
                  onSelectClip={setSelectedClipId}
                  onMoveClip={handleMoveClip}
                  onSplitClip={(id) => handleSplitClip(id)}
                  onRemoveClip={handleRemoveClip}
                  onUpdateClip={handleUpdateClip}
                  onEnhanceAllClips={handleEnhanceAllClips}
                  headlineLanguage={headlineLanguage}
                  onSelectLanguage={setHeadlineLanguage}
                  totalDurationSec={totalDurationSec}
                  playheadSec={playheadSec}
                  overlays={overlays}
                  videoOverlays={videoOverlays}
                  imageOverlays={imageOverlays}
                  motionGraphics={motionGraphics}
                  stickers={stickers}
                  captions={captions}
                  captionStyle={captionStyle}
                  customFonts={customFonts}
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
                  onAddVideoOverlay={(vOv) => setVideoOverlays((prev) => [...prev, vOv])}
                  onUpdateVideoOverlay={(id, patch) =>
                    setVideoOverlays((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)))
                  }
                  onRemoveVideoOverlay={(id) =>
                    setVideoOverlays((prev) => prev.filter((v) => v.id !== id))
                  }
                  onAddImageOverlay={(img) => setImageOverlays((prev) => [...prev, img])}
                  onUpdateImageOverlay={(id, patch) =>
                    setImageOverlays((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))
                  }
                  onRemoveImageOverlay={(id) =>
                    setImageOverlays((prev) => prev.filter((i) => i.id !== id))
                  }
                  onAddMotionGraphic={(mg) => setMotionGraphics((prev) => [...prev, mg])}
                  onRemoveMotionGraphic={(id) =>
                    setMotionGraphics((prev) => prev.filter((m) => m.id !== id))
                  }
                  onAddSticker={(st) => setStickers((prev) => [...prev, st])}
                  onRemoveSticker={(id) => setStickers((prev) => prev.filter((s) => s.id !== id))}
                  onGenerateAiCaptions={() => handleGenerateCaptions()}
                  onUpdateCaption={(id, patch) =>
                    setCaptions((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
                  }
                  onUpdateCaptionStyle={(patch) => setCaptionStyle((prev) => ({ ...prev, ...patch }))}
                  onImportCustomFont={handleImportFont}
                  onRemoveCustomFont={(id) => setCustomFonts(removeCustomFont(id))}
                  onAddCaption={(cap) => setCaptions((prev) => [...prev, cap])}
                  onRemoveCaption={(id) => setCaptions((prev) => prev.filter((c) => c.id !== id))}
                  onToggleBurnCaptions={() => setBurnCaptions((b) => !b)}
                />
              )}

              {activePage === 'captions' && (
                <CaptionsPage
                  headlineLanguage={headlineLanguage}
                  onSelectLanguage={setHeadlineLanguage}
                  totalDurationSec={totalDurationSec}
                  playheadSec={playheadSec}
                  overlays={overlays}
                  videoOverlays={videoOverlays}
                  imageOverlays={imageOverlays}
                  motionGraphics={motionGraphics}
                  stickers={stickers}
                  captions={captions}
                  captionStyle={captionStyle}
                  customFonts={customFonts}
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
                  onAddVideoOverlay={(vOv) => setVideoOverlays((prev) => [...prev, vOv])}
                  onUpdateVideoOverlay={(id, patch) =>
                    setVideoOverlays((prev) => prev.map((v) => (v.id === id ? { ...v, ...patch } : v)))
                  }
                  onRemoveVideoOverlay={(id) =>
                    setVideoOverlays((prev) => prev.filter((v) => v.id !== id))
                  }
                  onAddImageOverlay={(img) => setImageOverlays((prev) => [...prev, img])}
                  onUpdateImageOverlay={(id, patch) =>
                    setImageOverlays((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))
                  }
                  onRemoveImageOverlay={(id) =>
                    setImageOverlays((prev) => prev.filter((i) => i.id !== id))
                  }
                  onAddMotionGraphic={(mg) => setMotionGraphics((prev) => [...prev, mg])}
                  onRemoveMotionGraphic={(id) =>
                    setMotionGraphics((prev) => prev.filter((m) => m.id !== id))
                  }
                  onAddSticker={(st) => setStickers((prev) => [...prev, st])}
                  onRemoveSticker={(id) => setStickers((prev) => prev.filter((s) => s.id !== id))}
                  onGenerateAiCaptions={() => handleGenerateCaptions()}
                  onUpdateCaption={(id, patch) =>
                    setCaptions((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)))
                  }
                  onUpdateCaptionStyle={(patch) => setCaptionStyle((prev) => ({ ...prev, ...patch }))}
                  onImportCustomFont={handleImportFont}
                  onRemoveCustomFont={(id) => setCustomFonts(removeCustomFont(id))}
                  onAddCaption={(cap) => setCaptions((prev) => [...prev, cap])}
                  onRemoveCaption={(id) => setCaptions((prev) => prev.filter((c) => c.id !== id))}
                  onToggleBurnCaptions={() => setBurnCaptions((b) => !b)}
                />
              )}

              {activePage === 'music' && (
                <AudioStudioPage
                  music={music}
                  sfxEvents={sfxEvents}
                  playheadSec={playheadSec}
                  enhancements={enhancements}
                  onUpdateEnhancements={(patch) => setEnhancements((prev) => ({ ...prev, ...patch }))}
                  onSetMusic={setMusic}
                  onUpdateMusic={(patch) => setMusic((prev) => (prev ? { ...prev, ...patch } : null))}
                  onAddSfx={(sfx) => setSfxEvents((prev) => [...prev, sfx])}
                  onRemoveSfx={(id) => setSfxEvents((prev) => prev.filter((s) => s.id !== id))}
                />
              )}

              {activePage === 'templates' && (
                <TemplatesPage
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
              )}

              {activePage === 'frames' && (
                <FramesPage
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
              )}

              {activePage === 'assistant' && (
                <AiAssistantPage
                  messages={assistantMessages}
                  isProcessing={assistantBusy || isAutoEditing}
                  onSendCommand={handleAssistantCommand}
                />
              )}

              {activePage === 'export' && (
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
              )}

              {activePage === 'account' && (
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
              )}
            </Suspense>
          </main>

          {showLiveStage && (
            <aside className="studio-stage-col" aria-label="Live preview and timeline">
              <VideoPreviewStage
                clips={clips}
                platform={platform}
                quality={quality}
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
                            heightScale: Math.max(
                              0.7,
                              Math.min(1.8, (prev.topBanner.heightScale ?? 1) + dir * 0.1)
                            )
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
                onSplitAtPlayhead={() => handleSplitClip()}
              />

              <MultiTrackTimeline
                clips={clips}
                videoOverlays={videoOverlays}
                imageOverlays={imageOverlays}
                overlays={overlays}
                motionGraphics={motionGraphics}
                captions={captions}
                music={music}
                sfxEvents={sfxEvents}
                playheadSec={playheadSec}
                totalDurationSec={totalDurationSec}
                selectedClipId={selectedClipId}
                onSeek={setPlayheadSec}
                onSelectClip={setSelectedClipId}
                onJumpTab={(t) => {
                  if (t === 'captions') setActivePage('captions');
                  else if (t === 'music') setActivePage('music');
                  else setActivePage('edit');
                }}
              />
            </aside>
          )}
        </div>
      </div>

      {/* Gemini API Key Modal */}
      {showKeyModal && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 17 }}>Online AI (Gemini) Settings</h3>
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
              When deployed to Vercel with <code>GEMINI_API_KEY</code>, ClipCraft uses the server proxy automatically. You can also paste an optional personal Gemini API key for this browser session:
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
                    keyDraft.trim() ? 'Gemini multimodal AI key saved for session.' : 'Using server proxy / on-device AI.'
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
