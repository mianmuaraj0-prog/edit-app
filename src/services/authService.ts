import {
  ExportHistoryItem,
  SavedProjectSnapshot,
  UserProfile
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
const PROJECTS_PREFIX = 'clipcraft_projects_v1_';
const EXPORTS_PREFIX = 'clipcraft_exports_v1_';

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

// Per-user Project & Export Storage
function userKey(prefix: string, userId?: string): string {
  return `${prefix}${userId || 'guest'}`;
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
