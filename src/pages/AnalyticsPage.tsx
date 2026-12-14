import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Download,
  Lightbulb,
  MessageSquarePlus,
  Send,
  Sparkles,
  ThumbsUp,
  Users
} from 'lucide-react';
import {
  buildStudioAnalyticsSnapshot,
  submitCreatorFeedback,
  submitFeatureRequest,
  voteFeatureRequest
} from '../services/analyticsService';
import { FeedbackItem, UserProfile } from '../types/editor';

interface AnalyticsPageProps {
  user: UserProfile | null;
  refreshKey: number;
  onRefresh: () => void;
  onReturnToEditor: () => void;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  user,
  refreshKey,
  onRefresh,
  onReturnToEditor
}) => {
  const snapshot = useMemo(() => buildStudioAnalyticsSnapshot(user), [user, refreshKey]);

  const [fbCategory, setFbCategory] = useState<FeedbackItem['category']>('praise');
  const [fbRating, setFbRating] = useState(5);
  const [fbMessage, setFbMessage] = useState('');
  const [fbSent, setFbSent] = useState(false);

  const [reqTitle, setReqTitle] = useState('');
  const [reqDesc, setReqDesc] = useState('');
  const [reqSent, setReqSent] = useState(false);

  const templateEntries = Object.entries(snapshot.templateUsage).sort((a, b) => b[1] - a[1]);
  const featureEntries = Object.entries(snapshot.featureUsage).sort((a, b) => b[1] - a[1]);
  const platformEntries = Object.entries(snapshot.exportsByPlatform).sort((a, b) => b[1] - a[1]);
  const maxDayExports = Math.max(1, ...snapshot.dailyExports.map((d) => d.count));

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbMessage.trim()) return;
    submitCreatorFeedback({
      userName: user?.name || 'Guest Creator',
      userEmail: user?.email || 'guest@local',
      category: fbCategory,
      rating: fbRating,
      message: fbMessage
    });
    setFbMessage('');
    setFbSent(true);
    onRefresh();
    setTimeout(() => setFbSent(false), 3000);
  };

  const handleSubmitFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    submitFeatureRequest({
      title: reqTitle,
      description: reqDesc,
      requestedBy: user?.name || 'Guest Creator'
    });
    setReqTitle('');
    setReqDesc('');
    setReqSent(true);
    onRefresh();
    setTimeout(() => setReqSent(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 1360, margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn btn-ghost" onClick={onReturnToEditor}>
            <ArrowLeft size={15} /> Back to Editor
          </button>
          <div>
            <h2 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={18} style={{ color: 'var(--cyan)' }} />
              Creator Studio Analytics &amp; Feedback
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Real telemetry from your studio sessions, exports, templates &amp; creator feature requests
            </div>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Download size={14} style={{ color: 'var(--coral)' }} /> Total Exported Reels
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{snapshot.totalExports}</div>
          <div style={{ fontSize: 11, color: 'var(--safe)' }}>HD / Full HD / 4K Renders</div>
        </div>

        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} style={{ color: 'var(--indigo)' }} /> AI Auto-Reels Built
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{snapshot.totalAutoEdits}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Super AI + Template Runs</div>
        </div>

        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Users size={14} style={{ color: 'var(--cyan)' }} /> Registered Accounts
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{snapshot.totalUsers}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Saved in local workspace</div>
        </div>

        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={14} style={{ color: 'var(--amber)' }} /> Tracked Events
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>{snapshot.activityLog.length}</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Live session actions</div>
        </div>
      </div>

      {/* Charts & Breakdowns */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 12 }}>
        {/* 7-Day Export Chart */}
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h3 style={{ fontSize: 15 }}>7-Day Export Activity</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 140, paddingTop: 12 }}>
            {snapshot.dailyExports.map((d) => {
              const hPct = Math.max(8, Math.round((d.count / maxDayExports) * 100));
              return (
                <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--cyan)' }}>{d.count}</span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 34,
                      height: `${hPct}%`,
                      borderRadius: '6px 6px 2px 2px',
                      background: d.count > 0 ? 'linear-gradient(180deg, var(--coral), var(--indigo))' : 'var(--surface-3)'
                    }}
                  />
                  <span style={{ fontSize: 9.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{d.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Most Used Templates */}
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <h3 style={{ fontSize: 15 }}>Most Used Templates</h3>
          {templateEntries.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              Apply any template in the studio or Templates Hub to start recording template analytics.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {templateEntries.slice(0, 6).map(([label, count]) => {
                const max = templateEntries[0][1] || 1;
                return (
                  <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ fontWeight: 600 }}>{label}</span>
                      <span className="font-mono" style={{ color: 'var(--coral)' }}>{count}×</span>
                    </div>
                    <div style={{ height: 7, borderRadius: 999, background: 'var(--surface-3)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.round((count / max) * 100)}%`, height: '100%', background: 'var(--coral)' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Popular Features & Platform Split */}
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <h3 style={{ fontSize: 15 }}>Popular Studio Features</h3>
          {featureEntries.length === 0 && platformEntries.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              Use AI Assistant, Captions, Brand Kit, or Exports to populate feature usage metrics.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {featureEntries.slice(0, 6).map(([feat, count]) => (
                <div key={feat} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '6px 9px', borderRadius: 8, background: 'var(--surface-2)' }}>
                  <span>{feat}</span>
                  <span className="badge safe">{count} uses</span>
                </div>
              ))}
              {platformEntries.length > 0 && (
                <div className="wrap-row" style={{ gap: 5, marginTop: 4 }}>
                  {platformEntries.map(([plat, cnt]) => (
                    <span key={plat} className="badge">{plat}: {cnt}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Feedback & Feature Request Forms */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 12 }}>
        <form onSubmit={handleSubmitFeedback} className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <MessageSquarePlus size={16} style={{ color: 'var(--coral)' }} />
            <h3 style={{ fontSize: 15 }}>Submit Creator Feedback</h3>
          </div>
          <div className="wrap-row" style={{ gap: 5 }}>
            {(['praise', 'improvement', 'bug'] as FeedbackItem['category'][]).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip ${fbCategory === cat ? 'active' : ''}`}
                onClick={() => setFbCategory(cat)}
              >
                {cat.toUpperCase()}
              </button>
            ))}
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`chip indigo ${fbRating >= star ? 'active' : ''}`}
                onClick={() => setFbRating(star)}
              >
                {star}★
              </button>
            ))}
          </div>
          <textarea
            className="input-field"
            rows={3}
            placeholder="Share what works great or what we can improve..."
            value={fbMessage}
            onChange={(e) => setFbMessage(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {fbSent ? (
              <span className="badge safe"><CheckCircle2 size={12} /> Saved to Admin Inbox!</span>
            ) : (
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Visible in Admin Feedback Inbox</span>
            )}
            <button type="submit" className="btn btn-primary" disabled={!fbMessage.trim()}>
              <Send size={13} /> Send Feedback
            </button>
          </div>
        </form>

        <form onSubmit={handleSubmitFeature} className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Lightbulb size={16} style={{ color: 'var(--amber)' }} />
            <h3 style={{ fontSize: 15 }}>Request a New Feature</h3>
          </div>
          <input
            type="text"
            className="input-field"
            placeholder="Feature title (e.g. Auto Arabic Lip-Sync)"
            value={reqTitle}
            onChange={(e) => setReqTitle(e.target.value)}
          />
          <textarea
            className="input-field"
            rows={2}
            placeholder="Describe how this helps your workflow..."
            value={reqDesc}
            onChange={(e) => setReqDesc(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {reqSent ? (
              <span className="badge safe"><CheckCircle2 size={12} /> Feature request added!</span>
            ) : (
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Creators can upvote requests below</span>
            )}
            <button type="submit" className="btn btn-secondary" disabled={!reqTitle.trim()}>
              <Send size={13} /> Submit Request
            </button>
          </div>

          {snapshot.featureRequests.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4, maxHeight: 160, overflowY: 'auto' }}>
              {snapshot.featureRequests.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    padding: '7px 9px',
                    borderRadius: 9,
                    background: 'var(--surface-2)'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{r.title}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{r.status.toUpperCase()} · by {r.requestedBy}</div>
                  </div>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => {
                      voteFeatureRequest(r.id);
                      onRefresh();
                    }}
                  >
                    <ThumbsUp size={11} /> {r.votes}
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default AnalyticsPage;
