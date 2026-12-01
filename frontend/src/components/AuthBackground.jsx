import React, { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';

/**
 * Architectural Silk-Wave & Glass Refraction backdrop for Login & Registration pages.
 * Renders slow-flowing translucent gradient ribbons with subtle specular ridge highlights,
 * fine surface grain, and soft glass panes tailored for both crisp Light mode and
 * Midnight Blue + Cyan Dark mode.
 */
export const AuthBackground = () => {
  const canvasRef = useRef(null);
  const { isDark } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrameId = null;
    let width = 0;
    let height = 0;

    // Smoothed normalized pointer offset [-0.5, 0.5] for subtle depth parallax
    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };

    const handlePointerMove = (e) => {
      if (!width || !height) return;
      pointer.targetX = e.clientX / width - 0.5;
      pointer.targetY = e.clientY / height - 0.5;
    };

    const handlePointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    };

    const ribbons = isDark
      ? [
          {
            baseY: 0.34,
            amp1: 42,
            amp2: 22,
            freq1: 0.0022,
            freq2: 0.0048,
            speed: 0.00055,
            phase: 0.2,
            parallax: 18,
            fillStops: ['rgba(11, 34, 80, 0.52)', 'rgba(8, 25, 64, 0.16)', 'rgba(4, 11, 29, 0)'],
            ridge: 'rgba(56, 189, 248, 0.22)',
            ridgeWidth: 1.2,
          },
          {
            baseY: 0.52,
            amp1: 52,
            amp2: 24,
            freq1: 0.0018,
            freq2: 0.0041,
            speed: -0.00045,
            phase: 1.9,
            parallax: 28,
            fillStops: ['rgba(6, 182, 212, 0.20)', 'rgba(14, 74, 128, 0.12)', 'rgba(4, 11, 29, 0)'],
            ridge: 'rgba(34, 211, 238, 0.36)',
            ridgeWidth: 1.4,
          },
          {
            baseY: 0.67,
            amp1: 38,
            amp2: 18,
            freq1: 0.0026,
            freq2: 0.0053,
            speed: 0.00068,
            phase: 3.7,
            parallax: 38,
            fillStops: ['rgba(14, 165, 233, 0.16)', 'rgba(11, 34, 80, 0.10)', 'rgba(4, 11, 29, 0)'],
            ridge: 'rgba(103, 232, 249, 0.28)',
            ridgeWidth: 1.1,
          },
          {
            baseY: 0.81,
            amp1: 30,
            amp2: 14,
            freq1: 0.0021,
            freq2: 0.0044,
            speed: -0.00038,
            phase: 5.1,
            parallax: 48,
            fillStops: ['rgba(34, 211, 238, 0.12)', 'rgba(7, 19, 47, 0.08)', 'rgba(4, 11, 29, 0)'],
            ridge: 'rgba(165, 243, 252, 0.20)',
            ridgeWidth: 1,
          },
        ]
      : [
          {
            baseY: 0.30,
            amp1: 38,
            amp2: 18,
            freq1: 0.0020,
            freq2: 0.0045,
            speed: 0.00045,
            phase: 0.3,
            parallax: 14,
            fillStops: ['rgba(186, 230, 253, 0.42)', 'rgba(224, 242, 254, 0.18)', 'rgba(248, 251, 255, 0)'],
            ridge: 'rgba(255, 255, 255, 0.9)',
            ridgeWidth: 1.5,
          },
          {
            baseY: 0.49,
            amp1: 48,
            amp2: 20,
            freq1: 0.0017,
            freq2: 0.0039,
            speed: -0.00038,
            phase: 2.1,
            parallax: 22,
            fillStops: ['rgba(103, 232, 249, 0.24)', 'rgba(186, 230, 253, 0.14)', 'rgba(248, 251, 255, 0)'],
            ridge: 'rgba(6, 182, 212, 0.28)',
            ridgeWidth: 1.2,
          },
          {
            baseY: 0.65,
            amp1: 34,
            amp2: 16,
            freq1: 0.0024,
            freq2: 0.0051,
            speed: 0.00056,
            phase: 4.0,
            parallax: 30,
            fillStops: ['rgba(147, 197, 253, 0.26)', 'rgba(219, 234, 254, 0.12)', 'rgba(248, 251, 255, 0)'],
            ridge: 'rgba(2, 132, 199, 0.20)',
            ridgeWidth: 1.1,
          },
          {
            baseY: 0.80,
            amp1: 28,
            amp2: 12,
            freq1: 0.0019,
            freq2: 0.0042,
            speed: -0.00032,
            phase: 5.4,
            parallax: 38,
            fillStops: ['rgba(165, 243, 252, 0.28)', 'rgba(224, 247, 250, 0.10)', 'rgba(248, 251, 255, 0)'],
            ridge: 'rgba(255, 255, 255, 0.85)',
            ridgeWidth: 1.2,
          },
        ];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (timeMs) => {
      ctx.clearRect(0, 0, width, height);

      // Gentle easing for parallax
      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      const step = Math.max(14, Math.floor(width / 75));

      for (let r = 0; r < ribbons.length; r++) {
        const ribbon = ribbons[r];
        const t = timeMs * ribbon.speed + ribbon.phase;
        const offsetX = pointer.x * ribbon.parallax;
        const offsetY = pointer.y * ribbon.parallax;
        const anchorY = height * ribbon.baseY + offsetY;

        const points = [];
        for (let x = -step; x <= width + step; x += step) {
          const sx = x + offsetX;
          const wave =
            Math.sin(sx * ribbon.freq1 + t) * ribbon.amp1 +
            Math.cos(sx * ribbon.freq2 - t * 1.35) * ribbon.amp2;
          // Gentle diagonal tilt from left-to-right for editorial sweep
          const tilt = ((x / Math.max(1, width)) - 0.5) * (r % 2 === 0 ? -46 : 38);
          points.push({ x, y: anchorY + wave + tilt });
        }

        // Fill silky gradient area beneath wave ridge
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length - 1; i++) {
          const xc = (points[i].x + points[i + 1].x) * 0.5;
          const yc = (points[i].y + points[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        const last = points[points.length - 1];
        ctx.lineTo(last.x, last.y);
        ctx.lineTo(width + step, height + 20);
        ctx.lineTo(-step, height + 20);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, anchorY - ribbon.amp1 - 40, 0, height);
        grad.addColorStop(0, ribbon.fillStops[0]);
        grad.addColorStop(0.45, ribbon.fillStops[1]);
        grad.addColorStop(1, ribbon.fillStops[2]);
        ctx.fillStyle = grad;
        ctx.fill();

        // Specular light highlight along the crest of the ribbon
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length - 1; i++) {
          const xc = (points[i].x + points[i + 1].x) * 0.5;
          const yc = (points[i].y + points[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        ctx.lineTo(last.x, last.y);
        ctx.strokeStyle = ribbon.ridge;
        ctx.lineWidth = ribbon.ridgeWidth;
        ctx.stroke();
      }
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);

    if (prefersReducedMotion) {
      drawFrame(0);
    } else {
      const start = performance.now();
      const render = (now) => {
        drawFrame(now - start);
        animationFrameId = window.requestAnimationFrame(render);
      };
      animationFrameId = window.requestAnimationFrame(render);
    }

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
    };
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {/* Light mode: clean porcelain-ice base; Dark mode: deep Midnight Blue vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,#ffffff_0%,#edf6ff_52%,#e2f4fb_100%)] dark:bg-[radial-gradient(120%_90%_at_50%_0%,#0a1c47_0%,#050f29_52%,#020614_100%)] transition-colors duration-300" />

      {/* Breathing Soft Spotlight Glow Behind Auth Card */}
      <div className="auth-spotlight absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[38rem] h-[28rem] rounded-full bg-cyan-300/20 dark:bg-cyan-500/14 blur-[110px]" />

      {/* Floating Architectural Glass Panes (Subtle Depth Framing) */}
      <div className="auth-pane-left hidden sm:block absolute -top-20 -left-24 w-[28rem] h-[42rem] rounded-[3rem] border border-white/80 dark:border-cyan-400/15 bg-gradient-to-br from-white/55 via-sky-100/25 to-transparent dark:from-[#0e2a66]/25 dark:via-cyan-500/5 dark:to-transparent backdrop-blur-[2px] shadow-[0_24px_60px_rgba(11,34,80,0.05)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.35)]" />

      <div className="auth-pane-right hidden sm:block absolute -bottom-24 -right-24 w-[30rem] h-[40rem] rounded-[3rem] border border-cyan-200/60 dark:border-sky-400/15 bg-gradient-to-tl from-cyan-100/40 via-white/35 to-transparent dark:from-cyan-500/10 dark:via-[#0b2250]/20 dark:to-transparent backdrop-blur-[2px] shadow-[0_24px_60px_rgba(6,182,212,0.07)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.35)]" />

      {/* Flowing Silk Gradient Ribbons Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle Tactile Film Grain to Remove Flat Digital Banding */}
      <div className="auth-grain-overlay absolute inset-0 opacity-[0.025] dark:opacity-[0.04]" />
    </div>
  );
};

