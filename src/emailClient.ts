export type EmailAttachmentType = 'PDF' | 'DOCX';

export interface EmailDeliveryPayload {
  studentName: string;
  pid: string;
  degree: string;
  course: string;
  assignment: string;
  attachmentType: EmailAttachmentType;
  fileName: string;
  blob: Blob;
  recipientEmail?: string;
}

export interface EmailDeliveryResult {
  ok: boolean;
  configured: boolean;
  message: string;
  setupInstructions?: string;
}

/**
 * Gmail attachments are capped at 25 MB total; base64 encoding adds ~33% overhead,
 * so raw blobs above ~18 MB will exceed the Apps Script / Gmail payload limit.
 */
const MAX_RAW_ATTACHMENT_BYTES = 18 * 1024 * 1024;

export const EMAIL_SETUP_GUIDE = [
  'Gmail delivery is not configured yet because VITE_EMAIL_WEBHOOK_URL is empty.',
  'To enable free Gmail delivery:',
  '1. Open https://script.google.com, paste google-apps-script/Code.gs, and deploy as a Web App (Execute as: Me, Who has access: Anyone).',
  '2. Copy the Web App URL into .env.local (VITE_EMAIL_WEBHOOK_URL=...) for local runs, or GitHub Settings -> Secrets and variables -> Actions -> Variables -> VITE_EMAIL_WEBHOOK_URL for GitHub Pages.',
  '3. Rebuild and redeploy the site.',
].join('\n');

const DEFAULT_EMAIL_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbzRHFrRSFYccxehCS62n9M0nW_uFdt3reehapFqMMQhy4LdsrMa4igLNh0v_aBfnGwN/exec';

export function getEmailWebhookUrl(): string {
  const envUrl = (import.meta.env.VITE_EMAIL_WEBHOOK_URL ?? '').trim();
  return envUrl || DEFAULT_EMAIL_WEBHOOK_URL;
}

export function isEmailDeliveryConfigured(): boolean {
  return getEmailWebhookUrl().length > 0;
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('Failed to encode attachment as base64.'));
    };
    reader.readAsDataURL(blob);
  });
}

/**
 * Posts the generated PDF/DOCX file and student metadata to the configured
 * Google Apps Script Web App (`VITE_EMAIL_WEBHOOK_URL`).
 */
export async function sendAssignmentEmail(
  payload: EmailDeliveryPayload
): Promise<EmailDeliveryResult> {
  const webhookUrl = getEmailWebhookUrl();
  if (!webhookUrl) {
    return {
      ok: false,
      configured: false,
      message: 'Gmail delivery is not configured yet (VITE_EMAIL_WEBHOOK_URL is not set).',
      setupInstructions: EMAIL_SETUP_GUIDE,
    };
  }

  if (payload.blob.size > MAX_RAW_ATTACHMENT_BYTES) {
    const sizeMb = (payload.blob.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      configured: true,
      message: `This ${payload.attachmentType} is ${sizeMb} MB, which exceeds Gmail's 25 MB attachment limit after encoding. Please download it directly instead.`,
    };
  }

  const fileBase64 = await blobToBase64(payload.blob);

  // Use text/plain so the browser treats this as a CORS simple request and skips
  // the OPTIONS preflight that Google Apps Script Web Apps do not handle.
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      studentName: payload.studentName,
      pid: payload.pid,
      degree: payload.degree,
      course: payload.course,
      assignment: payload.assignment,
      attachmentType: payload.attachmentType,
      fileName: payload.fileName,
      fileBase64,
      recipientEmail: payload.recipientEmail?.trim() || undefined,
    }),
  });

  let parsed: { ok?: boolean; message?: string; error?: string } | null = null;
  try {
    parsed = (await response.json()) as { ok?: boolean; message?: string; error?: string };
  } catch {
    parsed = null;
  }

  if (!response.ok || (parsed && parsed.ok === false)) {
    return {
      ok: false,
      configured: true,
      message:
        parsed?.error ||
        `Email request failed with HTTP ${response.status}. Verify your Apps Script Web App deployment URL.`,
    };
  }

  return {
    ok: true,
    configured: true,
    message: parsed?.message || 'Email sent successfully via Gmail.',
  };
}
