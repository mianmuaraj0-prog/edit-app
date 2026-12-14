import {
  ExportHistoryItem,
  SavedProjectSnapshot,
  TikTokMediaItem,
  UserProfile,
  UserSettings
} from '../types/editor';
import {
  sendPasswordResetEmail,
  sendWelcomeAndVerificationEmails
} from './emailService';

interface StoredCredentialUser {
  profile: UserProfile;
  passwordHash?: string;
  salt?: string;
  resetCode?: string;
}

const USERS_DB_KEY = 'clipcraft_users_db_v1';
const SESSION_USER_KEY = 'clipcraft_active_user_v1';
const GOOGLE_CLIENT_ID_KEY = 'clipcraft_google_client_id_v1';
const FACEBOOK_APP_ID_KEY = 'clipcraft_facebook_app_id_v1';
const TIKTOK_CLIENT_KEY_STORAGE = 'clipcraft_tiktok_client_key_v1';
const TIKTOK_PKCE_VERIFIER_KEY = 'clipcraft_tiktok_pkce_verifier_v1';
const TIKTOK_OAUTH_STATE_KEY = 'clipcraft_tiktok_oauth_state_v1';
const PROJECTS_PREFIX = 'clipcraft_projects_v1_';
const EXPORTS_PREFIX = 'clipcraft_exports_v1_';
const SETTINGS_PREFIX = 'clipcraft_settings_v1_';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  defaultPlatform: 'reels',
  defaultQuality: 'fhd',
  defaultLanguage: 'bilingual',
  autoDucking: true,
  burnCaptionsByDefault: true,
  proxyQuality: '360p',
  snapTimeline: true
};

function loadUsersMap(): Record<string, StoredCredentialUser> {
  try {
    const raw = window.localStorage.getItem(USERS_DB_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, StoredCredentialUser>;
  } catch {
    return {};
  }
}

function saveUsersMap(map: Record<string, StoredCredentialUser>) {
  try {
    window.localStorage.setItem(USERS_DB_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function getActiveUser(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

function setActiveUser(profile: UserProfile | null) {
  try {
    if (profile) {
      window.localStorage.setItem(SESSION_USER_KEY, JSON.stringify(profile));
    } else {
      window.localStorage.removeItem(SESSION_USER_KEY);
    }
  } catch {
    // ignore
  }
}

export function getStoredGoogleClientId(): string {
  const envId = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GOOGLE_CLIENT_ID;
  if (envId && envId.trim()) return envId.trim();
  try {
    return window.localStorage.getItem(GOOGLE_CLIENT_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredGoogleClientId(clientId: string) {
  try {
    if (clientId.trim()) {
      window.localStorage.setItem(GOOGLE_CLIENT_ID_KEY, clientId.trim());
    } else {
      window.localStorage.removeItem(GOOGLE_CLIENT_ID_KEY);
    }
  } catch {
    // ignore
  }
}

export function getStoredFacebookAppId(): string {
  const envId = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_FACEBOOK_APP_ID;
  if (envId && envId.trim()) return envId.trim();
  try {
    return window.localStorage.getItem(FACEBOOK_APP_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredFacebookAppId(appId: string) {
  try {
    if (appId.trim()) {
      window.localStorage.setItem(FACEBOOK_APP_ID_KEY, appId.trim());
    } else {
      window.localStorage.removeItem(FACEBOOK_APP_ID_KEY);
    }
  } catch {
    // ignore
  }
}

export function getStoredTikTokClientKey(): string {
  const envKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_TIKTOK_CLIENT_KEY;
  if (envKey && envKey.trim()) return envKey.trim();
  try {
    return window.localStorage.getItem(TIKTOK_CLIENT_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setStoredTikTokClientKey(clientKey: string) {
  try {
    if (clientKey.trim()) {
      window.localStorage.setItem(TIKTOK_CLIENT_KEY_STORAGE, clientKey.trim());
    } else {
      window.localStorage.removeItem(TIKTOK_CLIENT_KEY_STORAGE);
    }
  } catch {
    // ignore
  }
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSixDigitCode(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string
): Promise<{ user: UserProfile; verificationCode: string; emailDeliveryNote: string }> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (!name.trim()) {
    throw new Error('Please enter your name.');
  }
  if (password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const db = loadUsersMap();
  if (db[normalized]) {
    throw new Error('An account with this email already exists. Please Sign In.');
  }

  const salt = crypto.randomUUID();
  const passwordHash = await hashPassword(password, salt);
  const verificationCode = generateSixDigitCode();

  const profile: UserProfile = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalized,
    provider: 'email',
    emailVerified: false,
    verificationCode,
    createdAt: Date.now()
  };

  db[normalized] = { profile, passwordHash, salt };
  saveUsersMap(db);
  setActiveUser(profile);

  const records = await sendWelcomeAndVerificationEmails(profile.name, profile.email, verificationCode);
  const lastNote = records[1]?.statusNote || records[0]?.statusNote || 'Verification email queued.';

  return { user: profile, verificationCode, emailDeliveryNote: lastNote };
}

export async function signInWithEmail(email: string, password: string): Promise<UserProfile> {
  const normalized = email.trim().toLowerCase();
  const db = loadUsersMap();
  const record = db[normalized];
  if (!record || !record.passwordHash || !record.salt) {
    throw new Error('Account not found or created via Google Sign-In.');
  }
  const hash = await hashPassword(password, record.salt);
  if (hash !== record.passwordHash) {
    throw new Error('Incorrect password.');
  }
  setActiveUser(record.profile);
  return record.profile;
}

export async function requestPasswordReset(email: string): Promise<{ code: string; statusNote: string }> {
  const normalized = email.trim().toLowerCase();
  const db = loadUsersMap();
  const record = db[normalized];
  if (!record) {
    throw new Error('No account found with this email.');
  }
  const resetCode = generateSixDigitCode();
  record.resetCode = resetCode;
  db[normalized] = record;
  saveUsersMap(db);

  const mail = await sendPasswordResetEmail(normalized, resetCode);
  return { code: resetCode, statusNote: mail.statusNote };
}

export async function completePasswordReset(
  email: string,
  code: string,
  newPassword: string
): Promise<UserProfile> {
  const normalized = email.trim().toLowerCase();
  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters.');
  }
  const db = loadUsersMap();
  const record = db[normalized];
  if (!record || !record.resetCode || record.resetCode !== code.trim()) {
    throw new Error('Invalid or expired reset code.');
  }

  const salt = crypto.randomUUID();
  const passwordHash = await hashPassword(newPassword, salt);
  record.salt = salt;
  record.passwordHash = passwordHash;
  record.resetCode = undefined;
  record.profile.emailVerified = true;
  db[normalized] = record;
  saveUsersMap(db);
  setActiveUser(record.profile);
  return record.profile;
}

export function verifyUserEmailCode(email: string, code: string): UserProfile {
  const normalized = email.trim().toLowerCase();
  const db = loadUsersMap();
  const record = db[normalized];
  if (!record) throw new Error('Account not found.');
  if (record.profile.verificationCode !== code.trim()) {
    throw new Error('Incorrect 6-digit verification code.');
  }
  record.profile.emailVerified = true;
  record.profile.verificationCode = undefined;
  db[normalized] = record;
  saveUsersMap(db);
  setActiveUser(record.profile);
  return record.profile;
}

export function signInWithGoogleCredentialJwt(idTokenJwt: string): UserProfile {
  const parts = idTokenJwt.split('.');
  if (parts.length < 2) throw new Error('Invalid Google ID token.');
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const jsonStr = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
  const payload = JSON.parse(jsonStr) as {
    sub: string;
    email?: string;
    name?: string;
    picture?: string;
    email_verified?: boolean;
  };

  const email = (payload.email || '').toLowerCase();
  if (!email) throw new Error('Google account email was not returned.');

  const db = loadUsersMap();
  const existing = db[email];
  const profile: UserProfile = {
    id: existing?.profile.id || `google-${payload.sub}`,
    name: payload.name || existing?.profile.name || email.split('@')[0],
    email,
    avatarUrl: payload.picture || existing?.profile.avatarUrl,
    provider: 'google',
    emailVerified: Boolean(payload.email_verified ?? true),
    createdAt: existing?.profile.createdAt || Date.now()
  };

  db[email] = { ...(existing || {}), profile };
  saveUsersMap(db);
  setActiveUser(profile);

  // Send welcome notice on first Google login
  if (!existing) {
    sendWelcomeAndVerificationEmails(profile.name, profile.email, 'GOOGLE').catch(() => undefined);
  }
  return profile;
}

export function loadGoogleGsiScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const w = window as unknown as { google?: { accounts?: { id?: unknown } } };
    if (w.google?.accounts?.id) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[data-clipcraft-gsi="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.clipcraftGsi = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Google Sign-In (check internet connection).'));
    document.head.appendChild(script);
  });
}

export function signOutUser() {
  setActiveUser(null);
}

// Facebook JS SDK Sign-In (requires Facebook App ID)
interface FacebookSdkWindow {
  FB?: {
    init: (opts: { appId: string; cookie?: boolean; xfbml?: boolean; version: string }) => void;
    login: (
      cb: (resp: { authResponse?: { accessToken: string; userID: string } }) => void,
      opts?: { scope?: string }
    ) => void;
    api: (
      path: string,
      params: { fields: string },
      cb: (profile: { id?: string; name?: string; email?: string; picture?: { data?: { url?: string } } }) => void
    ) => void;
  };
}

function loadFacebookSdkScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const w = window as unknown as FacebookSdkWindow;
    if (w.FB) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[data-clipcraft-fb="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Facebook SDK.')));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://connect.facebook.net/en_US/sdk.js';
    script.async = true;
    script.defer = true;
    script.dataset.clipcraftFb = '1';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Could not load Facebook SDK (check internet connection).'));
    document.head.appendChild(script);
  });
}

export async function signInWithFacebook(appIdInput?: string): Promise<UserProfile> {
  const appId = (appIdInput || getStoredFacebookAppId()).trim();
  if (!appId) {
    throw new Error('Configure VITE_FACEBOOK_APP_ID or paste your Facebook App ID first.');
  }
  await loadFacebookSdkScript();
  const w = window as unknown as FacebookSdkWindow;
  if (!w.FB) {
    throw new Error('Facebook SDK did not initialize.');
  }
  w.FB.init({ appId, cookie: true, xfbml: false, version: 'v19.0' });

  return new Promise<UserProfile>((resolve, reject) => {
    w.FB!.login(
      (loginResp) => {
        if (!loginResp.authResponse) {
          reject(new Error('Facebook login was cancelled or not authorized.'));
          return;
        }
        const fbUserId = loginResp.authResponse.userID;
        w.FB!.api('/me', { fields: 'id,name,email,picture.type(large)' }, (fbUser) => {
          const email = (fbUser.email || `fb_${fbUserId}@facebook.user`).toLowerCase();
          const db = loadUsersMap();
          const existing = db[email];
          const profile: UserProfile = {
            id: existing?.profile.id || `fb-${fbUser.id || fbUserId}`,
            name: fbUser.name || existing?.profile.name || 'Facebook Creator',
            email,
            avatarUrl: fbUser.picture?.data?.url || existing?.profile.avatarUrl,
            provider: 'facebook',
            facebookUserId: fbUser.id || fbUserId,
            emailVerified: Boolean(fbUser.email),
            createdAt: existing?.profile.createdAt || Date.now()
          };
          db[email] = { ...(existing || {}), profile };
          saveUsersMap(db);
          setActiveUser(profile);
          resolve(profile);
        });
      },
      { scope: 'public_profile,email' }
    );
  });
}

// TikTok OAuth 2.0 PKCE + Display API Integration
function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function startTikTokOAuth(clientKeyInput?: string): Promise<void> {
  const clientKey = (clientKeyInput || getStoredTikTokClientKey()).trim();
  if (!clientKey) {
    throw new Error('Configure VITE_TIKTOK_CLIENT_KEY or paste your TikTok Client Key first.');
  }
  const verifierBytes = new Uint8Array(32);
  crypto.getRandomValues(verifierBytes);
  const codeVerifier = toBase64Url(verifierBytes);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
  const codeChallenge = toBase64Url(new Uint8Array(digest));
  const state = crypto.randomUUID();

  window.sessionStorage.setItem(TIKTOK_PKCE_VERIFIER_KEY, codeVerifier);
  window.sessionStorage.setItem(TIKTOK_OAUTH_STATE_KEY, state);

  const redirectUri = `${window.location.origin}/`;
  const params = new URLSearchParams({
    client_key: clientKey,
    scope: 'user.info.basic,video.list',
    response_type: 'code',
    redirect_uri: redirectUri,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256'
  });

  window.location.href = `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`;
}

export async function completeTikTokOAuthFromCallback(): Promise<UserProfile | null> {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expectedState = window.sessionStorage.getItem(TIKTOK_OAUTH_STATE_KEY);
  const codeVerifier = window.sessionStorage.getItem(TIKTOK_PKCE_VERIFIER_KEY);

  if (!code || !state || !expectedState || state !== expectedState || !codeVerifier) {
    return null;
  }

  // Clean URL parameters promptly
  url.searchParams.delete('code');
  url.searchParams.delete('state');
  url.searchParams.delete('scopes');
  window.history.replaceState({}, '', url.pathname + url.search);
  window.sessionStorage.removeItem(TIKTOK_OAUTH_STATE_KEY);
  window.sessionStorage.removeItem(TIKTOK_PKCE_VERIFIER_KEY);

  const resp = await fetch('/api/tiktok-oauth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      redirectUri: `${window.location.origin}/`,
      codeVerifier,
      clientKey: getStoredTikTokClientKey()
    })
  });

  const data = (await resp.json()) as {
    ok?: boolean;
    error?: string;
    accessToken?: string;
    openId?: string;
    displayName?: string;
    avatarUrl?: string;
  };

  if (!resp.ok || !data.ok || !data.accessToken) {
    throw new Error(data.error || 'TikTok sign-in could not be completed.');
  }

  const pseudoEmail = `tiktok_${data.openId || crypto.randomUUID().slice(0, 8)}@tiktok.creator`;
  const db = loadUsersMap();
  const existing = db[pseudoEmail];
  const profile: UserProfile = {
    id: existing?.profile.id || `tiktok-${data.openId || crypto.randomUUID()}`,
    name: data.displayName || 'TikTok Creator',
    email: pseudoEmail,
    avatarUrl: data.avatarUrl || existing?.profile.avatarUrl,
    provider: 'tiktok',
    emailVerified: true,
    tiktokOpenId: data.openId,
    tiktokAccessToken: data.accessToken,
    createdAt: existing?.profile.createdAt || Date.now()
  };

  db[pseudoEmail] = { ...(existing || {}), profile };
  saveUsersMap(db);
  setActiveUser(profile);
  return profile;
}

export async function fetchTikTokMediaLibrary(accessToken: string): Promise<TikTokMediaItem[]> {
  const resp = await fetch('/api/tiktok-media', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken, maxCount: 12 })
  });
  const data = (await resp.json()) as { ok?: boolean; items?: TikTokMediaItem[]; error?: string };
  if (!resp.ok || !data.ok) {
    throw new Error(data.error || 'Could not load TikTok media library.');
  }
  return data.items || [];
}

// Per-user Project, Export & Settings Storage
function userKey(prefix: string, userId?: string): string {
  return `${prefix}${userId || 'guest'}`;
}

export function loadUserSettings(userId?: string): UserSettings {
  try {
    const raw = window.localStorage.getItem(userKey(SETTINGS_PREFIX, userId));
    if (!raw) return { ...DEFAULT_USER_SETTINGS };
    return { ...DEFAULT_USER_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return { ...DEFAULT_USER_SETTINGS };
  }
}

export function saveUserSettings(settings: UserSettings, userId?: string): UserSettings {
  try {
    window.localStorage.setItem(userKey(SETTINGS_PREFIX, userId), JSON.stringify(settings));
  } catch {
    // ignore
  }
  return settings;
}

export function loadSavedProjects(userId?: string): SavedProjectSnapshot[] {
  try {
    const raw = window.localStorage.getItem(userKey(PROJECTS_PREFIX, userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedProjectSnapshot[]) : [];
  } catch {
    return [];
  }
}

export function saveProjectSnapshot(
  snapshot: SavedProjectSnapshot,
  userId?: string
): SavedProjectSnapshot[] {
  const existing = loadSavedProjects(userId).filter((p) => p.id !== snapshot.id);
  const next = [snapshot, ...existing].slice(0, 25);
  try {
    window.localStorage.setItem(userKey(PROJECTS_PREFIX, userId), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteSavedProject(id: string, userId?: string): SavedProjectSnapshot[] {
  const next = loadSavedProjects(userId).filter((p) => p.id !== id);
  try {
    window.localStorage.setItem(userKey(PROJECTS_PREFIX, userId), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadExportHistory(userId?: string): ExportHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(userKey(EXPORTS_PREFIX, userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ExportHistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function recordExportHistory(item: ExportHistoryItem, userId?: string): ExportHistoryItem[] {
  const existing = loadExportHistory(userId);
  const next = [item, ...existing].slice(0, 30);
  try {
    window.localStorage.setItem(userKey(EXPORTS_PREFIX, userId), JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
