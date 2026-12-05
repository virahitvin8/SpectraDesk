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
const PORTAL_NAME = 'SpectraDesk — Assignment Portal';
const SITE_URL = 'https://virahitvin8.github.io/SpectraDesk/#top';
const SEVA_GIS_URL = 'https://github.com/virahitvin8/seva-gis';
const SEVA_GIS_LOGO_URL = 'https://virahitvin8.github.io/SpectraDesk/seva-gis-logo.png';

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

    const subject = `[SpectraDesk] Your ${attachmentType} Assignment is Ready (${studentName} · ${pid})`;

    const plainBody = [
      `HEY THERE, ${studentName.toUpperCase()}!`,
      'Welcome to SpectraDesk!',
      'Thank you for visiting SpectraDesk — Assignment Portal. Your personalized assignment is attached!',
      '',
      '----------------------',
      'MISSION STATUS: COMPLETE',
      '----------------------',
      '[OK] Platform Access: Successful',
      '[OK] Experience: Unlocked',
      '[OK] Files & Attachments: Ready!',
      '',
      'YOUR REWARDS HAVE ARRIVED!',
      'Your attachments are ready and waiting for you below. Go ahead and check them out!',
      '',
      '----------------------',
      "YOU'VE UNLOCKED YOUR FILE DROP",
      '----------------------',
      `Explorer   : ${studentName} (${pid})`,
      `Programme  : ${degree}`,
      `Course     : ${course}`,
      `Assignment : ${assignment}`,
      `Format     : ${attachmentType} (${fileName})`,
      '',
      'Your Attachments -> Check below',
      'Your next adventure -> Just getting started!',
      '',
      `Thanks again for choosing SpectraDesk: ${SITE_URL}`,
      `Also visit Seva GIS (Open-Source GIS Portal): ${SEVA_GIS_URL}`,
      '',
      'Keep exploring. Keep creating. Stay spectacular!',
      'THE SPECTRADESK TEAM',
      'Your workspace. Your tools. Your creativity.',
      '----------------------',
      'END OF TRANSMISSION',
    ].join('\n');

    const htmlBody = `
      <div style="background: #f1f5f9; padding: 24px 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
        <div style="max-width: 620px; margin: 0 auto; background: #ffffff; border: 2px solid #cbd5e1; border-radius: 16px; overflow: hidden; box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);">
          <!-- Top Mission Banner -->
          <div style="background: linear-gradient(135deg, #059669 0%, #0284c7 100%); padding: 26px 24px; color: #ffffff;">
            <div style="font-size: 11px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase; opacity: 0.9;">
              &#9889; SPECTRADESK &middot; ASSIGNMENT PORTAL
            </div>
            <h1 style="margin: 8px 0 6px; font-size: 24px; line-height: 1.25;">
              HEY THERE, ${escapeHtml(studentName.toUpperCase())}! &#128075;&#9889;
            </h1>
            <p style="margin: 0; font-size: 15px; opacity: 0.95;">
              Welcome to <strong>SpectraDesk</strong>! Thank you for visiting <strong>SpectraDesk &mdash; Assignment Portal</strong>. Your personalized assignment is attached! &#128156;
            </p>
          </div>

          <div style="padding: 24px;">
            <!-- Mission Status HUD -->
            <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 18px;">
              <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.14em; color: #059669; margin-bottom: 10px;">
                &#127918; MISSION STATUS: COMPLETE
              </div>
              <div style="font-size: 14px; line-height: 1.8; color: #1e293b;">
                &#128994; <strong>Platform Access:</strong> Successful<br>
                &#128994; <strong>Experience:</strong> Unlocked<br>
                &#128994; <strong>Files &amp; Attachments:</strong> Ready!
              </div>
            </div>

            <!-- Rewards Banner -->
            <div style="background: #ecfdf5; border: 1.5px solid #a7f3d0; border-radius: 12px; padding: 16px; margin-bottom: 18px;">
              <div style="font-size: 14px; font-weight: 800; color: #065f46; margin-bottom: 4px;">
                &#127873; YOUR REWARDS HAVE ARRIVED!
              </div>
              <p style="margin: 0; font-size: 13.5px; color: #047857;">
                Your personalized attachments are ready and waiting for you below. Go ahead and check them out!
              </p>
            </div>

            <!-- File Drop Card -->
            <div style="border: 1.5px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 20px;">
              <div style="background: #0f172a; color: #ffffff; padding: 10px 16px; font-size: 12px; font-weight: 800; letter-spacing: 0.14em;">
                &#127942; YOU'VE UNLOCKED YOUR FILE DROP
              </div>
              <table style="border-collapse: collapse; width: 100%; font-size: 13.5px;">
                <tr><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 700; width: 34%;">Student Name</td><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(studentName)}</td></tr>
                <tr><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 700;">PID No.</td><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(pid)}</td></tr>
                <tr><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 700;">Programme</td><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(degree)}</td></tr>
                <tr><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 700;">Course</td><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(course)}</td></tr>
                <tr><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; font-weight: 700;">Assignment</td><td style="padding: 8px 14px; border-bottom: 1px solid #e2e8f0;">${escapeHtml(assignment)}</td></tr>
                <tr><td style="padding: 8px 14px; background: #f8fafc; font-weight: 700;">Attachment</td><td style="padding: 8px 14px;"><strong>${escapeHtml(attachmentType)}</strong> &middot; ${escapeHtml(fileName)}</td></tr>
              </table>
              <div style="padding: 12px 14px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 13px; color: #334155;">
                &#128194; <strong>Your Attachments</strong> &rarr; Check below<br>
                &#10024; <strong>Your next adventure</strong> &rarr; Just getting started!
              </div>
            </div>

            <!-- Seva GIS Spotlight -->
            <div style="display: flex; align-items: center; gap: 14px; padding: 14px 16px; border: 1.5px solid #bae6fd; background: #f0f9ff; border-radius: 12px; margin-bottom: 20px;">
              <img src="${SEVA_GIS_LOGO_URL}" alt="Seva GIS" width="48" height="48" style="border-radius: 10px; background: #ffffff; border: 1px solid #cbd5e1; padding: 4px; display: block;" />
              <div style="font-size: 13px; line-height: 1.5;">
                <div style="font-weight: 800; color: #0369a1;">&#127757; Visit Seva GIS</div>
                <div style="color: #334155;">Explore our open-source GIS portal &amp; geospatial tools!</div>
                <a href="${SEVA_GIS_URL}" style="color: #0284c7; font-weight: 700; text-decoration: none;">Open Seva GIS &rarr;</a>
              </div>
            </div>

            <!-- Footer -->
            <div style="text-align: center; font-size: 13px; color: #475569; line-height: 1.7; border-top: 1px solid #e2e8f0; padding-top: 18px;">
              Thanks again for choosing <a href="${SITE_URL}" style="color: #059669; font-weight: 700; text-decoration: none;">SpectraDesk</a>.<br>
              Keep exploring. Keep creating. Stay spectacular! &#127775;<br><br>
              <strong style="color: #0f172a;">THE SPECTRADESK TEAM</strong><br>
              <span style="font-size: 12px;">Your workspace. Your tools. Your creativity.</span><br>
              <div style="margin-top: 10px; font-size: 11px; font-weight: 800; letter-spacing: 0.16em; color: #64748b;">
                &#9889; END OF TRANSMISSION &#9889;
              </div>
            </div>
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
