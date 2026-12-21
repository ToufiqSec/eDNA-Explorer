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

interface LiveBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  wobblePhase: number;
  wobbleFreq: number;
  alpha: number;
  life: number;
}

interface CardRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  seed: number;
}

interface NetworkNode {
  x: number;
  y: number;
  z: number;
  r: number;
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

    // Fine marine snow & translucent eDNA micro-specks
    const particles: WaterParticle[] = Array.from({ length: 78 }, (_, i) => ({
      baseX: ((i * 73 + 17) % 100) / 100,
      baseY: ((i * 41 + 29) % 100) / 100,
      phaseX: (i * 0.67) % (Math.PI * 2),
      phaseY: (i * 1.13) % (Math.PI * 2),
      radius: 0.65 + (i % 4) * 0.35,
      depth: 0.4 + ((i * 19) % 60) / 100,
      hue: i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'teal' : 'ice',
    }));

    const networkNodes: NetworkNode[] = Array.from({ length: 20 }, (_, i) => {
      const ring = i < 6 ? 1 : i < 13 ? 2 : 3;
      const countInRing = ring === 1 ? 6 : 7;
      const idxInRing = ring === 1 ? i : ring === 2 ? i - 6 : i - 13;
      const radius = ring === 1 ? 0.13 : ring === 2 ? 0.25 : 0.37;
      const angle = (idxInRing / countInRing) * Math.PI * 2 + ring * 0.4;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius * 0.62,
        z: Math.sin(angle * 2 + i) * 0.32,
        r: ring === 1 ? 2.6 : ring === 2 ? 2.1 : 1.7,
      };
    });

    const bubbles: LiveBubble[] = [];
    const ripples: CardRipple[] = [];
    let lastHoverRipple = 0;

    const spawnBubbles = (x: number, y: number, count: number, spread = 20) => {
      for (let i = 0; i < count; i++) {
        bubbles.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread * 0.4,
          vx: (Math.random() - 0.5) * 0.45,
          vy: -(0.65 + Math.random() * 1.1),
          r: 1.8 + Math.random() * 3.8,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleFreq: 3.0 + Math.random() * 2.2,
          alpha: 0.48 + Math.random() * 0.28,
          life: 1.0,
        });
      }
      if (bubbles.length > 42) bubbles.splice(0, bubbles.length - 42);
    };

    const spawnRipple = (x: number, y: number, strong = false) => {
      ripples.push({
        x,
        y,
        r: strong ? 8 : 4,
        maxR: strong ? 150 : 82,
        alpha: strong ? 0.42 : 0.22,
        seed: Math.random() * 50,
      });
      if (ripples.length > 10) ripples.shift();
    };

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

    // Ambient underwater bubbles rising gently from the kelp bed
    const ambientTimer = window.setInterval(() => {
      const w = canvas.clientWidth || 600;
      const h = canvas.clientHeight || 340;
      spawnBubbles(w * (0.15 + Math.random() * 0.72), h + 8, 1 + Math.floor(Math.random() * 2), 28);
    }, 650);

    let mx = 0;
    let my = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;
    const startTime = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;

      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        const now = performance.now();
        if (now - lastHoverRipple > 160) {
          lastHoverRipple = now;
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          spawnRipple(lx, ly, false);
          spawnBubbles(lx, ly, 1, 10);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        spawnRipple(lx, ly, true);
        spawnBubbles(lx, ly, 7, 22);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const drawGlossyBubble = (b: LiveBubble, time: number) => {
      const squash = Math.sin(time * b.wobbleFreq + b.wobblePhase) * 0.08;
      const rx = b.r * (1 + squash);
      const ry = b.r * (1 - squash);
      const a = b.alpha * Math.min(1, b.life * 2);

      ctx.save();
      ctx.translate(b.x, b.y);
      const g = ctx.createRadialGradient(-rx * 0.28, -ry * 0.28, rx * 0.08, 0, 0, Math.max(rx, ry));
      g.addColorStop(0, `rgba(225, 252, 255, ${a * 0.12})`);
      g.addColorStop(0.7, `rgba(94, 234, 212, ${a * 0.08})`);
      g.addColorStop(1, `rgba(210, 252, 255, ${a * 0.56})`);

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      ctx.strokeStyle = `rgba(180, 248, 255, ${a * 0.52})`;
      ctx.lineWidth = 0.65;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(-rx * 0.32, -ry * 0.32, rx * 0.26, ry * 0.15, -Math.PI * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${a * 0.88})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.72, Math.PI * 0.18, Math.PI * 0.45);
      ctx.strokeStyle = `rgba(94, 234, 212, ${a * 0.52})`;
      ctx.lineWidth = 0.7;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    };

    const drawFineNode = (x: number, y: number, r: number, core: string, alpha: number) => {
      if (alpha <= 0.01 || r <= 0.25) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
      halo.addColorStop(0, '#FFFFFF');
      halo.addColorStop(0.35, core);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      const t = ((now - startTime) % LOOP_MS) / LOOP_MS;
      const cycle = t * Math.PI * 2;
      const timeSec = (now - startTime) * 0.001;

      curX += (mx - curX) * 0.045;
      curY += (my - curY) * 0.045;

      const traceGlow = band(t, 0.12, 0.25, 0.86, 0.97);
      const helixWeight = band(t, 0.28, 0.42, 0.60, 0.72);
      const networkWeight = band(t, 0.50, 0.62, 0.82, 0.92);
      const bioReveal = band(t, 0.68, 0.76, 0.88, 0.96);
      const macroDepth = band(t, 0.18, 0.38, 0.76, 0.95);

      // Tack-sharp photorealistic underwater plate (no SVG blur/distortion)
      const camZoom = 1.03 + macroDepth * 0.14;
      const tx = -curX * 8 + Math.sin(cycle) * 5;
      const ty = -curY * 6 + Math.cos(cycle) * 3.5;
      photo.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${camZoom})`;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        ctx.clearRect(0, 0, w, h);

        // Subtle depth focus without muddying the sharp ocean photo
        const depthDim = clamp01(macroDepth * 0.24 - bioReveal * 0.18);
        if (depthDim > 0.01) {
          ctx.fillStyle = `rgba(3, 15, 32, ${depthDim})`;
          ctx.fillRect(0, 0, w, h);
        }

        // 1. Live dancing underwater surface caustics & volumetric sunbeam shimmer
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const sunX = w * 0.72;
        const sunBoost = 0.08 + bioReveal * 0.1;
        const rayGrad = ctx.createLinearGradient(sunX, 0, sunX - w * 0.22, h);
        rayGrad.addColorStop(0, `rgba(195, 250, 255, ${sunBoost})`);
        rayGrad.addColorStop(0.5, `rgba(38, 198, 166, ${sunBoost * 0.4})`);
        rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(sunX - w * 0.14, 0);
        ctx.lineTo(sunX + w * 0.16, 0);
        ctx.lineTo(sunX - w * 0.05, h);
        ctx.lineTo(sunX - w * 0.46, h);
        ctx.closePath();
        ctx.fill();

        // Dancing surface caustic light ribbons near the top
        for (let i = 0; i < 6; i++) {
          const cx = w * (0.22 + i * 0.12) + Math.sin(timeSec * 0.75 + i * 1.3) * 18;
          const cy = h * (0.06 + (i % 2) * 0.05) + Math.cos(timeSec * 0.6 + i) * 7;
          const rx = 56 + (i % 3) * 22;
          const ry = 10 + (i % 2) * 5;
          const ca = 0.045 + 0.025 * Math.sin(timeSec * 1.4 + i);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.sin(timeSec * 0.4 + i) * 0.12);
          ctx.scale(1, ry / rx);
          const cg = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
          cg.addColorStop(0, `rgba(210, 255, 252, ${ca})`);
          cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        // 2. Ultra-fine translucent DNA double-helix filaments (Scenes 3 -> 4)
        const helixLen = Math.min(w * 0.74, 460);
        const amplitude = Math.min(h * 0.17, 52);
        const rungCount = 22;
        const helixSpin = cycle * 2.4;
        const tilt = -0.26;
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);

        const helixPoints: Array<{ x: number; y: number; depth: number; strand: 0 | 1 }> = [];
        for (let i = 0; i < rungCount; i++) {
          const u = i / (rungCount - 1);
          const lx = (u - 0.5) * helixLen;
          const angle = u * Math.PI * 3.8 + helixSpin;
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
          for (let i = 0; i < rungCount; i++) {
            const a = helixPoints[i * 2];
            const b = helixPoints[i * 2 + 1];
            const bridgeGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            bridgeGrad.addColorStop(0, 'rgba(92, 225, 255, 0.55)');
            bridgeGrad.addColorStop(0.5, 'rgba(224, 251, 255, 0.2)');
            bridgeGrad.addColorStop(1, 'rgba(94, 234, 212, 0.55)');
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = bridgeGrad;
            ctx.globalAlpha = helixWeight * (0.16 + Math.abs(a.depth) * 0.34);
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }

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
            ctx.strokeStyle = strand === 0 ? 'rgba(92, 225, 255, 0.72)' : 'rgba(94, 234, 212, 0.72)';
            ctx.shadowColor = strand === 0 ? '#21D4FD' : '#26C6A6';
            ctx.shadowBlur = 8;
            ctx.globalAlpha = helixWeight * 0.65;
            ctx.lineWidth = 1.25;
            ctx.stroke();
            ctx.restore();
          }
          ctx.globalAlpha = 1;

          for (const pt of helixPoints) {
            const rad = 1.2 + (pt.depth + 1) * 0.55;
            const alpha = helixWeight * (0.28 + (pt.depth + 1) * 0.22);
            drawFineNode(pt.x, pt.y, rad, pt.strand === 0 ? '#5CE1FF' : '#5EEAD4', alpha);
          }
        }

        // 3. Fine translucent genetic network splines (Scenes 4 -> 5)
        if (networkWeight > 0.02) {
          const rot = cycle * 0.65;
          const projected = networkNodes.map((n, idx) => {
            const rx = n.x * Math.cos(rot) - n.z * Math.sin(rot) * 0.28;
            const ry = n.y + Math.sin(cycle * 2 + idx) * 0.012;
            return {
              x: w / 2 + rx * w * 0.82,
              y: h / 2 + ry * h * 0.82,
              r: n.r,
            };
          });

          for (let i = 0; i < projected.length; i++) {
            const a = projected[i];
            const b = projected[(i + 1) % projected.length];
            const c = projected[(i + 7) % projected.length];
            [b, c].forEach((dest, edgeIdx) => {
              const mxEdge = (a.x + dest.x) / 2;
              const myEdge = (a.y + dest.y) / 2 - 12;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.quadraticCurveTo(mxEdge, myEdge, dest.x, dest.y);
              ctx.strokeStyle = 'rgba(120, 240, 232, 0.34)';
              ctx.globalAlpha = networkWeight * 0.55;
              ctx.lineWidth = 0.85;
              ctx.stroke();

              const pulseU = (t * 4 + i * 0.17 + edgeIdx * 0.4) % 1;
              const px =
                (1 - pulseU) * (1 - pulseU) * a.x +
                2 * (1 - pulseU) * pulseU * mxEdge +
                pulseU * pulseU * dest.x;
              const py =
                (1 - pulseU) * (1 - pulseU) * a.y +
                2 * (1 - pulseU) * pulseU * myEdge +
                pulseU * pulseU * dest.y;
              drawFineNode(px, py, 1.3, '#E0FBFF', networkWeight * 0.68);
            });
          }

          projected.forEach((node, idx) => {
            drawFineNode(
              node.x,
              node.y,
              node.r * 0.72,
              idx % 2 === 0 ? '#5CE1FF' : '#5EEAD4',
              networkWeight * 0.72
            );
          });
          ctx.globalAlpha = 1;
        }

        // 4. Fine marine snow & eDNA particles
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
            pr = lerp(p.radius, 1.45, helixWeight);
          }

          if (traceGlow > 0.04 && idx % 3 === 0) {
            const glowGrad = ctx.createRadialGradient(px, py, 0, px, py, pr * 3.6);
            glowGrad.addColorStop(0, `rgba(140, 248, 255, ${0.18 * traceGlow})`);
            glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(px, py, pr * 3.6, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fillStyle = p.hue === 'cyan' ? '#7CE7FF' : p.hue === 'teal' ? '#74F2DC' : '#ECFCFF';
          ctx.globalAlpha = clamp01(0.24 + traceGlow * 0.42) * p.depth;
          ctx.fill();
        });

        // 5. Real underwater glossy rising bubbles
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.y += b.vy;
          b.x += b.vx + Math.sin(timeSec * b.wobbleFreq + b.wobblePhase) * 0.28;
          b.life -= 0.005;
          if (b.life <= 0 || b.y < -12) {
            bubbles.splice(i, 1);
            continue;
          }
          drawGlossyBubble(b, timeSec);
        }

        // 6. Fine organic water ripples on pointer hover/click inside card
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 1.9;
          const progress = rp.r / rp.maxR;
          if (progress >= 1) {
            ripples.splice(i, 1);
            continue;
          }
          const fade = Math.pow(1 - progress, 1.4);
          ctx.beginPath();
          const segs = 48;
          for (let s = 0; s <= segs; s++) {
            const ang = (s / segs) * Math.PI * 2;
            const wob = Math.sin(ang * 4 + rp.seed + timeSec * 2.2) * 2.4 * (0.4 + progress);
            const rr = rp.r + wob;
            const rx = rp.x + Math.cos(ang) * rr;
            const ry = rp.y + Math.sin(ang) * rr * 0.74;
            if (s === 0) ctx.moveTo(rx, ry);
            else ctx.lineTo(rx, ry);
          }
          ctx.closePath();
          ctx.strokeStyle = `rgba(170, 248, 255, ${rp.alpha * fade})`;
          ctx.lineWidth = 1.1 * fade;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.clearInterval(ambientTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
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
      aria-label="Sharp photorealistic underwater environmental DNA ecosystem with fine transparent live animation"
    >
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
        }}
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 block w-full h-full" />
    </div>
  );
}
