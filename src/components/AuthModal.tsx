import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, LogIn, Mail, UserPlus, X } from 'lucide-react';
import {
  completePasswordReset,
  getStoredFacebookAppId,
  getStoredGoogleClientId,
  getStoredTikTokClientKey,
  loadGoogleGsiScript,
  requestPasswordReset,
  setStoredFacebookAppId,
  setStoredGoogleClientId,
  setStoredTikTokClientKey,
  signInWithEmail,
  signInWithFacebook,
  signInWithGoogleCredentialJwt,
  signUpWithEmail,
  startTikTokOAuth
} from '../services/authService';
import { UserProfile } from '../types/editor';

interface AuthPanelProps {
  inlineMode?: boolean;
  onClose?: () => void;
  onAuthenticated: (user: UserProfile, infoMessage: string) => void;
}

type AuthTab = 'signin' | 'signup' | 'forgot';

export const AuthModal: React.FC<AuthPanelProps> = ({ inlineMode = false, onClose, onAuthenticated }) => {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSentInfo, setResetSentInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [googleClientId, setGoogleClientId] = useState(getStoredGoogleClientId());
  const [facebookAppId, setFacebookAppId] = useState(getStoredFacebookAppId());
  const [tiktokClientKey, setTiktokClientKey] = useState(getStoredTikTokClientKey());
  const [openSocialSetup, setOpenSocialSetup] = useState<'google' | 'facebook' | 'tiktok' | null>(null);
  const [googleBtnReady, setGoogleBtnReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const cid = googleClientId.trim();
    if (!cid || !googleBtnRef.current) {
      setGoogleBtnReady(false);
      return;
    }

    let cancelled = false;
    loadGoogleGsiScript()
      .then(() => {
        if (cancelled || !googleBtnRef.current) return;
        const w = window as unknown as {
          google?: {
            accounts?: {
              id?: {
                initialize: (cfg: {
                  client_id: string;
                  callback: (resp: { credential?: string }) => void;
                }) => void;
                renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
              };
            };
          };
        };
        const gsi = w.google?.accounts?.id;
        if (!gsi) return;
        gsi.initialize({
          client_id: cid,
          callback: (resp) => {
            if (resp.credential) {
              try {
                const profile = signInWithGoogleCredentialJwt(resp.credential);
                onAuthenticated(profile, `Signed in with Google as ${profile.name}`);
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
              }
            }
          }
        });
        googleBtnRef.current.innerHTML = '';
        gsi.renderButton(googleBtnRef.current, {
          theme: 'filled_black',
          size: 'large',
          width: 340,
          text: 'continue_with'
        });
        setGoogleBtnReady(true);
      })
      .catch(() => setGoogleBtnReady(false));

    return () => {
      cancelled = true;
    };
  }, [googleClientId, onAuthenticated]);

  const handleTikTokSignIn = async () => {
    setError(null);
    if (!tiktokClientKey.trim()) {
      setOpenSocialSetup((s) => (s === 'tiktok' ? null : 'tiktok'));
      return;
    }
    setBusy(true);
    try {
      await startTikTokOAuth(tiktokClientKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'TikTok OAuth failed.');
      setBusy(false);
    }
  };

  const handleFacebookSignIn = async () => {
    setError(null);
    if (!facebookAppId.trim()) {
      setOpenSocialSetup((s) => (s === 'facebook' ? null : 'facebook'));
      return;
    }
    setBusy(true);
    try {
      const profile = await signInWithFacebook(facebookAppId);
      onAuthenticated(profile, `Signed in with Facebook as ${profile.name}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Facebook Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = await signInWithEmail(email, password);
      onAuthenticated(user, `Welcome back, ${user.name}!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await signUpWithEmail(name, email, password);
      onAuthenticated(
        res.user,
        `Account created! Welcome & Verification emails prepared (Code: ${res.verificationCode}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestReset = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await requestPasswordReset(email);
      setResetSentInfo(`Reset code sent (${res.statusNote}). Preview Code: ${res.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset code.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = await completePasswordReset(email, resetCode, newPassword);
      onAuthenticated(user, 'Password updated and signed in!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setBusy(false);
    }
  };

  const cardContent = (
    <div
      className={inlineMode ? 'panel-card' : 'modal-box'}
      style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: inlineMode ? 620 : 480, width: '100%' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: 18 }}>Creator Sign In · TikTok, Google, Facebook &amp; Email</h3>
        {onClose && !inlineMode && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            style={{ minHeight: 34, padding: '4px 8px' }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Social OAuth Integrations: TikTok, Google, Facebook */}
      <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {googleClientId.trim() ? (
          <div ref={googleBtnRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 40 }} />
        ) : null}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 7 }}>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={handleTikTokSignIn}
            style={{ borderColor: '#2ad4e8', color: '#e6fcff' }}
          >
            🎵 Sign in with TikTok
          </button>

          {!googleBtnReady && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setOpenSocialSetup((s) => (s === 'google' ? null : 'google'))}
            >
              <LogIn size={14} /> Sign in with Google
            </button>
          )}

          <button
            type="button"
            className="btn btn-ghost"
            disabled={busy}
            onClick={handleFacebookSignIn}
            style={{ borderColor: '#38bdf8', color: '#e0f2fe' }}
          >
            📘 Sign in with Facebook
          </button>
        </div>

        {openSocialSetup === 'tiktok' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Enter your TikTok Login Kit Client Key (or set <code>VITE_TIKTOK_CLIENT_KEY</code>, <code>TIKTOK_CLIENT_KEY</code> &amp; <code>TIKTOK_CLIENT_SECRET</code> in Vercel) to connect TikTok OAuth &amp; media library:
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="input-field"
                placeholder="TikTok Client Key..."
                value={tiktokClientKey}
                onChange={(e) => setTiktokClientKey(e.target.value)}
                style={{ minHeight: 34 }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setStoredTikTokClientKey(tiktokClientKey);
                  setOpenSocialSetup(null);
                }}
                style={{ minHeight: 34 }}
              >
                Save Key
              </button>
            </div>
          </div>
        )}

        {openSocialSetup === 'google' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Paste your Google OAuth Web Client ID (or set <code>VITE_GOOGLE_CLIENT_ID</code> in Vercel) to enable 1-Tap Google Sign-In:
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="input-field"
                placeholder="xxxx.apps.googleusercontent.com"
                value={googleClientId}
                onChange={(e) => setGoogleClientId(e.target.value)}
                style={{ minHeight: 34 }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setStoredGoogleClientId(googleClientId);
                  setOpenSocialSetup(null);
                }}
                style={{ minHeight: 34 }}
              >
                Apply
              </button>
            </div>
          </div>
        )}

        {openSocialSetup === 'facebook' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4 }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Paste your Facebook App ID (or set <code>VITE_FACEBOOK_APP_ID</code> in Vercel) to sign in with Facebook:
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="input-field"
                placeholder="Facebook App ID..."
                value={facebookAppId}
                onChange={(e) => setFacebookAppId(e.target.value)}
                style={{ minHeight: 34 }}
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setStoredFacebookAppId(facebookAppId);
                  setOpenSocialSetup(null);
                }}
                style={{ minHeight: 34 }}
              >
                Save ID
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mode Tabs */}
      <div className="wrap-row">
        <button
          type="button"
          className={`chip ${tab === 'signin' ? 'active' : ''}`}
          onClick={() => {
            setTab('signin');
            setError(null);
          }}
        >
          <LogIn size={12} /> Email Sign In
        </button>
        <button
          type="button"
          className={`chip indigo ${tab === 'signup' ? 'active' : ''}`}
          onClick={() => {
            setTab('signup');
            setError(null);
          }}
        >
          <UserPlus size={12} /> Create Account
        </button>
        <button
          type="button"
          className={`chip ${tab === 'forgot' ? 'active' : ''}`}
          onClick={() => {
            setTab('forgot');
            setError(null);
          }}
        >
          <KeyRound size={12} /> Forgot Password
        </button>
      </div>

      {error && (
        <div style={{ fontSize: 12, color: 'var(--crimson)', background: 'var(--crimson-soft)', padding: '7px 10px', borderRadius: 8 }}>
          {error}
        </div>
      )}

      {tab === 'signin' && (
        <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <input
            type="email"
            className="input-field"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            className="input-field"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <LogIn size={15} /> {busy ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      )}

      {tab === 'signup' && (
        <form onSubmit={handleSignUp} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <input
            type="text"
            className="input-field"
            placeholder="Your Name / Channel Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            type="email"
            className="input-field"
            placeholder="Email address (for Welcome & Export notices)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            className="input-field"
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <UserPlus size={15} /> {busy ? 'Creating Account...' : 'Create Account & Send Welcome Email'}
          </button>
        </form>
      )}

      {tab === 'forgot' && (
        <form onSubmit={handleCompleteReset} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', gap: 7 }}>
            <input
              type="email"
              className="input-field"
              placeholder="Registered email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleRequestReset}
              disabled={busy || !email.trim()}
              style={{ whiteSpace: 'nowrap' }}
            >
              <Mail size={14} /> Send Code
            </button>
          </div>
          {resetSentInfo && (
            <div style={{ fontSize: 11, color: 'var(--safe)', background: 'var(--safe-soft)', padding: '6px 9px', borderRadius: 8 }}>
              {resetSentInfo}
            </div>
          )}
          <input
            type="text"
            className="input-field"
            placeholder="6-digit reset code"
            value={resetCode}
            onChange={(e) => setResetCode(e.target.value)}
            required
          />
          <input
            type="password"
            className="input-field"
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <KeyRound size={15} /> Reset Password &amp; Sign In
          </button>
        </form>
      )}
    </div>
  );

  if (inlineMode) {
    return cardContent;
  }
  return <div className="modal-backdrop">{cardContent}</div>;
};
