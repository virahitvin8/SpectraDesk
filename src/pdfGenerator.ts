import { PDFDocument, PDFImage, PDFPage, StandardFonts, degrees, rgb, PDFFont, RGB } from 'pdf-lib';
import QRCode from 'qrcode';
import { AssignmentTopic, COURSES, DEGREE_OPTIONS, UNIVERSITY, assetUrl } from './catalog';

export interface StudentDetails {
  name: string;
  pid: string;
  date: string;
  degree?: string;
}

export type BorderKind =
  | 'double-diamond'
  | 'ornate-bracket'
  | 'stepped-deco'
  | 'triple-academic'
  | 'bevel-frame'
  | 'architect-frame'
  | 'ribbon-polygon'
  | 'mat-dashed-inner';

export type HeaderFooterKind =
  | 'rule-with-diamond'
  | 'double-rule'
  | 'dashed-rule'
  | 'centered-tick'
  | 'split-bar'
  | 'minimal-line';

export type OrnamentKind = string;

export interface PageStyle {
  id: string;
  label: string;
  borderKind: BorderKind;
  headerFooterKind: HeaderFooterKind;
  ornament?: OrnamentKind;
  pngBorder?: string; // Maps to border-01.png through border-23.png
  primary: RGB;
  secondary: RGB;
  primaryHex: string;
  secondaryHex: string;
  boxBg: RGB;
  boxBorder: RGB;
}

export const PAGE_STYLES: PageStyle[] = [
  {
    id: 'navy-double-diamond',
    label: 'Navy · Double Diamond',
    borderKind: 'double-diamond',
    headerFooterKind: 'rule-with-diamond',
    ornament: 'border-01',
    pngBorder: 'border-01',
    primary: rgb(0.086, 0.227, 0.42),
    secondary: rgb(0.38, 0.53, 0.72),
    primaryHex: '#163A6B',
    secondaryHex: '#6187B8',
    boxBg: rgb(0.965, 0.978, 0.995),
    boxBorder: rgb(0.76, 0.82, 0.9),
  },
  {
    id: 'royal-purple-ornate',
    label: 'Royal Purple · Ornate Bracket',
    borderKind: 'ornate-bracket',
    headerFooterKind: 'double-rule',
    ornament: 'border-02',
    pngBorder: 'border-02',
    primary: rgb(0.35, 0.14, 0.56),
    secondary: rgb(0.62, 0.46, 0.78),
    primaryHex: '#59248F',
    secondaryHex: '#9E75C7',
    boxBg: rgb(0.98, 0.966, 0.994),
    boxBorder: rgb(0.83, 0.75, 0.91),
  },
  {
    id: 'emerald-stepped-deco',
    label: 'Emerald · Stepped Deco',
    borderKind: 'stepped-deco',
    headerFooterKind: 'centered-tick',
    ornament: 'border-03',
    pngBorder: 'border-03',
    primary: rgb(0.055, 0.41, 0.31),
    secondary: rgb(0.38, 0.67, 0.57),
    primaryHex: '#0E694F',
    secondaryHex: '#61AB91',
    boxBg: rgb(0.96, 0.988, 0.978),
    boxBorder: rgb(0.72, 0.86, 0.8),
  },
  {
    id: 'burgundy-triple-academic',
    label: 'Burgundy · Triple Academic',
    borderKind: 'triple-academic',
    headerFooterKind: 'split-bar',
    ornament: 'border-04',
    pngBorder: 'border-04',
    primary: rgb(0.51, 0.11, 0.17),
    secondary: rgb(0.75, 0.46, 0.51),
    primaryHex: '#821C2B',
    secondaryHex: '#BF7582',
    boxBg: rgb(0.992, 0.97, 0.972),
    boxBorder: rgb(0.88, 0.76, 0.78),
  },
  {
    id: 'teal-bevel-frame',
    label: 'Teal · Bevel Frame',
    borderKind: 'bevel-frame',
    headerFooterKind: 'minimal-line',
    ornament: 'border-05',
    pngBorder: 'border-05',
    primary: rgb(0.05, 0.39, 0.45),
    secondary: rgb(0.41, 0.69, 0.74),
    primaryHex: '#0D6373',
    secondaryHex: '#69B0BD',
    boxBg: rgb(0.96, 0.986, 0.99),
    boxBorder: rgb(0.73, 0.86, 0.89),
  },
  {
    id: 'indigo-architect',
    label: 'Indigo · Architect Frame',
    borderKind: 'architect-frame',
    headerFooterKind: 'rule-with-diamond',
    ornament: 'border-06',
    pngBorder: 'border-06',
    primary: rgb(0.2, 0.21, 0.52),
    secondary: rgb(0.51, 0.53, 0.78),
    primaryHex: '#333685',
    secondaryHex: '#8287C7',
    boxBg: rgb(0.968, 0.97, 0.995),
    boxBorder: rgb(0.78, 0.8, 0.91),
  },
  {
    id: 'forest-ribbon-polygon',
    label: 'Forest · Ribbon Polygon',
    borderKind: 'ribbon-polygon',
    headerFooterKind: 'double-rule',
    ornament: 'border-07',
    pngBorder: 'border-07',
    primary: rgb(0.13, 0.35, 0.19),
    secondary: rgb(0.47, 0.66, 0.52),
    primaryHex: '#215930',
    secondaryHex: '#78A885',
    boxBg: rgb(0.966, 0.986, 0.97),
    boxBorder: rgb(0.76, 0.86, 0.78),
  },
  {
    id: 'plum-mat-dashed',
    label: 'Plum · Dashed Mat',
    borderKind: 'mat-dashed-inner',
    headerFooterKind: 'dashed-rule',
    ornament: 'border-08',
    pngBorder: 'border-08',
    primary: rgb(0.38, 0.17, 0.44),
    secondary: rgb(0.66, 0.5, 0.72),
    primaryHex: '#612B70',
    secondaryHex: '#A880B8',
    boxBg: rgb(0.984, 0.968, 0.99),
    boxBorder: rgb(0.85, 0.77, 0.89),
  },
  {
    id: 'terracotta-double-diamond',
    label: 'Terracotta · Double Diamond',
    borderKind: 'double-diamond',
    headerFooterKind: 'centered-tick',
    ornament: 'border-09',
    pngBorder: 'border-09',
    primary: rgb(0.62, 0.25, 0.15),
    secondary: rgb(0.82, 0.54, 0.45),
    primaryHex: '#9E4026',
    secondaryHex: '#D18A73',
    boxBg: rgb(0.992, 0.974, 0.966),
    boxBorder: rgb(0.9, 0.79, 0.74),
  },
  {
    id: 'cobalt-ornate-bracket',
    label: 'Cobalt · Ornate Bracket',
    borderKind: 'ornate-bracket',
    headerFooterKind: 'split-bar',
    ornament: 'border-10',
    pngBorder: 'border-10',
    primary: rgb(0.11, 0.32, 0.65),
    secondary: rgb(0.48, 0.65, 0.88),
    primaryHex: '#1C52A6',
    secondaryHex: '#7AA6E0',
    boxBg: rgb(0.964, 0.978, 0.996),
    boxBorder: rgb(0.76, 0.84, 0.94),
  },
  {
    id: 'wine-stepped-deco',
    label: 'Wine · Stepped Deco',
    borderKind: 'stepped-deco',
    headerFooterKind: 'rule-with-diamond',
    ornament: 'border-11',
    pngBorder: 'border-11',
    primary: rgb(0.45, 0.12, 0.25),
    secondary: rgb(0.73, 0.49, 0.58),
    primaryHex: '#731F40',
    secondaryHex: '#BA7D94',
    boxBg: rgb(0.99, 0.97, 0.978),
    boxBorder: rgb(0.87, 0.76, 0.81),
  },
  {
    id: 'bronze-triple-academic',
    label: 'Bronze · Triple Academic',
    borderKind: 'triple-academic',
    headerFooterKind: 'double-rule',
    ornament: 'border-12',
    pngBorder: 'border-12',
    primary: rgb(0.46, 0.31, 0.14),
    secondary: rgb(0.73, 0.6, 0.45),
    primaryHex: '#754F24',
    secondaryHex: '#BA9973',
    boxBg: rgb(0.99, 0.982, 0.966),
    boxBorder: rgb(0.87, 0.81, 0.72),
  },
  {
    id: 'sapphire-bevel-frame',
    label: 'Sapphire · Bevel Frame',
    borderKind: 'bevel-frame',
    headerFooterKind: 'centered-tick',
    ornament: 'border-13',
    pngBorder: 'border-13',
    primary: rgb(0.1, 0.27, 0.54),
    secondary: rgb(0.46, 0.61, 0.83),
    primaryHex: '#1A458A',
    secondaryHex: '#759CD4',
    boxBg: rgb(0.964, 0.976, 0.995),
    boxBorder: rgb(0.76, 0.82, 0.92),
  },
  {
    id: 'charcoal-architect',
    label: 'Charcoal · Architect Frame',
    borderKind: 'architect-frame',
    headerFooterKind: 'minimal-line',
    ornament: 'border-14',
    pngBorder: 'border-14',
    primary: rgb(0.18, 0.2, 0.23),
    secondary: rgb(0.52, 0.55, 0.59),
    primaryHex: '#2E333B',
    secondaryHex: '#858C96',
    boxBg: rgb(0.972, 0.974, 0.977),
    boxBorder: rgb(0.8, 0.81, 0.83),
  },
  {
    id: 'maroon-ribbon-polygon',
    label: 'Maroon · Ribbon Polygon',
    borderKind: 'ribbon-polygon',
    headerFooterKind: 'split-bar',
    ornament: 'border-15',
    pngBorder: 'border-15',
    primary: rgb(0.47, 0.09, 0.12),
    secondary: rgb(0.72, 0.44, 0.47),
    primaryHex: '#78171F',
    secondaryHex: '#B87078',
    boxBg: rgb(0.992, 0.969, 0.97),
    boxBorder: rgb(0.88, 0.75, 0.76),
  },
  {
    id: 'jade-mat-dashed',
    label: 'Jade · Dashed Mat',
    borderKind: 'mat-dashed-inner',
    headerFooterKind: 'dashed-rule',
    ornament: 'border-16',
    pngBorder: 'border-16',
    primary: rgb(0.07, 0.36, 0.34),
    secondary: rgb(0.44, 0.66, 0.64),
    primaryHex: '#125C57',
    secondaryHex: '#70A8A3',
    boxBg: rgb(0.962, 0.986, 0.984),
    boxBorder: rgb(0.74, 0.85, 0.84),
  },
  {
    id: 'slate-blue-double-diamond',
    label: 'Slate Blue · Double Diamond',
    borderKind: 'double-diamond',
    headerFooterKind: 'double-rule',
    ornament: 'border-17',
    pngBorder: 'border-17',
    primary: rgb(0.22, 0.31, 0.42),
    secondary: rgb(0.54, 0.63, 0.73),
    primaryHex: '#384F6B',
    secondaryHex: '#8AA1BA',
    boxBg: rgb(0.968, 0.977, 0.988),
    boxBorder: rgb(0.78, 0.83, 0.89),
  },
  {
    id: 'crimson-ornate-bracket',
    label: 'Crimson · Ornate Bracket',
    borderKind: 'ornate-bracket',
    headerFooterKind: 'rule-with-diamond',
    ornament: 'border-18',
    pngBorder: 'border-18',
    primary: rgb(0.6, 0.12, 0.16),
    secondary: rgb(0.8, 0.47, 0.5),
    primaryHex: '#991F29',
    secondaryHex: '#CC7880',
    boxBg: rgb(0.994, 0.971, 0.973),
    boxBorder: rgb(0.89, 0.76, 0.78),
  },
  {
    id: 'olive-stepped-deco',
    label: 'Olive · Stepped Deco',
    borderKind: 'stepped-deco',
    headerFooterKind: 'dashed-rule',
    ornament: 'border-19',
    pngBorder: 'border-19',
    primary: rgb(0.32, 0.39, 0.16),
    secondary: rgb(0.61, 0.67, 0.47),
    primaryHex: '#526329',
    secondaryHex: '#9CAB78',
    boxBg: rgb(0.98, 0.986, 0.964),
    boxBorder: rgb(0.83, 0.86, 0.74),
  },
  {
    id: 'midnight-triple-academic',
    label: 'Midnight · Triple Academic',
    borderKind: 'triple-academic',
    headerFooterKind: 'minimal-line',
    ornament: 'border-20',
    pngBorder: 'border-20',
    primary: rgb(0.07, 0.16, 0.31),
    secondary: rgb(0.42, 0.52, 0.67),
    primaryHex: '#12294F',
    secondaryHex: '#6B85AB',
    boxBg: rgb(0.966, 0.976, 0.991),
    boxBorder: rgb(0.76, 0.81, 0.89),
  },
  {
    id: 'berry-petal-mosaic',
    label: 'Berry · Petal Mosaic',
    borderKind: 'double-diamond',
    headerFooterKind: 'minimal-line',
    ornament: 'border-21',
    pngBorder: 'border-21',
    primary: rgb(0.54, 0.055, 0.23),
    secondary: rgb(0.95, 0.45, 0.71),
    primaryHex: '#8A0E3B',
    secondaryHex: '#F472B6',
    boxBg: rgb(0.992, 0.974, 0.984),
    boxBorder: rgb(0.89, 0.76, 0.83),
  },
  {
    id: 'silver-contour-ribbon',
    label: 'Silver · Contour Ribbon',
    borderKind: 'triple-academic',
    headerFooterKind: 'double-rule',
    ornament: 'border-22',
    pngBorder: 'border-22',
    primary: rgb(0.22, 0.26, 0.33),
    secondary: rgb(0.58, 0.64, 0.72),
    primaryHex: '#384254',
    secondaryHex: '#94A3B8',
    boxBg: rgb(0.968, 0.973, 0.982),
    boxBorder: rgb(0.8, 0.84, 0.9),
  },
  {
    id: 'mint-laurel-organic',
    label: 'Mint · Laurel Crest',
    borderKind: 'ornate-bracket',
    headerFooterKind: 'split-bar',
    ornament: 'border-23',
    pngBorder: 'border-23',
    primary: rgb(0.082, 0.196, 0.298),
    secondary: rgb(0.29, 0.761, 0.604),
    primaryHex: '#15324C',
    secondaryHex: '#4AC29A',
    boxBg: rgb(0.974, 0.98, 0.976),
    boxBorder: rgb(0.76, 0.83, 0.84),
  },
];

const BORDER_INSET = 26;

function drawParallelCornerTicks(
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: RGB,
  len = 8,
  thickness = 0.7,
  opacity = 0.65,
): void {
  const corners: Array<[number, number, number, number]> = [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    page.drawLine({
      start: { x: cx, y: cy },
      end: { x: cx + dx * len, y: cy },
      thickness,
      color,
      opacity,
    });
    page.drawLine({
      start: { x: cx, y: cy },
      end: { x: cx, y: cy + dy * len },
      thickness,
      color,
      opacity,
    });
  }
}

/**
 * Draw a transparent matching inside shade inside the CropBox-safe border frame.
 * Safe for both Page 1 and copied body pages without obscuring text or charts.
 */
function drawPageTint(page: PDFPage, style: PageStyle): void {
  const { x: ox, y: oy, width: W, height: H } = page.getCropBox();
  const m = BORDER_INSET;
  page.drawRectangle({
    x: ox + m,
    y: oy + m,
    width: W - m * 2,
    height: H - m * 2,
    color: style.primary,
    opacity: 0.07,
  });
  // Subtle inner header & footer accent wash
  page.drawRectangle({
    x: ox + m + 4,
    y: oy + H - m - 14,
    width: W - (m + 4) * 2,
    height: 10,
    color: style.primary,
    opacity: 0.04,
  });
  page.drawRectangle({
    x: ox + m + 4,
    y: oy + m + 4,
    width: W - (m + 4) * 2,
    height: 10,
    color: style.primary,
    opacity: 0.04,
  });
}

function drawOrnamentalCorners(page: PDFPage, ornamentImg: PDFImage): void {
  const { x: ox, y: oy, width: W, height: H } = page.getCropBox();
  const m = BORDER_INSET + 2;
  const sz = 38;
  const opacity = 0.72;
  // Top-Left
  page.drawImage(ornamentImg, { x: ox + m, y: oy + H - m - sz, width: sz, height: sz, opacity });
  // Top-Right
  page.drawImage(ornamentImg, {
    x: ox + W - m - sz,
    y: oy + H - m,
    width: sz,
    height: sz,
    rotate: degrees(-90),
    opacity,
  });
  // Bottom-Right
  page.drawImage(ornamentImg, {
    x: ox + W - m,
    y: oy + m + sz,
    width: sz,
    height: sz,
    rotate: degrees(180),
    opacity,
  });
  // Bottom-Left
  page.drawImage(ornamentImg, {
    x: ox + m + sz,
    y: oy + m,
    width: sz,
    height: sz,
    rotate: degrees(90),
    opacity,
  });
}

function drawPageDecorations(
  page: PDFPage,
  style: PageStyle,
  ornamentImg: PDFImage | null = null,
): void {
  const { x: ox, y: oy, width: W, height: H } = page.getCropBox();
  const { primary, secondary } = style;
  const m = BORDER_INSET;

  // Clean double-rectangle outer frame matching the PNG page border preview
  page.drawRectangle({
    x: ox + m,
    y: oy + m,
    width: W - m * 2,
    height: H - m * 2,
    borderColor: primary,
    borderWidth: 1.4,
  });
  page.drawRectangle({
    x: ox + m + 4,
    y: oy + m + 4,
    width: W - (m + 4) * 2,
    height: H - (m + 4) * 2,
    borderColor: secondary,
    borderWidth: 0.75,
  });

  if (ornamentImg) {
    drawOrnamentalCorners(page, ornamentImg);
  }
}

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
    throw new Error('Please use standard Latin characters in your name and PID.');
  }
}

function normalizeCentreName(text: string): string {
  return text.replace(/geotech\s+cent(?:er|re)/gi, 'Center for Geospatial Technologies');
}

function buildCompactQrUrl(
  assignmentId: string,
  name: string,
  pid: string,
  degreeText: string,
  date: string,
): string {
  const matchedDegree = DEGREE_OPTIONS.find(
    (opt) => opt.fullLabel === degreeText || opt.key === degreeText,
  );
  const url = new URL('https://virahitvin8.github.io/SpectraDesk/');
  url.searchParams.set('dl', '1');
  url.searchParams.set('a', assignmentId);
  url.searchParams.set('n', name);
  url.searchParams.set('p', pid);
  url.searchParams.set('deg', matchedDegree ? matchedDegree.key : degreeText);
  url.searchParams.set('dt', date);
  return url.toString();
}

async function embedQrPng(
  pdf: PDFDocument,
  qrUrl: string,
  darkHex: string,
  lightHex: string,
  margin = 1,
): Promise<PDFImage> {
  const dataUrl = await QRCode.toDataURL(qrUrl, {
    errorCorrectionLevel: 'M',
    margin,
    width: 240,
    color: {
      dark: darkHex,
      light: lightHex,
    },
  });
  const bytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
  return pdf.embedPng(bytes);
}

function drawFinalPageSealQr(
  page: PDFPage,
  qrImg: PDFImage,
  logoImg: PDFImage | null,
  style: PageStyle,
  font: PDFFont,
): void {
  const { x: ox, y: oy, width: W } = page.getCropBox();
  const sealW = 52;
  const sealH = logoImg ? (logoImg.height / logoImg.width) * sealW : 52;
  const sealX = ox + W - 92;
  const sealY = oy + 52;
  const centerX = sealX + sealW / 2;
  const centerY = sealY + sealH / 2;

  if (logoImg) {
    page.drawImage(logoImg, {
      x: sealX,
      y: sealY,
      width: sealW,
      height: sealH,
      opacity: 0.45,
    });
  }

  // Crisp white quiet-zone backing inside the logo seal so phone cameras scan reliably
  const qrBoxSize = 34;
  const qrSize = 30;
  // Parallel outer frame around the seal
  drawParallelCornerTicks(
    page,
    sealX - 4,
    sealY - 4,
    sealW + 8,
    sealH + 8,
    style.secondary,
    7,
    0.65,
    0.75,
  );
  page.drawRectangle({
    x: centerX - qrBoxSize / 2,
    y: centerY - qrBoxSize / 2,
    width: qrBoxSize,
    height: qrBoxSize,
    color: rgb(1, 1, 1),
    borderColor: style.primary,
    borderWidth: 0.65,
  });
  page.drawImage(qrImg, {
    x: centerX - qrSize / 2,
    y: centerY - qrSize / 2,
    width: qrSize,
    height: qrSize,
  });

  // Small upward vector arrow + "Scan me" directly below the seal (safely above 26pt border)
  const arrowTipY = sealY - 2.5;
  const arrowBaseY = sealY - 7.5;
  page.drawLine({
    start: { x: centerX, y: arrowBaseY },
    end: { x: centerX, y: arrowTipY },
    thickness: 0.85,
    color: style.primary,
  });
  page.drawLine({
    start: { x: centerX - 2.5, y: arrowTipY - 2.5 },
    end: { x: centerX, y: arrowTipY },
    thickness: 0.85,
    color: style.primary,
  });
  page.drawLine({
    start: { x: centerX + 2.5, y: arrowTipY - 2.5 },
    end: { x: centerX, y: arrowTipY },
    thickness: 0.85,
    color: style.primary,
  });

  const label = 'Scan me';
  const labelSize = 6.5;
  const labelW = font.widthOfTextAtSize(label, labelSize);
  page.drawText(label, {
    x: centerX - labelW / 2,
    y: arrowBaseY - 7,
    size: labelSize,
    font,
    color: style.primary,
  });
}

export async function generatePersonalizedPdf(
  assignment: AssignmentTopic,
  student: StudentDetails,
  styleId?: string,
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

  const style =
    (styleId ? PAGE_STYLES.find((s) => s.id === styleId) : undefined) ??
    PAGE_STYLES[Math.floor(Math.random() * PAGE_STYLES.length)];

  // Load the assignment first so the new cover matches the body page size
  // (SHUATS RGIS 803 files are A4, while RGIS 804 files are US Letter).
  const response = await fetch(assetUrl(assignment.pdfFile));
  if (!response.ok) {
    throw new Error(`Could not load the assignment PDF (${response.status}).`);
  }
  const sourceDoc = await PDFDocument.load(await response.arrayBuffer());
  const { width: W, height: H } = sourceDoc.getPage(0).getSize();
  const innerW = W - 116;
  const page = pdf.addPage([W, H]);

  // Apply matching inside shade on Page 1
  drawPageTint(page, style);

  const navy = rgb(0.086, 0.227, 0.42); // #163A6B
  const crimson = rgb(0.659, 0.094, 0.094); // #A81818
  const green = rgb(0.18, 0.49, 0.196); // #2E7D32
  const slate = rgb(0.3, 0.33, 0.36);

  const drawCentered = (
    text: string,
    yPos: number,
    size: number,
    font: PDFFont,
    color = navy,
    maxW = innerW,
    lineGap = 8,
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

  // 1. University logo (also reused in the final-page QR seal)
  let cursorY = H - 56;
  let logoImg: PDFImage | null = null;
  try {
    const logoBytes = await fetch(assetUrl('shuats_logo.png')).then((r) => {
      if (!r.ok) throw new Error('logo');
      return r.arrayBuffer();
    });
    logoImg = await pdf.embedPng(logoBytes);
    const logoW = 114;
    const logoH = (logoImg.height / logoImg.width) * logoW;
    const logoX = (W - logoW) / 2;
    const logoY = cursorY - logoH;
    // Complementary parallel inner vector frame around the SHUATS logo
    drawParallelCornerTicks(
      page,
      logoX - 8,
      logoY - 6,
      logoW + 16,
      logoH + 12,
      style.secondary,
      9,
      0.7,
      0.7,
    );
    page.drawImage(logoImg, {
      x: logoX,
      y: logoY,
      width: logoW,
      height: logoH,
    });
    cursorY -= logoH + 30;
  } catch {
    cursorY -= 26;
  }

  // 2. University name and address
  cursorY = drawCentered(UNIVERSITY.name, cursorY, 13.5, bold, navy, innerW, 8);
  cursorY = drawCentered(UNIVERSITY.address, cursorY, 12, bold, navy, innerW, 8);
  cursorY -= 28;

  // 3. Title
  cursorY = drawCentered(`Title: ${assignment.title}`, cursorY, 16.5, bold, green, innerW - 12, 10);
  cursorY -= assignment.course === 'RGIS803' ? 30 : 22;

  // 4. Study area (omitted on Hyperspectral RGIS803 assignments)
  if (assignment.course !== 'RGIS803') {
    cursorY = drawCentered(`Study Area: ${assignment.studyArea}`, cursorY, 12, bold, navy, innerW, 8);
    cursorY -= 24;
  }

  // 5. Centre, degree, course code and course name
  cursorY = drawCentered(normalizeCentreName(course.centre), cursorY, 14, bold, crimson, innerW, 9);
  cursorY = drawCentered(degreeText, cursorY, 12.5, bold, crimson, innerW, 9);
  cursorY = drawCentered(`${course.code} - ${course.title}`, cursorY, 13, bold, navy, innerW, 9);
  cursorY -= 26;

  // 6. Date
  cursorY = drawCentered(student.date, cursorY, 12.5, bold, slate, innerW, 8);

  // 7. Submitted by / Submitted to box anchored cleanly toward the bottom without overflowing
  const boxX = 58;
  const boxW = W - 116;
  const boxH = 98;
  const boxY = Math.max(64, Math.min(cursorY - boxH - 28, 132));

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    borderColor: style.boxBorder,
    borderWidth: 1.1,
    color: style.boxBg,
  });
  // Parallel complementary inner vector frame around Submitted By/To box
  drawParallelCornerTicks(
    page,
    boxX - 4,
    boxY - 4,
    boxW + 8,
    boxH + 8,
    style.secondary,
    10,
    0.75,
    0.75,
  );
  page.drawLine({
    start: { x: boxX + boxW / 2, y: boxY },
    end: { x: boxX + boxW / 2, y: boxY + boxH },
    thickness: 1,
    color: style.boxBorder,
  });

  // Left cell
  page.drawText('Submitted by:', {
    x: boxX + 16,
    y: boxY + boxH - 24,
    size: 10.5,
    font: bold,
    color: navy,
  });
  page.drawText(toWinAnsi(name), {
    x: boxX + 16,
    y: boxY + boxH - 46,
    size: 11.5,
    font: bold,
    color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText(`PID No: ${toWinAnsi(pid)}`, {
    x: boxX + 16,
    y: boxY + boxH - 66,
    size: 10,
    font: regular,
    color: slate,
  });

  // Right cell
  const rightX = boxX + boxW / 2 + 16;
  page.drawText('Submitted to:', {
    x: rightX,
    y: boxY + boxH - 24,
    size: 10.5,
    font: bold,
    color: navy,
  });
  page.drawText(toWinAnsi(course.submittedToName), {
    x: rightX,
    y: boxY + boxH - 46,
    size: 11.5,
    font: bold,
    color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText(toWinAnsi(normalizeCentreName(course.submittedToRole)), {
    x: rightX,
    y: boxY + boxH - 66,
    size: 9.5,
    font: regular,
    color: slate,
  });

  // Load optional ornamental corner PNG if configured for this style
  let ornamentImg: PDFImage | null = null;
  if (style.ornament) {
    try {
      const ornBytes = await fetch(assetUrl(`borders/${style.ornament}.png`)).then((r) => {
        if (!r.ok) throw new Error('ornament');
        return r.arrayBuffer();
      });
      ornamentImg = await pdf.embedPng(ornBytes);
    } catch {
      ornamentImg = null;
    }
  }

  // Apply chosen page style (CropBox-safe double-line frame + PNG corner borders) to Page 1
  drawPageDecorations(page, style, ornamentImg);

  // 8. Append the untouched body pages, replacing the original cover page,
  // and apply the same matching inside shade + border decorations across all body pages.
  const totalPages = sourceDoc.getPageCount();
  const bodyIndices = Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => i + 1);
  if (bodyIndices.length > 0) {
    const copied = await pdf.copyPages(sourceDoc, bodyIndices);
    for (const p of copied) {
      drawPageTint(p, style);
      drawPageDecorations(p, style, ornamentImg);
      pdf.addPage(p);
    }
  }

  // 9. Embed scannable SHUATS logo + QR seal with upward arrow & "Scan me" on the final page only.
  const qrUrl = buildCompactQrUrl(assignment.id, name, pid, degreeText, student.date);
  const sealQrImg = await embedQrPng(pdf, qrUrl, '#0f172a', '#ffffff', 1);
  const allPages = pdf.getPages();
  const lastPage = allPages[allPages.length - 1];
  if (lastPage) {
    drawFinalPageSealQr(lastPage, sealQrImg, logoImg, style, bold);
  }

  pdf.setTitle(toWinAnsi(assignment.title));
  pdf.setAuthor(toWinAnsi(name));
  pdf.setCreator('SpectraDesk - SHUATS Center for Geospatial Technologies');
  pdf.setProducer('SpectraDesk');

  const bytes = await pdf.save();
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: 'application/pdf' });
}