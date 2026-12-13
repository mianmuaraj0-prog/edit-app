import React, { useState } from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  FolderOpen,
  History,
  LogOut,
  Mail,
  Save,
  Trash2,
  User,
  X
} from 'lucide-react';
import { verifyUserEmailCode } from '../services/authService';
import { loadEmailLog } from '../services/emailService';
import {
  EmailNotificationRecord,
  ExportHistoryItem,
  SavedProjectSnapshot,
  SavedReelTemplate,
  UserProfile
} from '../types/editor';
import { formatBytes, formatTime } from '../utils/formatters';

interface AccountModalProps {
  user: UserProfile;
  projects: SavedProjectSnapshot[];
  templates: SavedReelTemplate[];
  exportsHistory: ExportHistoryItem[];
  onClose: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onSignOut: () => void;
  onSaveCurrentProject: (name: string) => void;
  onLoadProject: (project: SavedProjectSnapshot) => void;
  onDeleteProject: (id: string) => void;
  onApplyTemplate: (tpl: SavedReelTemplate) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  user,
  projects,
  templates,
  exportsHistory,
  onClose,
  onUserUpdated,
  onSignOut,
  onSaveCurrentProject,
  onLoadProject,
  onDeleteProject,
  onApplyTemplate
}) => {
  const [tab, setTab] = useState<'projects' | 'templates' | 'exports' | 'emails'>('projects');
  const [projectName, setProjectName] = useState('');
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const emails: EmailNotificationRecord[] = loadEmailLog(user.email);

  const handleVerifyEmail = () => {
    try {
      const updated = verifyUserEmailCode(user.email, verifyCodeInput);
      onUserUpdated(updated);
      setVerifyMsg('Email verified!');
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-box" style={{ maxWidth: 620, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} style={{ width: 38, height: 38, borderRadius: '50%' }} />
            ) : (
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: 'var(--indigo-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <User size={18} style={{ color: 'var(--indigo)' }} />
              </div>
            )}
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                {user.name}
                {user.emailVerified && <CheckCircle2 size={14} style={{ color: 'var(--safe)' }} />}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {user.email} · {user.provider === 'google' ? 'Google Account' : 'Email Account'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onSignOut}
              style={{ minHeight: 34, padding: '4px 10px', fontSize: 12 }}
            >
              <LogOut size={13} /> Sign Out
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              style={{ minHeight: 34, padding: '4px 8px' }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Email verification prompt if unverified */}
        {!user.emailVerified && (
          <div style={{ background: 'var(--surface-2)', padding: 9, borderRadius: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, color: 'var(--amber)' }}>
              Verify your email — enter the 6-digit code from your Verification Email ({user.verificationCode ? `Code: ${user.verificationCode}` : 'see Emails tab'}).
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="input-field"
                placeholder="6-digit verification code"
                value={verifyCodeInput}
                onChange={(e) => setVerifyCodeInput(e.target.value)}
                style={{ minHeight: 34 }}
              />
              <button type="button" className="btn btn-secondary" onClick={handleVerifyEmail} style={{ minHeight: 34 }}>
                Verify
              </button>
            </div>
            {verifyMsg && <div style={{ fontSize: 11, color: 'var(--cyan)' }}>{verifyMsg}</div>}
          </div>
        )}

        {/* Section Tabs */}
        <div className="wrap-row">
          <button type="button" className={`chip ${tab === 'projects' ? 'active' : ''}`} onClick={() => setTab('projects')}>
            <FolderOpen size={12} /> Projects ({projects.length})
          </button>
          <button type="button" className={`chip indigo ${tab === 'templates' ? 'active' : ''}`} onClick={() => setTab('templates')}>
            <BookmarkCheck size={12} /> Templates ({templates.length})
          </button>
          <button type="button" className={`chip ${tab === 'exports' ? 'active' : ''}`} onClick={() => setTab('exports')}>
            <History size={12} /> Exports ({exportsHistory.length})
          </button>
          <button type="button" className={`chip indigo ${tab === 'emails' ? 'active' : ''}`} onClick={() => setTab('emails')}>
            <Mail size={12} /> Emails ({emails.length})
          </button>
        </div>

        <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {tab === 'projects' && (
            <>
              <div style={{ display: 'flex', gap: 7 }}>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Project name (e.g. Jummah Bayan Reel)..."
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  style={{ minHeight: 36 }}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!projectName.trim()}
                  onClick={() => {
                    onSaveCurrentProject(projectName.trim());
                    setProjectName('');
                  }}
                  style={{ minHeight: 36, whiteSpace: 'nowrap' }}
                >
                  <Save size={14} /> Save Current
                </button>
              </div>
              {projects.length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  No saved projects yet. Save your frame, banners, captions, and background setup here!
                </div>
              ) : (
                projects.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'var(--surface-2)',
                      padding: '8px 10px',
                      borderRadius: 10
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{p.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {p.platform.toUpperCase()} · {p.styleMode} · {new Date(p.savedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          onLoadProject(p);
                          onClose();
                        }}
                        style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => onDeleteProject(p.id)}
                        style={{ minHeight: 32, padding: '4px 8px' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {tab === 'templates' && (
            templates.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Save custom templates from the Templates panel to access them in your account.
              </div>
            ) : (
              templates.map((t) => (
                <div
                  key={t.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'var(--surface-2)',
                    padding: '8px 10px',
                    borderRadius: 10
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{t.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {t.platform.toUpperCase()} · {t.styleMode}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      onApplyTemplate(t);
                      onClose();
                    }}
                    style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
                  >
                    Use
                  </button>
                </div>
              ))
            )
          )}

          {tab === 'exports' && (
            exportsHistory.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Completed exports and email delivery notifications will appear here.
              </div>
            ) : (
              exportsHistory.map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'var(--surface-2)',
                    padding: '8px 10px',
                    borderRadius: 10
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{ex.fileName}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {ex.platform.toUpperCase()} · {ex.quality.toUpperCase()} · {formatTime(ex.durationSec, true)} · {formatBytes(ex.sizeBytes)}
                    </div>
                  </div>
                  <span className="badge" style={{ color: 'var(--safe)', background: 'var(--safe-soft)' }}>
                    {ex.emailNotified ? 'Email Sent' : 'Exported'}
                  </span>
                </div>
              ))
            )
          )}

          {tab === 'emails' && (
            emails.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No email notifications yet.</div>
            ) : (
              emails.map((em) => (
                <div
                  key={em.id}
                  style={{
                    background: 'var(--surface-2)',
                    padding: '8px 10px',
                    borderRadius: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{em.subject}</span>
                    <span className="badge" style={{ fontSize: 10, color: em.deliveryMode === 'live_api' ? 'var(--safe)' : 'var(--amber)' }}>
                      {em.deliveryMode === 'live_api' ? 'Live Email' : 'Preview Inbox'}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{em.previewText}</div>
                  <div style={{ fontSize: 10, color: 'var(--cyan)' }}>{em.statusNote}</div>
                </div>
              ))
            )
          )}
        </div>
      </div>
    </div>
  );
};
