import React, { useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';

const BASE_PAIRS: Array<[string, string]> = [
  ['A', 'T'],
  ['G', 'C'],
  ['T', 'A'],
  ['C', 'G'],
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  cyan: boolean;
}

export function DnaBackgroundAnimation({ variant = 'hero' }: { variant?: 'hero' | 'ambient' } = {}) {
  const { isDark } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let phase = 0;

    // Subtle floating molecular particles
    const particles: Particle[] = Array.from({ length: 24 }, (_, idx) => ({
      x: ((idx * 97) % 100) / 100,
      y: ((idx * 53) % 100) / 100,
      vx: ((idx % 5) - 2) * 0.00018,
      vy: (((idx * 3) % 5) - 2) * 0.00016,
      r: 1.5 + (idx % 3) * 0.8,
      alpha: 0.18 + (idx % 4) * 0.08,
      cyan: idx % 2 === 0,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const handleResize = () => {
      resize();
      if (reducedMotion) {
        drawFrame();
      }
    };
    window.addEventListener('resize', handleResize);

    const strandPrimary = '#0877C9'; // Ocean Blue
    const strandCyan = '#21D4FD'; // Electric Cyan
    const rungTeal = '#26C6A6'; // Teal

    const drawFrame = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) return;

      ctx.clearRect(0, 0, w, h);

      const isMobile = w < 640;
      const variantMultiplier = variant === 'ambient' ? 0.72 : 1.2;
      const baseAlphaBoost = (isDark ? 1 : 0.65) * variantMultiplier;

      // 1. Subtle molecular particles & connection points
      const visibleParticles = isMobile ? particles.slice(0, 10) : particles;
      for (const p of visibleParticles) {
        if (!reducedMotion) {
          p.x = (p.x + p.vx + 1) % 1;
          p.y = (p.y + p.vy + 1) % 1;
        }
        const px = p.x * w;
        const py = p.y * h;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.cyan ? strandCyan : strandPrimary;
        ctx.globalAlpha = p.alpha * baseAlphaBoost;
        ctx.fill();
      }

      // 2. 3D-style rotating DNA double helix
      const centerX = isMobile ? w * 0.54 : w * 0.72;
      const centerY = h * 0.48;
      const helixLen = Math.min(w * 0.92, 880);
      const amplitude = isMobile ? 42 : 70;
      const tilt = -0.25;
      const steps = isMobile ? 64 : 120;
      const rungCount = isMobile ? 12 : 18;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(tilt);

      const halfLen = helixLen / 2;
      const rungs: Array<{
        x: number;
        y1: number;
        y2: number;
        depth: number;
        idx: number;
        pair: [string, string];
      }> = [];

      for (let i = 0; i < rungCount; i++) {
        const t = (i + 0.5) / rungCount;
        const x = -halfLen + t * helixLen;
        const angle = t * Math.PI * 4.2 + phase;
        const y1 = Math.sin(angle) * amplitude;
        const y2 = Math.sin(angle + Math.PI) * amplitude;
        const depth = Math.cos(angle);
        rungs.push({
          x,
          y1,
          y2,
          depth,
          idx: i,
          pair: BASE_PAIRS[i % BASE_PAIRS.length],
        });
      }

      // Base-pair rungs
      for (const r of rungs) {
        const alpha = (0.14 + Math.abs(r.depth) * 0.22) * baseAlphaBoost;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y1);
        ctx.lineTo(r.x, r.y2);
        ctx.strokeStyle = r.idx % 2 === 0 ? rungTeal : strandCyan;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Glow-layered Backbone Strand A (Electric Cyan)
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = -halfLen + t * helixLen;
        const y = Math.sin(t * Math.PI * 4.2 + phase) * amplitude;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strandCyan;
      ctx.globalAlpha = 0.28 * baseAlphaBoost;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Backbone Strand B (Ocean Blue)
      ctx.beginPath();
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = -halfLen + t * helixLen;
        const y = Math.sin(t * Math.PI * 4.2 + phase + Math.PI) * amplitude;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strandPrimary;
      ctx.globalAlpha = 0.34 * baseAlphaBoost;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Depth-shaded molecular nodes & legible complementary A-T / G-C labels
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const r of rungs) {
        const radiusA = 4 + r.depth * 1.8;
        const radiusB = 4 - r.depth * 1.8;

        ctx.beginPath();
        ctx.arc(r.x, r.y1, Math.max(2.2, radiusA), 0, Math.PI * 2);
        ctx.fillStyle = strandCyan;
        ctx.globalAlpha = (r.depth >= 0 ? 0.52 : 0.2) * baseAlphaBoost;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(r.x, r.y2, Math.max(2.2, radiusB), 0, Math.PI * 2);
        ctx.fillStyle = strandPrimary;
        ctx.globalAlpha = (r.depth < 0 ? 0.52 : 0.2) * baseAlphaBoost;
        ctx.fill();

        if (!isMobile && Math.abs(r.y1 - r.y2) > 52 && r.idx % 3 === 0) {
          ctx.globalAlpha = 0.36 * baseAlphaBoost;
          ctx.fillStyle = isDark ? '#F5F8FC' : '#061426';
          const offset1 = r.y1 < r.y2 ? -12 : 12;
          const offset2 = r.y1 < r.y2 ? 12 : -12;
          ctx.fillText(r.pair[0], r.x, r.y1 + offset1);
          ctx.fillText(r.pair[1], r.x, r.y2 + offset2);
        }
      }

      ctx.restore();
    };

    const tick = () => {
      drawFrame();
      if (!reducedMotion) {
        phase += 0.014;
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isDark, variant]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
