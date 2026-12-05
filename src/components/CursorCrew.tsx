import React, { useEffect, useState } from 'react';

interface CursorCrewProps {
  enabled: boolean;
}

interface CrewMember {
  name: string;
  color: string;
  ink?: string;
  baseX: number;
  baseY: number;
  speedX: number;
  speedY: number;
}

const CREW: CrewMember[] = [
  { name: 'Akshit', color: '#10b981', baseX: 14, baseY: 22, speedX: 1.2, speedY: 0.8 },
  { name: 'Cleo', color: '#0284c7', baseX: 78, baseY: 18, speedX: -1.1, speedY: 0.9 },
  { name: 'Bruno', color: '#7c5cff', baseX: 24, baseY: 68, speedX: 0.9, speedY: -1.1 },
  { name: 'Gael', color: '#f4b400', ink: '#141414', baseX: 82, baseY: 74, speedX: -0.8, speedY: -0.7 },
  { name: 'Nora', color: '#f25c8a', baseX: 52, baseY: 44, speedX: 0.7, speedY: 1.1 },
];

export const CursorCrew: React.FC<CursorCrewProps> = ({ enabled }) => {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    let start = performance.now();

    const loop = (now: number) => {
      const elapsed = (now - start) / 1000;
      setTick(elapsed);
      raf = requestAnimationFrame(loop);
    };

    const onScroll = () => {
      start -= 18; // subtle boost when scrolling
    };

    raf = requestAnimationFrame(loop);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="cursor-crew-layer" aria-hidden="true">
      {CREW.map((c, idx) => {
        const dx = Math.sin(tick * 0.75 * c.speedX + idx * 1.4) * 7;
        const dy = Math.cos(tick * 0.65 * c.speedY + idx * 1.1) * 6;
        return (
          <div
            key={c.name}
            className="crew-cursor"
            style={{
              left: `${c.baseX + dx}%`,
              top: `${c.baseY + dy}%`,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 21 21" fill="none">
              <path
                d="M3.7 2.5 18.9 8.4c1 .4.9 1.8-.1 2.1l-6.6 1.8-1.8 6.6c-.3 1-1.7 1.1-2.1.1L2.5 3.7c-.4-.8.4-1.6 1.2-1.2"
                fill={c.color}
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
            <span
              className="crew-tag"
              style={{ backgroundColor: c.color, color: c.ink ?? '#ffffff' }}
            >
              {c.name}
            </span>
          </div>
        );
      })}
    </div>
  );
};
