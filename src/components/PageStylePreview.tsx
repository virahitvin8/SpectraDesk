import { useRef, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import type { AssignmentTopic } from '../catalog';
import { PAGE_STYLES, type PageStyle } from '../pdfGenerator';

interface PageStylePreviewProps {
  assignments: AssignmentTopic[];
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  styleByAssignment: Record<string, string>;
  onRefreshStyle: (assignmentId: string) => void;
  onPointerMove?: (event: PointerEvent<HTMLElement>) => void;
}

function renderMiniBorder(style: PageStyle, w: number, h: number) {
  const m = 10;
  const { primaryHex: p, secondaryHex: s, borderKind } = style;

  switch (borderKind) {
    case 'double-diamond':
      return (
        <>
          <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke={p} strokeWidth={1.5} />
          <rect x={m + 3.5} y={m + 3.5} width={w - (m + 3.5) * 2} height={h - (m + 3.5) * 2} fill="none" stroke={s} strokeWidth={0.75} />
          {[
            [m + 1.5, m + 1.5],
            [w - m - 1.5, m + 1.5],
            [m + 1.5, h - m - 1.5],
            [w - m - 1.5, h - m - 1.5],
          ].map(([cx, cy], i) => (
            <polygon
              key={i}
              points={`${cx},${cy - 3.5} ${cx + 3.5},${cy} ${cx},${cy + 3.5} ${cx - 3.5},${cy}`}
              fill={p}
            />
          ))}
        </>
      );
    case 'ornate-bracket':
      return (
        <>
          <rect x={m + 3.5} y={m + 3.5} width={w - (m + 3.5) * 2} height={h - (m + 3.5) * 2} fill="none" stroke={s} strokeWidth={0.7} />
          {[
            [m, m, 1, 1],
            [w - m, m, -1, 1],
            [m, h - m, 1, -1],
            [w - m, h - m, -1, -1],
          ].map(([cx, cy, dx, dy], i) => (
            <g key={i}>
              <line x1={cx} y1={cy} x2={cx + dx * 16} y2={cy} stroke={p} strokeWidth={2} />
              <line x1={cx} y1={cy} x2={cx} y2={cy + dy * 16} stroke={p} strokeWidth={2} />
              <circle cx={cx + dx * 6} cy={cy + dy * 6} r={1.6} fill={p} />
            </g>
          ))}
        </>
      );
    case 'stepped-deco':
      return (
        <>
          <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke={p} strokeWidth={1.3} />
          {[
            [m, m, 1, 1],
            [w - m, m, -1, 1],
            [m, h - m, 1, -1],
            [w - m, h - m, -1, -1],
          ].map(([cx, cy, dx, dy], i) => (
            <polyline
              key={i}
              points={`${cx + dx * 11},${cy + dy * 3} ${cx + dx * 11},${cy + dy * 6} ${cx + dx * 6},${cy + dy * 6} ${cx + dx * 6},${cy + dy * 11} ${cx + dx * 3},${cy + dy * 11}`}
              fill="none"
              stroke={s}
              strokeWidth={1.1}
            />
          ))}
        </>
      );
    case 'triple-academic':
      return (
        <>
          {[0, 2.8, 5.6].map((off, idx) => (
            <rect
              key={idx}
              x={m + off}
              y={m + off}
              width={w - (m + off) * 2}
              height={h - (m + off) * 2}
              fill="none"
              stroke={idx === 0 ? p : s}
              strokeWidth={idx === 0 ? 1.3 : 0.65}
            />
          ))}
          {[
            [m, m],
            [w - m - 4.5, m],
            [m, h - m - 4.5],
            [w - m - 4.5, h - m - 4.5],
          ].map(([sx, sy], i) => (
            <rect key={i} x={sx} y={sy} width={4.5} height={4.5} fill={p} />
          ))}
        </>
      );
    case 'bevel-frame': {
      const b = 12;
      const x1 = m;
      const y1 = m;
      const x2 = w - m;
      const y2 = h - m;
      const outer = `${x1 + b},${y1} ${x2 - b},${y1} ${x2},${y1 + b} ${x2},${y2 - b} ${x2 - b},${y2} ${x1 + b},${y2} ${x1},${y2 - b} ${x1},${y1 + b}`;
      const ix1 = x1 + 3.5;
      const iy1 = y1 + 3.5;
      const ix2 = x2 - 3.5;
      const iy2 = y2 - 3.5;
      const ib = 10;
      const inner = `${ix1 + ib},${iy1} ${ix2 - ib},${iy1} ${ix2},${iy1 + ib} ${ix2},${iy2 - ib} ${ix2 - ib},${iy2} ${ix1 + ib},${iy2} ${ix1},${iy2 - ib} ${ix1},${iy1 + ib}`;
      return (
        <>
          <polygon points={outer} fill="none" stroke={p} strokeWidth={1.4} />
          <polygon points={inner} fill="none" stroke={s} strokeWidth={0.7} />
        </>
      );
    }
    case 'architect-frame':
      return (
        <>
          <rect x={m + 2.5} y={m + 2.5} width={w - (m + 2.5) * 2} height={h - (m + 2.5) * 2} fill="none" stroke={s} strokeWidth={0.7} />
          {[
            [m, m, 1, 1],
            [w - m, m, -1, 1],
            [m, h - m, 1, -1],
            [w - m, h - m, -1, -1],
          ].map(([cx, cy, dx, dy], i) => (
            <g key={i}>
              <line x1={cx} y1={cy} x2={cx + dx * 14} y2={cy} stroke={p} strokeWidth={1.6} />
              <line x1={cx} y1={cy} x2={cx} y2={cy + dy * 14} stroke={p} strokeWidth={1.6} />
            </g>
          ))}
          <line x1={w / 2 - 14} y1={m} x2={w / 2 + 14} y2={m} stroke={p} strokeWidth={1.6} />
          <line x1={w / 2 - 14} y1={h - m} x2={w / 2 + 14} y2={h - m} stroke={p} strokeWidth={1.6} />
          <line x1={m} y1={h / 2 - 14} x2={m} y2={h / 2 + 14} stroke={p} strokeWidth={1.6} />
          <line x1={w - m} y1={h / 2 - 14} x2={w - m} y2={h / 2 + 14} stroke={p} strokeWidth={1.6} />
        </>
      );
    case 'ribbon-polygon':
      return (
        <>
          <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke={s} strokeWidth={0.8} />
          <line x1={m + 8} y1={m} x2={w - m - 8} y2={m} stroke={p} strokeWidth={2.2} />
          <line x1={m + 8} y1={h - m} x2={w - m - 8} y2={h - m} stroke={p} strokeWidth={2.2} />
          {[
            [m + 3.5, m + 3.5],
            [w - m - 3.5, m + 3.5],
            [m + 3.5, h - m - 3.5],
            [w - m - 3.5, h - m - 3.5],
          ].map(([cx, cy], i) => (
            <polygon
              key={i}
              points={`${cx},${cy - 3.5} ${cx + 3.5},${cy} ${cx},${cy + 3.5} ${cx - 3.5},${cy}`}
              fill={p}
            />
          ))}
        </>
      );
    case 'mat-dashed-inner':
      return (
        <>
          <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke={p} strokeWidth={1.4} />
          <rect
            x={m + 4}
            y={m + 4}
            width={w - (m + 4) * 2}
            height={h - (m + 4) * 2}
            fill="none"
            stroke={s}
            strokeWidth={0.9}
            strokeDasharray="4 3"
          />
        </>
      );
  }
}

export function PageStylePreview({
  assignments,
  activeIndex,
  onChangeIndex,
  styleByAssignment,
  onRefreshStyle,
  onPointerMove,
}: PageStylePreviewProps) {
  const swipeStartX = useRef<number | null>(null);

  if (assignments.length === 0) return null;

  const safeIndex = Math.min(Math.max(activeIndex, 0), assignments.length - 1);
  const current = assignments[safeIndex];
  const styleId = styleByAssignment[current.id];
  const style = PAGE_STYLES.find((s) => s.id === styleId) ?? PAGE_STYLES[0];

  const isLetter = current.course === 'RGIS804';
  const svgW = 180;
  const svgH = isLetter ? 233 : 254;
  const m = 10;

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    swipeStartX.current = event.clientX;
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (swipeStartX.current === null || assignments.length <= 1) {
      swipeStartX.current = null;
      return;
    }
    const delta = event.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(delta) < 36) return;
    if (delta < 0) {
      onChangeIndex((safeIndex + 1) % assignments.length);
    } else {
      onChangeIndex((safeIndex - 1 + assignments.length) % assignments.length);
    }
  }

  return (
    <div className="style-preview-card">
      <div className="style-preview-head">
        <div>
          <span className="style-preview-kicker">LIVE PAGE BORDER PREVIEW</span>
          <strong className="style-preview-title">{current.shortTitle}</strong>
        </div>
        <span className="style-preview-count">
          {safeIndex + 1} / {assignments.length}
        </span>
      </div>

      <div
        className="style-preview-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <button
          type="button"
          className="icon-btn snake-surface"
          aria-label="Previous assignment border preview"
          disabled={assignments.length <= 1}
          onPointerMove={onPointerMove}
          onClick={() =>
            onChangeIndex((safeIndex - 1 + assignments.length) % assignments.length)
          }
        >
          <ChevronLeft size={16} />
        </button>

        <div className="style-preview-sheet-wrap">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="style-preview-sheet"
            role="img"
            aria-label={`Blank page border preview for ${current.shortTitle} using ${style.label}`}
          >
            <rect x={0} y={0} width={svgW} height={svgH} rx={4} fill="#ffffff" />
            {/* Matching inside shade */}
            <rect
              x={m}
              y={m}
              width={svgW - m * 2}
              height={svgH - m * 2}
              fill={style.primaryHex}
              fillOpacity={0.065}
            />
            <rect
              x={m + 3}
              y={m + 3}
              width={svgW - (m + 3) * 2}
              height={8}
              fill={style.primaryHex}
              fillOpacity={0.045}
            />
            <rect
              x={m + 3}
              y={svgH - m - 11}
              width={svgW - (m + 3) * 2}
              height={8}
              fill={style.primaryHex}
              fillOpacity={0.045}
            />

            {/* Main outer border */}
            {renderMiniBorder(style, svgW, svgH)}

            {/* PNG page border as main border (matching public/borders/border-01..23.png) */}
            {style.pngBorder && (
              <g opacity={0.92}>
                <image
                  href={`./borders/${style.pngBorder}.png`}
                  x={0}
                  y={0}
                  width={svgW}
                  height={svgH}
                  preserveAspectRatio="none"
                />
              </g>
            )}

            {/* Ornamental PNG corner borders (matching public/borders/border-01..23.png) */}
            {style.ornament && (
              <g opacity={0.85}>
                <image
                  href={`./borders/${style.ornament}.png`}
                  x={m + 1}
                  y={m + 1}
                  width={26}
                  height={26}
                />
                <image
                  href={`./borders/${style.ornament}.png`}
                  x={0}
                  y={0}
                  width={26}
                  height={26}
                  transform={`translate(${svgW - m - 1}, ${m + 1}) scale(-1, 1)`}
                />
                <image
                  href={`./borders/${style.ornament}.png`}
                  x={0}
                  y={0}
                  width={26}
                  height={26}
                  transform={`translate(${m + 1}, ${svgH - m - 1}) scale(1, -1)`}
                />
                <image
                  href={`./borders/${style.ornament}.png`}
                  x={0}
                  y={0}
                  width={26}
                  height={26}
                  transform={`translate(${svgW - m - 1}, ${svgH - m - 1}) scale(-1, -1)`}
                />
              </g>
            )}

            {/* Header & footer accent rules */}
            <line
              x1={m + 14}
              y1={m + 7}
              x2={svgW - m - 14}
              y2={m + 7}
              stroke={style.secondaryHex}
              strokeWidth={0.75}
              strokeDasharray={style.headerFooterKind === 'dashed-rule' ? '4 3' : undefined}
            />
            <line
              x1={m + 14}
              y1={svgH - m - 7}
              x2={svgW - m - 14}
              y2={svgH - m - 7}
              stroke={style.secondaryHex}
              strokeWidth={0.75}
              strokeDasharray={style.headerFooterKind === 'dashed-rule' ? '4 3' : undefined}
            />

            {/* Complementary parallel inner vector accents (logo frame + bottom box frame) */}
            <rect
              x={svgW / 2 - 18}
              y={32}
              width={36}
              height={32}
              fill="none"
              stroke={style.secondaryHex}
              strokeWidth={0.7}
              strokeOpacity={0.65}
              strokeDasharray="6 30"
            />
            <rect
              x={24}
              y={svgH - 64}
              width={svgW - 48}
              height={30}
              fill={style.primaryHex}
              fillOpacity={0.04}
              stroke={style.secondaryHex}
              strokeWidth={0.85}
            />
            <line
              x1={svgW / 2}
              y1={svgH - 64}
              x2={svgW / 2}
              y2={svgH - 34}
              stroke={style.secondaryHex}
              strokeWidth={0.7}
            />
          </svg>
        </div>

        <button
          type="button"
          className="icon-btn snake-surface"
          aria-label="Next assignment border preview"
          disabled={assignments.length <= 1}
          onPointerMove={onPointerMove}
          onClick={() => onChangeIndex((safeIndex + 1) % assignments.length)}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="style-preview-foot">
        <span className="style-preview-label">{style.label}</span>
        <button
          type="button"
          className="back-link snake-surface"
          onPointerMove={onPointerMove}
          onClick={() => onRefreshStyle(current.id)}
        >
          <RefreshCw size={14} /> Change Border
        </button>
      </div>
    </div>
  );
}
