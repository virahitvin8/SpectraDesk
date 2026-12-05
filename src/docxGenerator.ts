import JSZip from 'jszip';
import { AssignmentTopic, assetUrl } from './catalog';

export interface StudentDetails {
  name: string;
  pid: string;
  date: string;
}

const NAME_TOKEN = '{{STUDENT_NAME}}';
const PID_TOKEN = '{{PID_NUMBER}}';
const DATE_TOKEN = '{{ASSIGNMENT_DATE}}';

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Fill the front-page tokens of a prepared Word master without touching the
 * assignment body, headers or footers.
 */
export async function generatePersonalizedDocx(
  assignment: AssignmentTopic,
  student: StudentDetails,
): Promise<Blob> {
  const response = await fetch(assetUrl(assignment.docxFile));
  if (!response.ok) {
    throw new Error(`Could not load the Word file (${response.status}).`);
  }

  const zip = await JSZip.loadAsync(await response.arrayBuffer());
  const documentEntry = zip.file('word/document.xml');
  if (!documentEntry) {
    throw new Error('This Word file has an unexpected structure.');
  }

  let xml = await documentEntry.async('string');
  xml = xml
    .split(NAME_TOKEN)
    .join(escapeXml(student.name.trim()))
    .split(PID_TOKEN)
    .join(escapeXml(student.pid.trim()))
    .split(DATE_TOKEN)
    .join(escapeXml(student.date.trim()));

  zip.file('word/document.xml', xml);

  const docProps = zip.file('docProps/core.xml');
  if (docProps) {
    let core = await docProps.async('string');
    core = core.replace(
      /<dc:title>[^<]*<\/dc:title>/,
      `<dc:title>${escapeXml(assignment.title)}</dc:title>`,
    );
    core = core.replace(
      /<dc:creator>[^<]*<\/dc:creator>/,
      `<dc:creator>${escapeXml(student.name.trim())}</dc:creator>`,
    );
    zip.file('docProps/core.xml', core);
  }

  return zip.generateAsync({
    type: 'blob',
    mimeType: DOCX_MIME,
    compression: 'DEFLATE',
    compressionOptions: { level: 1 },
  });
}
