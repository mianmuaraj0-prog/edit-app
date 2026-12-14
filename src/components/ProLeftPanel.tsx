import React, { useRef } from 'react';
import {
  Bot,
  Captions,
  Check,
  Film,
  Flame,
  Frame,
  LayoutTemplate,
  Music,
  Palette,
  Plus,
  RefreshCw,
  ScanFace,
  ShieldCheck,
  Sliders,
  Smile,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  Zap
} from 'lucide-react';
import {
  AiAutoEditSummary,
  AiEnhancementSettings,
  AssistantChatItem,
  BackgroundConfig,
  CaptionSegment,
  CaptionStyleConfig,
  ColorFilter,
  CopyrightCheckReport,
  CustomFontAsset,
  EditorStyleMode,
  FrameSystemConfig,
  HeadlineBannerConfig,
  HeadlineLanguage,
  HighlightSegment,
  ImageOverlay,
  LeftPanelTab,
  MotionGraphicItem,
  MusicTrack,
  ParticleEffectType,
  ProxyQuality,
  REEL_TEMPLATES,
  ReelTemplateId,
  SavedReelTemplate,
  SfxEvent,
  SideOverlaySlotConfig,
  SpeedRampPreset,
  StickerOverlay,
  STYLE_MODES,
  TargetPlatform,
  TextOverlay,
  TopicVisualSuggestion,
  TransitionType,
  VideoClip,
  VideoOverlayClip,
  ZoomEffectType
} from '../types/editor';
import { formatTime, getEffectiveClipDuration } from '../utils/formatters';
import { AiAssistantPanel } from './AiAssistantPanel';
import { AudioMusicPanel } from './AudioMusicPanel';
import { FrameSystemPanel } from './FrameSystemPanel';
import { StepperControl } from './StepperControl';
import { TextAndCaptionsPanel } from './TextAndCaptionsPanel';

interface ProLeftPanelProps {
  activeTab: LeftPanelTab;
  onSelectTab: (tab: LeftPanelTab) => void;
  clips: VideoClip[];
  selectedClipId: string | null;
  isImporting: boolean;
  isAutoEditing: boolean;
  isGeneratingCaptions: boolean;
  isScanningHighlights: boolean;
  isCheckingCopyright: boolean;
  proxyQuality: ProxyQuality;
  platform: TargetPlatform;
  styleMode: EditorStyleMode;
  selectedTemplateId: ReelTemplateId;
  headlineLanguage: HeadlineLanguage;
  cropToFill: boolean;
  enhancements: AiEnhancementSettings;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  savedTemplates: SavedReelTemplate[];
  customFonts: CustomFontAsset[];
  overlays: TextOverlay[];
  videoOverlays: VideoOverlayClip[];
  imageOverlays: ImageOverlay[];
  motionGraphics: MotionGraphicItem[];
  stickers: StickerOverlay[];
  captions: CaptionSegment[];
  captionStyle: CaptionStyleConfig;
  burnCaptions: boolean;
  music: MusicTrack | null;
  sfxEvents: SfxEvent[];
  playheadSec: number;
  totalDurationSec: number;
  assistantMessages: AssistantChatItem[];
  assistantBusy: boolean;
  aiSummary: AiAutoEditSummary | null;
  highlights: HighlightSegment[];
  copyrightReport: CopyrightCheckReport | null;
  onUploadFiles: (files: FileList | null) => void;
  onSelectClip: (id: string) => void;
  onUpdateClip: (id: string, patch: Partial<VideoClip>) => void;
  onRemoveClip: (id: string) => void;
  onDuplicateClip: (id: string) => void;
  onToggleCropToFill: () => void;
  onAutoReframe: () => void;
  onRunAutoEdit: () => void;
  onAutoBeatSync: () => void;
  onUpdateEnhancements: (patch: Partial<AiEnhancementSettings>) => void;
  onEnhanceAllClips: (mode: 'cinematic' | 'auto_balance' | 'apply_current' | 'reset', refClip?: VideoClip) => void;
  onSelectStyleMode: (s: EditorStyleMode) => void;
  onSelectTemplate: (id: ReelTemplateId) => void;
  onApplySavedTemplate: (tpl: SavedReelTemplate) => void;
  onSaveCustomTemplate: (name: string) => void;
  onDeleteCustomTemplate: (id: string) => void;
  onUpdateFrame: (patch: Partial<FrameSystemConfig>) => void;
  onUpdateTopBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateBottomBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateLeftOverlay: (patch: Partial<SideOverlaySlotConfig>) => void;
  onUpdateRightOverlay: (patch: Partial<SideOverlaySlotConfig>) => void;
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void;
  onSetMusic: (m: MusicTrack | null) => void;
  onUpdateMusic: (patch: Partial<MusicTrack>) => void;
  onAddSfx: (sfx: SfxEvent) => void;
  onRemoveSfx: (id: string) => void;
  onSelectLanguage: (lang: HeadlineLanguage) => void;
  onAddOverlay: (ov: TextOverlay) => void;
  onRemoveOverlay: (id: string) => void;
  onAddVideoOverlay: (v: VideoOverlayClip) => void;
  onUpdateVideoOverlay: (id: string, patch: Partial<VideoOverlayClip>) => void;
  onRemoveVideoOverlay: (id: string) => void;
  onAddImageOverlay: (img: ImageOverlay) => void;
  onUpdateImageOverlay: (id: string, patch: Partial<ImageOverlay>) => void;
  onRemoveImageOverlay: (id: string) => void;
  onAddMotionGraphic: (mg: MotionGraphicItem) => void;
  onRemoveMotionGraphic: (id: string) => void;
  onAddSticker: (st: StickerOverlay) => void;
  onRemoveSticker: (id: string) => void;
  onGenerateAiCaptions: () => void;
  onUpdateCaption: (id: string, patch: Partial<CaptionSegment>) => void;
  onUpdateCaptionStyle: (patch: Partial<CaptionStyleConfig>) => void;
  onImportCustomFont: (file: File) => void;
  onRemoveCustomFont: (id: string) => void;
  onAddCaption: (c: CaptionSegment) => void;
  onRemoveCaption: (id: string) => void;
  onToggleBurnCaptions: () => void;
  onSendAssistantCommand: (cmd: string) => void;
  onPlaceSuggestedVisual: (sv: TopicVisualSuggestion) => void;
  onReplaceSuggestedVisual: (id: string) => void;
  onRemoveSuggestedVisual: (id: string) => void;
  onRunHighlights: () => void;
  onTrimToHighlight: (h: HighlightSegment) => void;
  onRunCopyrightCheck: () => void;
  onMuteFlaggedAudio: () => void;
  onOpenTemplatesPage: () => void;
  onOpenFrameWindow: () => void;
}

const LEFT_TABS: Array<{ id: LeftPanelTab; label: string; icon: React.ReactNode }> = [
  { id: 'media', label: 'Media', icon: <Film size={14} /> },
  { id: 'audio', label: 'Audio', icon: <Music size={14} /> },
  { id: 'captions', label: 'Captions', icon: <Captions size={14} /> },
  { id: 'templates', label: 'Templates', icon: <LayoutTemplate size={14} /> },
  { id: 'effects', label: 'Effects', icon: <Palette size={14} /> },
  { id: 'transitions', label: 'Transitions', icon: <Sliders size={14} /> },
  { id: 'stickers', label: 'Stickers', icon: <Smile size={14} /> },
  { id: 'assistant', label: 'AI Assist', icon: <Bot size={14} /> }
];

const SPEED_RAMPS: Array<{ id: SpeedRampPreset; label: string }> = [
  { id: 'none', label: 'Normal' },
  { id: 'hero_ramp', label: 'Hero Ramp' },
  { id: 'flash_burst', label: 'Flash Burst' },
  { id: 'slow_mo', label: 'Slow Mo' },
  { id: 'fast_cut', label: 'Fast Montage' }
];

const COLOR_FILTERS: Array<{ id: ColorFilter; label: string }> = [
  { id: 'natural', label: 'Natural' },
  { id: 'cinemaWarm', label: 'Cinema Warm' },
  { id: 'cinemaTeal', label: 'Teal & Orange' },
  { id: 'cinemaHdr', label: 'Cinema HDR' },
  { id: 'vibrant', label: 'Vibrant' },
  { id: 'crispCool', label: 'Crisp Cool' },
  { id: 'islamicGold', label: 'Islamic Gold' },
  { id: 'gamingNeon', label: 'Neon' },
  { id: 'bw', label: 'Mono' }
];

const TRANSITIONS: Array<{ id: TransitionType; label: string }> = [
  { id: 'none', label: 'Cut' },
  { id: 'crossfade', label: 'Crossfade' },
  { id: 'fadeBlack', label: 'Fade Black' },
  { id: 'slideLeft', label: 'Slide' },
  { id: 'zoomPop', label: 'Zoom Pop' },
  { id: 'flashCut', label: 'Flash Cut' }
];

const ZOOM_EFFECTS: Array<{ id: ZoomEffectType; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'pushIn', label: 'Push In' },
  { id: 'zoomPunch', label: 'Punch Zoom' },
  { id: 'zoomOut', label: 'Zoom Out' }
];

const PARTICLES: Array<{ id: ParticleEffectType; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'crescentGlow', label: 'Islamic Glow' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'embers', label: 'Embers' },
  { id: 'speedLines', label: 'Speed Lines' }
];

export const ProLeftPanel: React.FC<ProLeftPanelProps> = (props) => {
  const {
    activeTab,
    onSelectTab,
    clips,
    selectedClipId,
    isImporting,
    isAutoEditing,
    proxyQuality,
    enhancements,
    styleMode,
    selectedTemplateId,
    cropToFill,
    aiSummary,
    highlights,
    copyrightReport
  } = props;

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const selectedClip = clips.find((c) => c.id === selectedClipId) || clips[0] || null;

  return (
    <div className="pro-left-shell">
      <input
        ref={uploadInputRef}
        type="file"
        accept="video/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          props.onUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* 8-Tool Navigation Grid (4x2, zero horizontal scrollbars) */}
      <div className="pro-left-tab-grid" role="tablist" aria-label="Editor tools">
        {LEFT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            className={`pro-left-tab-btn ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => onSelectTab(t.id)}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Active Tool Workspace Body */}
      <div className="pro-left-body">
        {activeTab === 'media' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>Project Media ({clips.length})</span>
                <span className="badge safe">{proxyQuality.toUpperCase()} Proxy</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={isImporting}
                  onClick={() => uploadInputRef.current?.click()}
                  style={{ minHeight: 38, fontSize: 12 }}
                >
                  <Upload size={14} /> {isImporting ? 'Importing...' : 'Import Clips'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={clips.length === 0 || isAutoEditing}
                  onClick={props.onRunAutoEdit}
                  style={{ minHeight: 38, fontSize: 12 }}
                >
                  <Wand2 size={14} /> {isAutoEditing ? 'Building...' : '1-Click Reel'}
                </button>
              </div>
            </div>

            {clips.length === 0 ? (
              <div className="panel-card" style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Import one or multiple video clips to begin. Low-resolution proxy caching keeps preview playback buttery smooth while final export renders up to 4K.
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {clips.map((c, idx) => {
                    const active = selectedClip?.id === c.id;
                    const effDur = getEffectiveClipDuration(c.trimStart, c.trimEnd, c.speed);
                    return (
                      <div
                        key={c.id}
                        onClick={() => props.onSelectClip(c.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 9,
                          padding: 7,
                          borderRadius: 11,
                          background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                          border: active ? '1.5px solid var(--coral)' : '1px solid var(--border)',
                          cursor: 'pointer'
                        }}
                      >
                        <img
                          src={c.thumbnailUrl}
                          alt={c.name}
                          style={{ width: 50, height: 34, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            #{idx + 1} {c.name}
                          </div>
                          <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                            {formatTime(effDur, true)} · {c.speed}x {c.speedRamp && c.speedRamp !== 'none' ? `· ${c.speedRamp}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="tool-btn danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            props.onRemoveClip(c.id);
                          }}
                          title="Delete clip"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {selectedClip && (
                  <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 13 }}>Clip Speed &amp; Trim</span>
                      <div className="wrap-row" style={{ gap: 4 }}>
                        <button
                          type="button"
                          className={`chip ${cropToFill ? 'active' : ''}`}
                          onClick={props.onToggleCropToFill}
                          style={{ minHeight: 26, fontSize: 11 }}
                        >
                          {cropToFill ? 'Crop Fill' : 'Fit Frame'}
                        </button>
                        <button
                          type="button"
                          className="chip indigo active"
                          onClick={props.onAutoReframe}
                          style={{ minHeight: 26, fontSize: 11 }}
                        >
                          <ScanFace size={11} /> Reframe
                        </button>
                      </div>
                    </div>

                    <StepperControl
                      label="Trim Start"
                      value={selectedClip.trimStart}
                      min={0}
                      max={Math.max(0, selectedClip.trimEnd - 0.4)}
                      step={0.25}
                      formatValue={(v) => formatTime(v, true)}
                      onChange={(v) => props.onUpdateClip(selectedClip.id, { trimStart: v })}
                    />
                    <StepperControl
                      label="Trim End"
                      value={selectedClip.trimEnd}
                      min={Math.min(selectedClip.durationSec, selectedClip.trimStart + 0.4)}
                      max={selectedClip.durationSec}
                      step={0.25}
                      formatValue={(v) => formatTime(v, true)}
                      onChange={(v) => props.onUpdateClip(selectedClip.id, { trimEnd: v })}
                    />
                    <StepperControl
                      label="Playback Speed"
                      value={selectedClip.speed}
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      formatValue={(v) => `${v.toFixed(1)}x`}
                      presets={[
                        { label: '0.7x', value: 0.7 },
                        { label: '1x', value: 1 },
                        { label: '1.3x', value: 1.3 },
                        { label: '1.6x', value: 1.6 }
                      ]}
                      onChange={(v) => props.onUpdateClip(selectedClip.id, { speed: v })}
                    />

                    <div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                        CapCut Speed Ramp
                      </div>
                      <div className="wrap-row" style={{ gap: 5 }}>
                        {SPEED_RAMPS.map((sr) => (
                          <button
                            key={sr.id}
                            type="button"
                            className={`chip indigo ${(selectedClip.speedRamp || 'none') === sr.id ? 'active' : ''}`}
                            onClick={() => props.onUpdateClip(selectedClip.id, { speedRamp: sr.id })}
                            style={{ minHeight: 28, fontSize: 11 }}
                          >
                            {sr.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button
                        type="button"
                        className={`chip ${selectedClip.muted ? 'active' : ''}`}
                        onClick={() => props.onUpdateClip(selectedClip.id, { muted: !selectedClip.muted })}
                      >
                        {selectedClip.muted ? <VolumeX size={12} /> : <Volume2 size={12} />}
                        {selectedClip.muted ? 'Muted' : 'Audio On'}
                      </button>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => props.onDuplicateClip(selectedClip.id)}
                      >
                        <Plus size={12} /> Duplicate
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'audio' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>CapCut Auto Beat Sync</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Snap cuts &amp; transitions to music rhythm
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={clips.length === 0}
                onClick={props.onAutoBeatSync}
                style={{ minHeight: 34, padding: '5px 10px', fontSize: 12 }}
              >
                <Zap size={13} /> Beat Sync
              </button>
            </div>
            <AudioMusicPanel
              music={props.music}
              sfxEvents={props.sfxEvents}
              playheadSec={props.playheadSec}
              enhancements={enhancements}
              onUpdateEnhancements={props.onUpdateEnhancements}
              onSetMusic={props.onSetMusic}
              onUpdateMusic={props.onUpdateMusic}
              onAddSfx={props.onAddSfx}
              onRemoveSfx={props.onRemoveSfx}
            />
          </div>
        )}

        {activeTab === 'captions' && (
          <TextAndCaptionsPanel
            section="captions"
            headlineLanguage={props.headlineLanguage}
            onSelectLanguage={props.onSelectLanguage}
            totalDurationSec={props.totalDurationSec}
            playheadSec={props.playheadSec}
            overlays={props.overlays}
            videoOverlays={props.videoOverlays}
            imageOverlays={props.imageOverlays}
            motionGraphics={props.motionGraphics}
            stickers={props.stickers}
            captions={props.captions}
            captionStyle={props.captionStyle}
            customFonts={props.customFonts}
            burnCaptions={props.burnCaptions}
            isGeneratingCaptions={props.isGeneratingCaptions}
            onAddOverlay={props.onAddOverlay}
            onRemoveOverlay={props.onRemoveOverlay}
            onAddVideoOverlay={props.onAddVideoOverlay}
            onUpdateVideoOverlay={props.onUpdateVideoOverlay}
            onRemoveVideoOverlay={props.onRemoveVideoOverlay}
            onAddImageOverlay={props.onAddImageOverlay}
            onUpdateImageOverlay={props.onUpdateImageOverlay}
            onRemoveImageOverlay={props.onRemoveImageOverlay}
            onAddMotionGraphic={props.onAddMotionGraphic}
            onRemoveMotionGraphic={props.onRemoveMotionGraphic}
            onAddSticker={props.onAddSticker}
            onRemoveSticker={props.onRemoveSticker}
            onGenerateAiCaptions={props.onGenerateAiCaptions}
            onUpdateCaption={props.onUpdateCaption}
            onUpdateCaptionStyle={props.onUpdateCaptionStyle}
            onImportCustomFont={props.onImportCustomFont}
            onRemoveCustomFont={props.onRemoveCustomFont}
            onAddCaption={props.onAddCaption}
            onRemoveCaption={props.onRemoveCaption}
            onToggleBurnCaptions={props.onToggleBurnCaptions}
          />
        )}

        {activeTab === 'templates' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>Smart Multi-Clip &amp; Frame Tools</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={props.onOpenTemplatesPage}
                  style={{ minHeight: 38, fontSize: 12 }}
                >
                  <LayoutTemplate size={14} /> 1–50 Clip Templates
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={props.onOpenFrameWindow}
                  style={{ minHeight: 38, fontSize: 12 }}
                >
                  <Frame size={14} /> Floating Frame Studio
                </button>
              </div>
            </div>

            <FrameSystemPanel
              section="all"
              selectedTemplateId={selectedTemplateId}
              savedTemplates={props.savedTemplates}
              customFonts={props.customFonts}
              frame={props.frame}
              background={props.background}
              onSelectTemplate={props.onSelectTemplate}
              onApplySavedTemplate={props.onApplySavedTemplate}
              onSaveCustomTemplate={props.onSaveCustomTemplate}
              onDeleteCustomTemplate={props.onDeleteCustomTemplate}
              onUpdateFrame={props.onUpdateFrame}
              onUpdateTopBanner={props.onUpdateTopBanner}
              onUpdateBottomBanner={props.onUpdateBottomBanner}
              onUpdateLeftOverlay={props.onUpdateLeftOverlay}
              onUpdateRightOverlay={props.onUpdateRightOverlay}
              onUpdateBackground={props.onUpdateBackground}
            />
          </div>
        )}

        {activeTab === 'effects' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Sun size={15} style={{ color: 'var(--amber)' }} />
                <span style={{ fontWeight: 700, fontSize: 13 }}>Cinematic Color Grading</span>
              </div>
              <div className="wrap-row" style={{ gap: 5 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={clips.length === 0}
                  onClick={() => props.onEnhanceAllClips('cinematic')}
                  style={{ minHeight: 34, fontSize: 12 }}
                >
                  <Sparkles size={13} /> Cinematic Look (All)
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={clips.length === 0}
                  onClick={() => props.onEnhanceAllClips('auto_balance')}
                  style={{ minHeight: 34, fontSize: 12 }}
                >
                  Auto-Balance
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={clips.length === 0}
                  onClick={() => props.onEnhanceAllClips('reset')}
                  style={{ minHeight: 34, fontSize: 12 }}
                >
                  Reset
                </button>
              </div>

              {selectedClip && (
                <>
                  <div className="wrap-row" style={{ gap: 5 }}>
                    {COLOR_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`chip ${selectedClip.filter === f.id ? 'active' : ''}`}
                        onClick={() => props.onUpdateClip(selectedClip.id, { filter: f.id })}
                        style={{ minHeight: 28, fontSize: 11 }}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <StepperControl
                    label="Brightness"
                    value={selectedClip.brightnessBoost}
                    min={0.75}
                    max={1.45}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => props.onUpdateClip(selectedClip.id, { brightnessBoost: v })}
                  />
                  <StepperControl
                    label="Contrast"
                    value={selectedClip.contrastBoost}
                    min={0.8}
                    max={1.5}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => props.onUpdateClip(selectedClip.id, { contrastBoost: v })}
                  />
                  <StepperControl
                    label="Color Saturation"
                    value={selectedClip.saturationBoost}
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    formatValue={(v) => `${Math.round(v * 100)}%`}
                    onChange={(v) => props.onUpdateClip(selectedClip.id, { saturationBoost: v })}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => props.onEnhanceAllClips('apply_current', selectedClip)}
                    style={{ minHeight: 34, fontSize: 12 }}
                  >
                    Apply This Grade to All Clips
                  </button>
                </>
              )}
            </div>

            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>CapCut Motion &amp; Visual FX</span>
              <div className="wrap-row" style={{ gap: 5 }}>
                <button
                  type="button"
                  className={`chip indigo ${enhancements.motionBlur ? 'active' : ''}`}
                  onClick={() => props.onUpdateEnhancements({ motionBlur: !enhancements.motionBlur })}
                >
                  Motion Blur: {enhancements.motionBlur ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  className={`chip ${enhancements.shakeEffect ? 'active' : ''}`}
                  onClick={() => props.onUpdateEnhancements({ shakeEffect: !enhancements.shakeEffect })}
                >
                  Shake FX: {enhancements.shakeEffect ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  className={`chip ${enhancements.flashEffect ? 'active' : ''}`}
                  onClick={() => props.onUpdateEnhancements({ flashEffect: !enhancements.flashEffect })}
                >
                  Flash Cut: {enhancements.flashEffect ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  className={`chip indigo ${enhancements.viralProgressBar ? 'active' : ''}`}
                  onClick={() => props.onUpdateEnhancements({ viralProgressBar: !enhancements.viralProgressBar })}
                >
                  Progress Bar: {enhancements.viralProgressBar ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  className={`chip indigo ${enhancements.autoFaceFocus ? 'active' : ''}`}
                  onClick={() => props.onUpdateEnhancements({ autoFaceFocus: !enhancements.autoFaceFocus })}
                >
                  Speaker Focus: {enhancements.autoFaceFocus ? 'ON' : 'OFF'}
                </button>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Auto Zoom</div>
                <div className="wrap-row" style={{ gap: 5 }}>
                  {ZOOM_EFFECTS.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      className={`chip ${enhancements.zoomEffect === z.id ? 'active' : ''}`}
                      onClick={() => props.onUpdateEnhancements({ zoomEffect: z.id })}
                      style={{ minHeight: 28, fontSize: 11 }}
                    >
                      {z.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Particle Overlay</div>
                <div className="wrap-row" style={{ gap: 5 }}>
                  {PARTICLES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`chip indigo ${enhancements.particles === p.id ? 'active' : ''}`}
                      onClick={() => props.onUpdateEnhancements({ particles: p.id })}
                      style={{ minHeight: 28, fontSize: 11 }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'transitions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Clip In-Transition</span>
              {!selectedClip ? (
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                  Upload or select a clip on the timeline to customize its transition.
                </p>
              ) : (
                <>
                  <div style={{ fontSize: 11, color: 'var(--cyan)' }}>
                    Editing: {selectedClip.name}
                  </div>
                  <div className="wrap-row" style={{ gap: 5 }}>
                    {TRANSITIONS.map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        className={`chip ${selectedClip.transitionIn === tr.id ? 'active' : ''}`}
                        onClick={() => props.onUpdateClip(selectedClip.id, { transitionIn: tr.id })}
                      >
                        {tr.label}
                      </button>
                    ))}
                  </div>
                  <StepperControl
                    label="Transition Duration"
                    value={selectedClip.transitionDuration}
                    min={0.15}
                    max={1.0}
                    step={0.05}
                    formatValue={(v) => `${v.toFixed(2)}s`}
                    onChange={(v) => props.onUpdateClip(selectedClip.id, { transitionDuration: v })}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      clips.forEach((c, idx) => {
                        props.onUpdateClip(c.id, {
                          transitionIn: idx === 0 ? 'fadeBlack' : selectedClip.transitionIn,
                          transitionDuration: selectedClip.transitionDuration
                        });
                      });
                    }}
                    style={{ minHeight: 36, fontSize: 12 }}
                  >
                    Apply {selectedClip.transitionIn} to All Clips
                  </button>
                </>
              )}
            </div>

            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Quick Reel Mood Style</span>
              <div className="wrap-row" style={{ gap: 5 }}>
                {STYLE_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className={`chip indigo ${styleMode === m.id ? 'active' : ''}`}
                    onClick={() => props.onSelectStyleMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stickers' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>Top/Bottom Frame Jackets</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  Custom banners, PNG frames &amp; logos
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={props.onOpenFrameWindow}
                style={{ minHeight: 34, padding: '5px 10px', fontSize: 12 }}
              >
                <Frame size={13} /> Frame Designer
              </button>
            </div>
            <TextAndCaptionsPanel
              section="overlays"
              headlineLanguage={props.headlineLanguage}
              onSelectLanguage={props.onSelectLanguage}
              totalDurationSec={props.totalDurationSec}
              playheadSec={props.playheadSec}
              overlays={props.overlays}
              videoOverlays={props.videoOverlays}
              imageOverlays={props.imageOverlays}
              motionGraphics={props.motionGraphics}
              stickers={props.stickers}
              captions={props.captions}
              captionStyle={props.captionStyle}
              customFonts={props.customFonts}
              burnCaptions={props.burnCaptions}
              isGeneratingCaptions={props.isGeneratingCaptions}
              onAddOverlay={props.onAddOverlay}
              onRemoveOverlay={props.onRemoveOverlay}
              onAddVideoOverlay={props.onAddVideoOverlay}
              onUpdateVideoOverlay={props.onUpdateVideoOverlay}
              onRemoveVideoOverlay={props.onRemoveVideoOverlay}
              onAddImageOverlay={props.onAddImageOverlay}
              onUpdateImageOverlay={props.onUpdateImageOverlay}
              onRemoveImageOverlay={props.onRemoveImageOverlay}
              onAddMotionGraphic={props.onAddMotionGraphic}
              onRemoveMotionGraphic={props.onRemoveMotionGraphic}
              onAddSticker={props.onAddSticker}
              onRemoveSticker={props.onRemoveSticker}
              onGenerateAiCaptions={props.onGenerateAiCaptions}
              onUpdateCaption={props.onUpdateCaption}
              onUpdateCaptionStyle={props.onUpdateCaptionStyle}
              onImportCustomFont={props.onImportCustomFont}
              onRemoveCustomFont={props.onRemoveCustomFont}
              onAddCaption={props.onAddCaption}
              onRemoveCaption={props.onRemoveCaption}
              onToggleBurnCaptions={props.onToggleBurnCaptions}
            />
          </div>
        )}

        {activeTab === 'assistant' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <AiAssistantPanel
              messages={props.assistantMessages}
              isProcessing={props.assistantBusy || isAutoEditing}
              onSendCommand={props.onSendAssistantCommand}
            />

            {/* Quick AI Tools: Highlights & Copyright */}
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={clips.length === 0 || props.isScanningHighlights}
                  onClick={props.onRunHighlights}
                  style={{ minHeight: 36, fontSize: 11.5 }}
                >
                  <Flame size={13} style={{ color: 'var(--coral)' }} />
                  {props.isScanningHighlights ? 'Scanning...' : 'Scan Highlights'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={clips.length === 0 || props.isCheckingCopyright}
                  onClick={props.onRunCopyrightCheck}
                  style={{ minHeight: 36, fontSize: 11.5 }}
                >
                  <ShieldCheck size={13} style={{ color: 'var(--safe)' }} />
                  {props.isCheckingCopyright ? 'Checking...' : 'Copyright Shield'}
                </button>
              </div>

              {highlights.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>
                    Detected Highlight Peaks
                  </div>
                  {highlights.slice(0, 3).map((h) => (
                    <div
                      key={h.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 8px',
                        borderRadius: 8,
                        background: 'var(--surface-2)',
                        fontSize: 11
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {h.label} ({h.score}%) · {formatTime(h.startSec)}
                      </span>
                      <button
                        type="button"
                        className="chip active"
                        onClick={() => props.onTrimToHighlight(h)}
                        style={{ minHeight: 24, fontSize: 10 }}
                      >
                        Trim
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {copyrightReport && (
                <div style={{ padding: 8, borderRadius: 9, background: 'var(--surface-2)', fontSize: 11, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className={`badge ${copyrightReport.overallLevel}`}>
                      {copyrightReport.overallLevel.toUpperCase()} ({copyrightReport.score}/100)
                    </span>
                    {copyrightReport.findings.some((f) => f.shouldMuteAudio) && (
                      <button
                        type="button"
                        className="chip"
                        onClick={props.onMuteFlaggedAudio}
                        style={{ minHeight: 24, fontSize: 10 }}
                      >
                        <VolumeX size={10} /> Mute Flagged
                      </button>
                    )}
                  </div>
                  <div style={{ color: 'var(--text-muted)' }}>{copyrightReport.summary}</div>
                </div>
              )}
            </div>

            {aiSummary && aiSummary.suggestedVisuals.length > 0 && (
              <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>
                  Topic Visual Suggestions ({aiSummary.detectedTopic})
                </div>
                {aiSummary.suggestedVisuals.map((sv) => (
                  <div
                    key={sv.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: 6,
                      borderRadius: 9,
                      background: 'var(--surface-2)'
                    }}
                  >
                    <img src={sv.url} alt={sv.title} style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover' }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {sv.title}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{sv.sourceLabel}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className={`chip ${sv.status === 'approved' ? 'active' : ''}`}
                        onClick={() => props.onPlaceSuggestedVisual(sv)}
                        style={{ minHeight: 26, padding: '2px 7px' }}
                        title="Approve"
                      >
                        <Check size={11} />
                      </button>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => props.onReplaceSuggestedVisual(sv.id)}
                        style={{ minHeight: 26, padding: '2px 7px' }}
                        title="Swap"
                      >
                        <RefreshCw size={11} />
                      </button>
                      <button
                        type="button"
                        className="chip"
                        onClick={() => props.onRemoveSuggestedVisual(sv.id)}
                        style={{ minHeight: 26, padding: '2px 7px' }}
                        title="Remove"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
