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
  const { primaryHex: p, secondaryHex: s } = style;
  return (
    <>
      <rect x={m} y={m} width={w - m * 2} height={h - m * 2} fill="none" stroke={p} strokeWidth={1.4} />
      <rect x={m + 3.5} y={m + 3.5} width={w - (m + 3.5) * 2} height={h - (m + 3.5) * 2} fill="none" stroke={s} strokeWidth={0.75} />
    </>
  );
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
