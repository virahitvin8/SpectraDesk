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
const PORTAL_NAME = 'SpectraDesk';
const SITE_URL = 'https://virahitvin8.github.io/SpectraDesk/';
const SEVA_GIS_URL = 'https://sevagis.dpdns.org/';
const SEVA_GIS_LOGO_URL = 'https://virahitvin8.github.io/SpectraDesk/seva-gis-logo.png';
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

    const subject = `Your ${assignment} (${attachmentType}) - SpectraDesk`;

    const plainBody = [
      `Hi ${studentName},`,
      '',
      'Thank you for using SpectraDesk. Your personalized assignment is attached to this email.',
      '',
      'Submission Details',
      `Student Name : ${studentName}`,
      `PID No.      : ${pid}`,
      `Programme    : ${degree}`,
      `Course       : ${course}`,
      `Assignment   : ${assignment}`,
      `Attachment   : ${attachmentType} (${fileName})`,
      '',
      `SpectraDesk  : ${SITE_URL}`,
      `Seva GIS     : ${SEVA_GIS_URL}`,
      '',
      'Regards,',
      'SpectraDesk',
    ].join('\n');

    const htmlBody = `
      <div style="background-color: #f4f4f5; padding: 32px 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #18181b;">
        <div style="max-width: 580px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; overflow: hidden;">
          <!-- Header -->
          <div style="padding: 22px 28px; border-bottom: 1px solid #e4e4e7; display: flex; align-items: center; gap: 12px;">
            <a href="${SITE_URL}" style="text-decoration: none; display: inline-flex; align-items: center; gap: 10px;">
              <img src="${SPECTRADESK_LOGO_URL}" alt="SpectraDesk" width="32" height="32" style="border-radius: 6px; display: block;" />
              <span style="font-size: 17px; font-weight: 600; color: #09090b; letter-spacing: -0.02em;">SpectraDesk</span>
            </a>
          </div>

          <!-- Body -->
          <div style="padding: 28px;">
            <p style="font-size: 15px; line-height: 1.6; margin: 0 0 12px; color: #18181b;">
              Hi ${escapeHtml(studentName)},
            </p>
            <p style="font-size: 14px; line-height: 1.6; margin: 0 0 22px; color: #52525b;">
              Thank you for using SpectraDesk. Your personalized assignment file is attached to this email.
            </p>

            <!-- Details Table -->
            <table style="width: 100%; border-collapse: collapse; font-size: 13.5px; margin-bottom: 24px; border: 1px solid #e4e4e7; border-radius: 8px;">
              <tr>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #71717a; width: 34%; background-color: #fafafa;">Student Name</td>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #18181b; font-weight: 500;">${escapeHtml(studentName)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #71717a; background-color: #fafafa;">PID No.</td>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #18181b;">${escapeHtml(pid)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #71717a; background-color: #fafafa;">Programme</td>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #18181b;">${escapeHtml(degree)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #71717a; background-color: #fafafa;">Course</td>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #18181b;">${escapeHtml(course)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #71717a; background-color: #fafafa;">Assignment</td>
                <td style="padding: 10px 14px; border-bottom: 1px solid #e4e4e7; color: #18181b;">${escapeHtml(assignment)}</td>
              </tr>
              <tr>
                <td style="padding: 10px 14px; color: #71717a; background-color: #fafafa;">Attachment</td>
                <td style="padding: 10px 14px; color: #18181b;">${escapeHtml(attachmentType)} &middot; ${escapeHtml(fileName)}</td>
              </tr>
            </table>

            <!-- Seva GIS Card -->
            <div style="border: 1px solid #e4e4e7; border-radius: 10px; padding: 16px; background-color: #fafafa; display: flex; align-items: center; gap: 14px;">
              <a href="${SEVA_GIS_URL}" style="text-decoration: none; flex-shrink: 0;">
                <img src="${SEVA_GIS_LOGO_URL}" alt="Seva GIS" width="44" height="44" style="border-radius: 8px; display: block; border: 1px solid #e4e4e7; background-color: #ffffff;" />
              </a>
              <div style="font-size: 13px; line-height: 1.45;">
                <div style="font-weight: 600; color: #09090b; margin-bottom: 2px;">Seva GIS</div>
                <div style="color: #52525b; margin-bottom: 6px;">Explore geospatial tools and mapping workflows on Seva GIS.</div>
                <a href="${SEVA_GIS_URL}" style="color: #059669; font-weight: 600; text-decoration: none;">Visit Seva GIS &rarr;</a>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div style="padding: 16px 28px; border-top: 1px solid #e4e4e7; background-color: #fafafa; font-size: 12px; color: #71717a; display: flex; justify-content: space-between; align-items: center;">
            <span>Sent via <a href="${SITE_URL}" style="color: #52525b; text-decoration: none; font-weight: 500;">SpectraDesk</a></span>
            <span>Automated transactional email</span>
          </div>
        </div>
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
