import React from 'react';
import {
  Captions,
  Music,
  Palette,
  RotateCcw,
  ScanFace,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wand2,
  Zap
} from 'lucide-react';
import {
  AiEnhancementSettings,
  BackgroundConfig,
  CaptionAnimationStyle,
  CaptionPresetStyle,
  CaptionStyleConfig,
  ColorFilter,
  CustomFontAsset,
  FONT_FAMILIES,
  FontFamilyKey,
  FrameSystemConfig,
  HeadlineBannerConfig,
  HeadlineLanguage,
  ImageOverlay,
  MusicTrack,
  ParticleEffectType,
  RightInspectorTab,
  SideOverlaySlotConfig,
  SpeedRampPreset,
  StickerOverlay,
  TextOverlay,
  VideoClip,
  VideoOverlayClip,
  ZoomEffectType
} from '../types/editor';
import { formatTime } from '../utils/formatters';
import { StepperControl } from './StepperControl';
import { StageSelectedItem } from './VideoPreviewStage';

interface RightInspectorPanelProps {
  activeTab: RightInspectorTab;
  onSelectTab: (tab: RightInspectorTab) => void;
  selectedStageItem: StageSelectedItem | null;
  onClearStageSelection: () => void;
  clips: VideoClip[];
  selectedClip: VideoClip | null;
  cropToFill: boolean;
  enhancements: AiEnhancementSettings;
  frame: FrameSystemConfig;
  background: BackgroundConfig;
  overlays: TextOverlay[];
  imageOverlays: ImageOverlay[];
  videoOverlays: VideoOverlayClip[];
  stickers: StickerOverlay[];
  music: MusicTrack | null;
  headlineLanguage: HeadlineLanguage;
  captionStyle: CaptionStyleConfig;
  customFonts: CustomFontAsset[];
  burnCaptions: boolean;
  isGeneratingCaptions: boolean;
  onToggleCropToFill: () => void;
  onAutoReframe: () => void;
  onUpdateClip: (id: string, patch: Partial<VideoClip>) => void;
  onUpdateEnhancements: (patch: Partial<AiEnhancementSettings>) => void;
  onEnhanceAllClips: (mode: 'cinematic' | 'auto_balance' | 'apply_current' | 'reset', refClip?: VideoClip) => void;
  onUpdateFrame: (patch: Partial<FrameSystemConfig>) => void;
  onUpdateTopBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateBottomBanner: (patch: Partial<HeadlineBannerConfig>) => void;
  onUpdateLeftOverlay: (patch: Partial<SideOverlaySlotConfig>) => void;
  onUpdateRightOverlay: (patch: Partial<SideOverlaySlotConfig>) => void;
  onUpdateBackground: (patch: Partial<BackgroundConfig>) => void;
  onUpdateTextOverlay: (id: string, patch: Partial<TextOverlay>) => void;
  onRemoveTextOverlay: (id: string) => void;
  onUpdateImageOverlay: (id: string, patch: Partial<ImageOverlay>) => void;
  onRemoveImageOverlay: (id: string) => void;
  onUpdateVideoOverlay: (id: string, patch: Partial<VideoOverlayClip>) => void;
  onRemoveVideoOverlay: (id: string) => void;
  onUpdateSticker: (id: string, patch: Partial<StickerOverlay>) => void;
  onRemoveSticker: (id: string) => void;
  onUpdateMusic: (patch: Partial<MusicTrack>) => void;
  onSetMusic: (m: MusicTrack | null) => void;
  onAutoBeatSync: () => void;
  onSelectLanguage: (lang: HeadlineLanguage) => void;
  onUpdateCaptionStyle: (patch: Partial<CaptionStyleConfig>) => void;
  onToggleBurnCaptions: () => void;
  onGenerateAiCaptions: () => void;
  onOpenMusicStudio: () => void;
}

const TABS: Array<{ id: RightInspectorTab; label: string; icon: React.ReactNode }> = [
  { id: 'properties', label: 'Properties', icon: <Sliders size={13} /> },
  { id: 'effects', label: 'Effects', icon: <Palette size={13} /> },
  { id: 'audio', label: 'Audio', icon: <Volume2 size={13} /> },
  { id: 'captions', label: 'Captions', icon: <Captions size={13} /> }
];

const SPEED_RAMPS: Array<{ id: SpeedRampPreset; label: string }> = [
  { id: 'none', label: 'Normal' },
  { id: 'hero_ramp', label: 'Hero' },
  { id: 'flash_burst', label: 'Burst' },
  { id: 'slow_mo', label: 'Slow Mo' },
  { id: 'fast_cut', label: 'Fast' }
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

const ZOOM_EFFECTS: Array<{ id: ZoomEffectType; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'pushIn', label: 'Push In' },
  { id: 'zoomPunch', label: 'Punch' },
  { id: 'zoomOut', label: 'Zoom Out' }
];

const PARTICLES: Array<{ id: ParticleEffectType; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'crescentGlow', label: 'Islamic' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'embers', label: 'Embers' },
  { id: 'speedLines', label: 'Speed' }
];

const CAPTION_PRESETS: Array<{ id: CaptionPresetStyle; label: string }> = [
  { id: 'capcut_box', label: 'CapCut' },
  { id: 'tiktok_pop', label: 'TikTok' },
  { id: 'news_ticker', label: 'News' },
  { id: 'islamic_gold', label: 'Islamic' },
  { id: 'podcast_glow', label: 'Podcast' }
];

const CAPTION_ANIMS: Array<{ id: CaptionAnimationStyle; label: string }> = [
  { id: 'pop', label: 'Pop' },
  { id: 'slideUp', label: 'Slide Up' },
  { id: 'karaoke', label: 'Karaoke' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'none', label: 'Static' }
];

const CAPTION_LANGS: Array<{ id: HeadlineLanguage; label: string }> = [
  { id: 'urdu', label: 'Urdu' },
  { id: 'english', label: 'English' },
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'arabic', label: 'Arabic' },
  { id: 'hindi', label: 'Hindi' },
  { id: 'bilingual', label: 'Bilingual' }
];

const SWATCHES = ['#ffffff', '#facc15', '#fde68a', '#18d69b', '#2ad4e8', '#ff5e3a', '#ef4444', '#7b88ff'];

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  activeTab,
  onSelectTab,
  selectedStageItem,
  onClearStageSelection,
  clips,
  selectedClip,
  cropToFill,
  enhancements,
  frame,
  background,
  overlays,
  imageOverlays,
  videoOverlays,
  stickers,
  music,
  headlineLanguage,
  captionStyle,
  customFonts,
  burnCaptions,
  isGeneratingCaptions,
  onToggleCropToFill,
  onAutoReframe,
  onUpdateClip,
  onUpdateEnhancements,
  onEnhanceAllClips,
  onUpdateFrame,
  onUpdateTopBanner,
  onUpdateBottomBanner,
  onUpdateLeftOverlay,
  onUpdateRightOverlay,
  onUpdateBackground,
  onUpdateTextOverlay,
  onRemoveTextOverlay,
  onUpdateImageOverlay,
  onRemoveImageOverlay,
  onUpdateVideoOverlay,
  onRemoveVideoOverlay,
  onUpdateSticker,
  onRemoveSticker,
  onUpdateMusic,
  onSetMusic,
  onAutoBeatSync,
  onSelectLanguage,
  onUpdateCaptionStyle,
  onToggleBurnCaptions,
  onGenerateAiCaptions,
  onOpenMusicStudio
}) => {
  const renderPropertiesTab = () => {
    // 1. Selected Banner (Top or Bottom)
    if (selectedStageItem?.kind === 'topBanner' || selectedStageItem?.kind === 'bottomBanner') {
      const isTop = selectedStageItem.kind === 'topBanner';
      const banner = isTop ? frame.topBanner : frame.bottomBanner;
      const update = isTop ? onUpdateTopBanner : onUpdateBottomBanner;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>{isTop ? 'Top Jacket Banner' : 'Bottom Jacket Banner'}</span>
            <button type="button" className="chip" onClick={onClearStageSelection} style={{ minHeight: 24, fontSize: 10 }}>
              Reset Focus
            </button>
          </div>
          <input
            type="text"
            className="input-field"
            value={banner.tag}
            placeholder="Badge Tag"
            dir="auto"
            onChange={(e) => update({ tag: e.target.value })}
          />
          <input
            type="text"
            className="input-field"
            value={banner.text}
            placeholder="Urdu, Arabic, or English headline..."
            dir="auto"
            onChange={(e) => update({ text: e.target.value })}
          />
          <div className="wrap-row" style={{ gap: 4 }}>
            <button
              type="button"
              className={`chip ${banner.enabled ? 'active' : ''}`}
              onClick={() => update({ enabled: !banner.enabled })}
            >
              {banner.enabled ? 'Visible' : 'Hidden'}
            </button>
            <button
              type="button"
              className={`chip indigo ${banner.fullWidthStretch ? 'active' : ''}`}
              onClick={() => update({ fullWidthStretch: !banner.fullWidthStretch })}
            >
              {banner.fullWidthStretch ? 'Full Width' : 'Stretch'}
            </button>
            <button
              type="button"
              className={`chip ${banner.tickerScroll ? 'active' : ''}`}
              onClick={() => update({ tickerScroll: !banner.tickerScroll })}
            >
              Ticker: {banner.tickerScroll ? 'ON' : 'OFF'}
            </button>
          </div>
          <StepperControl
            label="Font Size"
            value={banner.fontSize}
            min={18}
            max={52}
            step={2}
            formatValue={(v) => `${v}px`}
            onChange={(v) => update({ fontSize: v })}
          />
          <StepperControl
            label="Banner Height"
            value={banner.heightScale ?? 1}
            min={0.7}
            max={1.8}
            step={0.1}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => update({ heightScale: v })}
          />
          <StepperControl
            label="Rotate Banner"
            value={banner.rotation ?? 0}
            min={-45}
            max={45}
            step={3}
            formatValue={(v) => `${v}°`}
            presets={[{ label: '0°', value: 0 }, { label: '-6°', value: -6 }, { label: '+6°', value: 6 }]}
            onChange={(v) => update({ rotation: v })}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
            <label style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 3 }}>
              BG
              <input
                type="color"
                value={banner.bgColor.startsWith('#') ? banner.bgColor : '#0c3b2e'}
                onChange={(e) => update({ bgColor: e.target.value })}
                style={{ width: '100%', height: 28, borderRadius: 6, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 3 }}>
              Text
              <input
                type="color"
                value={banner.textColor.startsWith('#') ? banner.textColor : '#ffffff'}
                onChange={(e) => update({ textColor: e.target.value })}
                style={{ width: '100%', height: 28, borderRadius: 6, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
            <label style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: 3 }}>
              Accent
              <input
                type="color"
                value={banner.accentColor.startsWith('#') ? banner.accentColor : '#facc15'}
                onChange={(e) => update({ accentColor: e.target.value })}
                style={{ width: '100%', height: 28, borderRadius: 6, border: '1px solid var(--border)', background: 'none' }}
              />
            </label>
          </div>
        </div>
      );
    }

    // 2. Selected Side Panel (Left / Right)
    if (selectedStageItem?.kind === 'leftOverlay' || selectedStageItem?.kind === 'rightOverlay') {
      const isLeft = selectedStageItem.kind === 'leftOverlay';
      const slot = isLeft ? frame.leftOverlay : frame.rightOverlay;
      const update = isLeft ? onUpdateLeftOverlay : onUpdateRightOverlay;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>{isLeft ? 'Left Side Panel' : 'Right Side Panel'}</span>
            <button type="button" className="chip" onClick={onClearStageSelection} style={{ minHeight: 24, fontSize: 10 }}>
              Done
            </button>
          </div>
          <input
            type="text"
            className="input-field"
            value={slot.text}
            dir="auto"
            onChange={(e) => update({ text: e.target.value })}
          />
          <StepperControl
            label="Scale"
            value={slot.scale ?? 1}
            min={0.6}
            max={2}
            step={0.1}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => update({ scale: v })}
          />
          <StepperControl
            label="Rotate"
            value={slot.rotation ?? 0}
            min={-180}
            max={180}
            step={5}
            formatValue={(v) => `${v}°`}
            presets={[{ label: '0°', value: 0 }, { label: '-15°', value: -15 }, { label: '+15°', value: 15 }]}
            onChange={(v) => update({ rotation: v })}
          />
          <StepperControl
            label="Vertical Pos"
            value={slot.y}
            min={0.12}
            max={0.88}
            step={0.04}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => update({ y: v })}
          />
        </div>
      );
    }

    // 3. Logo Area
    if (selectedStageItem?.kind === 'logo') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Brand Logo Transform</span>
            <button type="button" className="chip" onClick={onClearStageSelection} style={{ minHeight: 24, fontSize: 10 }}>
              Done
            </button>
          </div>
          <input
            type="text"
            className="input-field"
            value={frame.logoArea.text}
            placeholder="Logo badge text"
            onChange={(e) => onUpdateFrame({ logoArea: { ...frame.logoArea, text: e.target.value } })}
          />
          <StepperControl
            label="Logo Size"
            value={frame.logoArea.size}
            min={28}
            max={130}
            step={6}
            formatValue={(v) => `${v}px`}
            onChange={(v) => onUpdateFrame({ logoArea: { ...frame.logoArea, size: v } })}
          />
          <StepperControl
            label="Rotate Logo"
            value={frame.logoArea.rotation ?? 0}
            min={-180}
            max={180}
            step={5}
            formatValue={(v) => `${v}°`}
            presets={[{ label: '0°', value: 0 }, { label: '-15°', value: -15 }, { label: '+15°', value: 15 }]}
            onChange={(v) => onUpdateFrame({ logoArea: { ...frame.logoArea, rotation: v } })}
          />
          <StepperControl
            label="Opacity"
            value={frame.logoArea.opacity}
            min={0.15}
            max={1}
            step={0.05}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => onUpdateFrame({ logoArea: { ...frame.logoArea, opacity: v } })}
          />
        </div>
      );
    }

    // 4. Watermark
    if (selectedStageItem?.kind === 'watermark') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13 }}>Watermark Transform</span>
            <button type="button" className="chip" onClick={onClearStageSelection} style={{ minHeight: 24, fontSize: 10 }}>
              Done
            </button>
          </div>
          <input
            type="text"
            className="input-field"
            value={frame.watermark.text}
            placeholder="@ChannelHandle"
            onChange={(e) => onUpdateFrame({ watermark: { ...frame.watermark, text: e.target.value } })}
          />
          <StepperControl
            label="Size"
            value={frame.watermark.fontSize}
            min={12}
            max={44}
            step={2}
            formatValue={(v) => `${v}px`}
            onChange={(v) => onUpdateFrame({ watermark: { ...frame.watermark, fontSize: v } })}
          />
          <StepperControl
            label="Rotate"
            value={frame.watermark.rotation ?? 0}
            min={-180}
            max={180}
            step={5}
            formatValue={(v) => `${v}°`}
            presets={[{ label: '0°', value: 0 }, { label: '-30°', value: -30 }, { label: '+30°', value: 30 }]}
            onChange={(v) => onUpdateFrame({ watermark: { ...frame.watermark, rotation: v } })}
          />
          <StepperControl
            label="Opacity"
            value={frame.watermark.opacity}
            min={0.15}
            max={1}
            step={0.05}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => onUpdateFrame({ watermark: { ...frame.watermark, opacity: v } })}
          />
        </div>
      );
    }

    // 5. Text Overlay
    if (selectedStageItem?.kind === 'text') {
      const ov = overlays.find((o) => o.id === selectedStageItem.id);
      if (ov) {
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Text Layer Transform</span>
              <button
                type="button"
                className="tool-btn danger"
                onClick={() => {
                  onRemoveTextOverlay(ov.id);
                  onClearStageSelection();
                }}
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
            <input
              type="text"
              className="input-field"
              value={ov.text}
              dir="auto"
              onChange={(e) => onUpdateTextOverlay(ov.id, { text: e.target.value })}
            />
            <StepperControl
              label="Font Size"
              value={ov.fontSize}
              min={16}
              max={68}
              step={2}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onUpdateTextOverlay(ov.id, { fontSize: v })}
            />
            <StepperControl
              label="Rotate Text"
              value={ov.rotation ?? 0}
              min={-180}
              max={180}
              step={5}
              formatValue={(v) => `${v}°`}
              presets={[{ label: '0°', value: 0 }, { label: '-15°', value: -15 }, { label: '+15°', value: 15 }]}
              onChange={(v) => onUpdateTextOverlay(ov.id, { rotation: v })}
            />
            <div className="wrap-row" style={{ gap: 4 }}>
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdateTextOverlay(ov.id, { color: hex })}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: hex,
                    border: ov.color === hex ? '2px solid #fff' : '1px solid var(--border)',
                    cursor: 'pointer'
                  }}
                  aria-label={`Text color ${hex}`}
                />
              ))}
            </div>
          </div>
        );
      }
    }

    // 6. Image / PNG Overlay
    if (selectedStageItem?.kind === 'image') {
      const img = imageOverlays.find((i) => i.id === selectedStageItem.id);
      if (img) {
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>PNG / Photo Layer</span>
              <button
                type="button"
                className="tool-btn danger"
                onClick={() => {
                  onRemoveImageOverlay(img.id);
                  onClearStageSelection();
                }}
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
            <StepperControl
              label="Scale Width"
              value={img.scale}
              min={0.12}
              max={0.95}
              step={0.04}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateImageOverlay(img.id, { scale: v })}
            />
            <StepperControl
              label="Rotate PNG"
              value={img.rotation ?? 0}
              min={-180}
              max={180}
              step={5}
              formatValue={(v) => `${v}°`}
              presets={[{ label: '0°', value: 0 }, { label: '-15°', value: -15 }, { label: '+15°', value: 15 }]}
              onChange={(v) => onUpdateImageOverlay(img.id, { rotation: v })}
            />
            <StepperControl
              label="Opacity"
              value={img.opacity}
              min={0.15}
              max={1}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateImageOverlay(img.id, { opacity: v })}
            />
          </div>
        );
      }
    }

    // 7. Video Overlay / Green Screen PiP
    if (selectedStageItem?.kind === 'videoOverlay') {
      const vOv = videoOverlays.find((v) => v.id === selectedStageItem.id);
      if (vOv) {
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Video PiP / Green Screen</span>
              <button
                type="button"
                className="tool-btn danger"
                onClick={() => {
                  onRemoveVideoOverlay(vOv.id);
                  onClearStageSelection();
                }}
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
            <StepperControl
              label="Scale"
              value={vOv.scale}
              min={0.15}
              max={0.95}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateVideoOverlay(vOv.id, { scale: v })}
            />
            <StepperControl
              label="Rotate"
              value={vOv.rotation ?? 0}
              min={-180}
              max={180}
              step={5}
              formatValue={(v) => `${v}°`}
              presets={[{ label: '0°', value: 0 }, { label: '-15°', value: -15 }, { label: '+15°', value: 15 }]}
              onChange={(v) => onUpdateVideoOverlay(vOv.id, { rotation: v })}
            />
            <button
              type="button"
              className={`chip ${vOv.chromaKey.enabled ? 'active' : ''}`}
              onClick={() =>
                onUpdateVideoOverlay(vOv.id, {
                  chromaKey: { ...vOv.chromaKey, enabled: !vOv.chromaKey.enabled }
                })
              }
            >
              Chroma Key (Green Screen): {vOv.chromaKey.enabled ? 'ON' : 'OFF'}
            </button>
            {vOv.chromaKey.enabled && (
              <StepperControl
                label="Key Similarity"
                value={vOv.chromaKey.similarity}
                min={0.1}
                max={0.65}
                step={0.04}
                formatValue={(v) => `${Math.round(v * 100)}%`}
                onChange={(v) =>
                  onUpdateVideoOverlay(vOv.id, {
                    chromaKey: { ...vOv.chromaKey, similarity: v }
                  })
                }
              />
            )}
          </div>
        );
      }
    }

    // 8. Sticker
    if (selectedStageItem?.kind === 'sticker') {
      const st = stickers.find((s) => s.id === selectedStageItem.id);
      if (st) {
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Sticker {st.emoji}</span>
              <button
                type="button"
                className="tool-btn danger"
                onClick={() => {
                  onRemoveSticker(st.id);
                  onClearStageSelection();
                }}
              >
                <Trash2 size={12} /> Delete
              </button>
            </div>
            <StepperControl
              label="Sticker Size"
              value={st.size}
              min={24}
              max={120}
              step={6}
              formatValue={(v) => `${v}px`}
              onChange={(v) => onUpdateSticker(st.id, { size: v })}
            />
            <StepperControl
              label="Rotate Sticker"
              value={st.rotation ?? 0}
              min={-180}
              max={180}
              step={5}
              formatValue={(v) => `${v}°`}
              presets={[{ label: '0°', value: 0 }, { label: '-20°', value: -20 }, { label: '+20°', value: 20 }]}
              onChange={(v) => onUpdateSticker(st.id, { rotation: v })}
            />
            <button
              type="button"
              className={`chip indigo ${st.bounce ? 'active' : ''}`}
              onClick={() => onUpdateSticker(st.id, { bounce: !st.bounce })}
            >
              Bounce Animation: {st.bounce ? 'ON' : 'OFF'}
            </button>
          </div>
        );
      }
    }

    // Default: Canvas Video Frame + Selected Clip Trim / Speed / Transform
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 9 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 12.5 }}>Video Canvas Box</span>
            <button
              type="button"
              className="chip"
              onClick={() =>
                onUpdateBackground({ videoOffsetX: 0, videoOffsetY: 0, videoScale: 0.92, videoRotation: 0 })
              }
              style={{ minHeight: 24, fontSize: 10 }}
            >
              <RotateCcw size={10} /> Reset
            </button>
          </div>
          <StepperControl
            label="Width Scale"
            value={background.videoScale}
            min={0.4}
            max={1}
            step={0.05}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => onUpdateBackground({ videoScale: v })}
          />
          <StepperControl
            label="Rotate Video"
            value={background.videoRotation ?? 0}
            min={-45}
            max={45}
            step={3}
            formatValue={(v) => `${v}°`}
            presets={[{ label: '0°', value: 0 }, { label: '-5°', value: -5 }, { label: '+5°', value: 5 }]}
            onChange={(v) => onUpdateBackground({ videoRotation: v })}
          />
          <StepperControl
            label="Corner Radius"
            value={background.videoCornerRadius}
            min={0}
            max={40}
            step={4}
            formatValue={(v) => `${v}px`}
            onChange={(v) => onUpdateBackground({ videoCornerRadius: v })}
          />
        </div>

        {selectedClip ? (
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 700, fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Clip: {selectedClip.name}
              </span>
              <div className="wrap-row" style={{ gap: 4 }}>
                <button type="button" className={`chip ${cropToFill ? 'active' : ''}`} onClick={onToggleCropToFill} style={{ minHeight: 24, fontSize: 10 }}>
                  {cropToFill ? 'Fill' : 'Fit'}
                </button>
                <button type="button" className="chip indigo active" onClick={onAutoReframe} style={{ minHeight: 24, fontSize: 10 }}>
                  <ScanFace size={10} /> Reframe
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
              onChange={(v) => onUpdateClip(selectedClip.id, { trimStart: v })}
            />
            <StepperControl
              label="Trim End"
              value={selectedClip.trimEnd}
              min={Math.min(selectedClip.durationSec, selectedClip.trimStart + 0.4)}
              max={selectedClip.durationSec}
              step={0.25}
              formatValue={(v) => formatTime(v, true)}
              onChange={(v) => onUpdateClip(selectedClip.id, { trimEnd: v })}
            />
            <StepperControl
              label="Clip Speed"
              value={selectedClip.speed}
              min={0.5}
              max={2.0}
              step={0.1}
              formatValue={(v) => `${v.toFixed(1)}x`}
              presets={[{ label: '0.7x', value: 0.7 }, { label: '1x', value: 1 }, { label: '1.5x', value: 1.5 }]}
              onChange={(v) => onUpdateClip(selectedClip.id, { speed: v })}
            />
            <div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Speed Ramp</div>
              <div className="wrap-row" style={{ gap: 4 }}>
                {SPEED_RAMPS.map((sr) => (
                  <button
                    key={sr.id}
                    type="button"
                    className={`chip indigo ${(selectedClip.speedRamp || 'none') === sr.id ? 'active' : ''}`}
                    onClick={() => onUpdateClip(selectedClip.id, { speedRamp: sr.id })}
                    style={{ minHeight: 26, fontSize: 10.5 }}
                  >
                    {sr.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '6px 2px', lineHeight: 1.45 }}>
            Click any element on the preview stage (video box, top/bottom jacket, logo, watermark, text, PNG, or sticker) to inspect, drag, resize &amp; rotate it here.
          </div>
        )}
      </div>
    );
  };

  const renderEffectsTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 9 }}>
        <div style={{ fontWeight: 700, fontSize: 12.5 }}>Color Grading &amp; Look</div>
        <div className="wrap-row" style={{ gap: 4 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={clips.length === 0}
            onClick={() => onEnhanceAllClips('cinematic')}
            style={{ minHeight: 30, fontSize: 11, padding: '4px 10px' }}
          >
            <Sparkles size={12} /> Cinematic All
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={clips.length === 0}
            onClick={() => onEnhanceAllClips('auto_balance')}
            style={{ minHeight: 30, fontSize: 11, padding: '4px 9px' }}
          >
            Auto-Balance
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={clips.length === 0}
            onClick={() => onEnhanceAllClips('reset')}
            style={{ minHeight: 30, fontSize: 11, padding: '4px 9px' }}
          >
            Reset
          </button>
        </div>

        {selectedClip && (
          <>
            <div className="wrap-row" style={{ gap: 4 }}>
              {COLOR_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip ${selectedClip.filter === f.id ? 'active' : ''}`}
                  onClick={() => onUpdateClip(selectedClip.id, { filter: f.id })}
                  style={{ minHeight: 26, fontSize: 10.5 }}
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
              onChange={(v) => onUpdateClip(selectedClip.id, { brightnessBoost: v })}
            />
            <StepperControl
              label="Contrast"
              value={selectedClip.contrastBoost}
              min={0.8}
              max={1.5}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateClip(selectedClip.id, { contrastBoost: v })}
            />
            <StepperControl
              label="Saturation"
              value={selectedClip.saturationBoost}
              min={0.6}
              max={1.5}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateClip(selectedClip.id, { saturationBoost: v })}
            />
          </>
        )}
      </div>

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 9 }}>
        <div style={{ fontWeight: 700, fontSize: 12.5 }}>Motion &amp; Visual FX</div>
        <div className="wrap-row" style={{ gap: 4 }}>
          <button
            type="button"
            className={`chip indigo ${enhancements.motionBlur ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ motionBlur: !enhancements.motionBlur })}
          >
            Motion Blur: {enhancements.motionBlur ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`chip ${enhancements.shakeEffect ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ shakeEffect: !enhancements.shakeEffect })}
          >
            Shake: {enhancements.shakeEffect ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`chip ${enhancements.flashEffect ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ flashEffect: !enhancements.flashEffect })}
          >
            Flash: {enhancements.flashEffect ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`chip indigo ${enhancements.viralProgressBar ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ viralProgressBar: !enhancements.viralProgressBar })}
          >
            Progress Bar: {enhancements.viralProgressBar ? 'ON' : 'OFF'}
          </button>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Camera Zoom</div>
          <div className="wrap-row" style={{ gap: 4 }}>
            {ZOOM_EFFECTS.map((z) => (
              <button
                key={z.id}
                type="button"
                className={`chip ${enhancements.zoomEffect === z.id ? 'active' : ''}`}
                onClick={() => onUpdateEnhancements({ zoomEffect: z.id })}
                style={{ minHeight: 26, fontSize: 10.5 }}
              >
                {z.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Particles</div>
          <div className="wrap-row" style={{ gap: 4 }}>
            {PARTICLES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`chip indigo ${enhancements.particles === p.id ? 'active' : ''}`}
                onClick={() => onUpdateEnhancements({ particles: p.id })}
                style={{ minHeight: 26, fontSize: 10.5 }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderAudioTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, fontSize: 12.5 }}>Clip Audio &amp; Voice</span>
          {selectedClip && (
            <button
              type="button"
              className={`chip ${selectedClip.muted ? 'active' : ''}`}
              onClick={() => onUpdateClip(selectedClip.id, { muted: !selectedClip.muted })}
              style={{ minHeight: 26, fontSize: 10.5 }}
            >
              {selectedClip.muted ? <VolumeX size={11} /> : <Volume2 size={11} />}
              {selectedClip.muted ? 'Muted' : 'Audio On'}
            </button>
          )}
        </div>

        {selectedClip && (
          <StepperControl
            label="Clip Volume"
            value={selectedClip.volume}
            min={0}
            max={1}
            step={0.05}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => onUpdateClip(selectedClip.id, { volume: v })}
          />
        )}

        <div className="wrap-row" style={{ gap: 4 }}>
          <button
            type="button"
            className={`chip indigo ${enhancements.voiceIsolation ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ voiceIsolation: !enhancements.voiceIsolation })}
          >
            Voice Isolation: {enhancements.voiceIsolation ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`chip indigo ${enhancements.noiseReduction ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ noiseReduction: !enhancements.noiseReduction })}
          >
            Noise Removal: {enhancements.noiseReduction ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`chip ${enhancements.autoAudioCleanup ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ autoAudioCleanup: !enhancements.autoAudioCleanup })}
          >
            Vocal Clarity: {enhancements.autoAudioCleanup ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className={`chip ${enhancements.autoDucking ? 'active' : ''}`}
            onClick={() => onUpdateEnhancements({ autoDucking: !enhancements.autoDucking })}
          >
            Auto-Duck Music: {enhancements.autoDucking ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, fontSize: 12.5 }}>Background Music</span>
          <button
            type="button"
            className="chip indigo"
            onClick={onOpenMusicStudio}
            style={{ minHeight: 24, fontSize: 10 }}
          >
            <Music size={10} /> Browse Library
          </button>
        </div>

        {music ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
              <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {music.name}
              </span>
              <button type="button" className="tool-btn danger" onClick={() => onSetMusic(null)}>
                <Trash2 size={11} />
              </button>
            </div>
            <StepperControl
              label="Music Volume"
              value={music.volume}
              min={0.05}
              max={1}
              step={0.05}
              formatValue={(v) => `${Math.round(v * 100)}%`}
              onChange={(v) => onUpdateMusic({ volume: v })}
            />
            <StepperControl
              label="Music Speed / Tempo"
              value={music.playbackRate ?? 1}
              min={0.65}
              max={1.4}
              step={0.05}
              formatValue={(v) => `${v.toFixed(2)}x`}
              presets={[
                { label: 'Slow', value: 0.82 },
                { label: '1.0x', value: 1 },
                { label: 'Fast', value: 1.15 }
              ]}
              onChange={(v) => onUpdateMusic({ playbackRate: v })}
            />
            <button
              type="button"
              className="btn btn-secondary"
              disabled={clips.length === 0}
              onClick={onAutoBeatSync}
              style={{ minHeight: 34, fontSize: 11.5 }}
            >
              <Zap size={13} /> Sync Cuts to Beat ({music.bpm || 104} BPM)
            </button>
          </>
        ) : (
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            No music selected yet. Open the Music library on the left sidebar or run Super AI Auto Reel.
          </div>
        )}
      </div>
    </div>
  );

  const renderCaptionsTab = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, fontSize: 12.5 }}>Caption Engine</span>
          <button
            type="button"
            className={`chip ${burnCaptions ? 'active' : ''}`}
            onClick={onToggleBurnCaptions}
            style={{ minHeight: 26, fontSize: 10.5 }}
          >
            {burnCaptions ? 'Captions ON' : 'Hidden'}
          </button>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={clips.length === 0 || isGeneratingCaptions}
          onClick={onGenerateAiCaptions}
          style={{ minHeight: 34, fontSize: 12 }}
        >
          <Wand2 size={13} /> {isGeneratingCaptions ? 'Generating...' : 'Auto-Generate Captions'}
        </button>

        <div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Language</div>
          <div className="wrap-row" style={{ gap: 4 }}>
            {CAPTION_LANGS.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`chip ${headlineLanguage === l.id ? 'active' : ''}`}
                onClick={() => onSelectLanguage(l.id)}
                style={{ minHeight: 26, fontSize: 10.5 }}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Style Preset</div>
          <div className="wrap-row" style={{ gap: 4 }}>
            {CAPTION_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`chip indigo ${captionStyle.preset === p.id ? 'active' : ''}`}
                onClick={() => onUpdateCaptionStyle({ preset: p.id })}
                style={{ minHeight: 26, fontSize: 10.5 }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Animation</div>
          <div className="wrap-row" style={{ gap: 4 }}>
            {CAPTION_ANIMS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`chip ${captionStyle.animation === a.id ? 'active' : ''}`}
                onClick={() => onUpdateCaptionStyle({ animation: a.id })}
                style={{ minHeight: 26, fontSize: 10.5 }}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Font</div>
          <div className="wrap-row" style={{ gap: 4 }}>
            {(Object.keys(FONT_FAMILIES) as FontFamilyKey[]).map((fk) => (
              <button
                key={fk}
                type="button"
                className={`chip indigo ${captionStyle.fontFamily === fk ? 'active' : ''}`}
                onClick={() => onUpdateCaptionStyle({ fontFamily: fk })}
                style={{ minHeight: 25, fontSize: 10.5 }}
              >
                {FONT_FAMILIES[fk].label}
              </button>
            ))}
            {customFonts.map((cf) => (
              <button
                key={cf.id}
                type="button"
                className={`chip ${captionStyle.fontFamily === cf.id ? 'active' : ''}`}
                onClick={() => onUpdateCaptionStyle({ fontFamily: cf.id })}
                style={{ minHeight: 25, fontSize: 10.5 }}
              >
                {cf.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginBottom: 4 }}>Text Color</div>
          <div className="wrap-row" style={{ gap: 5 }}>
            {SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onUpdateCaptionStyle({ color: hex })}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: hex,
                  border: captionStyle.color.toLowerCase() === hex ? '2px solid #fff' : '1px solid var(--border)',
                  cursor: 'pointer'
                }}
                aria-label={`Caption color ${hex}`}
              />
            ))}
          </div>
        </div>

        <StepperControl
          label="Caption Size"
          value={captionStyle.fontSize}
          min={18}
          max={48}
          step={2}
          formatValue={(v) => `${v}px`}
          onChange={(v) => onUpdateCaptionStyle({ fontSize: v })}
        />
        <StepperControl
          label="Vertical Position"
          value={captionStyle.positionY}
          min={0.22}
          max={0.88}
          step={0.04}
          formatValue={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => onUpdateCaptionStyle({ positionY: v })}
        />
      </div>
    </div>
  );

  return (
    <div className="pro-right-shell">
      <div className="pro-right-tab-row" role="tablist" aria-label="Right inspector tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            className={`pro-right-tab-btn ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => onSelectTab(t.id)}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="pro-right-body">
        {activeTab === 'properties' && renderPropertiesTab()}
        {activeTab === 'effects' && renderEffectsTab()}
        {activeTab === 'audio' && renderAudioTab()}
        {activeTab === 'captions' && renderCaptionsTab()}
      </div>
    </div>
  );
};
