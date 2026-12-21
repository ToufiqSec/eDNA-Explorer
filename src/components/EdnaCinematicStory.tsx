import React, { useEffect, useRef, useState } from 'react';
import { ResilientImage } from './ResilientImage';
import heroEdnaPhotoreal from '../assets/images/hero_edna_photoreal.jpg';

interface EdnaCinematicStoryProps {
  fallbackImageSrc?: string;
}

interface CardSpeck {
  x: number;
  y: number;
  r: number;
  vy: number;
  ph: number;
  alpha: number;
}

interface CardBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  wobblePhase: number;
  alpha: number;
}

export function EdnaCinematicStory({ fallbackImageSrc = heroEdnaPhotoreal }: EdnaCinematicStoryProps) {
  const photoRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = () => setPrefersReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    const photo = photoRef.current;
    if (!canvas || !photo) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const specks: CardSpeck[] = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 67 + 13) % 100) / 100,
      y: ((i * 43 + 19) % 100) / 100,
      r: 0.9 + (i % 3) * 0.55,
      vy: 0.0003 + (i % 4) * 0.0001,
      ph: i * 0.9,
      alpha: 0.25 + (i % 4) * 0.12,
    }));

    const bubbles: CardBubble[] = Array.from({ length: 10 }, (_, i) => ({
      x: ((i * 29 + 17) % 100) / 100,
      y: ((i * 37 + 23) % 100) / 100,
      vx: ((i % 3) - 1) * 0.00012,
      vy: -(0.0007 + (i % 4) * 0.00025),
      r: 2.2 + (i % 4) * 1.4,
      wobblePhase: i * 1.1,
      alpha: 0.55 + (i % 3) * 0.14,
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
    window.addEventListener('resize', resize);

    let mx = 0;
    let my = 0;
    let curX = 0;
    let curY = 0;
    let t = 0;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const render = () => {
      t += 0.016;
      curX += (mx - curX) * 0.05;
      curY += (my - curY) * 0.05;

      // Subtle live SVG water refraction
      if (turbRef.current) {
        const bfX = 0.01 + Math.sin(t * 0.68) * 0.003;
        const bfY = 0.024 + Math.cos(t * 0.54) * 0.006;
        turbRef.current.setAttribute('baseFrequency', `${bfX.toFixed(4)} ${bfY.toFixed(4)}`);
      }

      // Smooth breathing zoom & parallax tilt
      const zoom = 1.04 + Math.sin(t * 0.4) * 0.022;
      const tx = -curX * 10 + Math.sin(t * 0.32) * 6;
      const ty = -curY * 8 + Math.cos(t * 0.28) * 4;
      photo.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${zoom})`;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        ctx.clearRect(0, 0, w, h);

        // Volumetric sunbeam shimmer from upper-right
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const sunX = w * 0.72;
        const rayGrad = ctx.createLinearGradient(sunX, 0, sunX - w * 0.22, h);
        const pulse = 0.75 + 0.25 * Math.sin(t * 0.9);
        rayGrad.addColorStop(0, `rgba(180, 248, 255, ${0.14 * pulse})`);
        rayGrad.addColorStop(0.45, `rgba(38, 198, 166, ${0.06 * pulse})`);
        rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(sunX - w * 0.12, 0);
        ctx.lineTo(sunX + w * 0.16, 0);
        ctx.lineTo(sunX - w * 0.08, h);
        ctx.lineTo(sunX - w * 0.48, h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Luminous marine snow / eDNA specks
        for (const s of specks) {
          s.y = (s.y - s.vy + 1) % 1;
          const px = s.x * w + Math.sin(t * 0.9 + s.ph) * 6;
          const py = s.y * h;
          const glow = 0.55 + 0.45 * Math.sin(t * 2 + s.ph);
          ctx.beginPath();
          ctx.arc(px, py, s.r, 0, Math.PI * 2);
          ctx.fillStyle = '#D8FBFF';
          ctx.globalAlpha = s.alpha * glow;
          ctx.fill();
        }

        // Glossy 3D rising micro-bubbles
        for (const b of bubbles) {
          b.y = (b.y + b.vy + 1) % 1;
          b.x = (b.x + b.vx + 1) % 1;
          const bx = b.x * w + Math.sin(t * 2.4 + b.wobblePhase) * 4;
          const by = b.y * h;
          const r = b.r;

          ctx.save();
          ctx.translate(bx, by);
          const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
          grad.addColorStop(0, `rgba(235, 252, 255, ${b.alpha * 0.22})`);
          grad.addColorStop(0.75, `rgba(94, 234, 212, ${b.alpha * 0.14})`);
          grad.addColorStop(1, `rgba(210, 252, 255, ${b.alpha * 0.65})`);
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = `rgba(170, 248, 252, ${b.alpha * 0.55})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(-r * 0.32, -r * 0.32, Math.max(0.7, r * 0.24), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${b.alpha * 0.9})`;
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <ResilientImage
        src={fallbackImageSrc}
        alt="Photorealistic underwater kelp ecosystem with sunlight rays, reef fish, and bioluminescent eDNA strands"
        fallbackTitle="Environmental DNA Ecosystem Visualization"
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div
      className="relative w-full h-full min-h-[300px] sm:min-h-[340px] overflow-hidden bg-[#030E20]"
      role="img"
      aria-label="Photorealistic underwater environmental DNA ecosystem with animated light rays, bubbles, and molecular currents"
    >
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="edna-card-wave" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.010 0.024"
              numOctaves="2"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="8"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <img
        ref={photoRef}
        src={heroEdnaPhotoreal}
        alt="Photorealistic underwater kelp ecosystem with sunlight rays, reef fish, and bioluminescent eDNA strands"
        className="absolute max-w-none object-cover will-change-transform"
        style={{
          left: '-4%',
          top: '-4%',
          width: '108%',
          height: '108%',
          filter: 'url(#edna-card-wave)',
        }}
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 block w-full h-full" />
    </div>
  );
}
