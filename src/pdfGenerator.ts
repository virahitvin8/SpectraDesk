import { PDFDocument, StandardFonts, rgb, PDFFont } from 'pdf-lib';
import { AssignmentTopic, COURSES, UNIVERSITY, assetUrl } from './catalog';
import type { StudentDetails } from './docxGenerator';

/** Replace characters outside WinAnsi so StandardFonts never throws. */
function toWinAnsi(text: string): string {
  return text
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00B5|\u03BC/g, 'u')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\xFF\n]/g, ' ');
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = toWinAnsi(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function assertEncodable(font: PDFFont, value: string): void {
  try {
    font.encodeText(value);
  } catch {
    throw new Error(
      'Please use Latin characters in your name and PID for the PDF version. ' +
        'The Word version accepts any script.',
    );
  }
}

export async function generatePersonalizedPdf(
  assignment: AssignmentTopic,
  student: StudentDetails,
): Promise<Blob> {
  const course = COURSES[assignment.course];
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.TimesRoman);
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold);

  const name = student.name.trim();
  const pid = student.pid.trim();
  const degreeText = student.degree?.trim() || course.degree;
  assertEncodable(regular, name);
  assertEncodable(regular, pid);
  assertEncodable(regular, degreeText);

  // Load the assignment first so the new cover matches the body page size
  // (SHUATS RGIS 803 files are A4, while RGIS 804 files are US Letter).
  const response = await fetch(assetUrl(assignment.pdfFile));
  if (!response.ok) {
    throw new Error(`Could not load the assignment PDF (${response.status}).`);
  }
  const sourceDoc = await PDFDocument.load(await response.arrayBuffer());
  const { width: W, height: H } = sourceDoc.getPage(0).getSize();
  const innerW = W - 100;
  const page = pdf.addPage([W, H]);

  const navy = rgb(0.086, 0.227, 0.42); // #163A6B
  const crimson = rgb(0.659, 0.094, 0.094); // #A81818
  const green = rgb(0.18, 0.49, 0.196); // #2E7D32
  const slate = rgb(0.33, 0.33, 0.33);

  const drawCentered = (
    text: string,
    yPos: number,
    size: number,
    font: PDFFont,
    color = navy,
    maxW = 495,
    lineGap = 6,
  ): number => {
    const lines = wrapText(text, font, size, maxW);
    let y = yPos;
    for (const line of lines) {
      const width = font.widthOfTextAtSize(line, size);
      page.drawText(line, { x: (W - width) / 2, y, size, font, color });
      y -= size + lineGap;
    }
    return y;
  };

  // 1. University logo
  let cursorY = H - 56;
  try {
    const logoBytes = await fetch(assetUrl('shuats_logo.png')).then((r) => {
      if (!r.ok) throw new Error('logo');
      return r.arrayBuffer();
    });
    const logoImg = await pdf.embedPng(logoBytes);
    const logoW = 114;
    const logoH = (logoImg.height / logoImg.width) * logoW;
    page.drawImage(logoImg, {
      x: (W - logoW) / 2,
      y: cursorY - logoH,
      width: logoW,
      height: logoH,
    });
    cursorY -= logoH + 28;
  } catch {
    cursorY -= 24;
  }

  // 2. University name and address
  cursorY = drawCentered(UNIVERSITY.name, cursorY, 13, bold, navy, innerW, 5);
  cursorY = drawCentered(UNIVERSITY.address, cursorY, 12, bold, navy, innerW, 6);
  cursorY -= 26;

  // 3. Title
  cursorY = drawCentered(`Title: ${assignment.title}`, cursorY, 16.5, bold, green, innerW - 12, 8);
  cursorY -= 20;

  // 4. Study area
  cursorY = drawCentered(`Study Area: ${assignment.studyArea}`, cursorY, 12, bold, navy, innerW, 6);
  cursorY -= 26;

  // 5. Centre, degree, course code and course name
  cursorY = drawCentered(course.centre, cursorY, 14, bold, crimson, innerW, 6);
  cursorY = drawCentered(degreeText, cursorY, 12, bold, crimson, innerW, 6);
  cursorY = drawCentered(`${course.code} - ${course.title}`, cursorY, 12.5, bold, navy, innerW, 6);
  cursorY -= 22;

  // 6. Date
  cursorY = drawCentered(student.date, cursorY, 12, bold, slate, innerW, 6);

  // 7. Submitted by / Submitted to box anchored cleanly toward the bottom
  const boxX = 54;
  const boxW = W - 108;
  const boxH = 92;
  const boxY = Math.max(82, Math.min(cursorY - boxH - 28, 136));

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    borderColor: rgb(0.8, 0.84, 0.88),
    borderWidth: 1,
    color: rgb(0.98, 0.99, 1),
  });
  page.drawLine({
    start: { x: boxX + boxW / 2, y: boxY },
    end: { x: boxX + boxW / 2, y: boxY + boxH },
    thickness: 1,
    color: rgb(0.8, 0.84, 0.88),
  });

  // Left cell
  page.drawText('Submitted by:', {
    x: boxX + 14,
    y: boxY + boxH - 22,
    size: 10.5,
    font: bold,
    color: navy,
  });
  page.drawText(toWinAnsi(name), {
    x: boxX + 14,
    y: boxY + boxH - 42,
    size: 11,
    font: bold,
    color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText(`PID No: ${toWinAnsi(pid)}`, {
    x: boxX + 14,
    y: boxY + boxH - 60,
    size: 10,
    font: regular,
    color: slate,
  });

  // Right cell
  const rightX = boxX + boxW / 2 + 14;
  page.drawText('Submitted to:', {
    x: rightX,
    y: boxY + boxH - 22,
    size: 10.5,
    font: bold,
    color: navy,
  });
  page.drawText(toWinAnsi(course.submittedToName), {
    x: rightX,
    y: boxY + boxH - 42,
    size: 11,
    font: bold,
    color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText(toWinAnsi(course.submittedToRole), {
    x: rightX,
    y: boxY + boxH - 60,
    size: 9.5,
    font: regular,
    color: slate,
  });

  // 8. Append the untouched body pages, replacing the original cover page.
  const totalPages = sourceDoc.getPageCount();
  const bodyIndices = Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => i + 1);
  if (bodyIndices.length > 0) {
    const copied = await pdf.copyPages(sourceDoc, bodyIndices);
    for (const p of copied) pdf.addPage(p);
  }

  pdf.setTitle(toWinAnsi(assignment.title));
  pdf.setAuthor(toWinAnsi(name));
  pdf.setCreator('SpectraDesk - SHUATS Centre for Geospatial Technologies');
  pdf.setProducer('SpectraDesk');

  const bytes = await pdf.save();
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: 'application/pdf' });
}
