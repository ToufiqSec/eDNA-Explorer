import React, { useEffect, useRef, useState } from 'react';
import { ResilientImage } from './ResilientImage';

interface EdnaCinematicStoryProps {
  fallbackImageSrc: string;
}

interface WaterParticle {
  baseX: number;
  baseY: number;
  phaseX: number;
  phaseY: number;
  radius: number;
  depth: number;
  hue: 'cyan' | 'teal' | 'blue';
}

interface FishSpec {
  baseX: number;
  baseY: number;
  speed: number;
  scale: number;
  depth: number;
  phase: number;
  species: 'reef' | 'pelagic' | 'ray';
}

interface NetworkNode {
  x: number;
  y: number;
  z: number;
  r: number;
  speciesIndex: number;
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

export function EdnaCinematicStory({ fallbackImageSrc }: EdnaCinematicStoryProps) {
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
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: WaterParticle[] = Array.from({ length: 92 }, (_, i) => ({
      baseX: ((i * 73 + 19) % 100) / 100,
      baseY: ((i * 41 + 11) % 100) / 100,
      phaseX: (i * 0.61) % (Math.PI * 2),
      phaseY: (i * 0.97) % (Math.PI * 2),
      radius: 1.1 + (i % 4) * 0.55,
      depth: 0.35 + ((i * 17) % 65) / 100,
      hue: i % 3 === 0 ? 'cyan' : i % 3 === 1 ? 'teal' : 'blue',
    }));

    const fishes: FishSpec[] = [
      { baseX: 0.16, baseY: 0.42, speed: 1, scale: 1.0, depth: 0.85, phase: 0.4, species: 'pelagic' },
      { baseX: 0.68, baseY: 0.33, speed: 1, scale: 0.72, depth: 0.65, phase: 1.9, species: 'reef' },
      { baseX: 0.78, baseY: 0.62, speed: 1, scale: 0.86, depth: 0.78, phase: 3.1, species: 'reef' },
      { baseX: 0.36, baseY: 0.68, speed: 1, scale: 1.15, depth: 0.92, phase: 4.5, species: 'ray' },
      { baseX: 0.48, baseY: 0.25, speed: 1, scale: 0.55, depth: 0.48, phase: 2.4, species: 'reef' },
    ];

    const networkNodes: NetworkNode[] = Array.from({ length: 20 }, (_, i) => {
      const ring = i < 6 ? 0.14 : i < 13 ? 0.27 : 0.38;
      const angle = (i / (i < 6 ? 6 : i < 13 ? 7 : 7)) * Math.PI * 2 + i * 0.35;
      return {
        x: Math.cos(angle) * ring,
        y: Math.sin(angle) * ring * 0.65,
        z: Math.sin(angle * 2 + i) * 0.4,
        r: i < 6 ? 4.4 : 3.1,
        speciesIndex: i % fishes.length,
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

    let rafId = 0;
    const startTime = performance.now();

    const drawFish = (
      cx: number,
      cy: number,
      scale: number,
      tailWave: number,
      species: FishSpec['species'],
      alpha: number,
      highlight: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      const bodyColor =
        highlight > 0.05
          ? `rgba(33, 212, 253, ${0.28 + highlight * 0.52})`
          : `rgba(12, 52, 92, ${0.65 * alpha})`;

      if (highlight > 0.05) {
        ctx.shadowColor = '#21D4FD';
        ctx.shadowBlur = 16 * highlight;
      }

      ctx.fillStyle = bodyColor;
      ctx.strokeStyle =
        highlight > 0.05
          ? `rgba(165, 243, 252, ${0.35 + highlight * 0.65})`
          : `rgba(56, 189, 248, ${0.22 * alpha})`;
      ctx.lineWidth = 1.1;

      if (species === 'ray') {
        const flap = Math.sin(tailWave) * 4;
        ctx.beginPath();
        ctx.moveTo(26, 0);
        ctx.quadraticCurveTo(4, -22 + flap, -16, -4);
        ctx.lineTo(-34, tailWave * 0.9);
        ctx.lineTo(-16, 4);
        ctx.quadraticCurveTo(4, 22 - flap, 26, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const len = species === 'pelagic' ? 28 : 19;
        const height = species === 'pelagic' ? 9 : 7.5;
        const wag = Math.sin(tailWave) * 4.5;
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.bezierCurveTo(len * 0.45, -height, -len * 0.35, -height * 0.8, -len * 0.85, wag * 0.35);
        ctx.lineTo(-len * 1.25, -height * 0.65 + wag);
        ctx.lineTo(-len * 1.05, wag * 0.5);
        ctx.lineTo(-len * 1.25, height * 0.65 + wag);
        ctx.lineTo(-len * 0.85, wag * 0.35);
        ctx.bezierCurveTo(-len * 0.35, height * 0.8, len * 0.45, height, len, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawKelp = (w: number, h: number, cycle: number, alpha: number) => {
      if (alpha <= 0.02) return;
      ctx.save();
      const fronds = [0.06, 0.11, 0.15, 0.84, 0.89, 0.94];
      fronds.forEach((fx, idx) => {
        const baseX = w * fx;
        const frondH = h * (0.34 + (idx % 3) * 0.1);
        const sway = Math.sin(cycle * 2 + idx * 1.2) * 14;
        ctx.beginPath();
        ctx.moveTo(baseX, h + 10);
        ctx.bezierCurveTo(
          baseX + sway * 0.5,
          h - frondH * 0.4,
          baseX - sway * 0.7,
          h - frondH * 0.75,
          baseX + sway,
          h - frondH
        );
        ctx.strokeStyle = `rgba(20, 148, 138, ${0.28 * alpha})`;
        ctx.lineWidth = 4 - (idx % 2);
        ctx.lineCap = 'round';
        ctx.stroke();
      });
      ctx.restore();
    };

    const render = (now: number) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w === 0 || h === 0) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const t = ((now - startTime) % LOOP_MS) / LOOP_MS;
      const cycle = t * Math.PI * 2;

      // Smooth continuous narrative weights across the 6 scenes
      const traceGlow = band(t, 0.13, 0.25, 0.86, 0.98);
      const helixWeight = band(t, 0.26, 0.40, 0.62, 0.76);
      const networkWeight = band(t, 0.50, 0.62, 0.82, 0.92);
      const bioReveal = band(t, 0.68, 0.76, 0.88, 0.96);
      const ecoAlpha = clamp01(1 - helixWeight * 0.78 - networkWeight * 0.45 + bioReveal * 0.55);

      // Continuous virtual camera dolly (seamless loop: t=0 matches t=1)
      const zoomMacro = band(t, 0.16, 0.36, 0.76, 0.96);
      const camZoom = 1 + zoomMacro * 0.48;
      const camDriftX = Math.sin(cycle) * 10;
      const camDriftY = Math.cos(cycle) * 6;

      // 1. Deep oceanic gradient backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#09345A');
      bg.addColorStop(0.42, '#061F3E');
      bg.addColorStop(1, '#030E20');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(w / 2 + camDriftX, h / 2 + camDriftY);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-w / 2, -h / 2);

      // 2. Volumetric underwater sunlight rays (Scene 1 & Scene 6 continuity)
      if (ecoAlpha > 0.02) {
        for (let r = 0; r < 5; r++) {
          const rayX = w * (0.14 + r * 0.19) + Math.sin(cycle + r) * 18;
          const rayGrad = ctx.createLinearGradient(rayX, 0, rayX + 70, h * 0.88);
          rayGrad.addColorStop(0, `rgba(125, 227, 255, ${0.14 * ecoAlpha})`);
          rayGrad.addColorStop(0.55, `rgba(38, 198, 166, ${0.05 * ecoAlpha})`);
          rayGrad.addColorStop(1, 'rgba(6, 20, 38, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(rayX - 24, 0);
          ctx.lineTo(rayX + 36, 0);
          ctx.lineTo(rayX + 125, h * 0.92);
          ctx.lineTo(rayX - 15, h * 0.92);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 3. Distant reef floor silhouette & swaying kelp
      if (ecoAlpha > 0.02) {
        ctx.fillStyle = `rgba(4, 18, 36, ${0.75 * ecoAlpha})`;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, h * 0.84);
        ctx.quadraticCurveTo(w * 0.25, h * 0.76, w * 0.5, h * 0.85);
        ctx.quadraticCurveTo(w * 0.78, h * 0.92, w, h * 0.8);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        drawKelp(w, h, cycle, ecoAlpha);
      }

      // 4. Swimming aquatic organisms (Scene 1 baseline + Scene 5 bioluminescent reveal)
      const organismVisibility = clamp01(ecoAlpha + bioReveal * 0.85);
      if (organismVisibility > 0.03) {
        fishes.forEach((f, idx) => {
          const px = ((f.baseX + t * 0.35 + Math.sin(cycle + f.phase) * 0.03) % 1.24 - 0.12) * w;
          const py = f.baseY * h + Math.sin(cycle * 2 + f.phase) * 10;
          const tail = cycle * 6 + f.phase;
          const highlight = bioReveal * (0.65 + 0.35 * Math.sin(cycle * 3 + idx));
          drawFish(px, py, f.scale, tail, f.species, organismVisibility, clamp01(highlight));
        });
      }

      // 5. DNA Double Helix & Particle-to-Helix Transformation (Scenes 2 -> 3 -> 4)
      const helixLen = Math.min(w * 0.78, 520);
      const amplitude = Math.min(h * 0.18, 56);
      const rungCount = 22;
      const helixSpin = cycle * 2.2;

      const helixTargets: Array<{ x: number; y: number; depth: number; strand: 0 | 1 }> = [];
      for (let i = 0; i < rungCount; i++) {
        const u = i / (rungCount - 1);
        const lx = (u - 0.5) * helixLen;
        const angle = u * Math.PI * 3.8 + helixSpin;
        const ly1 = Math.sin(angle) * amplitude;
        const ly2 = Math.sin(angle + Math.PI) * amplitude;
        const d1 = Math.cos(angle);
        const d2 = Math.cos(angle + Math.PI);

        // Rotate helix slightly (-16 deg) for cinematic composition
        const tilt = -0.28;
        const cosT = Math.cos(tilt);
        const sinT = Math.sin(tilt);

        helixTargets.push({
          x: w / 2 + lx * cosT - ly1 * sinT,
          y: h / 2 + lx * sinT + ly1 * cosT,
          depth: d1,
          strand: 0,
        });
        helixTargets.push({
          x: w / 2 + lx * cosT - ly2 * sinT,
          y: h / 2 + lx * sinT + ly2 * cosT,
          depth: d2,
          strand: 1,
        });
      }

      // Draw DNA base-pair bridges & glowing backbones as particles converge
      if (helixWeight > 0.03) {
        for (let i = 0; i < rungCount; i++) {
          const a = helixTargets[i * 2];
          const b = helixTargets[i * 2 + 1];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = i % 2 === 0 ? '#26C6A6' : '#21D4FD';
          ctx.globalAlpha = helixWeight * (0.28 + Math.abs(a.depth) * 0.42);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Backbone Strand A & B
        for (let strand = 0; strand < 2; strand++) {
          ctx.beginPath();
          for (let i = 0; i < rungCount; i++) {
            const pt = helixTargets[i * 2 + strand];
            if (i === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.strokeStyle = strand === 0 ? '#21D4FD' : '#0877C9';
          ctx.globalAlpha = helixWeight * 0.78;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // 6. Genetic Analysis Network & Biodiversity Illumination (Scenes 4 -> 5)
      if (networkWeight > 0.02) {
        const projectedNodes = networkNodes.map((n, idx) => {
          const rot = cycle * 0.5;
          const rx = n.x * Math.cos(rot) - n.z * Math.sin(rot) * 0.25;
          const ry = n.y + Math.sin(cycle * 2 + idx) * 0.015;
          return {
            x: w / 2 + rx * w * 0.85,
            y: h / 2 + ry * h * 0.85,
            r: n.r,
            speciesIndex: n.speciesIndex,
          };
        });

        // Interconnected genetic pathways
        for (let i = 0; i < projectedNodes.length; i++) {
          const a = projectedNodes[i];
          const b = projectedNodes[(i + 1) % projectedNodes.length];
          const c = projectedNodes[(i + 6) % projectedNodes.length];
          [b, c].forEach((target) => {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(target.x, target.y);
            ctx.strokeStyle = 'rgba(33, 212, 253, 0.35)';
            ctx.globalAlpha = networkWeight * 0.65;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          });
        }

        // In Scene 5, project luminous pathways toward each swimming organism
        if (bioReveal > 0.03) {
          projectedNodes.slice(0, fishes.length).forEach((node, idx) => {
            const f = fishes[idx];
            const fx = ((f.baseX + t * 0.35 + Math.sin(cycle + f.phase) * 0.03) % 1.24 - 0.12) * w;
            const fy = f.baseY * h + Math.sin(cycle * 2 + f.phase) * 10;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.quadraticCurveTo((node.x + fx) / 2, (node.y + fy) / 2 - 24, fx, fy);
            ctx.strokeStyle = '#26C6A6';
            ctx.globalAlpha = bioReveal * 0.55;
            ctx.lineWidth = 1.3;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
          });
        }

        // Network nodes
        projectedNodes.forEach((node, idx) => {
          ctx.beginPath();
          ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
          ctx.fillStyle = idx % 2 === 0 ? '#21D4FD' : '#26C6A6';
          ctx.globalAlpha = networkWeight * 0.9;
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      // 7. Continuous Particle System (Marine Snow -> Glowing eDNA -> Helix Assembly -> Dispersal)
      particles.forEach((p, idx) => {
        const floatX = ((p.baseX + Math.sin(cycle + p.phaseX) * 0.035 + 1) % 1) * w;
        const floatY = ((p.baseY + Math.cos(cycle + p.phaseY) * 0.04 + 1) % 1) * h;

        let px = floatX;
        let py = floatY;
        let pr = p.radius;

        if (idx < helixTargets.length && helixWeight > 0.001) {
          const target = helixTargets[idx];
          px = lerp(floatX, target.x, helixWeight);
          py = lerp(floatY, target.y, helixWeight);
          pr = lerp(p.radius, 3.3 + target.depth * 1.4, helixWeight);
        }

        // Subtle molecular trace glow in Scene 2+
        if (traceGlow > 0.05 && idx % 2 === 0) {
          ctx.beginPath();
          ctx.arc(px, py, pr * 2.8, 0, Math.PI * 2);
          ctx.fillStyle =
            p.hue === 'cyan'
              ? `rgba(33, 212, 253, ${0.14 * traceGlow})`
              : `rgba(38, 198, 166, ${0.12 * traceGlow})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(px, py, Math.max(1, pr), 0, Math.PI * 2);
        ctx.fillStyle =
          p.hue === 'cyan' ? '#21D4FD' : p.hue === 'teal' ? '#26C6A6' : '#7DD3FC';
        ctx.globalAlpha = clamp01(0.28 + traceGlow * 0.55) * p.depth;
        ctx.fill();
      });

      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <ResilientImage
        src={fallbackImageSrc}
        alt="Underwater ecosystem showing environmental DNA sampling and molecular strands"
        fallbackTitle="Environmental DNA Ecosystem Visualization"
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div
      className="relative w-full h-full min-h-[300px] sm:min-h-[340px] bg-[#030E20]"
      role="img"
      aria-label="Continuous 6-scene underwater environmental DNA storytelling sequence"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
