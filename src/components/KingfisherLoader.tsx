import React, { useEffect, useRef } from 'react';

interface KingfisherLoaderProps {
  visible: boolean;
  formatLabel: string;
  recipientEmail: string;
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

    // Set up canvas size
    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect() ?? { width: 400, height: 400 };
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    // Particle class for the animation
    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      targetX: number;
      targetY: number;
      phase: 'entering' | 'forming' | 'dispersing' | 'idle';
      life: number;
      maxLife: number;
      delay: number;

      constructor(x: number, y: number, targetX: number, targetY: number, color: string, delay: number) {
        this.x = x;
        this.y = y;
        this.targetX = targetX;
        this.targetY = targetY;
        this.color = color;
        this.delay = delay;
        this.size = Math.random() * 2 + 1;
        this.vx = 0;
        this.vy = 0;
        this.phase = 'entering';
        this.life = 0;
        this.maxLife = 1000;
      }

      update(deltaTime: number, width: number, height: number, progress: number) {
        this.life += deltaTime;

        if (this.life < this.delay) return;

        const easedProgress = this.easeInOutCubic(Math.min(1, progress));

        if (this.phase === 'entering') {
          // Enter from edges with organic motion
          const angle = Math.random() * Math.PI * 2;
          const distance = Math.max(width, height);
          const startX = this.targetX + Math.cos(angle) * distance;
          const startY = this.targetY + Math.sin(angle) * distance;

          this.x = this.lerp(startX, this.targetX, easedProgress);
          this.y = this.lerp(startY, this.targetY, easedProgress);

          if (progress > 0.5) this.phase = 'forming';
        } else if (this.phase === 'forming') {
          // Subtle organic drift while forming
          this.x += (Math.random() - 0.5) * 0.5;
          this.y += (Math.random() - 0.5) * 0.5;
          this.x = this.clamp(this.x, this.targetX - 5, this.targetX + 5);
          this.y = this.clamp(this.y, this.targetY - 5, this.targetY + 5);

          if (progress > 0.85) this.phase = 'dispersing';
        } else if (this.phase === 'dispersing') {
          // Disperse outward
          const angle = Math.atan2(this.y - height / 2, this.x - width / 2);
          const force = 2 + easedProgress * 8;
          this.vx += Math.cos(angle) * force * 0.02;
          this.vy += Math.sin(angle) * force * 0.02;
          this.x += this.vx;
          this.y += this.vy;

          // Fade out
          this.size = this.lerp(2, 0, (progress - 0.85) / 0.15);
        }
      }

      draw(ctx: CanvasRenderingContext2D) {
        if (this.life < this.delay || this.size <= 0) return;
        const alpha = Math.min(1, this.life / this.delay) * (this.phase === 'dispersing' ? (1 - (this.life - 850) / 150) : 1);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, Math.max(0.5, this.size), 0, Math.PI * 2);
        ctx.fill();
      }

      private lerp(a: number, b: number, t: number): number {
        return a + (b - a) * t;
      }

      private clamp(v: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, v));
      }

      private easeInOutCubic(t: number): number {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }
    }

    // Text particle for "Loading" text
    class TextParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      char: string;
      originalX: number;
      originalY: number;
      phase: 'forming' | 'dispersing';

      constructor(x: number, y: number, char: string, color: string) {
        this.originalX = x;
        this.originalY = y;
        this.x = x;
        this.y = y;
        this.char = char;
        this.color = color;
        this.size = 12;
        this.vx = 0;
        this.vy = 0;
        this.phase = 'forming';
      }

      update(progress: number, width: number, height: number) {
        if (this.phase === 'forming') {
          // Gentle float while forming
          this.x = this.originalX + Math.sin(progress * 4 + this.originalX * 0.01) * 3;
          this.y = this.originalY + Math.cos(progress * 3 + this.originalY * 0.01) * 2;

          if (progress > 0.8) this.phase = 'dispersing';
        } else {
          // Explode outward
          const angle = Math.atan2(this.y - height / 2, this.x - width / 2);
          const force = 15;
          this.vx += Math.cos(angle) * force * 0.03;
          this.vy += Math.sin(angle) * force * 0.03;
          this.vy += 0.2; // gravity
          this.x += this.vx;
          this.y += this.vy;
          this.size = Math.max(0, this.size - 0.15);
        }
      }

      draw(ctx: CanvasRenderingContext2D) {
        if (this.size <= 0) return;
        ctx.font = `${this.size}px 'Space Grotesk', sans-serif`;
        ctx.fillStyle = this.color;
        ctx.fillText(this.char, this.x, this.y);
      }
    }

    // Generate particles from a "scene" - we'll create the Kingfisher silhouette programmatically
    const particles: Particle[] = [];
    const textParticles: TextParticle[] = [];
    const width = canvas.width / window.devicePixelRatio;
    const height = canvas.height / window.devicePixelRatio;
    const centerX = width / 2;
    const centerY = height / 2;

    // Color palette for the sunset/kingfisher scene
    const sunsetColors = [
      '#FF6B35', // Deep orange
      '#F7931E', // Golden orange
      '#FFD23F', // Bright yellow
      '#FF4757', // Coral red
      '#C44569', // Dusty rose
      '#2C2C54', // Deep twilight blue
      '#009432', // Kingfisher green
      '#0652DD', // Kingfisher blue
      '#FFFFFF', // White highlights
    ];

    const kingfisherColors = [
      '#0652DD', // Bright kingfisher blue
      '#00D2FF', // Cyan accent
      '#009432', // Emerald green
      '#FFFFFF', // White throat
      '#FF6B35', // Orange chest
    ];

    // Create the Kingfisher silhouette points programmatically
    function createKingfisherSilhouette(cx: number, cy: number, scale: number): {x: number, y: number, color: string}[] {
      const points: {x: number, y: number, color: string}[] = [];

      // Body (oval-ish)
      for (let i = 0; i < 80; i++) {
        const angle = (i / 80) * Math.PI * 2;
        const rx = 35 * scale * (0.7 + Math.sin(angle * 2) * 0.15);
        const ry = 20 * scale * (0.8 + Math.cos(angle) * 0.2);
        points.push({
          x: cx + Math.cos(angle) * rx + (Math.random() - 0.5) * 2,
          y: cy + Math.sin(angle) * ry + (Math.random() - 0.5) * 2,
          color: kingfisherColors[Math.floor(Math.random() * kingfisherColors.length)]
        });
      }

      // Head
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2;
        const r = 15 * scale;
        points.push({
          x: cx + 45 * scale + Math.cos(angle) * r + (Math.random() - 0.5) * 2,
          y: cy - 8 * scale + Math.sin(angle) * r * 0.8 + (Math.random() - 0.5) * 2,
          color: kingfisherColors[Math.floor(Math.random() * kingfisherColors.length)]
        });
      }

      // Beak (long and pointed)
      for (let i = 0; i < 25; i++) {
        const t = i / 25;
        points.push({
          x: cx + 60 * scale + t * 25 * scale + (Math.random() - 0.5),
          y: cy - 10 * scale + (Math.random() - 0.5) * 3 - t * 3,
          color: '#1a1a2e'
        });
      }

      // Wing
      for (let i = 0; i < 60; i++) {
        const t = i / 60;
        const wingX = cx + 5 * scale + Math.sin(t * Math.PI) * 25 * scale;
        const wingY = cy - 5 * scale + Math.cos(t * Math.PI) * 15 * scale - t * 20 * scale;
        points.push({
          x: wingX + (Math.random() - 0.5) * 3,
          y: wingY + (Math.random() - 0.5) * 3,
          color: kingfisherColors[Math.floor(Math.random() * kingfisherColors.length)]
        });
      }

      // Tail
      for (let i = 0; i < 20; i++) {
        const t = i / 20;
        points.push({
          x: cx - 35 * scale - t * 15 * scale + (Math.random() - 0.5) * 2,
          y: cy + 5 * scale + Math.sin(t * Math.PI) * 8 * scale + (Math.random() - 0.5) * 2,
          color: kingfisherColors[Math.floor(Math.random() * kingfisherColors.length)]
        });
      }

      // Branch (horizontal line under bird)
      for (let i = 0; i < 100; i++) {
        const t = i / 100;
        points.push({
          x: cx - 80 * scale + t * 160 * scale + (Math.random() - 0.5) * 2,
          y: cy + 35 * scale + Math.sin(t * 10) * 3 * scale + (Math.random() - 0.5) * 1,
          color: '#3D2B1F'
        });
      }

      // Leaves on branch
      for (let i = 0; i < 30; i++) {
        points.push({
          x: cx - 60 * scale + Math.random() * 120 * scale,
          y: cy + 25 * scale + Math.random() * 15 * scale - 10 * scale,
          color: '#2E7D32'
        });
      }

      return points;
    }

    // Create sunset gradient background particles (atmospheric)
    function createSunsetParticles(cx: number, cy: number, w: number, h: number): {x: number, y: number, color: string}[] {
      const points: {x: number, y: number, color: string}[] = [];

      // Sun
      const sunY = cy - 60;
      for (let i = 0; i < 120; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.random() * 35;
        points.push({
          x: cx + Math.cos(angle) * r,
          y: sunY + Math.sin(angle) * r,
          color: sunsetColors[Math.floor(Math.random() * 4)]
        });
      }

      // Sun rays
      for (let i = 0; i < 60; i++) {
        const angle = (i / 60) * Math.PI - Math.PI / 2;
        const r = 40 + Math.random() * 80;
        points.push({
          x: cx + Math.cos(angle) * r,
          y: sunY + Math.sin(angle) * r,
          color: sunsetColors[Math.floor(Math.random() * 3)]
        });
      }

      // Hills silhouette (bottom)
      for (let i = 0; i < 80; i++) {
        const x = (i / 80) * w;
        const hillHeight = 80 + Math.sin(i * 0.3) * 20 + Math.cos(i * 0.1) * 15;
        points.push({
          x: x + (Math.random() - 0.5) * 3,
          y: h - hillHeight + (Math.random() - 0.5) * 3,
          color: '#1a1a2e'
        });
      }

      // Distant town lights
      for (let i = 0; i < 20; i++) {
        points.push({
          x: Math.random() * w,
          y: h - 90 - Math.random() * 30,
          color: '#FFD23F'
        });
      }

      // Grass blades on hill
      for (let i = 0; i < 100; i++) {
        points.push({
          x: Math.random() * w,
          y: h - 60 - Math.random() * 30,
          color: '#1B5E20'
        });
      }

      return points;
    }

    // Combine all scene points
    const scenePoints = [
      ...createSunsetParticles(centerX, centerY, width, height),
      ...createKingfisherSilhouette(centerX - 20, centerY + 20, 1.2)
    ];

    // Create particles from scene points
    scenePoints.forEach((point) => {
      particles.push(new Particle(
        point.x, point.y,
        point.x, point.y, // Target is same as start for scene formation
        point.color,
        Math.random() * 200 // Staggered entry
      ));
    });

    // Create text particles for "Loading..."
    const loadingText = "LOADING";
    const fontSize = 28;
    ctx.font = `${fontSize}px 'Space Grotesk', sans-serif`;
    const textWidth = ctx.measureText(loadingText).width;
    const textStartX = centerX - textWidth / 2;
    const textY = centerY + 120;

    let xPos = textStartX;
    loadingText.split('').forEach((char) => {
      const charWidth = ctx.measureText(char).width;
      const x = xPos + charWidth / 2;
      textParticles.push(new TextParticle(x, textY, char, '#FFD23F'));
      xPos += charWidth;
    });

    let startTime = performance.now();
    let lastTime = startTime;

    const animate = (currentTime: number) => {
      const deltaTime = currentTime - lastTime;
      lastTime = currentTime;
      const elapsed = (currentTime - startTime) / 1000; // seconds
      const progress = Math.min(1, elapsed / 3); // 3 second cycle

      // Clear with sunset gradient background
      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, '#0D1B2A'); // Deep night
      gradient.addColorStop(0.3, '#1B263B');
      gradient.addColorStop(0.5, '#2C3E6B');
      gradient.addColorStop(0.7, '#FF6B35');
      gradient.addColorStop(1, '#F7931E');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Draw sun glow
      const sunGlow = ctx.createRadialGradient(centerX, centerY - 60, 0, centerX, centerY - 60, 150);
      sunGlow.addColorStop(0, 'rgba(255, 210, 63, 0.4)');
      sunGlow.addColorStop(0.5, 'rgba(247, 147, 30, 0.2)');
      sunGlow.addColorStop(1, 'rgba(255, 107, 53, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      // Update and draw particles
      particles.forEach(p => {
        p.update(deltaTime, width, height, progress * 1000);
        p.draw(ctx);
      });

      // Update and draw text particles
      textParticles.forEach(tp => {
        tp.update(progress, width, height);
        tp.draw(ctx);
      });

      // Draw format label and email at bottom
      if (progress > 0.3) {
        ctx.globalAlpha = Math.min(1, (progress - 0.3) * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '14px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Preparing ${formatLabel} for ${recipientEmail}`, centerX, height - 40);
        ctx.fillText('Personalizing cover • Assembling pages • Encrypting delivery', centerX, height - 20);
      }

      // Check if cycle complete
      if (progress >= 1) {
        startTime = currentTime;
        lastTime = currentTime;

        // Reset particles for next cycle - disperse and reform
        particles.forEach((p) => {
          p.phase = 'entering';
          p.life = 0;
          p.delay = Math.random() * 200;
          p.vx = 0;
          p.vy = 0;
          p.size = Math.random() * 2 + 1;
          // New random target position (slightly different each cycle)
          p.targetX = p.targetX + (Math.random() - 0.5) * 10;
          p.targetY = p.targetY + (Math.random() - 0.5) * 10;
        });

        textParticles.forEach(tp => {
          tp.phase = 'forming';
          tp.x = tp.originalX;
          tp.y = tp.originalY;
          tp.vx = 0;
          tp.vy = 0;
          tp.size = 12;
        });
      }

      animationIdRef.current = requestAnimationFrame(animate);
    };

    animationIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      window.removeEventListener('resize', resize);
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
          width={400}
          height={400}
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