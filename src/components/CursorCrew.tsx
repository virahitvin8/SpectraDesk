import React, { useEffect, useMemo, useRef } from 'react';

interface CursorCrewProps {
  enabled: boolean;
  names: string[];
}

const PALETTE = [
  { color: '#10A37F', ink: '#ffffff' },
  { color: '#1C9BE6', ink: '#ffffff' },
  { color: '#7C5CFF', ink: '#ffffff' },
  { color: '#F4B400', ink: '#141414' },
  { color: '#F25C8A', ink: '#ffffff' },
  { color: '#E5539B', ink: '#ffffff' },
  { color: '#F2711C', ink: '#ffffff' },
  { color: '#4F46E5', ink: '#ffffff' },
];

const FALLBACK_NAMES = ['Akshit', 'Shashwat', 'Krishna', 'CBBM'];

export const CursorCrew: React.FC<CursorCrewProps> = ({ enabled, names }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const crew = useMemo(() => {
    const unique = Array.from(
      new Set((names.length > 0 ? names : FALLBACK_NAMES).map((n) => n.trim()).filter(Boolean)),
    ).slice(0, 8);
    return unique.map((name, i) => {
      const style = PALETTE[i % PALETTE.length];
      return {
        name,
        color: style.color,
        ink: style.ink,
        seedX: (i * 1.73 + 0.4) % 6.28,
        seedY: (i * 2.41 + 1.1) % 6.28,
        freqX: 0.24 + (i % 4) * 0.05,
        freqY: 0.19 + ((i + 2) % 4) * 0.05,
      };
    });
  }, [names]);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.innerWidth <= 720) return;

    const container = containerRef.current;
    if (!container) return;

    const nodes = Array.from(container.children) as HTMLDivElement[];
    if (nodes.length === 0) return;

    let raf = 0;
    const t0 = performance.now();
    let scrollOffset = 0;

    const onScroll = () => {
      scrollOffset = window.scrollY * 0.08;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      for (let i = 0; i < nodes.length; i++) {
        const c = crew[i];
        if (!c) continue;
        // Smooth GPU-only roaming across viewport without layout reads
        const nx = 0.5 + 0.38 * Math.sin(t * c.freqX + c.seedX) + 0.07 * Math.cos(t * 0.53 + i);
        const ny =
          0.5 +
          0.34 * Math.cos(t * c.freqY + c.seedY) +
          0.06 * Math.sin(t * 0.47 + i + scrollOffset * 0.02);
        const x = Math.round(nx * vw);
        const y = Math.round(ny * vh);
        nodes[i].style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled, crew]);

  if (!enabled || crew.length === 0) return null;

  return (
    <div ref={containerRef} className="cursor-crew-layer" aria-hidden="true">
      {crew.map((c) => (
        <div key={c.name} className="crew-cursor">
          <svg width="21" height="21" viewBox="0 0 21 21" fill="none">
            <path
              d="M3.7 2.5 18.9 8.4c1 .4.9 1.8-.1 2.1l-6.6 1.8-1.8 6.6c-.3 1-1.7 1.1-2.1.1L2.5 3.7c-.4-.8.4-1.6 1.2-1.2"
              fill={c.color}
              stroke="#ffffff"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </svg>
          <span className="crew-tag" style={{ backgroundColor: c.color, color: c.ink }}>
            {c.name}
          </span>
        </div>
      ))}
    </div>
  );
};
