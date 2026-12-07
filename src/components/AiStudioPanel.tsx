import React, { useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Flame,
  ShieldCheck,
  Sparkles,
  VolumeX
} from 'lucide-react';
import {
  AiAutoEditSummary,
  CopyrightCheckReport,
  EditVibe,
  HighlightSegment,
  PLATFORM_SPECS,
  TargetPlatform
} from '../types/editor';
import { formatTime } from '../utils/formatters';

interface AiStudioPanelProps {
  clipCount: number;
  platform: TargetPlatform;
  highQuality: boolean;
  cropToFill: boolean;
  vibe: EditVibe;
  isAutoEditing: boolean;
  isScanningHighlights: boolean;
  isCheckingCopyright: boolean;
  aiSummary: AiAutoEditSummary | null;
  highlights: HighlightSegment[];
  copyrightReport: CopyrightCheckReport | null;
  onSelectPlatform: (p: TargetPlatform) => void;
  onToggleQuality: () => void;
  onToggleCropToFill: () => void;
  onSelectVibe: (v: EditVibe) => void;
  onRunAiAutoEdit: () => void;
  onRunHighlightDetection: () => void;
  onTrimToHighlight: (h: HighlightSegment) => void;
  onRunCopyrightCheck: () => void;
  onMuteFlaggedAudio: () => void;
}

export const AiStudioPanel: React.FC<AiStudioPanelProps> = ({
  clipCount,
  platform,
  highQuality,
  cropToFill,
  vibe,
  isAutoEditing,
  isScanningHighlights,
  isCheckingCopyright,
  aiSummary,
  highlights,
  copyrightReport,
  onSelectPlatform,
  onToggleQuality,
  onToggleCropToFill,
  onSelectVibe,
  onRunAiAutoEdit,
  onRunHighlightDetection,
  onTrimToHighlight,
  onRunCopyrightCheck,
  onMuteFlaggedAudio
}) => {
  const [copiedCaption, setCopiedCaption] = useState(false);

  const handleCopyMeta = () => {
    if (!aiSummary) return;
    navigator.clipboard
      ?.writeText(`${aiSummary.title}\n\n${aiSummary.caption}\n${aiSummary.hashtags.join(' ')}`)
      .then(() => {
        setCopiedCaption(true);
        setTimeout(() => setCopiedCaption(false), 1800);
      });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Target Size & Aspect Ratio */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 16 }}>Video Size &amp; Platform Preset</h3>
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
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{PLATFORM_SPECS[platform].hint}</div>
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
            {cropToFill ? 'Smart Crop Fill' : 'Fit Whole Frame'}
          </button>
        </div>
      </div>

      {/* AI Auto-Edit */}
      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10, borderColor: 'rgba(123,136,255,0.45)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Sparkles size={17} style={{ color: 'var(--indigo)' }} />
          <h3 style={{ fontSize: 16 }}>AI Auto-Edit &amp; Resize</h3>
        </div>
        <div className="scroll-row">
          {(
            [
              { id: 'viral', label: 'Viral Pace' },
              { id: 'cinematic', label: 'Cinematic' },
              { id: 'vlog', label: 'Clean Vlog' },
              { id: 'montage', label: 'Montage' }
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip indigo ${vibe === item.id ? 'active' : ''}`}
              onClick={() => onSelectVibe(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={clipCount === 0 || isAutoEditing}
          onClick={onRunAiAutoEdit}
        >
          <Sparkles size={16} />
          {isAutoEditing ? 'Analyzing Clips & Auto-Editing...' : 'Run AI Auto-Edit'}
        </button>

        {aiSummary && (
          <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--coral)' }}>{aiSummary.title}</span>
              <span className="badge">{aiSummary.analyzedWithGemini ? 'Gemini AI' : 'On-Device AI'}</span>
            </div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Hook: &ldquo;{aiSummary.hook}&rdquo;</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{aiSummary.pacingSummary}</div>
            <div style={{ fontSize: 12 }}>
              {aiSummary.caption} <span style={{ color: 'var(--indigo)' }}>{aiSummary.hashtags.join(' ')}</span>
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleCopyMeta}
              style={{ alignSelf: 'flex-start', minHeight: 34, padding: '4px 10px' }}
            >
              {copiedCaption ? <Check size={14} /> : <Copy size={14} />}
              {copiedCaption ? 'Copied!' : 'Copy Title & Hashtags'}
            </button>
          </div>
        )}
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
            {isScanningHighlights ? 'Scanning...' : 'Detect Highlights'}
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
                <strong>Reels:</strong> {copyrightReport.reelsReadiness}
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
            Inspects audio tracks &amp; clip signals for background song or watermark risks before posting to Reels or YouTube.
          </p>
        )}
      </div>
    </div>
  );
};
