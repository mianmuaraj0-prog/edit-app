import React, { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  Film,
  FolderOpen,
  History,
  ImagePlus,
  LogOut,
  Mail,
  RefreshCw,
  Save,
  Settings,
  Trash2,
  User,
  X
} from 'lucide-react';
import { fetchTikTokMediaLibrary, verifyUserEmailCode } from '../services/authService';
import { loadEmailLog } from '../services/emailService';
import {
  EmailNotificationRecord,
  ExportHistoryItem,
  ExportQuality,
  HeadlineLanguage,
  PLATFORM_SPECS,
  SavedProjectSnapshot,
  SavedReelTemplate,
  TargetPlatform,
  TikTokMediaItem,
  UserProfile,
  UserSettings
} from '../types/editor';
import { formatBytes, formatTime } from '../utils/formatters';

interface AccountModalProps {
  inlineMode?: boolean;
  user: UserProfile;
  projects: SavedProjectSnapshot[];
  templates: SavedReelTemplate[];
  exportsHistory: ExportHistoryItem[];
  settings: UserSettings;
  onClose?: () => void;
  onUserUpdated: (user: UserProfile) => void;
  onSignOut: () => void;
  onSaveCurrentProject: (name: string) => void;
  onLoadProject: (project: SavedProjectSnapshot) => void;
  onDeleteProject: (id: string) => void;
  onApplyTemplate: (tpl: SavedReelTemplate) => void;
  onSaveSettings: (settings: UserSettings) => void;
  onImportTikTokCover?: (item: TikTokMediaItem) => void;
}

const PROVIDER_LABEL: Record<UserProfile['provider'], string> = {
  tiktok: 'TikTok Creator',
  facebook: 'Facebook Account',
  google: 'Google Account',
  email: 'Email Account'
};

const QUALITY_CHOICES: Array<{ id: ExportQuality; label: string }> = [
  { id: 'hd', label: '720p HD' },
  { id: 'fhd', label: '1080p Full HD' },
  { id: 'qhd', label: '1440p QHD' },
  { id: '4k', label: '4K Ultra HD' }
];

const LANGUAGE_CHOICES: Array<{ id: HeadlineLanguage; label: string }> = [
  { id: 'bilingual', label: 'Urdu + English' },
  { id: 'urdu', label: 'Urdu' },
  { id: 'english', label: 'English' },
  { id: 'punjabi', label: 'Punjabi' },
  { id: 'arabic', label: 'Arabic' },
  { id: 'hindi', label: 'Hindi' }
];

export const AccountModal: React.FC<AccountModalProps> = ({
  inlineMode = false,
  user,
  projects,
  templates,
  exportsHistory,
  settings,
  onClose,
  onUserUpdated,
  onSignOut,
  onSaveCurrentProject,
  onLoadProject,
  onDeleteProject,
  onApplyTemplate,
  onSaveSettings,
  onImportTikTokCover
}) => {
  const [tab, setTab] = useState<'projects' | 'templates' | 'tiktok' | 'exports' | 'emails' | 'settings'>(
    user.provider === 'tiktok' ? 'tiktok' : 'projects'
  );
  const [projectName, setProjectName] = useState('');
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [tiktokItems, setTiktokItems] = useState<TikTokMediaItem[]>([]);
  const [tiktokLoading, setTiktokLoading] = useState(false);
  const [tiktokError, setTiktokError] = useState<string | null>(null);
  const emails: EmailNotificationRecord[] = loadEmailLog(user.email);

  const loadTikTokMedia = async () => {
    if (!user.tiktokAccessToken) return;
    setTiktokLoading(true);
    setTiktokError(null);
    try {
      const items = await fetchTikTokMediaLibrary(user.tiktokAccessToken);
      setTiktokItems(items);
    } catch (err) {
      setTiktokError(err instanceof Error ? err.message : 'Could not fetch TikTok media library.');
    } finally {
      setTiktokLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'tiktok' && user.provider === 'tiktok' && user.tiktokAccessToken && tiktokItems.length === 0) {
      loadTikTokMedia();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, user.id]);

  const handleVerifyEmail = () => {
    try {
      const updated = verifyUserEmailCode(user.email, verifyCodeInput);
      onUserUpdated(updated);
      setVerifyMsg('Email verified!');
    } catch (err) {
      setVerifyMsg(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const content = (
    <div
      className={inlineMode ? 'panel-card' : 'modal-box'}
      style={{
        maxWidth: inlineMode ? '100%' : 660,
        display: 'flex',
        flexDirection: 'column',
        gap: 12
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover' }} />
          ) : (
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                background: 'var(--indigo-soft)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <User size={20} style={{ color: 'var(--indigo)' }} />
            </div>
          )}
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
              {user.name}
              {user.emailVerified && <CheckCircle2 size={14} style={{ color: 'var(--safe)' }} />}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {user.email} · {PROVIDER_LABEL[user.provider]}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onSignOut}
            style={{ minHeight: 36, padding: '5px 12px', fontSize: 12 }}
          >
            <LogOut size={13} /> Sign Out
          </button>
          {!inlineMode && onClose && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              style={{ minHeight: 36, padding: '4px 8px' }}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Email verification prompt if unverified */}
      {!user.emailVerified && user.provider === 'email' && (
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
        <button type="button" className={`chip ${tab === 'tiktok' ? 'active' : ''}`} onClick={() => setTab('tiktok')}>
          <Film size={12} /> TikTok Library
        </button>
        <button type="button" className={`chip ${tab === 'exports' ? 'active' : ''}`} onClick={() => setTab('exports')}>
          <History size={12} /> Exports ({exportsHistory.length})
        </button>
        <button type="button" className={`chip indigo ${tab === 'emails' ? 'active' : ''}`} onClick={() => setTab('emails')}>
          <Mail size={12} /> Emails ({emails.length})
        </button>
        <button type="button" className={`chip ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
          <Settings size={12} /> Settings
        </button>
      </div>

      <div
        style={{
          maxHeight: inlineMode ? 'none' : 320,
          overflowY: inlineMode ? 'visible' : 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 8
        }}
      >
        {tab === 'projects' && (
          <>
            <div style={{ display: 'flex', gap: 7 }}>
              <input
                type="text"
                className="input-field"
                placeholder="Project name (e.g. Jummah Bayan Reel)..."
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                style={{ minHeight: 38 }}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={!projectName.trim()}
                onClick={() => {
                  onSaveCurrentProject(projectName.trim());
                  setProjectName('');
                }}
                style={{ minHeight: 38, whiteSpace: 'nowrap' }}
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
                        onClose?.();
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
              Save custom templates from the Templates page to access them in your account.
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
                    onClose?.();
                  }}
                  style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
                >
                  Use
                </button>
              </div>
            ))
          )
        )}

        {tab === 'tiktok' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Accessible creator media from TikTok Display API (`video.list` scope).
              </span>
              {user.tiktokAccessToken && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={loadTikTokMedia}
                  disabled={tiktokLoading}
                  style={{ minHeight: 32, padding: '4px 10px', fontSize: 12 }}
                >
                  <RefreshCw size={12} /> {tiktokLoading ? 'Loading...' : 'Refresh'}
                </button>
              )}
            </div>

            {!user.tiktokAccessToken ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', background: 'var(--surface-2)', padding: 12, borderRadius: 10 }}>
                Sign in with <strong>TikTok</strong> on the Account page to view your eligible creator library and import cover cards directly into your reel timeline.
              </div>
            ) : tiktokError ? (
              <div style={{ fontSize: 12, color: 'var(--amber)', background: 'var(--surface-2)', padding: 10, borderRadius: 10 }}>
                {tiktokError}
              </div>
            ) : tiktokItems.length === 0 && !tiktokLoading ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', background: 'var(--surface-2)', padding: 12, borderRadius: 10 }}>
                No public TikTok videos returned for this account yet.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 8 }}>
                {tiktokItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: 8,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6
                    }}
                  >
                    {item.coverImageUrl && (
                      <img
                        src={item.coverImageUrl}
                        alt={item.title}
                        style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 7 }}
                      />
                    )}
                    <div style={{ fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.title || 'TikTok Video'}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {formatTime(item.durationSec, true)} · TikTok Creator Clip
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {item.coverImageUrl && onImportTikTokCover && (
                        <button
                          type="button"
                          className="chip active"
                          onClick={() => onImportTikTokCover(item)}
                          style={{ flex: 1, justifyContent: 'center', fontSize: 11, minHeight: 30 }}
                        >
                          <ImagePlus size={11} /> Use Cover
                        </button>
                      )}
                      {item.shareUrl && (
                        <a
                          href={item.shareUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="chip"
                          style={{ textDecoration: 'none', minHeight: 30, fontSize: 11 }}
                        >
                          <ExternalLink size={11} /> View
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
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

        {tab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--surface-2)', padding: 12, borderRadius: 12 }}>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5 }}>Default Platform Format</div>
              <div className="wrap-row">
                {(Object.keys(PLATFORM_SPECS) as TargetPlatform[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip ${settings.defaultPlatform === p ? 'active' : ''}`}
                    onClick={() => onSaveSettings({ ...settings, defaultPlatform: p })}
                  >
                    {PLATFORM_SPECS[p].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5 }}>Default Export Quality</div>
              <div className="wrap-row">
                {QUALITY_CHOICES.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    className={`chip indigo ${settings.defaultQuality === q.id ? 'active' : ''}`}
                    onClick={() => onSaveSettings({ ...settings, defaultQuality: q.id })}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 5 }}>Default Caption & Headline Language</div>
              <div className="wrap-row">
                {LANGUAGE_CHOICES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className={`chip ${settings.defaultLanguage === l.id ? 'active' : ''}`}
                    onClick={() => onSaveSettings({ ...settings, defaultLanguage: l.id })}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="wrap-row">
              <button
                type="button"
                className={`chip indigo ${settings.autoDucking ? 'active' : ''}`}
                onClick={() => onSaveSettings({ ...settings, autoDucking: !settings.autoDucking })}
              >
                Auto Duck Music During Speech: {settings.autoDucking ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                className={`chip indigo ${settings.burnCaptionsByDefault ? 'active' : ''}`}
                onClick={() => onSaveSettings({ ...settings, burnCaptionsByDefault: !settings.burnCaptionsByDefault })}
              >
                Burn Captions by Default: {settings.burnCaptionsByDefault ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (inlineMode) return content;

  return <div className="modal-backdrop">{content}</div>;
};
