import React, { useEffect, useRef } from 'react';

interface KingfisherLoaderProps {
  visible: boolean;
  formatLabel: string;
  recipientEmail: string;
}

interface BirdParticle {
  startX: number;
  startY: number;
  birdX: number;
  birdY: number;
  burstX: number;
  burstY: number;
  tickX: number;
  tickY: number;
  size: number;
  color: string;
  tickColor: string;
  delay: number;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawKingfisherVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  alpha: number,
  bobY = 0,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy + bobY);
  ctx.scale(scale, scale);

  // Tail feathers pointing down-left
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.moveTo(-12, 10);
  ctx.lineTo(-34, 34);
  ctx.lineTo(-24, 38);
  ctx.lineTo(-4, 16);
  ctx.closePath();
  ctx.fill();

  // Body (rufous-orange breast + turquoise back)
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.ellipse(2, 4, 17, 22, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Wing & back crest (kingfisher electric cyan-blue)
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.ellipse(-6, 1, 12, 19, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Subtle wing highlight
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(-8, -2, 7, 13, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#0284c7';
  ctx.beginPath();
  ctx.arc(8, -20, 12, 0, Math.PI * 2);
  ctx.fill();

  // White cheek patch
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.ellipse(12, -16, 6, 4.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(13, -21, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(13.6, -21.6, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // Long pointed beak
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(18, -22);
  ctx.lineTo(42, -18);
  ctx.lineTo(18, -15);
  ctx.closePath();
  ctx.fill();

  // Feet gripping branch / tick mark
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 23);
  ctx.lineTo(0, 30);
  ctx.moveTo(9, 22);
  ctx.lineTo(8, 29);
  ctx.stroke();

  ctx.restore();
}

export const KingfisherLoader: React.FC<KingfisherLoaderProps> = ({
  visible,
  formatLabel,
  recipientEmail,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!visible || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 380;
    const H = 320;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;

    const cx = W / 2;
    const branchY = H * 0.62;
    const birdPerchX = cx - 4;
    const birdPerchY = branchY - 28;

    // Tick mark geometry (centered)
    const tickP1 = { x: cx - 34, y: H * 0.53 };
    const tickP2 = { x: cx - 8, y: H * 0.62 };
    const tickP3 = { x: cx + 44, y: H * 0.42 };
    // Mini kingfisher sits right on the upper-right arm of the tick mark!
    const tickPerchX = cx + 24;
    const tickPerchY = H * 0.50 - 26;

    const particles: BirdParticle[] = [];
    const count = 160;

    for (let i = 0; i < count; i++) {
      // Fixed entry position around the canvas edge
      const enterAngle = (i / count) * Math.PI * 2 + (i % 5) * 0.13;
      const startX = cx + Math.cos(enterAngle) * 230;
      const startY = H / 2 + Math.sin(enterAngle) * 200;

      // Target position on the kingfisher silhouette perched on the branch
      const tNorm = i / count;
      let bx = birdPerchX;
      let by = birdPerchY;
      let color = '#0ea5e9';
      if (tNorm < 0.22) {
        // Head & beak
        const a = (tNorm / 0.22) * Math.PI * 2;
        bx = birdPerchX + 8 + Math.cos(a) * 11;
        by = birdPerchY - 20 + Math.sin(a) * 11;
        color = i % 4 === 0 ? '#f8fafc' : '#0284c7';
      } else if (tNorm < 0.56) {
        // Rufous breast
        const a = ((tNorm - 0.22) / 0.34) * Math.PI * 2;
        const r = 6 + (i % 5) * 2.5;
        bx = birdPerchX + 2 + Math.cos(a) * r;
        by = birdPerchY + 4 + Math.sin(a) * (r * 1.2);
        color = '#f97316';
      } else if (tNorm < 0.85) {
        // Turquoise wing
        const a = ((tNorm - 0.56) / 0.29) * Math.PI * 2;
        const r = 5 + (i % 4) * 3;
        bx = birdPerchX - 7 + Math.cos(a) * r;
        by = birdPerchY + 1 + Math.sin(a) * (r * 1.3);
        color = '#38bdf8';
      } else {
        // Tail feathers
        const s = (tNorm - 0.85) / 0.15;
        bx = birdPerchX - 12 - s * 20;
        by = birdPerchY + 10 + s * 22;
        color = '#0284c7';
      }

      // Dispersion burst target
      const burstAngle = enterAngle + 0.7;
      const burstDist = 70 + (i % 7) * 14;
      const burstX = cx + Math.cos(burstAngle) * burstDist;
      const burstY = H * 0.52 + Math.sin(burstAngle) * burstDist;

      // Target position along the emerald Tick Mark (✓)
      let tx: number;
      let ty: number;
      if (i < count * 0.35) {
        const u = i / (count * 0.35);
        tx = lerp(tickP1.x, tickP2.x, u);
        ty = lerp(tickP1.y, tickP2.y, u);
      } else {
        const u = (i - count * 0.35) / (count * 0.65);
        tx = lerp(tickP2.x, tickP3.x, u);
        ty = lerp(tickP2.y, tickP3.y, u);
      }

      particles.push({
        startX,
        startY,
        birdX: bx,
        birdY: by,
        burstX,
        burstY,
        tickX: tx + ((i % 3) - 1) * 1.6,
        tickY: ty + (((i + 1) % 3) - 1) * 1.6,
        size: 1.6 + (i % 3) * 0.6,
        color,
        tickColor: i % 3 === 0 ? '#34d399' : '#10b981',
        delay: (i % 12) * 0.015,
      });
    }

    const cycleSeconds = 4.4;
    let startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = ((now - startTime) / 1000) % cycleSeconds;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Rich twilight-to-emerald card backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0b1526');
      bg.addColorStop(0.55, '#132a46');
      bg.addColorStop(1, '#0f3d3e');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Soft sun/moon glow behind bird
      const glow = ctx.createRadialGradient(cx, H * 0.45, 8, cx, H * 0.45, 130);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
      glow.addColorStop(0.5, 'rgba(16, 185, 129, 0.14)');
      glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Phase 1 (0 -> 1.2s): Branch draws + particles fly in to form Kingfisher on branch
      // Phase 2 (1.2 -> 2.1s): Crisp Kingfisher perched on the branch
      // Phase 3 (2.1 -> 2.8s): Particles disperse outward
      // Phase 4 (2.8 -> 4.4s): Particles form glowing ✓ tick mark + Kingfisher perches on the ✓!

      // Draw branch during phases 1-2 (fades out during dispersion)
      if (elapsed < 2.45) {
        const branchAlpha =
          elapsed < 0.4
            ? easeOutCubic(elapsed / 0.4)
            : elapsed > 2.05
              ? 1 - easeInOutCubic((elapsed - 2.05) / 0.4)
              : 1;
        ctx.save();
        ctx.globalAlpha = branchAlpha;
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 115, branchY + 14);
        ctx.quadraticCurveTo(cx - 10, branchY - 4, cx + 105, branchY + 6);
        ctx.stroke();
        // Leaf twig
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.ellipse(cx + 84, branchY - 2, 10, 4.5, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw particles across phases
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let x = p.birdX;
        let y = p.birdY;
        let col = p.color;
        let alpha = 1;

        if (elapsed < 1.2) {
          const t = easeOutCubic((elapsed - p.delay) / (1.0 - p.delay));
          x = lerp(p.startX, p.birdX, t);
          y = lerp(p.startY, p.birdY, t);
        } else if (elapsed < 2.1) {
          x = p.birdX;
          y = p.birdY + Math.sin(elapsed * 5 + i * 0.2) * 0.8;
          alpha = elapsed > 1.7 ? 1 - (elapsed - 1.7) / 0.4 : 1;
        } else if (elapsed < 2.75) {
          const t = easeOutCubic((elapsed - 2.1) / 0.65);
          x = lerp(p.birdX, p.burstX, t);
          y = lerp(p.birdY, p.burstY, t);
          col = t > 0.5 ? p.tickColor : p.color;
        } else {
          const t = easeInOutCubic((elapsed - 2.75) / 0.65);
          x = lerp(p.burstX, p.tickX, t);
          y = lerp(p.burstY, p.tickY, t);
          col = p.tickColor;
          alpha = elapsed > 3.55 ? Math.max(0.25, 1 - (elapsed - 3.55) / 0.6) : 1;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Crisp Kingfisher vector perched on branch during Phase 1.5 - 2.15
      if (elapsed >= 0.9 && elapsed < 2.25) {
        const birdAlpha =
          elapsed < 1.25
            ? easeOutCubic((elapsed - 0.9) / 0.35)
            : elapsed > 1.95
              ? 1 - easeOutCubic((elapsed - 1.95) / 0.3)
              : 1;
        const bob = Math.sin(elapsed * 6) * 1.4;
        drawKingfisherVector(ctx, birdPerchX, birdPerchY, 1.05, birdAlpha, bob);
      }

      // Crisp glowing Tick Mark (✓) + Kingfisher sitting on the Tick Mark in Phase 4!
      if (elapsed >= 3.15) {
        const tickAlpha = easeOutCubic((elapsed - 3.15) / 0.45);
        ctx.save();
        ctx.globalAlpha = tickAlpha;
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(tickP1.x, tickP1.y);
        ctx.lineTo(tickP2.x, tickP2.y);
        ctx.lineTo(tickP3.x, tickP3.y);
        ctx.stroke();
        ctx.restore();

        // Kingfisher glides in and perches right on top of the ✓ tick mark!
        const perchT = easeOutCubic((elapsed - 3.25) / 0.55);
        const kx = lerp(cx - 70, tickPerchX, perchT);
        const ky = lerp(H * 0.22, tickPerchY, perchT);
        const bob = perchT >= 1 ? Math.sin(elapsed * 6) * 1.2 : 0;
        drawKingfisherVector(ctx, kx, ky, 0.78, tickAlpha, bob);
      }

      // Bottom status text
      ctx.save();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.font = '600 12.5px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const statusLine =
        elapsed >= 3.2
          ? `Ready & sending ${formatLabel} to ${recipientEmail}`
          : `Personalizing ${formatLabel} cover & pages…`;
      ctx.fillText(statusLine, cx, H - 22);
      ctx.restore();

      ctx.restore();
      animationIdRef.current = requestAnimationFrame(animate);
    };

    animationIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationIdRef.current) cancelAnimationFrame(animationIdRef.current);
    };
  }, [visible, formatLabel, recipientEmail]);

  if (!visible) return null;

  return (
    <div className="kingfisher-overlay" role="status" aria-live="polite">
      <div className="kingfisher-card">
        <canvas
          ref={canvasRef}
          className="kingfisher-canvas"
          aria-hidden="true"
          width={380}
          height={320}
        />
        <div className="kingfisher-copy">
          <h3>Crafting Your {formatLabel}…</h3>
          <p>
            Personalizing cover and sending to <strong>{recipientEmail}</strong>
          </p>
        </div>
      </div>
    </div>
  );
};
