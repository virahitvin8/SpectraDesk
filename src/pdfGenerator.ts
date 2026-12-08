import { PDFDocument, PDFImage, PDFPage, StandardFonts, rgb, PDFFont, RGB } from 'pdf-lib';
import QRCode from 'qrcode';
import { AssignmentTopic, COURSES, DEGREE_OPTIONS, UNIVERSITY, assetUrl } from './catalog';

export interface StudentDetails {
  name: string;
  pid: string;
  date: string;
  degree?: string;
}

type BorderKind =
  | 'double-line'
  | 'corner-bracket'
  | 'dashed-accent'
  | 'classic-frame'
  | 'inset-thin'
  | 'top-bottom-bar'
  | 'stepped-corner'
  | 'accent-spine'
  | 'petal-mosaic'
  | 'gradient-ribbon'
  | 'abstract-organic';

type HeaderFooterKind =
  | 'rule-with-diamond'
  | 'double-rule'
  | 'dashed-rule'
  | 'centered-tick'
  | 'split-bar'
  | 'minimal-line';

interface PageStyle {
  id: string;
  borderKind: BorderKind;
  headerFooterKind: HeaderFooterKind;
  primary: RGB;
  secondary: RGB;
  pageTint: RGB;
  boxBg: RGB;
  boxBorder: RGB;
}

const PAGE_STYLES: PageStyle[] = [
  {
    id: 'navy-double-diamond',
    borderKind: 'double-line',
    headerFooterKind: 'rule-with-diamond',
    primary: rgb(0.086, 0.227, 0.42),
    secondary: rgb(0.45, 0.58, 0.74),
    pageTint: rgb(0.985, 0.99, 0.998),
    boxBg: rgb(0.965, 0.978, 0.995),
    boxBorder: rgb(0.76, 0.82, 0.9),
  },
  {
    id: 'emerald-corner-double',
    borderKind: 'corner-bracket',
    headerFooterKind: 'double-rule',
    primary: rgb(0.063, 0.42, 0.322),
    secondary: rgb(0.44, 0.7, 0.61),
    pageTint: rgb(0.982, 0.995, 0.99),
    boxBg: rgb(0.96, 0.988, 0.978),
    boxBorder: rgb(0.72, 0.86, 0.8),
  },
  {
    id: 'burgundy-classic-tick',
    borderKind: 'classic-frame',
    headerFooterKind: 'centered-tick',
    primary: rgb(0.51, 0.11, 0.17),
    secondary: rgb(0.76, 0.48, 0.52),
    pageTint: rgb(0.996, 0.986, 0.986),
    boxBg: rgb(0.992, 0.97, 0.972),
    boxBorder: rgb(0.88, 0.76, 0.78),
  },
  {
    id: 'slate-dashed-split',
    borderKind: 'dashed-accent',
    headerFooterKind: 'split-bar',
    primary: rgb(0.2, 0.27, 0.36),
    secondary: rgb(0.55, 0.62, 0.71),
    pageTint: rgb(0.986, 0.989, 0.994),
    boxBg: rgb(0.968, 0.975, 0.985),
    boxBorder: rgb(0.78, 0.82, 0.88),
  },
  {
    id: 'teal-inset-minimal',
    borderKind: 'inset-thin',
    headerFooterKind: 'minimal-line',
    primary: rgb(0.05, 0.39, 0.45),
    secondary: rgb(0.45, 0.71, 0.75),
    pageTint: rgb(0.982, 0.994, 0.996),
    boxBg: rgb(0.96, 0.986, 0.99),
    boxBorder: rgb(0.73, 0.86, 0.89),
  },
  {
    id: 'indigo-topbar-diamond',
    borderKind: 'top-bottom-bar',
    headerFooterKind: 'rule-with-diamond',
    primary: rgb(0.21, 0.22, 0.52),
    secondary: rgb(0.55, 0.57, 0.79),
    pageTint: rgb(0.986, 0.987, 0.998),
    boxBg: rgb(0.968, 0.97, 0.995),
    boxBorder: rgb(0.78, 0.8, 0.91),
  },
  {
    id: 'amber-stepped-dashed',
    borderKind: 'stepped-corner',
    headerFooterKind: 'dashed-rule',
    primary: rgb(0.56, 0.34, 0.08),
    secondary: rgb(0.78, 0.62, 0.4),
    pageTint: rgb(0.996, 0.991, 0.982),
    boxBg: rgb(0.992, 0.982, 0.962),
    boxBorder: rgb(0.89, 0.81, 0.7),
  },
  {
    id: 'cobalt-spine-minimal',
    borderKind: 'accent-spine',
    headerFooterKind: 'minimal-line',
    primary: rgb(0.11, 0.32, 0.65),
    secondary: rgb(0.5, 0.66, 0.88),
    pageTint: rgb(0.984, 0.99, 0.998),
    boxBg: rgb(0.964, 0.978, 0.996),
    boxBorder: rgb(0.76, 0.84, 0.94),
  },
  {
    id: 'forest-double-tick',
    borderKind: 'double-line',
    headerFooterKind: 'centered-tick',
    primary: rgb(0.14, 0.36, 0.2),
    secondary: rgb(0.51, 0.68, 0.55),
    pageTint: rgb(0.985, 0.994, 0.987),
    boxBg: rgb(0.966, 0.986, 0.97),
    boxBorder: rgb(0.76, 0.86, 0.78),
  },
  {
    id: 'plum-corner-split',
    borderKind: 'corner-bracket',
    headerFooterKind: 'split-bar',
    primary: rgb(0.38, 0.17, 0.44),
    secondary: rgb(0.66, 0.5, 0.72),
    pageTint: rgb(0.993, 0.986, 0.996),
    boxBg: rgb(0.984, 0.968, 0.99),
    boxBorder: rgb(0.85, 0.77, 0.89),
  },
  {
    id: 'ocean-dashed-double',
    borderKind: 'dashed-accent',
    headerFooterKind: 'double-rule',
    primary: rgb(0.06, 0.34, 0.52),
    secondary: rgb(0.45, 0.67, 0.81),
    pageTint: rgb(0.983, 0.992, 0.997),
    boxBg: rgb(0.962, 0.982, 0.994),
    boxBorder: rgb(0.74, 0.84, 0.91),
  },
  {
    id: 'charcoal-classic-diamond',
    borderKind: 'classic-frame',
    headerFooterKind: 'rule-with-diamond',
    primary: rgb(0.18, 0.2, 0.22),
    secondary: rgb(0.54, 0.56, 0.59),
    pageTint: rgb(0.988, 0.989, 0.99),
    boxBg: rgb(0.972, 0.974, 0.977),
    boxBorder: rgb(0.8, 0.81, 0.83),
  },
  {
    id: 'terracotta-inset-tick',
    borderKind: 'inset-thin',
    headerFooterKind: 'centered-tick',
    primary: rgb(0.62, 0.25, 0.15),
    secondary: rgb(0.82, 0.56, 0.48),
    pageTint: rgb(0.996, 0.988, 0.984),
    boxBg: rgb(0.992, 0.974, 0.966),
    boxBorder: rgb(0.9, 0.79, 0.74),
  },
  {
    id: 'sapphire-stepped-minimal',
    borderKind: 'stepped-corner',
    headerFooterKind: 'minimal-line',
    primary: rgb(0.1, 0.27, 0.54),
    secondary: rgb(0.48, 0.62, 0.83),
    pageTint: rgb(0.984, 0.989, 0.998),
    boxBg: rgb(0.964, 0.976, 0.995),
    boxBorder: rgb(0.76, 0.82, 0.92),
  },
  {
    id: 'olive-topbar-dashed',
    borderKind: 'top-bottom-bar',
    headerFooterKind: 'dashed-rule',
    primary: rgb(0.32, 0.39, 0.16),
    secondary: rgb(0.62, 0.68, 0.48),
    pageTint: rgb(0.991, 0.994, 0.983),
    boxBg: rgb(0.98, 0.986, 0.964),
    boxBorder: rgb(0.83, 0.86, 0.74),
  },
  {
    id: 'midnight-spine-double',
    borderKind: 'accent-spine',
    headerFooterKind: 'double-rule',
    primary: rgb(0.08, 0.18, 0.34),
    secondary: rgb(0.44, 0.54, 0.69),
    pageTint: rgb(0.985, 0.989, 0.996),
    boxBg: rgb(0.966, 0.976, 0.991),
    boxBorder: rgb(0.76, 0.81, 0.89),
  },
  {
    id: 'wine-double-split',
    borderKind: 'double-line',
    headerFooterKind: 'split-bar',
    primary: rgb(0.45, 0.12, 0.25),
    secondary: rgb(0.73, 0.49, 0.58),
    pageTint: rgb(0.995, 0.986, 0.99),
    boxBg: rgb(0.99, 0.97, 0.978),
    boxBorder: rgb(0.87, 0.76, 0.81),
  },
  {
    id: 'spruce-corner-dashed',
    borderKind: 'corner-bracket',
    headerFooterKind: 'dashed-rule',
    primary: rgb(0.08, 0.35, 0.33),
    secondary: rgb(0.46, 0.67, 0.65),
    pageTint: rgb(0.983, 0.994, 0.993),
    boxBg: rgb(0.962, 0.986, 0.984),
    boxBorder: rgb(0.74, 0.85, 0.84),
  },
  {
    id: 'bronze-classic-split',
    borderKind: 'classic-frame',
    headerFooterKind: 'split-bar',
    primary: rgb(0.46, 0.31, 0.14),
    secondary: rgb(0.73, 0.6, 0.45),
    pageTint: rgb(0.995, 0.991, 0.984),
    boxBg: rgb(0.99, 0.982, 0.966),
    boxBorder: rgb(0.87, 0.81, 0.72),
  },
  {
    id: 'steel-inset-diamond',
    borderKind: 'inset-thin',
    headerFooterKind: 'rule-with-diamond',
    primary: rgb(0.22, 0.31, 0.41),
    secondary: rgb(0.56, 0.64, 0.73),
    pageTint: rgb(0.986, 0.99, 0.995),
    boxBg: rgb(0.968, 0.977, 0.988),
    boxBorder: rgb(0.78, 0.83, 0.89),
  },
  // Template-inspired variants (pink_petals, gradient_report, abstract_handdrawn)
  {
    id: 'pink-petals-mosaic',
    borderKind: 'petal-mosaic',
    headerFooterKind: 'minimal-line',
    primary: rgb(0.54, 0.055, 0.23), // #8A0E3B deep berry
    secondary: rgb(0.95, 0.45, 0.71), // #F472B6 rose pink
    pageTint: rgb(0.996, 0.988, 0.992),
    boxBg: rgb(0.992, 0.974, 0.984),
    boxBorder: rgb(0.89, 0.76, 0.83),
  },
  {
    id: 'gradient-report-ribbon',
    borderKind: 'gradient-ribbon',
    headerFooterKind: 'double-rule',
    primary: rgb(0.22, 0.26, 0.33), // #384254 slate charcoal
    secondary: rgb(0.72, 0.77, 0.84), // #B8C4D6 silver mist
    pageTint: rgb(0.984, 0.987, 0.992),
    boxBg: rgb(0.968, 0.973, 0.982),
    boxBorder: rgb(0.8, 0.84, 0.9),
  },
  {
    id: 'abstract-handdrawn-organic',
    borderKind: 'abstract-organic',
    headerFooterKind: 'split-bar',
    primary: rgb(0.082, 0.196, 0.298), // #15324C deep navy
    secondary: rgb(0.29, 0.761, 0.604), // #4AC29A mint teal
    pageTint: rgb(0.989, 0.989, 0.982),
    boxBg: rgb(0.974, 0.98, 0.976),
    boxBorder: rgb(0.76, 0.83, 0.84),
  },
];

function drawPageTint(page: PDFPage, style: PageStyle): void {
  const { width: W, height: H } = page.getSize();
  page.drawRectangle({
    x: 0,
    y: 0,
    width: W,
    height: H,
    color: style.pageTint,
  });
}

function drawPageDecorations(page: PDFPage, style: PageStyle): void {
  const { width: W, height: H } = page.getSize();
  const { primary, secondary, borderKind, headerFooterKind } = style;

  switch (borderKind) {
    case 'classic-frame': {
      page.drawRectangle({
        x: 20,
        y: 20,
        width: W - 40,
        height: H - 40,
        borderColor: primary,
        borderWidth: 1.25,
      });
      break;
    }
    case 'double-line': {
      page.drawRectangle({
        x: 17,
        y: 17,
        width: W - 34,
        height: H - 34,
        borderColor: primary,
        borderWidth: 1.35,
      });
      page.drawRectangle({
        x: 22,
        y: 22,
        width: W - 44,
        height: H - 44,
        borderColor: secondary,
        borderWidth: 0.6,
      });
      break;
    }
    case 'corner-bracket': {
      page.drawRectangle({
        x: 22,
        y: 22,
        width: W - 44,
        height: H - 44,
        borderColor: secondary,
        borderWidth: 0.5,
      });
      const m = 16;
      const len = 22;
      const corners: Array<[number, number, number, number]> = [
        [m, m, 1, 1],
        [W - m, m, -1, 1],
        [m, H - m, 1, -1],
        [W - m, H - m, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        page.drawLine({
          start: { x: cx, y: cy },
          end: { x: cx + dx * len, y: cy },
          thickness: 1.8,
          color: primary,
        });
        page.drawLine({
          start: { x: cx, y: cy },
          end: { x: cx, y: cy + dy * len },
          thickness: 1.8,
          color: primary,
        });
      }
      break;
    }
    case 'dashed-accent': {
      page.drawRectangle({
        x: 18,
        y: 18,
        width: W - 36,
        height: H - 36,
        borderColor: secondary,
        borderWidth: 0.65,
      });
      page.drawRectangle({
        x: 22,
        y: 22,
        width: W - 44,
        height: H - 44,
        borderColor: primary,
        borderWidth: 1.0,
        borderDashArray: [6, 4],
      });
      break;
    }
    case 'inset-thin': {
      const m = 21;
      page.drawRectangle({
        x: m,
        y: m,
        width: W - m * 2,
        height: H - m * 2,
        borderColor: primary,
        borderWidth: 0.95,
      });
      const s = 4;
      const pts = [
        [m - s / 2, m - s / 2],
        [W - m - s / 2, m - s / 2],
        [m - s / 2, H - m - s / 2],
        [W - m - s / 2, H - m - s / 2],
      ];
      for (const [px, py] of pts) {
        page.drawRectangle({ x: px, y: py, width: s, height: s, color: secondary });
      }
      break;
    }
    case 'top-bottom-bar': {
      page.drawLine({
        start: { x: 20, y: H - 18 },
        end: { x: W - 20, y: H - 18 },
        thickness: 2.2,
        color: primary,
      });
      page.drawLine({
        start: { x: 20, y: 18 },
        end: { x: W - 20, y: 18 },
        thickness: 2.2,
        color: primary,
      });
      page.drawLine({
        start: { x: 22, y: 20 },
        end: { x: 22, y: H - 20 },
        thickness: 0.6,
        color: secondary,
      });
      page.drawLine({
        start: { x: W - 22, y: 20 },
        end: { x: W - 22, y: H - 20 },
        thickness: 0.6,
        color: secondary,
      });
      break;
    }
    case 'stepped-corner': {
      page.drawRectangle({
        x: 18,
        y: 18,
        width: W - 36,
        height: H - 36,
        borderColor: primary,
        borderWidth: 1.0,
      });
      const m = 23;
      const len = 14;
      const corners: Array<[number, number, number, number]> = [
        [m, m, 1, 1],
        [W - m, m, -1, 1],
        [m, H - m, 1, -1],
        [W - m, H - m, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        page.drawLine({
          start: { x: cx, y: cy },
          end: { x: cx + dx * len, y: cy },
          thickness: 1.1,
          color: secondary,
        });
        page.drawLine({
          start: { x: cx, y: cy },
          end: { x: cx, y: cy + dy * len },
          thickness: 1.1,
          color: secondary,
        });
      }
      break;
    }
    case 'accent-spine': {
      page.drawRectangle({
        x: 22,
        y: 20,
        width: W - 42,
        height: H - 40,
        borderColor: secondary,
        borderWidth: 0.7,
      });
      page.drawLine({
        start: { x: 18, y: 20 },
        end: { x: 18, y: H - 20 },
        thickness: 2.8,
        color: primary,
      });
      break;
    }
    case 'petal-mosaic': {
      // Clean outer hairline frame
      page.drawRectangle({
        x: 20,
        y: 20,
        width: W - 40,
        height: H - 40,
        borderColor: secondary,
        borderWidth: 0.65,
      });
      // Geometric petal clusters in top-right and bottom-left corners (never overlapping body or QR)
      const coolGrey = rgb(0.82, 0.84, 0.86);
      const drawPetalFan = (cx: number, cy: number, startAngle: number, endAngle: number) => {
        const count = 7;
        for (let i = 0; i < count; i++) {
          const t = i / (count - 1);
          const ang = startAngle + (endAngle - startAngle) * t;
          const r = 24 + (i % 2) * 10;
          const px = cx + Math.cos(ang) * (r * 0.55);
          const py = cy + Math.sin(ang) * (r * 0.55);
          const color = i % 3 === 0 ? primary : i % 2 === 0 ? secondary : coolGrey;
          page.drawEllipse({
            x: px,
            y: py,
            xScale: 10,
            yScale: 4.2,
            color,
            opacity: i % 3 === 0 ? 0.24 : 0.2,
          });
        }
      };
      drawPetalFan(W - 22, H - 22, Math.PI, Math.PI * 1.5);
      drawPetalFan(22, 22, 0, Math.PI * 0.5);
      break;
    }
    case 'gradient-ribbon': {
      // Soft architectural frame + concentric contour arcs & orbs in margins
      page.drawRectangle({
        x: 21,
        y: 21,
        width: W - 42,
        height: H - 42,
        borderColor: secondary,
        borderWidth: 0.75,
      });
      for (let i = 0; i < 4; i++) {
        page.drawCircle({
          x: 26,
          y: H - 26,
          size: 24 + i * 9,
          borderColor: secondary,
          borderWidth: 0.7,
          borderOpacity: 0.24 - i * 0.04,
        });
        page.drawCircle({
          x: W - 26,
          y: 26,
          size: 22 + i * 8,
          borderColor: secondary,
          borderWidth: 0.7,
          borderOpacity: 0.22 - i * 0.04,
        });
      }
      page.drawCircle({
        x: W - 36,
        y: H - 36,
        size: 16,
        color: secondary,
        opacity: 0.16,
      });
      page.drawCircle({
        x: 34,
        y: 34,
        size: 14,
        color: primary,
        opacity: 0.1,
      });
      break;
    }
    case 'abstract-organic': {
      const coral = rgb(0.937, 0.243, 0.212);
      const gold = rgb(0.969, 0.765, 0.145);
      // Clean base frame
      page.drawRectangle({
        x: 20,
        y: 20,
        width: W - 40,
        height: H - 40,
        borderColor: primary,
        borderWidth: 0.8,
      });
      // Hand-drawn style diagonal strokes at top-right and left edge
      page.drawLine({
        start: { x: W - 56, y: H - 16 },
        end: { x: W - 16, y: H - 56 },
        thickness: 1.3,
        color: primary,
        opacity: 0.55,
      });
      page.drawLine({
        start: { x: W - 44, y: H - 16 },
        end: { x: W - 16, y: H - 44 },
        thickness: 0.9,
        color: secondary,
        opacity: 0.65,
      });
      page.drawLine({
        start: { x: 16, y: H - 70 },
        end: { x: 34, y: H - 98 },
        thickness: 1.2,
        color: primary,
        opacity: 0.5,
      });
      // Small dotted accent in top-left margin
      for (let d = 0; d < 6; d++) {
        page.drawCircle({
          x: 28 + d * 6,
          y: H - 24,
          size: 1.1,
          color: primary,
          opacity: 0.5,
        });
      }
      // Subtle geometric corner accents in bottom-left (away from bottom-right QR seal)
      page.drawSvgPath('M 20 20 L 58 20 L 20 58 Z', {
        color: coral,
        opacity: 0.22,
      });
      page.drawSvgPath('M 36 20 L 68 20 L 52 44 Z', {
        color: gold,
        opacity: 0.26,
      });
      page.drawSvgPath('M 20 38 L 42 20 L 20 68 Z', {
        color: secondary,
        opacity: 0.22,
      });
      break;
    }
  }

  // Subtle header & footer accent rules safely outside the 54pt body margin
  const topY = H - 26;
  const botY = 26;
  const xL = 38;
  const xR = W - 38;
  const midX = W / 2;

  for (const y of [topY, botY]) {
    switch (headerFooterKind) {
      case 'minimal-line': {
        page.drawLine({
          start: { x: xL, y },
          end: { x: xR, y },
          thickness: 0.55,
          color: secondary,
        });
        break;
      }
      case 'double-rule': {
        page.drawLine({
          start: { x: xL, y },
          end: { x: xR, y },
          thickness: 0.7,
          color: primary,
        });
        page.drawLine({
          start: { x: xL + 24, y: y === topY ? y - 2.2 : y + 2.2 },
          end: { x: xR - 24, y: y === topY ? y - 2.2 : y + 2.2 },
          thickness: 0.45,
          color: secondary,
        });
        break;
      }
      case 'dashed-rule': {
        page.drawLine({
          start: { x: xL, y },
          end: { x: xR, y },
          thickness: 0.65,
          color: secondary,
          dashArray: [5, 4],
        });
        break;
      }
      case 'rule-with-diamond': {
        page.drawLine({
          start: { x: xL, y },
          end: { x: midX - 10, y },
          thickness: 0.6,
          color: secondary,
        });
        page.drawLine({
          start: { x: midX + 10, y },
          end: { x: xR, y },
          thickness: 0.6,
          color: secondary,
        });
        page.drawLine({
          start: { x: midX - 3, y },
          end: { x: midX, y: y + 2.5 },
          thickness: 0.9,
          color: primary,
        });
        page.drawLine({
          start: { x: midX, y: y + 2.5 },
          end: { x: midX + 3, y },
          thickness: 0.9,
          color: primary,
        });
        page.drawLine({
          start: { x: midX + 3, y },
          end: { x: midX, y: y - 2.5 },
          thickness: 0.9,
          color: primary,
        });
        page.drawLine({
          start: { x: midX, y: y - 2.5 },
          end: { x: midX - 3, y },
          thickness: 0.9,
          color: primary,
        });
        break;
      }
      case 'centered-tick': {
        page.drawLine({
          start: { x: xL, y },
          end: { x: xR, y },
          thickness: 0.5,
          color: secondary,
        });
        page.drawLine({
          start: { x: midX - 24, y },
          end: { x: midX + 24, y },
          thickness: 1.5,
          color: primary,
        });
        break;
      }
      case 'split-bar': {
        page.drawLine({
          start: { x: xL, y },
          end: { x: midX - 18, y },
          thickness: 0.7,
          color: primary,
        });
        page.drawLine({
          start: { x: midX + 18, y },
          end: { x: xR, y },
          thickness: 0.7,
          color: primary,
        });
        page.drawRectangle({
          x: midX - 1.5,
          y: y - 1.5,
          width: 3,
          height: 3,
          color: secondary,
        });
        break;
      }
    }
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

function drawSubtleCornerQr(page: PDFPage, qrImg: PDFImage): void {
  const { width: W } = page.getSize();
  // Invisible QR: small size and ultra-low opacity embedded in the corner margin
  const size = 10;
  page.drawImage(qrImg, {
    x: W - 46,
    y: 28,
    width: size,
    height: size,
    opacity: 0.08,
  });
}

function drawFinalPageSealQr(
  page: PDFPage,
  qrImg: PDFImage,
  logoImg: PDFImage | null,
  style: PageStyle,
  font: PDFFont,
): void {
  const { width: W } = page.getSize();
  const sealW = 54;
  const sealH = logoImg ? (logoImg.height / logoImg.width) * sealW : 54;
  const sealX = W - 86;
  const sealY = 44;
  const centerX = sealX + sealW / 2;
  const centerY = sealY + sealH / 2;

  // Schwartz logo placed inside the seal area - the logo itself acts as the QR code marker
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
  page.drawRectangle({
    x: centerX - qrBoxSize / 2,
    y: centerY - qrBoxSize / 2,
    width: qrBoxSize,
    height: qrBoxSize,
    color: rgb(1, 1, 1),
    borderColor: style.primary,
    borderWidth: 0.65,
  });
  // The QR code is embedded within the logo area - subtle but scannable
  page.drawImage(qrImg, {
    x: centerX - qrSize / 2,
    y: centerY - qrSize / 2,
    width: qrSize,
    height: qrSize,
  });

  // Small upward vector arrow + "Scan me" directly below the seal
  // Using upward symbol (▲) pointing up to scan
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

  // "Scan me" text below the upward vector arrow (WinAnsi-safe)
  const label = 'Scan me';
  const labelSize = 5.5;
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

  const style = PAGE_STYLES[Math.floor(Math.random() * PAGE_STYLES.length)];

  // Load the assignment first so the new cover matches the body page size
  // (SHUATS RGIS 803 files are A4, while RGIS 804 files are US Letter).
  const response = await fetch(assetUrl(assignment.pdfFile));
  if (!response.ok) {
    throw new Error(`Could not load the assignment PDF (${response.status}).`);
  }
  const sourceDoc = await PDFDocument.load(await response.arrayBuffer());
  const { width: W, height: H } = sourceDoc.getPage(0).getSize();
  const innerW = W - 108;
  const page = pdf.addPage([W, H]);

  // Apply subtle page tint first on the cover page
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
  let cursorY = H - 54;
  let logoImg: PDFImage | null = null;
  try {
    const logoBytes = await fetch(assetUrl('shuats_logo.png')).then((r) => {
      if (!r.ok) throw new Error('logo');
      return r.arrayBuffer();
    });
    logoImg = await pdf.embedPng(logoBytes);
    const logoW = 114;
    const logoH = (logoImg.height / logoImg.width) * logoW;
    page.drawImage(logoImg, {
      x: (W - logoW) / 2,
      y: cursorY - logoH,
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
  const boxX = 54;
  const boxW = W - 108;
  const boxH = 98;
  const boxY = Math.max(58, Math.min(cursorY - boxH - 28, 128));

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    borderColor: style.boxBorder,
    borderWidth: 1.1,
    color: style.boxBg,
  });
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

  // Apply chosen page style (borders + header/footer accent rules) to Page 1
  drawPageDecorations(page, style);

  // 8. Append the untouched body pages, replacing the original cover page,
  // and apply the same page style decorations across all body pages.
  const totalPages = sourceDoc.getPageCount();
  const bodyIndices = Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => i + 1);
  if (bodyIndices.length > 0) {
    const copied = await pdf.copyPages(sourceDoc, bodyIndices);
    for (const p of copied) {
      drawPageDecorations(p, style);
      pdf.addPage(p);
    }
  }

  // 9. Embed scannable QR codes: subtle disguised QR on non-final pages,
  // and high-contrast SHUATS logo + QR seal with upward arrow & "Scan me" on the final page only.
  // QR codes are embedded subtly - not visible on close inspection but scannable when mobile scans the page.
  const qrUrl = buildCompactQrUrl(assignment.id, name, pid, degreeText, student.date);
  const [subtleQrImg, sealQrImg] = await Promise.all([
    embedQrPng(pdf, qrUrl, '#475569', '#ffffff', 0),
    embedQrPng(pdf, qrUrl, '#0f172a', '#ffffff', 1),
  ]);
  const allPages = pdf.getPages();
  allPages.forEach((p, idx) => {
    if (idx === allPages.length - 1) {
      // Final page: show the Schwartz logo + QR seal with upward arrow & "Scan me"
      drawFinalPageSealQr(p, sealQrImg, logoImg, style, bold);
    } else {
      // Non-final pages: subtle invisible QR in the logo/header area only
      drawSubtleCornerQr(p, subtleQrImg);
      // Do NOT add "Scan me" text on every page - only on the final page
    }
  });

  pdf.setTitle(toWinAnsi(assignment.title));
  pdf.setAuthor(toWinAnsi(name));
  pdf.setCreator('SpectraDesk - SHUATS Center for Geospatial Technologies');
  pdf.setProducer('SpectraDesk');

  const bytes = await pdf.save();
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: 'application/pdf' });
}
