import {
  ActivityLogItem,
  BrandKitConfig,
  ExportHistoryItem,
  ExportQuality,
  FeatureRequestItem,
  FeedbackItem,
  OAuthProvider,
  StudioAnalyticsSnapshot,
  TargetPlatform,
  UserProfile
} from '../types/editor';

const BRAND_KIT_PREFIX = 'clipcraft_brand_kit_v1';
const TELEMETRY_KEY = 'clipcraft_studio_telemetry_v1';
const FEEDBACK_KEY = 'clipcraft_feedback_v1';
const FEATURE_REQ_KEY = 'clipcraft_feature_requests_v1';
const ACTIVITY_KEY = 'clipcraft_activity_log_v1';
const USERS_DB_KEY = 'clipcraft_users_db_v1';
const EXPORTS_PREFIX = 'clipcraft_exports_v1_';

export const DEFAULT_BRAND_KIT: BrandKitConfig = {
  brandName: 'My Studio Brand',
  watermarkHandle: '@MyChannel',
  logoUrl: null,
  primaryColor: '#ff5e3a',
  secondaryColor: '#0c3b2e',
  accentColor: '#facc15',
  preferredFont: 'urdu',
  updatedAt: 0
};

interface TelemetryStore {
  templateUsage: Record<string, number>;
  featureUsage: Record<string, number>;
  totalAutoEdits: number;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function brandKitKey(userId?: string): string {
  return userId ? `${BRAND_KIT_PREFIX}_${userId}` : BRAND_KIT_PREFIX;
}

export function loadBrandKit(userId?: string): BrandKitConfig {
  const stored = readJson<Partial<BrandKitConfig>>(brandKitKey(userId), {});
  return { ...DEFAULT_BRAND_KIT, ...stored };
}

export function saveBrandKit(kit: BrandKitConfig, userId?: string): BrandKitConfig {
  const next = { ...kit, updatedAt: Date.now() };
  writeJson(brandKitKey(userId), next);
  return next;
}

function loadTelemetry(): TelemetryStore {
  return readJson<TelemetryStore>(TELEMETRY_KEY, {
    templateUsage: {},
    featureUsage: {},
    totalAutoEdits: 0
  });
}

export function trackTemplateUsage(templateLabel: string, actor = 'Creator') {
  const store = loadTelemetry();
  store.templateUsage[templateLabel] = (store.templateUsage[templateLabel] || 0) + 1;
  store.featureUsage['Templates'] = (store.featureUsage['Templates'] || 0) + 1;
  writeJson(TELEMETRY_KEY, store);
  logStudioActivity(actor, 'Template Applied', templateLabel);
}

export function trackFeatureUsage(featureLabel: string, actor?: string, detail?: string) {
  const store = loadTelemetry();
  store.featureUsage[featureLabel] = (store.featureUsage[featureLabel] || 0) + 1;
  writeJson(TELEMETRY_KEY, store);
  if (actor) {
    logStudioActivity(actor, featureLabel, detail || featureLabel);
  }
}

export function trackAutoEditRun(modeLabel: string, actor = 'Creator') {
  const store = loadTelemetry();
  store.totalAutoEdits += 1;
  store.featureUsage['Super AI Auto Edit'] = (store.featureUsage['Super AI Auto Edit'] || 0) + 1;
  writeJson(TELEMETRY_KEY, store);
  logStudioActivity(actor, 'Super AI Auto Reel', modeLabel);
}

export function trackExportCompleted(quality: ExportQuality, platform: TargetPlatform, actor = 'Creator') {
  const store = loadTelemetry();
  store.featureUsage['4K / HD Exports'] = (store.featureUsage['4K / HD Exports'] || 0) + 1;
  writeJson(TELEMETRY_KEY, store);
  logStudioActivity(actor, 'Exported Reel', `${platform.toUpperCase()} · ${quality.toUpperCase()}`);
}

export function logStudioActivity(actor: string, action: string, detail: string): ActivityLogItem[] {
  const list = readJson<ActivityLogItem[]>(ACTIVITY_KEY, []);
  const item: ActivityLogItem = {
    id: crypto.randomUUID(),
    actor: actor || 'Creator',
    action,
    detail,
    timestamp: Date.now()
  };
  const next = [item, ...list].slice(0, 80);
  writeJson(ACTIVITY_KEY, next);
  return next;
}

export function submitCreatorFeedback(input: {
  userName: string;
  userEmail: string;
  category: FeedbackItem['category'];
  rating: number;
  message: string;
}): FeedbackItem[] {
  const list = readJson<FeedbackItem[]>(FEEDBACK_KEY, []);
  const item: FeedbackItem = {
    id: crypto.randomUUID(),
    userName: input.userName.trim() || 'Creator',
    userEmail: input.userEmail.trim() || 'guest@local',
    category: input.category,
    rating: Math.max(1, Math.min(5, input.rating)),
    message: input.message.trim(),
    createdAt: Date.now(),
    resolved: false
  };
  const next = [item, ...list].slice(0, 60);
  writeJson(FEEDBACK_KEY, next);
  logStudioActivity(item.userName, 'Submitted Feedback', `${item.category.toUpperCase()} (${item.rating}★)`);
  return next;
}

export function toggleFeedbackResolved(id: string): FeedbackItem[] {
  const list = readJson<FeedbackItem[]>(FEEDBACK_KEY, []);
  const next = list.map((f) => (f.id === id ? { ...f, resolved: !f.resolved } : f));
  writeJson(FEEDBACK_KEY, next);
  return next;
}

export function submitFeatureRequest(input: {
  title: string;
  description: string;
  requestedBy: string;
}): FeatureRequestItem[] {
  const list = readJson<FeatureRequestItem[]>(FEATURE_REQ_KEY, []);
  const item: FeatureRequestItem = {
    id: crypto.randomUUID(),
    title: input.title.trim(),
    description: input.description.trim(),
    requestedBy: input.requestedBy.trim() || 'Creator',
    votes: 1,
    status: 'pending',
    createdAt: Date.now()
  };
  const next = [item, ...list].slice(0, 60);
  writeJson(FEATURE_REQ_KEY, next);
  logStudioActivity(item.requestedBy, 'Requested Feature', item.title);
  return next;
}

export function voteFeatureRequest(id: string): FeatureRequestItem[] {
  const list = readJson<FeatureRequestItem[]>(FEATURE_REQ_KEY, []);
  const next = list.map((r) => (r.id === id ? { ...r, votes: r.votes + 1 } : r));
  writeJson(FEATURE_REQ_KEY, next);
  return next;
}

export function updateFeatureRequestStatus(
  id: string,
  status: FeatureRequestItem['status']
): FeatureRequestItem[] {
  const list = readJson<FeatureRequestItem[]>(FEATURE_REQ_KEY, []);
  const next = list.map((r) => (r.id === id ? { ...r, status } : r));
  writeJson(FEATURE_REQ_KEY, next);
  return next;
}

export function buildStudioAnalyticsSnapshot(activeUser: UserProfile | null): StudioAnalyticsSnapshot {
  const telemetry = loadTelemetry();
  const feedbackList = readJson<FeedbackItem[]>(FEEDBACK_KEY, []);
  const featureRequests = readJson<FeatureRequestItem[]>(FEATURE_REQ_KEY, []);
  const activityLog = readJson<ActivityLogItem[]>(ACTIVITY_KEY, []);

  // Read all real registered accounts stored locally
  const usersMap = readJson<
    Record<
      string,
      {
        profile?: {
          id: string;
          name: string;
          email: string;
          provider: OAuthProvider;
          emailVerified: boolean;
          createdAt: number;
        };
      }
    >
  >(USERS_DB_KEY, {});

  const userRows = Object.values(usersMap)
    .map((entry) => entry.profile)
    .filter((p): p is NonNullable<typeof p> => Boolean(p && p.id));

  if (activeUser && !userRows.some((u) => u.id === activeUser.id)) {
    userRows.unshift({
      id: activeUser.id,
      name: activeUser.name,
      email: activeUser.email,
      provider: activeUser.provider,
      emailVerified: activeUser.emailVerified,
      createdAt: activeUser.createdAt
    });
  }

  // Scan all localStorage export history keys (guest + registered users)
  const allExports: Array<ExportHistoryItem & { ownerId: string }> = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(EXPORTS_PREFIX)) continue;
      const ownerId = k.slice(EXPORTS_PREFIX.length) || 'guest';
      const rows = readJson<ExportHistoryItem[]>(k, []);
      if (Array.isArray(rows)) {
        for (const item of rows) {
          allExports.push({ ...item, ownerId });
        }
      }
    }
  } catch {
    // ignore
  }
  allExports.sort((a, b) => b.exportedAt - a.exportedAt);

  const exportsByQuality: Record<string, number> = {};
  const exportsByPlatform: Record<string, number> = {};
  const dayBucketMap = new Map<string, number>();

  for (let d = 6; d >= 0; d--) {
    const dt = new Date(Date.now() - d * 86400_000);
    const key = dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    dayBucketMap.set(key, 0);
  }

  for (const exp of allExports) {
    const q = (exp.quality || 'fhd').toUpperCase();
    exportsByQuality[q] = (exportsByQuality[q] || 0) + 1;
    const p = (exp.platform || 'reels').toUpperCase();
    exportsByPlatform[p] = (exportsByPlatform[p] || 0) + 1;
    const dayKey = new Date(exp.exportedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    if (dayBucketMap.has(dayKey)) {
      dayBucketMap.set(dayKey, (dayBucketMap.get(dayKey) || 0) + 1);
    }
  }

  return {
    totalUsers: userRows.length,
    totalExports: allExports.length,
    totalAutoEdits: telemetry.totalAutoEdits,
    templateUsage: telemetry.templateUsage,
    featureUsage: telemetry.featureUsage,
    exportsByQuality,
    exportsByPlatform,
    dailyExports: Array.from(dayBucketMap.entries()).map(([day, count]) => ({ day, count })),
    feedbackList,
    featureRequests,
    activityLog,
    registeredUsers: userRows.sort((a, b) => b.createdAt - a.createdAt),
    allExports
  };
}
