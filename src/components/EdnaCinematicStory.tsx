import React, { useEffect, useRef, useState } from 'react';
import { ResilientImage } from './ResilientImage';
import heroEdnaPhotoreal from '../assets/images/hero_edna_photoreal.jpg';

interface EdnaCinematicStoryProps {
  fallbackImageSrc?: string;
}

interface WaterParticle {
  baseX: number;
  baseY: number;
  phaseX: number;
  phaseY: number;
  radius: number;
  depth: number;
  hue: 'cyan' | 'teal' | 'ice';
}

interface NetworkNode {
  x: number;
  y: number;
  z: number;
  r: number;
  ring: number;
}

const LOOP_MS = 28000;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function band(t: number, start: number, peakIn: number, peakOut: number, end: number): number {
  if (t <= start || t >= end) return 0;
  if (t < peakIn) return smoothstep(start, peakIn, t);
  if (t <= peakOut) return 1;
  return 1 - smoothstep(peakOut, end, t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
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

    const particles: WaterParticle[] = Array.from({ length: 84 }, (_, i) => ({
      baseX: ((i * 73 + 17) % 100) / 100,
      baseY: ((i * 41 + 29) % 100) / 100,
      phaseX: (i * 0.67) % (Math.PI * 2),
      phaseY: (i * 1.13) % (Math.PI * 2),
      radius: 1.1 + (i % 4) * 0.5,
      depth: 0.4 + ((i * 19) % 60) / 100,
      hue: i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'teal' : 'ice',
    }));

    const networkNodes: NetworkNode[] = Array.from({ length: 24 }, (_, i) => {
      const ring = i < 6 ? 1 : i < 14 ? 2 : 3;
      const countInRing = ring === 1 ? 6 : ring === 2 ? 8 : 10;
      const idxInRing = ring === 1 ? i : ring === 2 ? i - 6 : i - 14;
      const radius = ring === 1 ? 0.13 : ring === 2 ? 0.26 : 0.39;
      const angle = (idxInRing / countInRing) * Math.PI * 2 + ring * 0.4;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.62,
        z: Math.sin(angle * 2 + i) * 0.35,
        r: ring === 1 ? 4.8 : ring === 2 ? 3.8 : 2.9,
        ring,
      };
    });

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
    let rafId = 0;
    const startTime = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Volumetric 3D shaded sphere helper for physically accurate molecular atoms/nodes
    const draw3DSphere = (x: number, y: number, r: number, colorCore: string, colorRim: string, alpha: number) => {
      if (alpha <= 0.01 || r <= 0.3) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
      g.addColorStop(0, '#FFFFFF');
      g.addColorStop(0.35, colorCore);
      g.addColorStop(0.85, colorRim);
      g.addColorStop(1, 'rgba(3, 14, 28, 0.2)');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const t = ((now - startTime) % LOOP_MS) / LOOP_MS;
      const cycle = t * Math.PI * 2;

      curX += (mx - curX) * 0.04;
      curY += (my - curY) * 0.04;

      // Continuous 6-scene weights (seamless loop: t=0 matches t=1)
      // S1 (0.00-0.18): Ecosystem | S2 (0.18-0.34): Reveal Invisible | S3 (0.34-0.54): DNA Helix
      // S4 (0.54-0.72): Genetic Network | S5 (0.72-0.88): Biodiversity Illumination | S6 (0.88-1.00): Return
      const traceGlow = band(t, 0.13, 0.26, 0.86, 0.97);
      const helixWeight = band(t, 0.28, 0.42, 0.60, 0.72);
      const networkWeight = band(t, 0.50, 0.62, 0.82, 0.92);
      const bioReveal = band(t, 0.68, 0.76, 0.88, 0.96);
      const macroDepth = band(t, 0.18, 0.38, 0.76, 0.95);

      // Live SVG water wave refraction on the photorealistic underwater plate
      if (turbRef.current) {
        const bfX = 0.009 + Math.sin(cycle * 2) * 0.0025;
        const bfY = 0.022 + Math.cos(cycle * 2) * 0.005;
        turbRef.current.setAttribute('baseFrequency', `${bfX.toFixed(4)} ${bfY.toFixed(4)}`);
      }

      // Continuous cinematic camera push-in and pull-back (exact loop at t=0 & t=1)
      const camZoom = 1.04 + macroDepth * 0.24;
      const tx = -curX * 10 + Math.sin(cycle) * 8;
      const ty = -curY * 8 + Math.cos(cycle) * 5;
      photo.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${camZoom})`;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        ctx.clearRect(0, 0, w, h);

        // Deep-water atmospheric focus veil during Scenes 2-4 (clears in Scene 5 & Scene 6)
        const depthDim = clamp01(macroDepth * 0.62 - bioReveal * 0.42);
        if (depthDim > 0.01) {
          ctx.fillStyle = `rgba(3, 15, 32, ${depthDim})`;
          ctx.fillRect(0, 0, w, h);
        }

        // Scene 1 & 5-6: Volumetric sunlight god-ray shimmer & Scene 5 biodiversity illumination
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const sunX = w * 0.72;
        const sunBoost = 0.11 + bioReveal * 0.14;
        const rayGrad = ctx.createLinearGradient(sunX, 0, sunX - w * 0.24, h);
        rayGrad.addColorStop(0, `rgba(185, 249, 255, ${sunBoost})`);
        rayGrad.addColorStop(0.5, `rgba(38, 198, 166, ${sunBoost * 0.45})`);
        rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(sunX - w * 0.16, 0);
        ctx.lineTo(sunX + w * 0.16, 0);
        ctx.lineTo(sunX - w * 0.06, h);
        ctx.lineTo(sunX - w * 0.5, h);
        ctx.closePath();
        ctx.fill();

        // Scene 5: Bioluminescent blooms illuminating kelp & reef fish across the ecosystem
        if (bioReveal > 0.02) {
          const bloomSpots = [
            { x: w * 0.24, y: h * 0.64, r: w * 0.22 },
            { x: w * 0.58, y: h * 0.52, r: w * 0.24 },
            { x: w * 0.80, y: h * 0.68, r: w * 0.20 },
          ];
          bloomSpots.forEach((b, idx) => {
            const pulse = 0.75 + 0.25 * Math.sin(cycle * 3 + idx);
            const bg = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
            bg.addColorStop(0, `rgba(38, 198, 166, ${0.22 * bioReveal * pulse})`);
            bg.addColorStop(0.5, `rgba(33, 212, 253, ${0.1 * bioReveal * pulse})`);
            bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.restore();

        // Scene 3: Scientifically inspired 3D-shaded DNA double helix formed by converging particles
        const helixLen = Math.min(w * 0.76, 480);
        const amplitude = Math.min(h * 0.18, 56);
        const rungCount = 20;
        const helixSpin = cycle * 2.4;
        const tilt = -0.26;
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);

        const helixPoints: Array<{ x: number; y: number; depth: number; strand: 0 | 1 }> = [];
        for (let i = 0; i < rungCount; i++) {
          const u = i / (rungCount - 1);
          const lx = (u - 0.5) * helixLen;
          const angle = u * Math.PI * 3.6 + helixSpin;
          const ly1 = Math.sin(angle) * amplitude;
          const ly2 = Math.sin(angle + Math.PI) * amplitude;
          helixPoints.push({
            x: w / 2 + lx * cosT - ly1 * sinT,
            y: h / 2 + lx * sinT + ly1 * cosT,
            depth: Math.cos(angle),
            strand: 0,
          });
          helixPoints.push({
            x: w / 2 + lx * cosT - ly2 * sinT,
            y: h / 2 + lx * sinT + ly2 * cosT,
            depth: Math.cos(angle + Math.PI),
            strand: 1,
          });
        }

        if (helixWeight > 0.02) {
          // Base-pair hydrogen bridges with subtle gradient glow
          for (let i = 0; i < rungCount; i++) {
            const a = helixPoints[i * 2];
            const b = helixPoints[i * 2 + 1];
            const bridgeGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            bridgeGrad.addColorStop(0, 'rgba(33, 212, 253, 0.75)');
            bridgeGrad.addColorStop(0.5, 'rgba(165, 243, 252, 0.4)');
            bridgeGrad.addColorStop(1, 'rgba(38, 198, 166, 0.75)');
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = bridgeGrad;
            ctx.globalAlpha = helixWeight * (0.25 + Math.abs(a.depth) * 0.5);
            ctx.lineWidth = 1.7;
            ctx.stroke();
          }

          // Smooth curved phosphate backbones (quadratic curves, no jagged polyline corners)
          for (let strand = 0; strand < 2; strand++) {
            ctx.save();
            ctx.beginPath();
            const pts = Array.from({ length: rungCount }, (_, i) => helixPoints[i * 2 + strand]);
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length - 1; i++) {
              const xc = (pts[i].x + pts[i + 1].x) / 2;
              const yc = (pts[i].y + pts[i + 1].y) / 2;
              ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
            }
            ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
            ctx.strokeStyle = strand === 0 ? '#21D4FD' : '#26C6A6';
            ctx.shadowColor = strand === 0 ? '#21D4FD' : '#26C6A6';
            ctx.shadowBlur = 12;
            ctx.globalAlpha = helixWeight * 0.85;
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.restore();
          }
          ctx.globalAlpha = 1;

          // Depth-sorted 3D molecular spheres along the helix
          const sorted = [...helixPoints].sort((p1, p2) => p1.depth - p2.depth);
          for (const pt of sorted) {
            const rad = 3.2 + (pt.depth + 1) * 1.4;
            const alpha = helixWeight * (0.45 + (pt.depth + 1) * 0.25);
            if (pt.strand === 0) {
              draw3DSphere(pt.x, pt.y, rad, '#21D4FD', '#0877C9', alpha);
            } else {
              draw3DSphere(pt.x, pt.y, rad, '#5EEAD4', '#0F766E', alpha);
            }
          }
        }

        // Scene 4 -> 5: Interconnected genetic pathways & molecular analysis network
        if (networkWeight > 0.02) {
          const rot = cycle * 0.65;
          const projected = networkNodes.map((n, idx) => {
            const rx = n.x * Math.cos(rot) - n.z * Math.sin(rot) * 0.28;
            const ry = n.y + Math.sin(cycle * 2 + idx) * 0.012;
            return {
              x: w / 2 + rx * w * 0.82,
              y: h / 2 + ry * h * 0.82,
              r: n.r,
              ring: n.ring,
            };
          });

          // Smooth curved genetic pathways + traveling sequencing light pulse
          for (let i = 0; i < projected.length; i++) {
            const a = projected[i];
            const b = projected[(i + 1) % projected.length];
            const c = projected[(i + 7) % projected.length];
            [b, c].forEach((dest, edgeIdx) => {
              const mxEdge = (a.x + dest.x) / 2;
              const myEdge = (a.y + dest.y) / 2 - 14;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.quadraticCurveTo(mxEdge, myEdge, dest.x, dest.y);
              ctx.strokeStyle = 'rgba(94, 234, 212, 0.42)';
              ctx.globalAlpha = networkWeight * 0.72;
              ctx.lineWidth = 1.2;
              ctx.stroke();

              // Traveling data/sequencing pulse along pathway
              const pulseU = (t * 4 + i * 0.17 + edgeIdx * 0.4) % 1;
              const px = (1 - pulseU) * (1 - pulseU) * a.x + 2 * (1 - pulseU) * pulseU * mxEdge + pulseU * pulseU * dest.x;
              const py = (1 - pulseU) * (1 - pulseU) * a.y + 2 * (1 - pulseU) * pulseU * myEdge + pulseU * pulseU * dest.y;
              draw3DSphere(px, py, 2.2, '#E0FBFF', '#21D4FD', networkWeight * 0.85);
            });
          }

          projected.forEach((node, idx) => {
            draw3DSphere(
              node.x,
              node.y,
              node.r,
              idx % 2 === 0 ? '#21D4FD' : '#5EEAD4',
              '#0877C9',
              networkWeight * 0.92
            );
          });
          ctx.globalAlpha = 1;
        }

        // Suspended marine snow -> Scene 2 glowing eDNA traces -> Scene 3 helix convergence -> Scene 6 dispersal
        particles.forEach((p, idx) => {
          const floatX = ((p.baseX + Math.sin(cycle + p.phaseX) * 0.03 + 1) % 1) * w;
          const floatY = ((p.baseY + Math.cos(cycle + p.phaseY) * 0.035 + 1) % 1) * h;

          let px = floatX;
          let py = floatY;
          let pr = p.radius;

          if (idx < helixPoints.length && helixWeight > 0.002) {
            const target = helixPoints[idx];
            px = lerp(floatX, target.x, helixWeight);
            py = lerp(floatY, target.y, helixWeight);
            pr = lerp(p.radius, 2.8, helixWeight);
          }

          if (traceGlow > 0.04 && idx % 2 === 0) {
            const glowGrad = ctx.createRadialGradient(px, py, 0, px, py, pr * 4.2);
            glowGrad.addColorStop(0, `rgba(120, 246, 255, ${0.26 * traceGlow})`);
            glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(px, py, pr * 4.2, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fillStyle = p.hue === 'cyan' ? '#21D4FD' : p.hue === 'teal' ? '#5EEAD4' : '#E0F7FA';
          ctx.globalAlpha = clamp01(0.28 + traceGlow * 0.58) * p.depth;
          ctx.fill();
        });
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
      aria-label="Continuous 6-scene photorealistic environmental DNA scientific storytelling sequence"
    >
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="edna-card-wave" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.009 0.022"
              numOctaves="2"
              seed="11"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="7"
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
