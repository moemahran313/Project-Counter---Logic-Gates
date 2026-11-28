import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ThemeMode } from '../utils/theme';

interface RotaryPotentiometerProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange: (next: number) => void;
  sublabel?: string;
  theme?: ThemeMode;
  compact?: boolean;
}

const START_ANGLE = -135;
const END_ANGLE = 135;
const SWEEP = END_ANGLE - START_ANGLE;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const RotaryPotentiometer: React.FC<RotaryPotentiometerProps> = ({
  value,
  min = 0.5,
  max = 10.0,
  step = 0.1,
  disabled = false,
  onChange,
  sublabel,
  theme = 'dark',
  compact = false,
}) => {
  const isLight = theme === 'light';
  const knobRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ startY: number; startX: number; startVal: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const clampAndRound = useCallback(
    (v: number) => {
      const clamped = Math.max(min, Math.min(max, v));
      const snapped = Math.round(clamped / step) * step;
      return Math.round(snapped * 100) / 100;
    },
    [min, max, step]
  );

  // Non-passive wheel listener so scrolling on the dial adjusts frequency without scrolling page
  useEffect(() => {
    const el = knobRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (disabled) return;
      const dir = e.deltaY < 0 ? 1 : -1;
      const mult = e.shiftKey ? 5 : 1;
      onChange(clampAndRound(value + dir * step * mult));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [value, step, disabled, onChange, clampAndRound]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = { startY: e.clientY, startX: e.clientX, startVal: value };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds || disabled) return;
    const dy = ds.startY - e.clientY;
    const dx = (e.clientX - ds.startX) * 0.45;
    const deltaPx = dy + dx;
    const sensitivity = e.shiftKey ? 320 : 140; // px for full sweep
    const next = clampAndRound(ds.startVal + (deltaPx / sensitivity) * (max - min));
    if (next !== value) {
      onChange(next);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
      dragStateRef.current = null;
      setDragging(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const mult = e.shiftKey ? 5 : 1;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(clampAndRound(value + step * mult));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(clampAndRound(value - step * mult));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(min);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(max);
    }
  };

  const norm = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const angle = START_ANGLE + norm * SWEEP;

  const cx = 42;
  const cy = 40;
  const trackR = 31.5;
  const knobR = 22.5;

  // 21 radial calibrated scale ticks across 270 deg
  const scaleTicks = Array.from({ length: 21 }, (_, idx) => {
    const t = idx / 20;
    const a = START_ANGLE + t * SWEEP;
    const isMajor = idx % 5 === 0;
    const p1 = polarToCartesian(cx, cy, trackR + 2.2, a);
    const p2 = polarToCartesian(cx, cy, trackR + (isMajor ? 6.2 : 4.2), a);
    const lit = t <= norm + 0.005;
    return { idx, p1, p2, isMajor, lit };
  });

  // 36 machined perimeter knurling ridges on the aluminum dial skirt
  const knurlTicks = Array.from({ length: 36 }, (_, idx) => {
    const a = idx * 10;
    const p1 = polarToCartesian(cx, cy, knobR - 1.7, a);
    const p2 = polarToCartesian(cx, cy, knobR, a);
    return { idx, p1, p2 };
  });

  return (
    <div className="flex flex-col items-center select-none" dir="ltr">
      <div
        ref={knobRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="NE555 Oscillator Frequency RV1"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value.toFixed(2)} Hz`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => {
          if (!disabled) onChange(1.5);
        }}
        onKeyDown={handleKeyDown}
        title="Drag vertically or scroll to adjust NE555 frequency (0.5–10.0 Hz). Double-click to reset to 1.50 Hz."
        className={`relative touch-none ${
          compact ? 'w-[66px] h-[58px]' : 'w-[84px] h-[74px]'
        } flex items-center justify-center rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-amber-400/80 ${
          disabled ? 'opacity-45 cursor-not-allowed' : dragging ? 'cursor-grabbing' : 'cursor-ns-resize'
        }`}
      >
        <svg viewBox="0 0 84 74" className="w-full h-full block overflow-visible">
          <defs>
            {/* Machined recessed bezel well */}
            <radialGradient id="dialWellGrad" cx="50%" cy="55%" r="55%">
              <stop offset="0%" stopColor={isLight ? '#CBD5E1' : '#05070B'} />
              <stop offset="82%" stopColor={isLight ? '#DCE2EC' : '#0C1017'} />
              <stop offset="100%" stopColor={isLight ? '#94A3B8' : '#1B2230'} />
            </radialGradient>

            {/* Anodized brushed aluminum/graphite conical knob cap */}
            <linearGradient id="dialCapGrad" x1="18%" y1="12%" x2="84%" y2="88%">
              <stop offset="0%" stopColor={isLight ? '#FFFFFF' : '#464E5D'} />
              <stop offset="38%" stopColor={isLight ? '#E6EBF2' : '#2A303B'} />
              <stop offset="76%" stopColor={isLight ? '#CBD5E1' : '#1C2029'} />
              <stop offset="100%" stopColor={isLight ? '#94A3B8' : '#12161E'} />
            </linearGradient>

            {/* Subtle top lathe chamfer sheen */}
            <radialGradient id="dialTopSheen" cx="34%" cy="28%" r="65%">
              <stop offset="0%" stopColor={isLight ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.22)'} />
              <stop offset="48%" stopColor={isLight ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.03)'} />
              <stop offset="100%" stopColor={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(0,0,0,0.25)'} />
            </radialGradient>
          </defs>

          {/* Calibrated radial tick ring */}
          {scaleTicks.map((t) => (
            <line
              key={t.idx}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke={
                t.lit
                  ? isLight
                    ? '#D97706'
                    : '#F59E0B'
                  : t.isMajor
                    ? isLight
                      ? '#475569'
                      : '#64748B'
                    : isLight
                      ? '#94A3B8'
                      : '#334155'
              }
              strokeWidth={t.isMajor ? 1.15 : 0.75}
              strokeLinecap="butt"
            />
          ))}

          {/* Base calibrated sweep track */}
          <path
            d={describeArc(cx, cy, trackR, START_ANGLE, END_ANGLE)}
            fill="none"
            stroke={isLight ? 'rgba(71, 85, 105, 0.25)' : 'rgba(148, 163, 184, 0.16)'}
            strokeWidth={1.6}
            strokeLinecap="butt"
          />

          {/* Active calibrated sweep track */}
          {norm > 0.005 && (
            <path
              d={describeArc(cx, cy, trackR, START_ANGLE, angle)}
              fill="none"
              stroke={isLight ? '#C2410C' : '#EA580C'}
              strokeWidth={1.8}
              strokeLinecap="butt"
            />
          )}

          {/* Scale min / max micro-numerals */}
          <text
            x={13}
            y={71}
            textAnchor="middle"
            fill={isLight ? '#475569' : '#64748B'}
            fontSize={6.8}
            fontFamily="IBM Plex Mono, monospace"
          >
            0.5
          </text>
          <text
            x={71}
            y={71}
            textAnchor="middle"
            fill={isLight ? '#475569' : '#64748B'}
            fontSize={6.8}
            fontFamily="IBM Plex Mono, monospace"
          >
            10
          </text>

          {/* Recessed machined housing well */}
          <circle
            cx={cx}
            cy={cy}
            r={knobR + 2.6}
            fill="url(#dialWellGrad)"
            stroke={isLight ? 'rgba(15,23,42,0.18)' : 'rgba(255,255,255,0.08)'}
            strokeWidth={0.7}
          />

          {/* Subtle downward contact shadow */}
          <circle
            cx={cx}
            cy={cy + 2.2}
            r={knobR + 0.4}
            fill={isLight ? 'rgba(15,23,42,0.22)' : 'rgba(0,0,0,0.65)'}
          />

          {/* Rotatable Knurled Potentiometer Body */}
          <g transform={`rotate(${angle} ${cx} ${cy})`}>
            {/* Outer knurled aluminum skirt */}
            <circle
              cx={cx}
              cy={cy}
              r={knobR}
              fill={isLight ? '#E2E8F0' : '#181C24'}
              stroke={isLight ? '#64748B' : '#475569'}
              strokeWidth={0.6}
            />
            {knurlTicks.map((k) => (
              <line
                key={k.idx}
                x1={k.p1.x}
                y1={k.p1.y}
                x2={k.p2.x}
                y2={k.p2.y}
                stroke={
                  isLight
                    ? k.idx % 2 === 0
                      ? 'rgba(255,255,255,0.8)'
                      : 'rgba(15,23,42,0.22)'
                    : k.idx % 2 === 0
                      ? 'rgba(255,255,255,0.22)'
                      : 'rgba(0,0,0,0.55)'
                }
                strokeWidth={0.8}
              />
            ))}

            {/* Inner brushed metallic top cap */}
            <circle
              cx={cx}
              cy={cy}
              r={knobR - 2.6}
              fill="url(#dialCapGrad)"
              stroke={isLight ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.14)'}
              strokeWidth={0.65}
            />
            <circle cx={cx} cy={cy} r={knobR - 2.6} fill="url(#dialTopSheen)" />

            {/* Subtle concentric machined lathe groove */}
            <circle
              cx={cx}
              cy={cy}
              r={knobR - 6.5}
              fill="none"
              stroke={isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.05)'}
              strokeWidth={0.5}
            />

            {/* Crisp Braun orange/gold milled position notch */}
            <rect
              x={cx - 1.25}
              y={cy - knobR + 2.8}
              width={2.5}
              height={8.6}
              rx={0.5}
              fill={isLight ? '#D97706' : '#F59E0B'}
            />
            <line
              x1={cx}
              y1={cy - knobR + 3.2}
              x2={cx}
              y2={cy - knobR + 10.6}
              stroke={isLight ? '#FEF3C7' : '#FED7AA'}
              strokeWidth={0.55}
              opacity={0.75}
            />
          </g>
        </svg>
      </div>

      {/* Crisp tabular-nums digital frequency readout directly beneath */}
      <div className={`${compact ? 'mt-0' : 'mt-0.5'} flex flex-col items-center leading-tight`}>
        <span className={`font-mono ${compact ? 'text-[11.5px]' : 'text-[13px]'} font-semibold tabular-nums text-amber-700 dark:text-amber-400 tracking-tight`}>
          {value.toFixed(2)} <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400">Hz</span>
        </span>
        {sublabel && (
          <span className={`font-mono ${compact ? 'text-[9px]' : 'text-[10px]'} tabular-nums text-slate-500 dark:text-slate-500 mt-0.5 whitespace-nowrap`}>
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};
