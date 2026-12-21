import React, { useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import ednaNaturalBg from '../assets/images/edna_natural_bg.jpg';

interface MarineSpeck {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  ph: number;
  alpha: number;
}

interface WaveRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  speed: number;
  seed: number;
  splash: boolean;
}

interface WakeNode {
  x: number;
  y: number;
  life: number;
  r: number;
}

interface RealBubble {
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

interface PopDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
}

export function DnaBackgroundAnimation() {
  const { isDark } = useTheme();
  const photoRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const photo = photoRef.current;
    if (!canvas || !photo) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const specks: MarineSpeck[] = Array.from({ length: 95 }, (_, i) => ({
      x: ((i * 73 + 11) % 100) / 100,
      y: ((i * 47 + 23) % 100) / 100,
      r: 1.0 + (i % 4) * 0.72,
      vy: 0.00022 + (i % 5) * 0.00008,
      vx: ((i % 3) - 1) * 0.00008,
      ph: i * 0.8,
      alpha: 0.22 + (i % 4) * 0.10,
    }));

    const waves: WaveRing[] = [];
    const wake: WakeNode[] = [];
    const bubbles: RealBubble[] = [];
    const drops: PopDrop[] = [];
    let lastWaveTime = 0;
    let lastBubbleTime = 0;
    let dispPulse = 0;

    const spawnWave = (x: number, y: number, strong = false) => {
      waves.push({
        x,
        y,
        r: strong ? 14 : 6,
        maxR: strong ? 320 : 155,
        alpha: strong ? 0.52 : 0.26,
        speed: strong ? 3.4 : 2.0,
        seed: Math.random() * 100,
        splash: strong,
      });
      if (waves.length > 18) waves.shift();
      if (strong) dispPulse = 1.0;
    };

    const spawnBubbles = (x: number, y: number, count: number, spread = 24) => {
      for (let i = 0; i < count; i++) {
        bubbles.push({
          x: x + (Math.random() - 0.5) * spread,
          y: y + (Math.random() - 0.5) * spread * 0.6,
          vx: (Math.random() - 0.5) * 1.4,
          vy: -(1.2 + Math.random() * 2.4),
          r: 3.5 + Math.random() * (count > 5 ? 9.5 : 5.5),
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleFreq: 3.2 + Math.random() * 2.6,
          alpha: 0.72 + Math.random() * 0.24,
          life: 1.0,
        });
      }
      if (bubbles.length > 90) bubbles.splice(0, bubbles.length - 90);
    };

    // Ambient bubbles drifting gently from the deep water
    const ambientTimer = window.setInterval(() => {
      if (reducedMotion) return;
      spawnBubbles(
        Math.random() * window.innerWidth,
        window.innerHeight + 20,
        1 + Math.floor(Math.random() * 2),
        40
      );
      if (Math.random() > 0.45) {
        spawnWave(
          Math.random() * window.innerWidth,
          Math.random() * window.innerHeight * 0.85,
          false
        );
      }
    }, 1100);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let scrollTarget = 0;
    let scrollCur = 0;
    let mx = 0;
    let my = 0;
    let curX = 0;
    let curY = 0;
    let mousePxX = -9999;
    let mousePxY = -9999;
    let t = 0;
    let rafId = 0;

    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollTarget = window.scrollY / max;
    };
    const onPointerMove = (e: PointerEvent) => {
      mousePxX = e.clientX;
      mousePxY = e.clientY;
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;

      if (!reducedMotion) {
        wake.push({ x: e.clientX, y: e.clientY, life: 1.0, r: 16 });
        if (wake.length > 26) wake.shift();

        const now = performance.now();
        if (now - lastWaveTime > 120) {
          lastWaveTime = now;
          spawnWave(e.clientX, e.clientY, false);
        }
        if (now - lastBubbleTime > 95) {
          lastBubbleTime = now;
          spawnBubbles(e.clientX, e.clientY, 1, 16);
        }
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      spawnWave(e.clientX, e.clientY, true);
      spawnBubbles(e.clientX, e.clientY, 12, 34);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    // Organic wavy ring path (replaces generic ellipses!)
    const traceWavyRing = (cx: number, cy: number, radius: number, seed: number, time: number, wobbleAmp: number) => {
      const segs = 64;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const w1 = Math.sin(ang * 5 + seed + time * 2.2) * wobbleAmp;
        const w2 = Math.cos(ang * 3 - seed * 0.7 + time * 1.6) * (wobbleAmp * 0.65);
        const rr = Math.max(1, radius + w1 + w2);
        const px = cx + Math.cos(ang) * rr;
        const py = cy + Math.sin(ang) * rr * 0.76;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Photorealistic glossy underwater bubble renderer
    const drawRealBubble = (b: RealBubble, time: number) => {
      const squash = Math.sin(time * b.wobbleFreq + b.wobblePhase) * 0.08;
      const rx = b.r * (1 + squash);
      const ry = b.r * (1 - squash);
      const a = b.alpha * Math.min(1, b.life * 2.2) * (isDark ? 1 : 0.8);

      ctx.save();
      ctx.translate(b.x, b.y);

      // 1. Translucent glassy body with Fresnel edge glow
      const bodyGrad = ctx.createRadialGradient(-rx * 0.28, -ry * 0.30, rx * 0.08, 0, 0, Math.max(rx, ry));
      if (isDark) {
        bodyGrad.addColorStop(0.0, `rgba(220, 250, 255, ${a * 0.14})`);
        bodyGrad.addColorStop(0.55, `rgba(85, 210, 235, ${a * 0.06})`);
        bodyGrad.addColorStop(0.84, `rgba(115, 240, 238, ${a * 0.30})`);
        bodyGrad.addColorStop(1.0, `rgba(210, 252, 255, ${a * 0.62})`);
      } else {
        bodyGrad.addColorStop(0.0, `rgba(255, 255, 255, ${a * 0.28})`);
        bodyGrad.addColorStop(0.65, `rgba(8, 119, 201, ${a * 0.08})`);
        bodyGrad.addColorStop(1.0, `rgba(8, 119, 201, ${a * 0.48})`);
      }

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      // 2. Crisp thin iridescent rim
      ctx.strokeStyle = isDark ? `rgba(170, 248, 252, ${a * 0.55})` : `rgba(8, 119, 201, ${a * 0.45})`;
      ctx.lineWidth = Math.max(0.7, b.r * 0.08);
      ctx.stroke();

      // 3. Upper-left bright curved specular highlight (real glass reflection!)
      ctx.beginPath();
      ctx.ellipse(-rx * 0.33, -ry * 0.33, rx * 0.28, ry * 0.16, -Math.PI * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${a * 0.90})`;
      ctx.fill();

      // Tiny secondary pinpoint gleam
      ctx.beginPath();
      ctx.arc(-rx * 0.14, -ry * 0.52, Math.max(0.8, rx * 0.09), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${a * 0.72})`;
      ctx.fill();

      // 4. Lower-right caustic bounce arc (underwater light passing through!)
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.76, Math.PI * 0.16, Math.PI * 0.46);
      ctx.strokeStyle = isDark ? `rgba(94, 234, 212, ${a * 0.58})` : `rgba(38, 198, 166, ${a * 0.55})`;
      ctx.lineWidth = Math.max(0.8, b.r * 0.14);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.restore();
    };

    const tick = () => {
      if (!reducedMotion) t += 0.016;
      scrollCur += (scrollTarget - scrollCur) * 0.06;
      curX += (mx - curX) * 0.04;
      curY += (my - curY) * 0.04;
      dispPulse *= 0.92;

      // 1. Live SVG water wave refraction + touch shockwave pulse!
      if (!reducedMotion && turbRef.current) {
        const bfX = 0.011 + Math.sin(t * 0.72) * 0.004;
        const bfY = 0.028 + Math.cos(t * 0.58) * 0.008;
        turbRef.current.setAttribute('baseFrequency', `${bfX.toFixed(4)} ${bfY.toFixed(4)}`);
      }
      if (dispRef.current) {
        dispRef.current.setAttribute('scale', (14 + dispPulse * 16).toFixed(1));
      }

      // 2. Underwater breathing zoom + scroll-dive parallax + pointer tilt
      const zoom = 1.06 + Math.sin(t * 0.35) * 0.02 + scrollCur * 0.14;
      const tx = -curX * 26 + Math.sin(t * 0.28) * 12;
      const ty = -curY * 18 - scrollCur * 48;
      photo.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${zoom})`;

      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // 3. Natural feathered underwater god-rays radiating from the actual sun source (zero hard edges!)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sunX = w * 0.72;
      const sunY = -40;
      const rays = [
        { ang: -0.78, spread: 0.22, len: 0.95, alpha: 0.055, ph: 0.0 },
        { ang: -0.52, spread: 0.18, len: 1.05, alpha: 0.068, ph: 1.2 },
        { ang: -0.26, spread: 0.26, len: 1.12, alpha: 0.075, ph: 2.3 },
        { ang: -0.02, spread: 0.16, len: 1.02, alpha: 0.058, ph: 3.4 },
        { ang:  0.22, spread: 0.20, len: 0.92, alpha: 0.045, ph: 4.5 },
      ];
      for (const ray of rays) {
        const sway = Math.sin(t * 0.42 + ray.ph) * 0.045;
        const aMid = Math.PI * 0.5 + ray.ang + sway;
        const halfSpread = ray.spread * 0.5;
        const len = Math.max(w, h) * ray.len;
        const pulse = 0.72 + 0.28 * Math.sin(t * 0.85 + ray.ph);
        const alpha = ray.alpha * pulse * (isDark ? 1 : 0.85);

        for (let layer = 0; layer < 4; layer++) {
          const lf = 1 - layer * 0.22;
          const la = alpha * (layer === 0 ? 0.22 : layer === 1 ? 0.30 : layer === 2 ? 0.35 : 0.42);
          const x1 = sunX + Math.cos(aMid - halfSpread * lf) * len;
          const y1 = sunY + Math.sin(aMid - halfSpread * lf) * len;
          const x2 = sunX + Math.cos(aMid + halfSpread * lf) * len;
          const y2 = sunY + Math.sin(aMid + halfSpread * lf) * len;
          const xM = sunX + Math.cos(aMid) * len;
          const yM = sunY + Math.sin(aMid) * len;

          const grad = ctx.createLinearGradient(sunX, sunY, xM, yM);
          grad.addColorStop(0.00, `rgba(215, 255, 252, ${la})`);
          grad.addColorStop(0.28, `rgba(115, 238, 232, ${la * 0.62})`);
          grad.addColorStop(0.68, `rgba(42, 168, 212, ${la * 0.22})`);
          grad.addColorStop(1.00, 'rgba(0, 0, 0, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(sunX, sunY);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 3b. Soft dancing underwater caustic surface reflections near the top
      for (let i = 0; i < 9; i++) {
        const cx = w * (0.25 + i * 0.09) + Math.sin(t * 0.65 + i * 1.1) * 34;
        const cy = h * (0.04 + (i % 3) * 0.055) + Math.cos(t * 0.55 + i * 0.9) * 14;
        const rx = 95 + (i % 3) * 45 + Math.sin(t * 0.9 + i) * 18;
        const ry = 18 + (i % 2) * 12;
        const ca = (0.032 + 0.018 * Math.sin(t * 1.2 + i * 1.7)) * (isDark ? 1 : 0.65);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(t * 0.4 + i) * 0.12);
        const cg = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
        cg.addColorStop(0, `rgba(195, 255, 250, ${ca})`);
        cg.addColorStop(0.55, `rgba(94, 234, 212, ${ca * 0.35})`);
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cg;
        ctx.scale(1, ry / rx);
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // 4. Liquid wake ribbon trailing smoothly behind cursor
      for (let i = wake.length - 1; i >= 0; i--) {
        const wn = wake[i];
        wn.life -= 0.04;
        wn.r += 1.4;
        if (wn.life <= 0) {
          wake.splice(i, 1);
          continue;
        }
        const wg = ctx.createRadialGradient(wn.x, wn.y, 0, wn.x, wn.y, wn.r);
        wg.addColorStop(0, `rgba(110, 238, 238, ${wn.life * (isDark ? 0.11 : 0.07)})`);
        wg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(wn.x, wn.y, wn.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Organic wavy water ripples (shadow trough + glowing specular crest!)
      for (let i = waves.length - 1; i >= 0; i--) {
        const rp = waves[i];
        rp.r += rp.speed;
        const progress = rp.r / rp.maxR;
        if (progress >= 1) {
          waves.splice(i, 1);
          continue;
        }
        const fade = Math.pow(1 - progress, 1.35);
        const a = rp.alpha * fade * (isDark ? 1 : 0.72);
        const wobble = (rp.splash ? 7.5 : 4.2) * (0.4 + progress * 0.9);

        // Dark wave trough underneath
        traceWavyRing(rp.x, rp.y + 3, rp.r, rp.seed, t, wobble);
        ctx.strokeStyle = isDark ? `rgba(2, 16, 32, ${a * 0.65})` : `rgba(6, 56, 98, ${a * 0.3})`;
        ctx.lineWidth = (rp.splash ? 5 : 3.2) * fade;
        ctx.stroke();

        // Bright sunlit refractive wave crest
        traceWavyRing(rp.x, rp.y, rp.r, rp.seed, t, wobble);
        ctx.strokeStyle = isDark ? `rgba(150, 248, 246, ${a * 0.85})` : `rgba(8, 119, 201, ${a * 0.75})`;
        ctx.lineWidth = (rp.splash ? 3.2 : 2.1) * fade;
        ctx.stroke();

        // Trailing inner organic wave echo
        if (rp.r > 26) {
          traceWavyRing(rp.x, rp.y, rp.r * 0.66, rp.seed + 2.4, t, wobble * 0.75);
          ctx.strokeStyle = isDark ? `rgba(185, 250, 255, ${a * 0.5})` : `rgba(38, 198, 166, ${a * 0.5})`;
          ctx.lineWidth = 1.4 * fade;
          ctx.stroke();
        }
      }

      // 6. Photorealistic glossy rising bubbles + pop droplets
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y += b.vy;
        b.x += b.vx + Math.sin(t * b.wobbleFreq + b.wobblePhase) * 0.55;
        b.vx *= 0.97;
        b.vy -= 0.015; // buoyant acceleration
        b.r += 0.008;  // expands slightly as it rises
        b.life -= 0.0065;

        if (b.life <= 0 || b.y < -30) {
          // Micro-droplet pop burst!
          if (b.y > 0 && b.y < h) {
            for (let k = 0; k < 4; k++) {
              const pa = (k / 4) * Math.PI * 2 + Math.random() * 0.5;
              drops.push({
                x: b.x,
                y: b.y,
                vx: Math.cos(pa) * (0.9 + Math.random()),
                vy: Math.sin(pa) * (0.9 + Math.random()),
                r: Math.max(0.8, b.r * 0.16),
                life: 1.0,
              });
            }
          }
          bubbles.splice(i, 1);
          continue;
        }
        drawRealBubble(b, t);
      }

      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.x += d.vx;
        d.y += d.vy;
        d.life -= 0.06;
        if (d.life <= 0) {
          drops.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? `rgba(210, 252, 255, ${d.life * 0.7})` : `rgba(8, 119, 201, ${d.life * 0.55})`;
        ctx.fill();
      }

      // 7. Floating marine snow & eDNA specks with live cursor swirl
      for (const s of specks) {
        if (!reducedMotion) {
          s.y = (s.y - s.vy + 1) % 1;
          s.x = (s.x + s.vx + 1) % 1;
        }
        let px = s.x * w + Math.sin(t * 0.8 + s.ph) * 12 - curX * 22 * (s.r / 3);
        let py = ((s.y * h - scrollCur * 130) % h + h) % h;

        const dx = px - mousePxX;
        const dy = py - mousePxY;
        const dist = Math.hypot(dx, dy);
        if (dist < 145 && dist > 1) {
          const push = ((145 - dist) / 145) * 32;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        }

        // Tyndall scattering: specks shimmer softly when inside the upper-right sunbeam!
        const dxSun = px - w * 0.72;
        const dySun = py + 40;
        const inBeam = Math.max(0, 1 - Math.abs(dxSun + dySun * 0.35) / (w * 0.38)) * Math.max(0, 1 - py / (h * 0.85));
        const pulse = 0.6 + 0.4 * Math.sin(t * 2.0 + s.ph);
        ctx.beginPath();
        ctx.arc(px, py, s.r * (1 + inBeam * 0.45), 0, Math.PI * 2);
        ctx.fillStyle = isDark ? (inBeam > 0.35 ? '#eefeff' : '#c8f2ec') : (inBeam > 0.35 ? '#ffffff' : '#065f8c');
        ctx.globalAlpha = Math.min(0.95, (s.alpha * pulse + inBeam * 0.38) * (isDark ? 1 : 0.82));
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (!reducedMotion) rafId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      window.clearInterval(ambientTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll, { passive: true });
      window.removeEventListener('pointermove', onPointerMove, { passive: true });
      window.removeEventListener('pointerdown', onPointerDown, { passive: true });
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="edna-water-wave" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.011 0.028"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="noise"
              scale="14"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      <img
        ref={photoRef}
        src={ednaNaturalBg}
        alt=""
        className="absolute max-w-none object-cover object-[62%_35%] will-change-transform"
        style={{
          left: '-6%',
          top: '-6%',
          width: '112%',
          height: '112%',
          filter: 'url(#edna-water-wave)',
          opacity: 1,
        }}
      />
      <div
        className="absolute inset-0 transition-colors duration-500"
        style={{
          background: isDark
            ? 'linear-gradient(90deg, rgba(3, 14, 28, 0.56) 0%, rgba(3, 14, 28, 0.15) 55%, rgba(3, 14, 28, 0.08) 100%)'
            : 'linear-gradient(90deg, rgba(6, 108, 148, 0.12) 0%, rgba(12, 148, 178, 0.04) 55%, rgba(0, 0, 0, 0) 100%)',
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
    </div>
  );
}
