import { EmailNotificationRecord, ExportQuality, TargetPlatform } from '../types/editor';

const EMAIL_LOG_KEY = 'clipcraft_email_log_v1';

export function loadEmailLog(email?: string): EmailNotificationRecord[] {
  try {
    const raw = window.localStorage.getItem(EMAIL_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as EmailNotificationRecord[];
    if (!Array.isArray(parsed)) return [];
    return email ? parsed.filter((r) => r.to.toLowerCase() === email.toLowerCase()) : parsed;
  } catch {
    return [];
  }
}

function appendEmailRecord(rec: EmailNotificationRecord) {
  const existing = loadEmailLog();
  const next = [rec, ...existing].slice(0, 40);
  try {
    window.localStorage.setItem(EMAIL_LOG_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

async function dispatchEmail(params: {
  to: string;
  subject: string;
  kind: EmailNotificationRecord['kind'];
  html: string;
  previewText: string;
  code?: string;
}): Promise<EmailNotificationRecord> {
  let deliveryMode: EmailNotificationRecord['deliveryMode'] = 'local_preview';
  let statusNote = 'Recorded in Account Outbox (configure RESEND_API_KEY in Vercel to deliver via live email).';

  try {
    const resp = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.previewText
      })
    });
    if (resp.ok) {
      deliveryMode = 'live_api';
      statusNote = `Delivered to ${params.to}`;
    } else {
      const errData = await resp.json().catch(() => ({}));
      if (errData?.configured && errData?.error) {
        statusNote = `Email provider notice: ${errData.error}`;
      }
    }
  } catch {
    // Offline or local static server without /api/send-email
  }

  const record: EmailNotificationRecord = {
    id: crypto.randomUUID(),
    to: params.to,
    subject: params.subject,
    kind: params.kind,
    previewText: params.previewText,
    code: params.code,
    sentAt: Date.now(),
    deliveryMode,
    statusNote
  };
  appendEmailRecord(record);
  return record;
}

export async function sendWelcomeAndVerificationEmails(
  name: string,
  email: string,
  verificationCode: string
): Promise<EmailNotificationRecord[]> {
  const welcome = await dispatchEmail({
    to: email,
    subject: 'Welcome to ClipCraft AI Reel Studio!',
    kind: 'welcome',
    previewText: `Welcome ${name}! Your ClipCraft AI Studio account is ready for Reels, Shorts, and YouTube creation.`,
    html: `
      <div style="font-family:sans-serif;background:#0b0d12;color:#f3f6fc;padding:24px;border-radius:12px;">
        <h2 style="color:#ff5e3a;margin-top:0;">Welcome to ClipCraft AI, ${escapeHtml(name)}!</h2>
        <p>Your creator studio account is ready. Upload clips, pick a style (Islamic, News, Funny, Gaming), and generate complete Reels in seconds.</p>
        <p style="color:#9aa6c2;font-size:13px;">ClipCraft AI Studio</p>
      </div>
    `
  });

  const verification = await dispatchEmail({
    to: email,
    subject: `Verify your ClipCraft AI email (Code: ${verificationCode})`,
    kind: 'verification',
    code: verificationCode,
    previewText: `Your verification code is ${verificationCode}. Enter it in your Profile to verify your email address.`,
    html: `
      <div style="font-family:sans-serif;background:#0b0d12;color:#f3f6fc;padding:24px;border-radius:12px;">
        <h2 style="color:#2ad4e8;margin-top:0;">Verify Your Email</h2>
        <p>Hi ${escapeHtml(name)}, enter this 6-digit code in ClipCraft AI to verify your account:</p>
        <div style="font-size:28px;font-weight:700;letter-spacing:6px;background:#131722;padding:12px 20px;border-radius:10px;display:inline-block;color:#18d69b;">
          ${verificationCode}
        </div>
      </div>
    `
  });

  return [welcome, verification];
}

export async function sendPasswordResetEmail(
  email: string,
  resetCode: string
): Promise<EmailNotificationRecord> {
  return dispatchEmail({
    to: email,
    subject: `ClipCraft AI Password Reset Code: ${resetCode}`,
    kind: 'password_reset',
    code: resetCode,
    previewText: `Use code ${resetCode} to reset your ClipCraft AI password.`,
    html: `
      <div style="font-family:sans-serif;background:#0b0d12;color:#f3f6fc;padding:24px;border-radius:12px;">
        <h2 style="color:#f5b731;margin-top:0;">Password Reset</h2>
        <p>Use this verification code to set a new password:</p>
        <div style="font-size:26px;font-weight:700;letter-spacing:5px;background:#131722;padding:12px 20px;border-radius:10px;display:inline-block;color:#f5b731;">
          ${resetCode}
        </div>
      </div>
    `
  });
}

export async function sendExportCompleteEmail(params: {
  email: string;
  name: string;
  fileName: string;
  platform: TargetPlatform;
  quality: ExportQuality;
  durationSec: number;
}): Promise<EmailNotificationRecord> {
  const text = `Hi ${params.name}, your ${params.quality.toUpperCase()} ${params.platform} reel (${params.fileName}, ${params.durationSec.toFixed(1)}s) finished exporting and is ready to download & publish!`;
  return dispatchEmail({
    to: params.email,
    subject: `Reel Export Complete: ${params.fileName}`,
    kind: 'export_complete',
    previewText: text,
    html: `
      <div style="font-family:sans-serif;background:#0b0d12;color:#f3f6fc;padding:24px;border-radius:12px;">
        <h2 style="color:#18d69b;margin-top:0;">Your Reel Export Is Complete!</h2>
        <p>${escapeHtml(text)}</p>
        <ul style="color:#c9d2e3;">
          <li><strong>File:</strong> ${escapeHtml(params.fileName)}</li>
          <li><strong>Platform:</strong> ${escapeHtml(params.platform.toUpperCase())}</li>
          <li><strong>Quality:</strong> ${escapeHtml(params.quality.toUpperCase())}</li>
          <li><strong>Duration:</strong> ${params.durationSec.toFixed(1)}s</li>
        </ul>
      </div>
    `
  });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
