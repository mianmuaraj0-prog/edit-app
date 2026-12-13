import React from 'react';
import { CheckCircle2, Download, Film, History, Layers, Sparkles, Upload } from 'lucide-react';
import {
  ExportHistoryItem,
  ExportQuality,
  ExportResult,
  PLATFORM_SPECS,
  TargetPlatform
} from '../types/editor';
import { formatBytes, formatTime } from '../utils/formatters';

interface ExportPageProps {
  clipCount: number;
  totalDurationSec: number;
  platform: TargetPlatform;
  quality: ExportQuality;
  burnCaptions: boolean;
  exportProgress: { active: boolean; percent: number; stage: string };
  exportResult: ExportResult | null;
  exportsHistory: ExportHistoryItem[];
  userEmail?: string;
  onSelectPlatform: (p: TargetPlatform) => void;
  onSelectQuality: (q: ExportQuality) => void;
  onToggleBurnCaptions: () => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onUploadClick: () => void;
}

const FORMAT_CARDS: Array<{ id: TargetPlatform; label: string; ratio: string }> = [
  { id: 'shorts', label: 'YouTube Shorts', ratio: '9:16 Vertical' },
  { id: 'reels', label: 'Instagram Reels', ratio: '9:16 Vertical' },
  { id: 'tiktok', label: 'TikTok Video', ratio: '9:16 Vertical' },
  { id: 'facebook', label: 'Facebook Reels', ratio: '9:16 Vertical' },
  { id: 'youtube', label: 'YouTube / MP4', ratio: '16:9 Wide' }
];

const QUALITY_CARDS: Array<{ id: ExportQuality; label: string; sub: string }> = [
  { id: 'hd', label: '720p HD', sub: 'Fastest share' },
  { id: 'fhd', label: '1080p Full HD', sub: 'Recommended' },
  { id: 'qhd', label: '1440p QHD', sub: 'Crisp high-res' },
  { id: '4k', label: '4K Ultra HD', sub: 'Maximum detail' }
];

export const ExportPage: React.FC<ExportPageProps> = ({
  clipCount,
  totalDurationSec,
  platform,
  quality,
  burnCaptions,
  exportProgress,
  exportResult,
  exportsHistory,
  userEmail,
  onSelectPlatform,
  onSelectQuality,
  onToggleBurnCaptions,
  onStartExport,
  onCancelExport,
  onUploadClick
}) => {
  const spec = PLATFORM_SPECS[platform];
  const dim =
    quality === '4k'
      ? { w: spec.width4k, h: spec.height4k }
      : quality === 'qhd'
      ? { w: spec.widthQhd, h: spec.heightQhd }
      : quality === 'fhd'
      ? { w: spec.widthFhd, h: spec.heightFhd }
      : { w: spec.widthHd, h: spec.heightHd };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="tray-grid">
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Film size={16} style={{ color: 'var(--coral)' }} />
              <span style={{ fontSize: 15, fontWeight: 700 }}>Export Format &amp; Quality</span>
            </div>
            <span className="badge" style={{ color: 'var(--cyan)' }}>
              {dim.w}×{dim.h} MP4/WebM
            </span>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>1. Choose Platform / Format</div>
            <div className="wrap-row">
              {FORMAT_CARDS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  className={`chip ${platform === fmt.id ? 'active' : ''}`}
                  onClick={() => onSelectPlatform(fmt.id)}
                >
                  {fmt.label} ({fmt.ratio})
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>2. Choose Resolution</div>
            <div className="wrap-row">
              {QUALITY_CARDS.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  className={`chip indigo ${quality === q.id ? 'active' : ''}`}
                  onClick={() => onSelectQuality(q.id)}
                >
                  {q.label} · {q.sub}
                </button>
              ))}
            </div>
          </div>

          <div className="wrap-row">
            <button
              type="button"
              className={`chip indigo ${burnCaptions ? 'active' : ''}`}
              onClick={onToggleBurnCaptions}
            >
              <Layers size={12} /> Burn Animated Captions: {burnCaptions ? 'ON' : 'OFF'}
            </button>
            <span className="badge">
              Clips: {clipCount} · Length: {formatTime(totalDurationSec, true)}
            </span>
          </div>

          {clipCount === 0 ? (
            <button type="button" className="btn btn-secondary" onClick={onUploadClick} style={{ minHeight: 48 }}>
              <Upload size={16} /> Upload Video Clip First
            </button>
          ) : exportProgress.active ? (
            <div style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                <span>{exportProgress.stage}</span>
                <span className="font-mono">{exportProgress.percent}%</span>
              </div>
              <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-3)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${exportProgress.percent}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--coral), var(--indigo))',
                    transition: 'width 0.2s ease'
                  }}
                />
              </div>
              <button type="button" className="btn btn-danger" onClick={onCancelExport} style={{ alignSelf: 'flex-end', minHeight: 36 }}>
                Cancel Export
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary"
              onClick={onStartExport}
              style={{ minHeight: 48, fontSize: 15 }}
            >
              <Sparkles size={17} /> Export {spec.shortLabel} ({quality.toUpperCase()})
            </button>
          )}
        </div>

        {/* Ready Output Preview & Download */}
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 15, fontWeight: 700 }}>
            <Download size={16} style={{ color: 'var(--safe)' }} /> Rendered Video &amp; Download
          </div>

          {exportResult ? (
            <>
              <video
                src={exportResult.blobUrl}
                controls
                playsInline
                style={{ width: '100%', maxHeight: 280, borderRadius: 12, background: '#000' }}
              />
              <div className="wrap-row">
                <span className="badge safe">
                  <CheckCircle2 size={11} /> Ready
                </span>
                <span className="badge">
                  {exportResult.width}×{exportResult.height}
                </span>
                <span className="badge">{formatTime(exportResult.durationSec, true)}</span>
                <span className="badge">{formatBytes(exportResult.sizeBytes)}</span>
                {userEmail && (
                  <span className="badge" style={{ color: 'var(--cyan)' }}>
                    Notified: {userEmail}
                  </span>
                )}
              </div>
              <a
                href={exportResult.blobUrl}
                download={exportResult.fileName}
                className="btn btn-primary"
                style={{ textDecoration: 'none', minHeight: 46 }}
              >
                <Download size={16} /> Download {exportResult.fileName}
              </a>
            </>
          ) : (
            <div style={{ background: 'var(--surface-2)', padding: 14, borderRadius: 12, fontSize: 13, color: 'var(--text-muted)' }}>
              Choose your format and quality (720p, 1080p, 1440p, or 4K), then press Export to render your finished reel with music, auto-ducking, frames, and captions.
            </div>
          )}

          {exportsHistory.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>
                <History size={13} /> Recent Exports
              </div>
              {exportsHistory.slice(0, 4).map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'var(--surface-2)',
                    padding: '6px 9px',
                    borderRadius: 9,
                    fontSize: 11
                  }}
                >
                  <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '58%' }}>
                    {ex.fileName}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {ex.quality.toUpperCase()} · {formatBytes(ex.sizeBytes)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExportPage;
