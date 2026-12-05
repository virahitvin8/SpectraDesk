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
const PORTAL_NAME = 'SpectraDesk — SHUATS Assignment Portal';

/**
 * Health-check endpoint so opening the Web App URL in a browser confirms it is live.
 */
function doGet() {
  return jsonResponse({
    ok: true,
    service: PORTAL_NAME,
    sender: OWNER_EMAIL,
    message: 'SpectraDesk Gmail delivery webhook is active.',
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

    const subject = `[SpectraDesk] ${course} — ${assignment} (${studentName}, ${pid})`;

    const plainBody = [
      `Hello ${studentName},`,
      '',
      'Thank you for using SpectraDesk — the SHUATS Remote Sensing & GIS Assignment Portal.',
      'Your personalized assignment file is attached to this email.',
      '',
      'Submission Details:',
      `  • Student Name    : ${studentName}`,
      `  • PID No.         : ${pid}`,
      `  • Degree          : ${degree}`,
      `  • Course          : ${course}`,
      `  • Assignment      : ${assignment}`,
      `  • Attachment Type : ${attachmentType}`,
      `  • File Name       : ${fileName}`,
      '',
      'Best wishes with your coursework!',
      '— SpectraDesk Portal',
    ].join('\n');

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; max-width: 600px; line-height: 1.6;">
        <h2 style="color: #0f172a; margin-bottom: 8px;">SpectraDesk Assignment Delivery</h2>
        <p>Hello <strong>${escapeHtml(studentName)}</strong>,</p>
        <p>Thank you for using <strong>SpectraDesk</strong> — the SHUATS Remote Sensing &amp; GIS Assignment Portal. Your personalized assignment is attached.</p>
        <table style="border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 14px;">
          <tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Student Name</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(studentName)}</td></tr>
          <tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">PID No.</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(pid)}</td></tr>
          <tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Degree</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(degree)}</td></tr>
          <tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Course</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(course)}</td></tr>
          <tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Assignment</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(assignment)}</td></tr>
          <tr><td style="padding: 6px 10px; border: 1px solid #e2e8f0; background: #f8fafc; font-weight: 600;">Attachment Type</td><td style="padding: 6px 10px; border: 1px solid #e2e8f0;">${escapeHtml(attachmentType)}</td></tr>
        </table>
        <p style="color: #475569; font-size: 13px;">Best wishes with your coursework!<br>— SpectraDesk Portal (${escapeHtml(OWNER_EMAIL)})</p>
      </div>
    `;

    GmailApp.sendEmail(targetEmail, subject, plainBody, {
      htmlBody: htmlBody,
      attachments: [attachmentBlob],
      name: PORTAL_NAME,
      replyTo: OWNER_EMAIL,
    });

    return jsonResponse({
      ok: true,
      message: `Email sent to ${targetEmail} from ${OWNER_EMAIL} with ${attachmentType} attachment.`,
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

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
