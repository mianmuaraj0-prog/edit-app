import React, { useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  Film,
  Flame,
  ImagePlus,
  Languages,
  Layers,
  ShieldCheck,
  Sparkles,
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
  onRunHighlightDetection: () => void;
  onTrimToHighlight: (h: HighlightSegment) => void;
  onRunCopyrightCheck: () => void;
  onMuteFlaggedAudio: () => void;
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
  { id: 'urdu', label: 'Urdu Only' },
  { id: 'arabic', label: 'Arabic' },
  { id: 'english', label: 'English' }
];

const QUALITY_OPTIONS: Array<{ id: ExportQuality; label: string }> = [
  { id: 'hd', label: 'HD 720p' },
  { id: 'fhd', label: 'Full HD 1080p' },
  { id: '4k', label: '4K 2160p' }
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
  onRunHighlightDetection,
  onTrimToHighlight,
  onRunCopyrightCheck,
  onMuteFlaggedAudio
}) => {
  const [copiedMeta, setCopiedMeta] = useState(false);
  const [copiedTitleIdx, setCopiedTitleIdx] = useState<number | null>(null);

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* AI Reel Director Card */}
      <div
        className="panel-card"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          borderColor: 'rgba(255, 94, 58, 0.5)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wand2 size={18} style={{ color: 'var(--coral)' }} />
            <h3 style={{ fontSize: 16 }}>AI Reel Studio &amp; Topic Director</h3>
          </div>
          <span className="badge" style={{ color: 'var(--safe)', background: 'var(--safe-soft)' }}>
            {quality.toUpperCase()} Ready
          </span>
        </div>

        {/* 8 Built-In Templates */}
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>Reel Template</div>
          <div className="scroll-row">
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
        </div>

        {/* Spoken Topic Hint / Override */}
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
            Spoken Topic (optional — AI also auto-detects from video &amp; filename)
          </div>
          <input
            type="text"
            className="input-field"
            placeholder="e.g. Patience in Islam, Budget 2026 News, Palestine Update..."
            value={topicHint}
            dir="auto"
            onChange={(e) => onChangeTopicHint(e.target.value)}
          />
        </div>

        {/* Language & Platform */}
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Languages size={12} /> AI Headline &amp; Urdu Subtitle Language
          </div>
          <div className="scroll-row">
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

        <div className="scroll-row">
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
        </div>

        {/* Style Modes */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))',
            gap: 8
          }}
        >
          {STYLE_MODES.map((mode) => {
            const active = styleMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectStyleMode(mode.id)}
                style={{
                  textAlign: 'left',
                  padding: '9px 11px',
                  borderRadius: 13,
                  background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                  border: active ? `1.5px solid ${mode.accent}` : '1px solid var(--border)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 12, color: active ? mode.accent : 'var(--text)' }}>
                    {mode.label}
                  </span>
                  <span className="badge" style={{ fontSize: 10 }}>
                    {mode.badge}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.25 }}>
                  {mode.tagline}
                </span>
              </button>
            );
          })}
        </div>

        {/* Export Resolution (HD / Full HD / 4K) + Visual Auto-Place */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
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
          <button
            type="button"
            className={`chip ${cropToFill ? 'active' : ''}`}
            onClick={onToggleCropToFill}
          >
            {cropToFill ? 'AI Speaker Crop' : 'Fit Frame'}
          </button>
          <button
            type="button"
            className={`chip ${autoPlaceVisuals ? 'active' : ''}`}
            onClick={onToggleAutoPlaceVisuals}
          >
            {autoPlaceVisuals ? 'Auto-Place Topic Visuals' : 'Manual B-Roll'}
          </button>
        </div>

        {/* Master 1-Click Auto Edit */}
        <button
          type="button"
          className="btn btn-primary"
          disabled={clipCount === 0 || isAutoEditing}
          onClick={onRunMasterAutoEdit}
          style={{ minHeight: 48, fontSize: 14 }}
        >
          <Sparkles size={18} />
          {isAutoEditing
            ? 'Detecting Topic, Placing B-Roll & Captions...'
            : clipCount === 0
            ? 'Upload Video First to Auto Edit'
            : `Auto Edit ${activeTemplate.label} Reel`}
        </button>
      </div>

      {/* Multi-Version Reel Switcher */}
      {reelVersions.length > 0 && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={17} style={{ color: 'var(--indigo)' }} />
            <h3 style={{ fontSize: 16 }}>Generated Reel Versions ({reelVersions.length})</h3>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
            {reelVersions.map((ver) => {
              const active = ver.id === activeVersionId;
              return (
                <button
                  key={ver.id}
                  type="button"
                  onClick={() => onSelectReelVersion(ver.id)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 12,
                    cursor: 'pointer',
                    background: active ? 'var(--indigo-soft)' : 'var(--surface-2)',
                    border: active ? '1.5px solid var(--indigo)' : '1px solid var(--border)',
                    color: 'var(--text)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{ver.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ver.subtitle}</div>
                  <span className="badge" style={{ alignSelf: 'flex-start', marginTop: 2 }}>
                    {formatTime(ver.estimatedDurationSec, true)} · {ver.clips.length} cuts
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* AI Topic Detection, Supporting Visual Finder, Thumbnail & Headlines */}
      {aiSummary && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <h3 style={{ fontSize: 16 }}>AI Topic, Supporting Visuals &amp; Thumbnail</h3>
              <div style={{ fontSize: 12, color: 'var(--cyan)', marginTop: 2 }}>
                Detected Topic: <strong>{aiSummary.detectedTopic}</strong>
              </div>
            </div>
            <span className="badge">{aiSummary.analyzedWithGemini ? 'Gemini AI' : 'On-Device AI'}</span>
          </div>

          {/* Supporting Topic Visuals & B-Roll Suggestions */}
          {aiSummary.suggestedVisuals.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ImagePlus size={14} style={{ color: 'var(--safe)' }} />
                Relevant Supporting Visuals (Click to Add on Timeline)
              </div>
              <div className="scroll-row">
                {aiSummary.suggestedVisuals.map((sv) => (
                  <div
                    key={sv.id}
                    style={{
                      minWidth: 165,
                      maxWidth: 175,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      borderRadius: 12,
                      padding: 8,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}
                  >
                    <img
                      src={sv.url}
                      alt={sv.title}
                      style={{
                        width: '100%',
                        height: 82,
                        objectFit: 'cover',
                        borderRadius: 8,
                        background: '#000'
                      }}
                    />
                    <div style={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {sv.title}
                    </div>
                    <div className="font-mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {sv.sourceLabel} · {sv.suggestedStartSec}s
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onPlaceSuggestedVisual(sv)}
                      style={{ minHeight: 32, padding: '4px 8px', fontSize: 11 }}
                    >
                      Place on Timeline
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {aiSummary.thumbnailDataUrl && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <img
                src={aiSummary.thumbnailDataUrl}
                alt="Auto generated video thumbnail"
                style={{
                  width: '100%',
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  aspectRatio: '16 / 9',
                  objectFit: 'cover'
                }}
              />
              <a
                href={aiSummary.thumbnailDataUrl}
                download="clipcraft_thumbnail.jpg"
                className="btn btn-ghost"
                style={{ textDecoration: 'none', minHeight: 38 }}
              >
                <Download size={15} />
                Download Thumbnail ({aiSummary.thumbnailText})
              </a>
            </div>
          )}

          <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 10 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Auto Urdu Headline</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#fde68a' }} dir="rtl">
              {aiSummary.urduHeadline}
            </div>
          </div>

          {aiSummary.clickbaitTitles.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                Clickbait Title Suggestions
              </div>
              {aiSummary.clickbaitTitles.map((ct, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    background: 'var(--surface-2)',
                    padding: '7px 10px',
                    borderRadius: 10
                  }}
                >
                  <span style={{ fontSize: 12 }} dir="auto">
                    {ct}
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      navigator.clipboard?.writeText(ct);
                      setCopiedTitleIdx(idx);
                      setTimeout(() => setCopiedTitleIdx(null), 1500);
                    }}
                    style={{ minHeight: 30, padding: '3px 8px', fontSize: 11 }}
                  >
                    {copiedTitleIdx === idx ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--coral)' }}>{aiSummary.title}</div>
            <div style={{ fontSize: 12, color: 'var(--safe)' }}>{aiSummary.pacingSummary}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{aiSummary.description}</div>
            <div style={{ fontSize: 12, color: 'var(--indigo)' }}>{aiSummary.hashtags.join(' ')}</div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleCopyMeta}
              style={{ alignSelf: 'flex-start', minHeight: 36, padding: '5px 12px', marginTop: 4 }}
            >
              {copiedMeta ? <Check size={14} /> : <Copy size={14} />}
              {copiedMeta ? 'Copied!' : 'Copy Title, Urdu Headline & Hashtags'}
            </button>
          </div>

          {aiSummary.scenesDetected.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Film size={14} style={{ color: 'var(--cyan)' }} />
                Auto Scene Detection ({aiSummary.scenesDetected.length} scenes)
              </div>
              <div className="scroll-row">
                {aiSummary.scenesDetected.map((sc) => (
                  <span key={sc.id} className="badge" style={{ padding: '5px 9px' }}>
                    {formatTime(sc.timeSec, true)} · {sc.description}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Enhancements & Effects */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 16 }}>AI Reel Optimization &amp; Effects</h3>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(
            [
              { key: 'autoCutSilence', label: 'Auto Cut Silence' },
              { key: 'autoColorGrade', label: 'AI Color Correction' },
              { key: 'autoAudioCleanup', label: 'AI Voice & Noise Cleanup' },
              { key: 'autoFaceFocus', label: 'AI Speaker Position' },
              { key: 'motionBlur', label: 'Motion Blur' },
              { key: 'shakeEffect', label: 'Camera Shake' },
              { key: 'flashEffect', label: 'Flash Cut' },
              { key: 'viralProgressBar', label: 'Viral Progress Bar' }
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
        </div>

        <div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>AI Auto Zoom Effect</div>
          <div className="scroll-row">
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
          </div>
        </div>

        <div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Particle Effects</div>
          <div className="scroll-row">
            {PARTICLE_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`chip indigo ${enhancements.particles === p.id ? 'active' : ''}`}
                onClick={() => onUpdateEnhancements({ particles: p.id })}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AI Highlight Detection */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={17} style={{ color: 'var(--cyan)' }} />
            <h3 style={{ fontSize: 16 }}>AI Highlight Detection</h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={clipCount === 0 || isScanningHighlights}
            onClick={onRunHighlightDetection}
            style={{ minHeight: 36, padding: '6px 12px' }}
          >
            <Flame size={15} style={{ color: 'var(--coral)' }} />
            {isScanningHighlights ? 'Scanning...' : 'Scan Peaks'}
          </button>
        </div>

        {highlights.length === 0 ? (
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            Scans motion deltas &amp; audio spikes to locate your highest-retention speech moments.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {highlights.map((h) => (
              <div
                key={h.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  background: 'var(--surface-2)',
                  padding: '9px 12px',
                  borderRadius: 12
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="badge" style={{ color: 'var(--coral)', background: 'var(--coral-soft)' }}>
                      {h.score}% Peak
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{h.label}</span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                    {h.clipName} ({formatTime(h.startSec, true)} – {formatTime(h.endSec, true)}) · {h.reason}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onTrimToHighlight(h)}
                  style={{ minHeight: 34, padding: '5px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                >
                  Apply Cut
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Copyright Shield */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={17} style={{ color: 'var(--safe)' }} />
            <h3 style={{ fontSize: 16 }}>Copyright Pre-Check</h3>
          </div>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={clipCount === 0 || isCheckingCopyright}
            onClick={onRunCopyrightCheck}
            style={{ minHeight: 36, padding: '6px 12px' }}
          >
            {isCheckingCopyright ? 'Checking...' : 'Check Copyright'}
          </button>
        </div>

        {copyrightReport ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span className={`badge ${copyrightReport.overallLevel}`}>
                {copyrightReport.overallLevel === 'safe'
                  ? 'Safe'
                  : copyrightReport.overallLevel === 'caution'
                  ? 'Caution'
                  : 'High Risk'}{' '}
                · {copyrightReport.score}/100
              </span>
              <span className="badge">
                {copyrightReport.analyzedWithGemini ? 'Gemini Multimodal' : 'Audio/Meta Scan'}
              </span>
            </div>
            <div style={{ fontSize: 13 }}>{copyrightReport.summary}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              <strong>Audio:</strong> {copyrightReport.audioRiskNote}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              <strong>Visual:</strong> {copyrightReport.visualRiskNote}
            </div>
            {copyrightReport.findings.some((f) => f.shouldMuteAudio) && (
              <button type="button" className="btn btn-danger" onClick={onMuteFlaggedAudio}>
                <VolumeX size={15} />
                Mute Flagged Clip Audio
              </button>
            )}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            Inspects audio tracks &amp; visual clips for commercial song or watermark risks before publishing.
          </p>
        )}
      </div>
    </div>
  );
};
