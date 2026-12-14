import React, { useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  Flame,
  ImagePlus,
  Languages,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  VolumeX,
  Wand2
} from 'lucide-react';
import {
  AiAutoEditSummary,
  AiEnhancementSettings,
  CopyrightCheckReport,
  EditorStyleMode,
  ExportQuality,
  HeadlineLanguage,
  HighlightSegment,
  ParticleEffectType,
  PLATFORM_SPECS,
  REEL_TEMPLATES,
  ReelTemplateId,
  ReelVersion,
  STYLE_MODES,
  TargetPlatform,
  TopicVisualSuggestion,
  ZoomEffectType
} from '../types/editor';
import { formatTime } from '../utils/formatters';

interface AiStudioPanelProps {
  clipCount: number;
  platform: TargetPlatform;
  quality: ExportQuality;
  selectedTemplateId: ReelTemplateId;
  headlineLanguage: HeadlineLanguage;
  cropToFill: boolean;
  styleMode: EditorStyleMode;
  topicHint: string;
  autoPlaceVisuals: boolean;
  enhancements: AiEnhancementSettings;
  reelVersions: ReelVersion[];
  activeVersionId: string | null;
  isAutoEditing: boolean;
  isScanningHighlights: boolean;
  isCheckingCopyright: boolean;
  aiSummary: AiAutoEditSummary | null;
  highlights: HighlightSegment[];
  copyrightReport: CopyrightCheckReport | null;
  onSelectPlatform: (p: TargetPlatform) => void;
  onSelectQuality: (q: ExportQuality) => void;
  onSelectTemplate: (id: ReelTemplateId) => void;
  onSelectLanguage: (lang: HeadlineLanguage) => void;
  onToggleCropToFill: () => void;
  onSelectStyleMode: (s: EditorStyleMode) => void;
  onChangeTopicHint: (val: string) => void;
  onToggleAutoPlaceVisuals: () => void;
  onUpdateEnhancements: (patch: Partial<AiEnhancementSettings>) => void;
  onRunMasterAutoEdit: () => void;
  onSelectReelVersion: (versionId: string) => void;
  onPlaceSuggestedVisual: (sv: TopicVisualSuggestion) => void;
  onReplaceSuggestedVisual?: (id: string) => void;
  onRemoveSuggestedVisual?: (id: string) => void;
  onRunHighlightDetection: () => void;
  onTrimToHighlight: (h: HighlightSegment) => void;
  onRunCopyrightCheck: () => void;
  onMuteFlaggedAudio: () => void;
  onEnhanceAllClips?: (mode: 'cinematic' | 'auto_balance') => void;
}

const ZOOM_OPTIONS: Array<{ id: ZoomEffectType; label: string }> = [
  { id: 'none', label: 'No Zoom' },
  { id: 'pushIn', label: 'Push In' },
  { id: 'zoomPunch', label: 'Zoom Punch' },
  { id: 'zoomOut', label: 'Zoom Out' }
];

const PARTICLE_OPTIONS: Array<{ id: ParticleEffectType; label: string }> = [
  { id: 'none', label: 'None' },
  { id: 'crescentGlow', label: 'Crescent Glow' },
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'embers', label: 'Cinema Embers' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'speedLines', label: 'Speed Lines' }
];

const LANGUAGE_OPTIONS: Array<{ id: HeadlineLanguage; label: string }> = [
  { id: 'bilingual', label: 'Urdu + English' },
  { id: 'urdu', label: 'Urdu' },
  { id: 'english', label: 'English' },
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'arabic', label: 'Arabic' },
  { id: 'hindi', label: 'Hindi' }
];

const QUALITY_OPTIONS: Array<{ id: ExportQuality; label: string }> = [
  { id: 'hd', label: '720p' },
  { id: 'fhd', label: '1080p' },
  { id: 'qhd', label: '1440p' },
  { id: '4k', label: '4K' }
];

export const AiStudioPanel: React.FC<AiStudioPanelProps> = ({
  clipCount,
  platform,
  quality,
  selectedTemplateId,
  headlineLanguage,
  cropToFill,
  styleMode,
  topicHint,
  autoPlaceVisuals,
  enhancements,
  reelVersions,
  activeVersionId,
  isAutoEditing,
  isScanningHighlights,
  isCheckingCopyright,
  aiSummary,
  highlights,
  copyrightReport,
  onSelectPlatform,
  onSelectQuality,
  onSelectTemplate,
  onSelectLanguage,
  onToggleCropToFill,
  onSelectStyleMode,
  onChangeTopicHint,
  onToggleAutoPlaceVisuals,
  onUpdateEnhancements,
  onRunMasterAutoEdit,
  onSelectReelVersion,
  onPlaceSuggestedVisual,
  onReplaceSuggestedVisual,
  onRemoveSuggestedVisual,
  onRunHighlightDetection,
  onTrimToHighlight,
  onRunCopyrightCheck,
  onMuteFlaggedAudio,
  onEnhanceAllClips
}) => {
  const [copiedMeta, setCopiedMeta] = useState(false);

  const handleCopyMeta = () => {
    if (!aiSummary) return;
    navigator.clipboard
      ?.writeText(`${aiSummary.title}\n${aiSummary.urduHeadline}\n\n${aiSummary.description}\n\n${aiSummary.hashtags.join(' ')}`)
      .then(() => {
        setCopiedMeta(true);
        setTimeout(() => setCopiedMeta(false), 1800);
      });
  };

  const activeTemplate = REEL_TEMPLATES.find((t) => t.id === selectedTemplateId) || REEL_TEMPLATES[0];

  return (
    <div className="tray-grid">
      {/* Column 1: AI Auto Reel Generator */}
      <div
        className="panel-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 9,
          borderColor: 'rgba(255, 94, 58, 0.5)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Wand2 size={16} style={{ color: 'var(--coral)' }} />
            <h3 style={{ fontSize: 15 }}>AI Auto-Edit &amp; Format</h3>
          </div>
          <span className="badge" style={{ color: 'var(--safe)', background: 'var(--safe-soft)' }}>
            {quality.toUpperCase()}
          </span>
        </div>

        <input
          type="text"
          className="input-field"
          placeholder="Spoken topic hint (optional)..."
          value={topicHint}
          dir="auto"
          onChange={(e) => onChangeTopicHint(e.target.value)}
          style={{ minHeight: 36 }}
        />

        <div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4 }}>Platform &amp; Resolution</div>
          <div className="wrap-row">
            {(Object.keys(PLATFORM_SPECS) as TargetPlatform[]).map((pKey) => {
              const spec = PLATFORM_SPECS[pKey];
              return (
                <button
                  key={pKey}
                  type="button"
                  className={`chip ${platform === pKey ? 'active' : ''}`}
                  onClick={() => onSelectPlatform(pKey)}
                >
                  {spec.shortLabel} ({spec.ratioLabel})
                </button>
              );
            })}
            {QUALITY_OPTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                className={`chip indigo ${quality === q.id ? 'active' : ''}`}
                onClick={() => onSelectQuality(q.id)}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Languages size={11} /> Headline &amp; Caption Language
          </div>
          <div className="wrap-row">
            {LANGUAGE_OPTIONS.map((lang) => (
              <button
                key={lang.id}
                type="button"
                className={`chip indigo ${headlineLanguage === lang.id ? 'active' : ''}`}
                onClick={() => onSelectLanguage(lang.id)}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          disabled={clipCount === 0 || isAutoEditing}
          onClick={onRunMasterAutoEdit}
          style={{ minHeight: 42, fontSize: 13 }}
        >
          <Sparkles size={16} />
          {isAutoEditing
            ? 'AI Editing Reel, Captions & Visuals...'
            : clipCount === 0
            ? 'Upload Clips to Generate Reel'
            : `Generate ${activeTemplate.label} Reel`}
        </button>
      </div>

      {/* Column 2: Style, Templates & AI Enhancements */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <h3 style={{ fontSize: 15 }}>Template, Style &amp; AI Enhancements</h3>

        <div className="wrap-row">
          {REEL_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className={`chip ${selectedTemplateId === tpl.id ? 'active' : ''}`}
              onClick={() => onSelectTemplate(tpl.id)}
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <div className="wrap-row">
          {STYLE_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`chip indigo ${styleMode === mode.id ? 'active' : ''}`}
              onClick={() => onSelectStyleMode(mode.id)}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="wrap-row">
          {(
            [
              { key: 'autoCutSilence', label: 'Cut Silence' },
              { key: 'autoColorGrade', label: 'AI Color' },
              { key: 'autoAudioCleanup', label: 'Voice Boost' },
              { key: 'autoFaceFocus', label: 'Speaker Focus' },
              { key: 'motionBlur', label: 'Motion Blur' },
              { key: 'shakeEffect', label: 'Shake' },
              { key: 'flashEffect', label: 'Flash Cut' },
              { key: 'viralProgressBar', label: 'Progress Bar' }
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              className={`chip ${enhancements[item.key] ? 'active' : ''}`}
              onClick={() => onUpdateEnhancements({ [item.key]: !enhancements[item.key] })}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className={`chip ${cropToFill ? 'active' : ''}`}
            onClick={onToggleCropToFill}
          >
            {cropToFill ? 'Crop Fill' : 'Fit Video'}
          </button>
          <button
            type="button"
            className={`chip ${autoPlaceVisuals ? 'active' : ''}`}
            onClick={onToggleAutoPlaceVisuals}
          >
            {autoPlaceVisuals ? 'Auto Visuals On' : 'Manual Visuals'}
          </button>
          {onEnhanceAllClips && clipCount > 0 && (
            <button
              type="button"
              className="chip indigo active"
              onClick={() => onEnhanceAllClips('cinematic')}
            >
              <Sparkles size={11} /> Cinematic Grade All Clips
            </button>
          )}
        </div>

        <div className="wrap-row">
          {ZOOM_OPTIONS.map((z) => (
            <button
              key={z.id}
              type="button"
              className={`chip indigo ${enhancements.zoomEffect === z.id ? 'active' : ''}`}
              onClick={() => onUpdateEnhancements({ zoomEffect: z.id })}
            >
              {z.label}
            </button>
          ))}
          {PARTICLE_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip ${enhancements.particles === p.id ? 'active' : ''}`}
              onClick={() => onUpdateEnhancements({ particles: p.id })}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Column 3: Versions, Topic Visuals, Highlights & Copyright */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: 15 }}>Highlights, Visuals &amp; Copyright</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={clipCount === 0 || isScanningHighlights}
              onClick={onRunHighlightDetection}
              style={{ minHeight: 32, padding: '4px 9px', fontSize: 11 }}
            >
              <Flame size={13} style={{ color: 'var(--coral)' }} />
              {isScanningHighlights ? 'Scanning...' : 'Highlights'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={clipCount === 0 || isCheckingCopyright}
              onClick={onRunCopyrightCheck}
              style={{ minHeight: 32, padding: '4px 9px', fontSize: 11 }}
            >
              <ShieldCheck size={13} style={{ color: 'var(--safe)' }} />
              {isCheckingCopyright ? 'Checking...' : 'Copyright'}
            </button>
          </div>
        </div>

        {reelVersions.length > 0 && (
          <div className="wrap-row">
            <Layers size={13} style={{ color: 'var(--indigo)' }} />
            {reelVersions.map((ver) => (
              <button
                key={ver.id}
                type="button"
                className={`chip indigo ${ver.id === activeVersionId ? 'active' : ''}`}
                onClick={() => onSelectReelVersion(ver.id)}
              >
                {ver.name} ({formatTime(ver.estimatedDurationSec, true)})
              </button>
            ))}
          </div>
        )}

        {aiSummary && (
          <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--cyan)' }}>
                Topic: {aiSummary.detectedTopic}
              </span>
              <div style={{ display: 'flex', gap: 5 }}>
                {aiSummary.thumbnailDataUrl && (
                  <a
                    href={aiSummary.thumbnailDataUrl}
                    download="clipcraft_thumbnail.jpg"
                    className="chip"
                    style={{ textDecoration: 'none', minHeight: 28 }}
                  >
                    <Download size={12} /> Thumbnail
                  </a>
                )}
                <button
                  type="button"
                  className="chip"
                  onClick={handleCopyMeta}
                  style={{ minHeight: 28 }}
                >
                  {copiedMeta ? <Check size={12} /> : <Copy size={12} />}
                  {copiedMeta ? 'Copied' : 'Copy SEO'}
                </button>
              </div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fde68a' }} dir="rtl">
              {aiSummary.urduHeadline}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {aiSummary.hashtags.join(' ')}
            </div>

            {aiSummary.suggestedVisuals.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text)' }}>
                  AI Visual Assistant (Approve, Replace, or Remove)
                </div>
                {aiSummary.suggestedVisuals
                  .filter((sv) => sv.status !== 'rejected')
                  .map((sv) => (
                    <div
                      key={sv.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '6px 8px',
                        borderRadius: 9,
                        background: 'var(--surface-3)',
                        border: sv.status === 'approved' ? '1px solid var(--safe)' : '1px solid var(--border)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <img
                          src={sv.url}
                          alt={sv.title}
                          style={{ width: 42, height: 28, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {sv.title}
                          </div>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                            {sv.sourceLabel} · {sv.status === 'approved' ? 'Approved on Timeline' : 'Pending Approval'}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => onPlaceSuggestedVisual(sv)}
                          style={{ minHeight: 28, padding: '3px 8px', fontSize: 11 }}
                        >
                          <ImagePlus size={11} /> {sv.status === 'approved' ? 'Add Again' : 'Approve'}
                        </button>
                        {onReplaceSuggestedVisual && (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => onReplaceSuggestedVisual(sv.id)}
                            title="Swap with alternate visual"
                            style={{ minHeight: 28, padding: '3px 7px', fontSize: 11 }}
                          >
                            <RefreshCw size={11} />
                          </button>
                        )}
                        {onRemoveSuggestedVisual && (
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => onRemoveSuggestedVisual(sv.id)}
                            title="Remove suggestion"
                            style={{ minHeight: 28, padding: '3px 7px', fontSize: 11 }}
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {highlights.length > 0 && (
          <div className="wrap-row">
            <Activity size={13} style={{ color: 'var(--coral)' }} />
            {highlights.slice(0, 3).map((h) => (
              <button
                key={h.id}
                type="button"
                className="chip"
                onClick={() => onTrimToHighlight(h)}
              >
                {h.score}% Peak ({formatTime(h.startSec, true)}) · Cut
              </button>
            ))}
          </div>
        )}

        {copyrightReport && (
          <div style={{ background: 'var(--surface-2)', borderRadius: 10, padding: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`badge ${copyrightReport.overallLevel}`}>
                {copyrightReport.overallLevel.toUpperCase()} · {copyrightReport.score}/100
              </span>
              {copyrightReport.findings.some((f) => f.shouldMuteAudio) && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={onMuteFlaggedAudio}
                  style={{ minHeight: 28, padding: '3px 8px', fontSize: 11 }}
                >
                  <VolumeX size={12} /> Mute Flagged Audio
                </button>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{copyrightReport.summary}</div>
          </div>
        )}
      </div>
    </div>
  );
};
