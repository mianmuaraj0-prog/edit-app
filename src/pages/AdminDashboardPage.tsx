import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Download,
  Lightbulb,
  MessageSquare,
  Shield,
  ThumbsUp,
  Users
} from 'lucide-react';
import {
  buildStudioAnalyticsSnapshot,
  toggleFeedbackResolved,
  updateFeatureRequestStatus,
  voteFeatureRequest
} from '../services/analyticsService';
import { FeatureRequestItem, UserProfile } from '../types/editor';
import { formatBytes } from '../utils/formatters';

interface AdminDashboardPageProps {
  user: UserProfile | null;
  refreshKey: number;
  onRefresh: () => void;
  onReturnToEditor: () => void;
}

type AdminTab = 'overview' | 'users' | 'exports' | 'feedback' | 'requests' | 'activity';

const REQUEST_STATUSES: FeatureRequestItem['status'][] = [
  'pending',
  'planned',
  'in_progress',
  'shipped'
];

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  user,
  refreshKey,
  onRefresh,
  onReturnToEditor
}) => {
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const snapshot = useMemo(() => buildStudioAnalyticsSnapshot(user), [user, refreshKey]);

  const templateEntries = Object.entries(snapshot.templateUsage).sort((a, b) => b[1] - a[1]);
  const featureEntries = Object.entries(snapshot.featureUsage).sort((a, b) => b[1] - a[1]);
  const maxDayExports = Math.max(1, ...snapshot.dailyExports.map((d) => d.count));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 1380, margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div className="panel-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn btn-ghost" onClick={onReturnToEditor}>
            <ArrowLeft size={15} /> Back to Editor
          </button>
          <div>
            <h2 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shield size={18} style={{ color: 'var(--indigo)' }} />
              ClipCraft AI Ultimate — Admin Command Center
            </h2>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Live user registry, export audit log, template usage, feedback inbox &amp; roadmap requests
            </div>
          </div>
        </div>

        <div className="wrap-row" style={{ gap: 5 }}>
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'users', label: `Users (${snapshot.totalUsers})` },
              { id: 'exports', label: `Exports (${snapshot.totalExports})` },
              { id: 'feedback', label: `Feedback (${snapshot.feedbackList.length})` },
              { id: 'requests', label: `Feature Requests (${snapshot.featureRequests.length})` },
              { id: 'activity', label: 'Activity Log' }
            ] as Array<{ id: AdminTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`chip indigo ${adminTab === t.id ? 'active' : ''}`}
              onClick={() => setAdminTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview */}
      {adminTab === 'overview' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            <div className="panel-card">
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Users size={14} style={{ color: 'var(--cyan)' }} /> Total Users
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{snapshot.totalUsers}</div>
            </div>
            <div className="panel-card">
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Download size={14} style={{ color: 'var(--coral)' }} /> Total Exported Videos
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{snapshot.totalExports}</div>
            </div>
            <div className="panel-card">
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <MessageSquare size={14} style={{ color: 'var(--safe)' }} /> Feedback Messages
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{snapshot.feedbackList.length}</div>
            </div>
            <div className="panel-card">
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lightbulb size={14} style={{ color: 'var(--amber)' }} /> Feature Requests
              </div>
              <div style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>{snapshot.featureRequests.length}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              <h3 style={{ fontSize: 15 }}>Daily Export Growth (7 Days)</h3>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 135 }}>
                {snapshot.dailyExports.map((d) => {
                  const pct = Math.max(8, Math.round((d.count / maxDayExports) * 100));
                  return (
                    <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: 10.5, fontWeight: 700 }}>{d.count}</span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: 32,
                          height: `${pct}%`,
                          borderRadius: '6px 6px 2px 2px',
                          background: d.count > 0 ? 'var(--safe)' : 'var(--surface-3)'
                        }}
                      />
                      <span style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>{d.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ fontSize: 15 }}>Most Used Templates</h3>
              {templateEntries.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>No template runs recorded yet.</p>
              ) : (
                templateEntries.slice(0, 6).map(([name, cnt]) => (
                  <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 9px', borderRadius: 8, background: 'var(--surface-2)', fontSize: 12 }}>
                    <span>{name}</span>
                    <span className="badge">{cnt} runs</span>
                  </div>
                ))
              )}
            </div>

            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ fontSize: 15 }}>Popular Features</h3>
              {featureEntries.length === 0 ? (
                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>No feature actions recorded yet.</p>
              ) : (
                featureEntries.slice(0, 6).map(([name, cnt]) => (
                  <div key={name} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 9px', borderRadius: 8, background: 'var(--surface-2)', fontSize: 12 }}>
                    <span>{name}</span>
                    <span className="badge safe">{cnt} uses</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {/* Users Table */}
      {adminTab === 'users' && (
        <div className="panel-card" style={{ overflowX: 'auto' }}>
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Registered Creator Accounts</h3>
          {snapshot.registeredUsers.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
              No registered accounts yet. Sign up or connect Google/TikTok/Facebook in Account settings.
            </p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 6px' }}>Name</th>
                  <th style={{ padding: '8px 6px' }}>Email</th>
                  <th style={{ padding: '8px 6px' }}>Provider</th>
                  <th style={{ padding: '8px 6px' }}>Verified</th>
                  <th style={{ padding: '8px 6px' }}>Joined</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.registeredUsers.map((u) => (
                  <tr key={u.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 6px', fontWeight: 700 }}>{u.name}</td>
                    <td style={{ padding: '8px 6px' }}>{u.email}</td>
                    <td style={{ padding: '8px 6px' }}>
                      <span className="badge">{u.provider.toUpperCase()}</span>
                    </td>
                    <td style={{ padding: '8px 6px' }}>
                      <span className={`badge ${u.emailVerified ? 'safe' : 'caution'}`}>
                        {u.emailVerified ? 'Verified' : 'Pending'}
                      </span>
                    </td>
                    <td style={{ padding: '8px 6px', color: 'var(--text-muted)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Exports Table */}
      {adminTab === 'exports' && (
        <div className="panel-card" style={{ overflowX: 'auto' }}>
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Exported Video Log</h3>
          {snapshot.allExports.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
              No exported videos recorded yet. Export a reel from the Export view to log renders here.
            </p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '8px 6px' }}>File</th>
                  <th style={{ padding: '8px 6px' }}>Platform</th>
                  <th style={{ padding: '8px 6px' }}>Quality</th>
                  <th style={{ padding: '8px 6px' }}>Size</th>
                  <th style={{ padding: '8px 6px' }}>Exported</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.allExports.map((ex) => (
                  <tr key={ex.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 6px', fontWeight: 600 }}>{ex.fileName}</td>
                    <td style={{ padding: '8px 6px' }}>{ex.platform.toUpperCase()}</td>
                    <td style={{ padding: '8px 6px' }}>
                      <span className="badge safe">{ex.quality.toUpperCase()}</span>
                    </td>
                    <td style={{ padding: '8px 6px' }}>{formatBytes(ex.sizeBytes)}</td>
                    <td style={{ padding: '8px 6px', color: 'var(--text-muted)' }}>
                      {new Date(ex.exportedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Feedback Inbox */}
      {adminTab === 'feedback' && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <h3 style={{ fontSize: 15 }}>User Feedback Inbox</h3>
          {snapshot.feedbackList.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
              No feedback submitted yet. Creators can submit feedback from the Analytics section.
            </p>
          ) : (
            snapshot.feedbackList.map((fb) => (
              <div
                key={fb.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 11,
                  background: 'var(--surface-2)',
                  border: fb.resolved ? '1px solid var(--safe)' : '1px solid var(--border)'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{fb.userName}</span>
                    <span className="badge">{fb.category.toUpperCase()}</span>
                    <span className="badge safe">{fb.rating}★</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {new Date(fb.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, marginTop: 4 }}>{fb.message}</div>
                </div>
                <button
                  type="button"
                  className={`chip ${fb.resolved ? 'active' : ''}`}
                  onClick={() => {
                    toggleFeedbackResolved(fb.id);
                    onRefresh();
                  }}
                >
                  <CheckCircle2 size={12} /> {fb.resolved ? 'Resolved' : 'Mark Resolved'}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Feature Requests */}
      {adminTab === 'requests' && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <h3 style={{ fontSize: 15 }}>Feature Requests &amp; Roadmap</h3>
          {snapshot.featureRequests.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
              No feature requests yet. Submit one in the Analytics &amp; Feedback view.
            </p>
          ) : (
            snapshot.featureRequests.map((req) => (
              <div
                key={req.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 11,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{req.title}</div>
                  {req.description && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{req.description}</div>
                  )}
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
                    Requested by {req.requestedBy} · {new Date(req.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="wrap-row" style={{ gap: 5 }}>
                  <button
                    type="button"
                    className="chip"
                    onClick={() => {
                      voteFeatureRequest(req.id);
                      onRefresh();
                    }}
                  >
                    <ThumbsUp size={11} /> {req.votes}
                  </button>
                  {REQUEST_STATUSES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`chip indigo ${req.status === st ? 'active' : ''}`}
                      onClick={() => {
                        updateFeatureRequestStatus(req.id, st);
                        onRefresh();
                      }}
                    >
                      {st.replace('_', ' ').toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Activity Log */}
      {adminTab === 'activity' && (
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Activity size={16} style={{ color: 'var(--cyan)' }} />
            <h3 style={{ fontSize: 15 }}>Live Studio Activity Log</h3>
          </div>
          {snapshot.activityLog.length === 0 ? (
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>No studio events recorded yet.</p>
          ) : (
            snapshot.activityLog.map((act) => (
              <div
                key={act.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 10px',
                  borderRadius: 9,
                  background: 'var(--surface-2)',
                  fontSize: 12
                }}
              >
                <div>
                  <span style={{ fontWeight: 700, color: 'var(--coral)' }}>{act.actor}</span> ·{' '}
                  <span style={{ fontWeight: 600 }}>{act.action}</span>{' '}
                  <span style={{ color: 'var(--text-muted)' }}>({act.detail})</span>
                </div>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {new Date(act.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
