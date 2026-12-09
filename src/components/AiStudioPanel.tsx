import React, { useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Download,
  Flame,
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
  HighlightSegment,
  ParticleEffectType,
  PLATFORM_SPECS,
  ReelVersion,
  STYLE_MODES,
  TargetPlatform,
  ZoomEffectType
} from '../types/editor';
import { formatTime } from '../utils/formatters';

interface AiStudioPanelProps {
  clipCount: number;
  platform: TargetPlatform;
  highQuality: boolean;
  cropToFill: boolean;
  styleMode: EditorStyleMode;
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
  onToggleQuality: () => void;
  onToggleCropToFill: () => void;
  onSelectStyleMode: (s: EditorStyleMode) => void;
  onUpdateEnhancements: (patch: Partial<AiEnhancementSettings>) => void;
  onRunMasterAutoEdit: () => void;
  onSelectReelVersion: (versionId: string) => void;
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
  { id: 'sparkles', label: 'Sparkles' },
  { id: 'confetti', label: 'Confetti' },
  { id: 'embers', label: 'Cinema Embers' },
  { id: 'crescentGlow', label: 'Crescent Glow' },
  { id: 'speedLines', label: 'Speed Lines' }
];

export const AiStudioPanel: React.FC<AiStudioPanelProps> = ({
  clipCount,
  platform,
  highQuality,
  cropToFill,
  styleMode,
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
  onToggleQuality,
  onToggleCropToFill,
  onSelectStyleMode,
  onUpdateEnhancements,
  onRunMasterAutoEdit,
  onSelectReelVersion,
  onRunHighlightDetection,
  onTrimToHighlight,
  onRunCopyrightCheck,
  onMuteFlaggedAudio
}) => {
  const [copiedMeta, setCopiedMeta] = useState(false);

  const handleCopyMeta = () => {
    if (!aiSummary) return;
    navigator.clipboard
      ?.writeText(`${aiSummary.title}\n\n${aiSummary.description}\n\n${aiSummary.hashtags.join(' ')}`)
      .then(() => {
        setCopiedMeta(true);
        setTimeout(() => setCopiedMeta(false), 1800);
      });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Step 2 & 3: Style Mode & One-Click Master Auto Edit */}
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
            <h3 style={{ fontSize: 16 }}>1. Choose Style &amp; Format</h3>
          </div>
          <span className="badge" style={{ color: 'var(--safe)', background: 'var(--safe-soft)' }}>
            Zero-Effort AI
          </span>
        </div>

        {/* Platform Preset */}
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

        {/* 6 Style Mode Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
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
                  padding: '10px 12px',
                  borderRadius: 14,
                  background: active ? 'var(--surface-3)' : 'var(--surface-2)',
                  border: active ? `1.5px solid ${mode.accent}` : '1px solid var(--border)',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 13, color: active ? mode.accent : 'var(--text)' }}>
                    {mode.label}
                  </span>
                  <span className="badge" style={{ fontSize: 10 }}>
                    {mode.badge}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.3 }}>
                  {mode.tagline}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`chip indigo ${highQuality ? 'active' : ''}`}
            onClick={onToggleQuality}
          >
            {highQuality ? '1080p Full HD' : '720p Fast'}
          </button>
          <button
            type="button"
            className={`chip indigo ${cropToFill ? 'active' : ''}`}
            onClick={onToggleCropToFill}
          >
            {cropToFill ? 'Smart Face Crop Fill' : 'Fit Whole Frame'}
          </button>
        </div>

        {/* Giant One-Click Auto Edit Button */}
        <button
          type="button"
          className="btn btn-primary"
          disabled={clipCount === 0 || isAutoEditing}
          onClick={onRunMasterAutoEdit}
          style={{ minHeight: 48, fontSize: 14 }}
        >
          <Sparkles size={18} />
          {isAutoEditing
            ? 'Cutting Silences, Grading & Building 3 Reels...'
            : clipCount === 0
            ? 'Upload Video First to Auto Edit'
            : `Auto Edit Everything (${STYLE_MODES.find((s) => s.id === styleMode)?.label} Mode)`}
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

      {/* Auto Content Pack: Thumbnail + Title + Description + Hashtags */}
      {aiSummary && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h3 style={{ fontSize: 16 }}>Auto Content &amp; Thumbnail Pack</h3>
            <span className="badge">{aiSummary.analyzedWithGemini ? 'Gemini AI' : 'On-Device AI'}</span>
          </div>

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
                Download Auto Thumbnail (.JPG)
              </a>
            </div>
          )}

          <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--coral)' }}>{aiSummary.title}</div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Hook Overlay: &ldquo;{aiSummary.hook}&rdquo;</div>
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
              {copiedMeta ? 'Copied!' : 'Copy Title, Description & Hashtags'}
            </button>
          </div>
        </div>
      )}

      {/* AI Enhancements & Visual Effects Library */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 16 }}>AI Enhancements &amp; Effects Library</h3>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(
            [
              { key: 'autoCutSilence', label: 'Auto Cut Silence' },
              { key: 'autoColorGrade', label: 'Auto Color & Contrast' },
              { key: 'autoAudioCleanup', label: 'Auto Voice Cleanup' },
              { key: 'autoFaceFocus', label: 'Auto Face Focus' },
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
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Zoom Effect</div>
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
            Scans motion deltas &amp; audio energy spikes to locate your highest-retention moments.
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
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div style={{ background: 'var(--surface-2)', padding: 8, borderRadius: 10, fontSize: 11 }}>
                <strong>Reels/TikTok:</strong> {copyrightReport.reelsReadiness}
              </div>
              <div style={{ background: 'var(--surface-2)', padding: 8, borderRadius: 10, fontSize: 11 }}>
                <strong>YouTube:</strong> {copyrightReport.youtubeReadiness}
              </div>
            </div>
            {copyrightReport.findings.some((f) => f.shouldMuteAudio) && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={onMuteFlaggedAudio}
              >
                <VolumeX size={15} />
                Mute Flagged Clip Audio
              </button>
            )}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
            Inspects audio tracks &amp; clip signals for background song or watermark risks before posting to Reels, TikTok, or YouTube.
          </p>
        )}
      </div>
    </div>
  );
};
