import JSZip from 'jszip';
import { AssignmentTopic, DEFAULT_DEGREE, assetUrl } from './catalog';

export interface StudentDetails {
  name: string;
  pid: string;
  date: string;
  degree?: string;
}

const DEFAULT_TEMPLATE_NAME = 'N. Akshit Vinay';
const DEFAULT_TEMPLATE_PID = '25MSRSGIS001';
const DEFAULT_TEMPLATE_DATE = 'December 2026';
const DEFAULT_TEMPLATE_DEGREE =
  'M.Sc. Remote Sensing and GIS (Second Year, Third Semester)';

const NAME_TOKEN = '{{STUDENT_NAME}}';
const PID_TOKEN = '{{PID_NUMBER}}';
const DATE_TOKEN = '{{ASSIGNMENT_DATE}}';
const DEGREE_TOKEN = '{{DEGREE}}';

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

function replaceAll(xml: string, search: string, replacement: string): string {
  if (!search || search === replacement) return xml;
  return xml.split(search).join(replacement);
}

/**
 * Personalize Student Name, PID No, Date, and Degree inside word/document.xml
 * of a standardized Word master without altering the body content or layout.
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

  const safeName = escapeXml(student.name.trim());
  const safePid = escapeXml(student.pid.trim());
  const safeDate = escapeXml((student.date || assignment.date).trim());
  const safeDegree = escapeXml((student.degree || DEFAULT_DEGREE).trim());

  let xml = await documentEntry.async('string');
  xml = replaceAll(xml, NAME_TOKEN, safeName);
  xml = replaceAll(xml, PID_TOKEN, safePid);
  xml = replaceAll(xml, DEGREE_TOKEN, safeDegree);

  xml = replaceAll(xml, DEFAULT_TEMPLATE_NAME, safeName);
  xml = replaceAll(xml, DEFAULT_TEMPLATE_PID, safePid);
  const dateTargets = new Set([DATE_TOKEN, assignment.date, DEFAULT_TEMPLATE_DATE]);
  for (const target of dateTargets) {
    xml = replaceAll(xml, target, safeDate);
  }
  xml = replaceAll(xml, DEFAULT_TEMPLATE_DEGREE, safeDegree);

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
      `<dc:creator>${safeName}</dc:creator>`,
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
