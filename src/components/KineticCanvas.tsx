import React, { useEffect, useRef } from 'react';
import { KineticReelConfig } from '../types/video';

interface KineticCanvasProps {
  config: KineticReelConfig;
  isPlaying: boolean;
  progressRatio: number;
  compact?: boolean;
}

const THEME_PALETTES: Record<
  KineticReelConfig['theme'],
  { bg1: string; bg2: string; accent: string; stroke: string }
> = {
  'crimson-noir': {
    bg1: '#09090B',
    bg2: '#1F0A12',
    accent: '#FF2D55',
    stroke: 'rgba(255, 45, 85, 0.35)',
  },
  'cobalt-grid': {
    bg1: '#070B14',
    bg2: '#0F1C36',
    accent: '#3B82F6',
    stroke: 'rgba(59, 130, 246, 0.35)',
  },
  'emerald-pulse': {
    bg1: '#07110D',
    bg2: '#0C241B',
    accent: '#10B981',
    stroke: 'rgba(16, 185, 129, 0.35)',
  },
  'amber-mono': {
    bg1: '#0C0A07',
    bg2: '#231A0B',
    accent: '#F59E0B',
    stroke: 'rgba(245, 158, 11, 0.35)',
  },
};

export const KineticCanvas: React.FC<KineticCanvasProps> = ({
  config,
  isPlaying,
  progressRatio,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const palette = THEME_PALETTES[config.theme];
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (isPlaying && !reducedMotion) {
        phaseRef.current += 0.025 * (config.bpm / 120);
      }
      const t = phaseRef.current + progressRatio * 6.28;

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, palette.bg1);
      grad.addColorStop(1, palette.bg2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      const step = compact ? 28 : 42;
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Harmonic concentric rings
      const cx = w / 2;
      const cy = h * 0.44;
      const ringCount = compact ? 5 : 8;

      for (let i = 1; i <= ringCount; i++) {
        const baseR = (w * 0.1) * i * 0.52;
        const pulse = Math.sin(t * (1 + i * 0.18)) * (compact ? 4 : 9);
        const radius = Math.max(8, baseR + pulse);

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 === 0 ? palette.stroke : 'rgba(255,255,255,0.14)';
        ctx.lineWidth = i === 3 ? 2.5 : 1.25;
        ctx.stroke();

        // Orbiting marker dot
        const angle = t * (i % 2 === 0 ? 0.8 : -0.6) + i * 1.1;
        const ox = cx + Math.cos(angle) * radius;
        const oy = cy + Math.sin(angle) * radius;
        ctx.beginPath();
        ctx.arc(ox, oy, compact ? 2.5 : 4, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 === 0 ? palette.accent : '#FFFFFF';
        ctx.fill();
      }

      // Audio-style vertical equalizer bars near lower center
      const barCount = compact ? 16 : 28;
      const barWidth = compact ? 4 : 6;
      const gap = compact ? 4 : 7;
      const totalBarW = barCount * (barWidth + gap) - gap;
      const startX = cx - totalBarW / 2;
      const baseY = h * 0.72;

      for (let b = 0; b < barCount; b++) {
        const amp =
          0.28 +
          0.72 *
            Math.abs(Math.sin(t * 2.1 + b * 0.45) * Math.cos(t * 0.9 - b * 0.22));
        const barH = amp * (compact ? 26 : 56);
        ctx.fillStyle = b % 4 === 0 ? palette.accent : 'rgba(255,255,255,0.55)';
        ctx.fillRect(startX + b * (barWidth + gap), baseY - barH / 2, barWidth, barH);
      }

      if (isPlaying && !reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [config, isPlaying, progressRatio, compact]);

  const palette = THEME_PALETTES[config.theme];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#09090B] select-none">
      <canvas
        ref={canvasRef}
        width={compact ? 270 : 540}
        height={compact ? 480 : 960}
        className="h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span
          className={`font-mono-tabular tracking-widest text-white/60 ${
            compact ? 'text-[9px] mb-1.5' : 'text-xs mb-3'
          }`}
        >
          {config.bpm} BPM
        </span>
        <h3
          className={`font-display font-bold tracking-tight text-white text-balance drop-shadow-lg ${
            compact ? 'text-base leading-tight' : 'text-3xl sm:text-4xl leading-[1.08]'
          }`}
        >
          {config.headline}
        </h3>
        {!compact && (
          <p className="mt-3 max-w-xs text-xs sm:text-sm font-medium text-white/75">
            {config.subline}
          </p>
        )}
        <div
          className={`mt-3 h-0.5 rounded-full ${compact ? 'w-8' : 'w-14'}`}
          style={{ backgroundColor: palette.accent }}
        />
      </div>
    </div>
  );
};
