/**
 * SpectraDesk — Free Gmail Delivery Web App (Google Apps Script)
 *
 * Sends personalized assignment PDF/DOCX attachments from akshitvinay4636@gmail.com
 * using GmailApp.sendEmail (no paid APIs, no external servers).
 *
 * Deployment:
 *   1. Paste this file into https://script.google.com (Code.gs)
 *   2. Deploy -> New deployment -> Web app
 *      - Execute as: Me (akshitvinay4636@gmail.com)
 *      - Who has access: Anyone
 *   3. Copy the Web App URL into VITE_EMAIL_WEBHOOK_URL
 */

const OWNER_EMAIL = 'akshitvinay4636@gmail.com';
const PORTAL_NAME = 'Akshit via SpectraDesk';
const SITE_URL = 'https://virahitvin8.github.io/SpectraDesk/';
const SEVA_GIS_URL = 'https://github.com/virahitvin8/seva-gis';
const SPECTRADESK_LOGO_URL = 'https://virahitvin8.github.io/SpectraDesk/spectradesk-icon.png';

const RECENT_USERS_PROP = 'SPECTRADESK_RECENT_USERS';

/**
 * Health-check endpoint so opening the Web App URL in a browser confirms it is live
 * and returns the list of real users who have recently used the portal.
 */
function doGet() {
  return jsonResponse({
    ok: true,
    service: PORTAL_NAME,
    sender: OWNER_EMAIL,
    message: 'SpectraDesk Gmail delivery webhook is active.',
    recentUsers: getRecentUsers_(),
  });
}

/**
 * Receives a JSON payload (sent as text/plain to avoid CORS preflight) and emails
 * the attached PDF/DOCX along with student metadata and a thank-you note.
 *
 * Expected JSON body:
 * {
 *   studentName: string,
 *   pid: string,
 *   degree: string,
 *   course: string,
 *   assignment: string,
 *   attachmentType: "PDF" | "DOCX",
 *   fileName: string,
 *   fileBase64: string,
 *   recipientEmail?: string
 * }
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Empty request body.' });
    }

    const data = JSON.parse(e.postData.contents);
    const studentName = String(data.studentName || '').trim();
    const pid = String(data.pid || '').trim();
    const degree = String(data.degree || '').trim();
    const course = String(data.course || '').trim();
    const assignment = String(data.assignment || '').trim();
    const attachmentType = String(data.attachmentType || 'PDF').trim().toUpperCase();
    const fileName = String(data.fileName || 'assignment.pdf').trim();
    const fileBase64 = String(data.fileBase64 || '').trim();
    const recipientEmail = String(data.recipientEmail || '').trim();

    if (!studentName || !pid || !degree || !course || !assignment || !fileBase64) {
      return jsonResponse({
        ok: false,
        error: 'Missing required fields: studentName, pid, degree, course, assignment, or fileBase64.',
      });
    }

    const targetEmail = isValidEmail(recipientEmail) ? recipientEmail : OWNER_EMAIL;
    const mimeType =
      attachmentType === 'DOCX'
        ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        : 'application/pdf';

    const decodedBytes = Utilities.base64Decode(fileBase64);
    const attachmentBlob = Utilities.newBlob(decodedBytes, mimeType, fileName);

    const subject = `${assignment} (${attachmentType}) - SpectraDesk`;

    const jokes = [
      'Scientifically proven: opening this attachment burns 0.02 calories and saves 2 hours of cover-page formatting.',
      'Warning: May cause sudden relief, spontaneous smiling, and finishing your submission before midnight.',
      'Achievement Unlocked: Zero Margin Tears. Your Times New Roman cover page is already aligned!',
    ];
    const funLine = jokes[Math.floor(Math.random() * jokes.length)];

    const plainBody = [
      `Hi ${studentName},`,
      '',
      'Take a deep breath — your assignment cover page stress just officially ended!',
      `Mini-Game Result: YOU WIN! (${funLine})`,
      '',
      'Your personalized assignment is attached below:',
      `- Name: ${studentName}`,
      `- PID No.: ${pid}`,
      `- Programme: ${degree}`,
      `- Course: ${course}`,
      `- Assignment: ${assignment}`,
      `- Format: ${attachmentType} (${fileName})`,
      '',
      `Visit SpectraDesk: ${SITE_URL}`,
      `Explore Seva GIS: ${SEVA_GIS_URL}`,
      '',
      'Best regards,',
      'Akshit · SpectraDesk',
    ].join('\n');

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; max-width: 600px; line-height: 1.6; padding: 14px; background: #f8fafc; border-radius: 14px; border: 1px solid #e2e8f0;">
        <div style="display: flex; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; margin-bottom: 14px;">
          <img src="${SPECTRADESK_LOGO_URL}" alt="SpectraDesk" width="38" height="38" style="border-radius: 8px; display: block;" />
          <div>
            <div style="font-size: 16px; font-weight: 800; color: #0f172a;">SpectraDesk.</div>
            <div style="font-size: 12px; color: #64748b;">Stress-Free Assignment Delivery</div>
          </div>
        </div>

        <p style="font-size: 15px; margin: 0 0 10px;">Hi <strong>${escapeHtml(studentName)}</strong>,</p>
        <p style="font-size: 14px; margin: 0 0 14px; color: #334155;">
          Good news: you just skipped 45 minutes of fighting Word margins!
        </p>

        <!-- Stress-Free Mini-Game Box -->
        <div style="background: #ecfdf5; border: 1.5px solid #6ee7b7; border-radius: 12px; padding: 14px 16px; margin-bottom: 16px;">
          <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.1em; color: #047857; margin-bottom: 6px;">
            [MINI-GAME: BEAT THE DEADLINE MONSTER]
          </div>
          <div style="font-size: 13.5px; color: #065f46; margin-bottom: 8px;">
            <strong>Your Move:</strong> Opened SpectraDesk &rarr; <strong>CRITICAL HIT! (9999 DMG)</strong><br>
            <strong>Result:</strong> You win! Your attachment is unlocked below.
          </div>
          <div style="font-size: 12.5px; color: #047857; background: #ffffff; border-radius: 8px; padding: 8px 10px; border: 1px dashed #a7f3d0;">
            ${escapeHtml(funLine)}
          </div>
        </div>

        <table style="border-collapse: collapse; width: 100%; margin: 14px 0; font-size: 13.5px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;">
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600; width: 34%;">Student Name</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(studentName)}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">PID No.</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(pid)}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Programme</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(degree)}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Course</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(course)}</td></tr>
          <tr><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Assignment</td><td style="padding: 8px 12px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(assignment)}</td></tr>
          <tr><td style="padding: 8px 12px; background: #f8fafc; font-weight: 600;">Attachment</td><td style="padding: 8px 12px;"><strong>${escapeHtml(attachmentType)}</strong> &middot; ${escapeHtml(fileName)}</td></tr>
        </table>

        <p style="font-size: 13px; color: #475569; margin: 12px 0 0;">
          <a href="${SITE_URL}" style="color: #059669; font-weight: 700; text-decoration: none;">Open SpectraDesk</a>
          &nbsp;&middot;&nbsp;
          <a href="${SEVA_GIS_URL}" style="color: #0284c7; font-weight: 700; text-decoration: none;">Visit Seva GIS</a>
        </p>
      </div>
    `;

    GmailApp.sendEmail(targetEmail, subject, plainBody, {
      htmlBody: htmlBody,
      attachments: [attachmentBlob],
      name: PORTAL_NAME,
      replyTo: OWNER_EMAIL,
    });

    const recentUsers = recordRecentUser_(studentName, course);

    return jsonResponse({
      ok: true,
      message: `Email sent to ${targetEmail} from ${OWNER_EMAIL} with ${attachmentType} attachment.`,
      recentUsers: recentUsers,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRecentUsers_() {
  try {
    const raw = PropertiesService.getScriptProperties().getProperty(RECENT_USERS_PROP);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function recordRecentUser_(studentName, course) {
  const parts = String(studentName || '').trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] || 'Explorer';
  const initials =
    parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : firstName.slice(0, 2).toUpperCase();
  const shortCourse = String(course || '').split('—')[0].trim() || 'Assignment';
  const list = getRecentUsers_();
  const entry = {
    id: String(Date.now()),
    initials: initials,
    name: firstName,
    course: shortCourse,
    time: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
  };
  const next = [entry].concat(list).slice(0, 8);
  PropertiesService.getScriptProperties().setProperty(RECENT_USERS_PROP, JSON.stringify(next));
  return next;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
