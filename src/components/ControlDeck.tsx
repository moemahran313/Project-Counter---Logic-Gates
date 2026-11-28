import React, { useRef, useState } from 'react';
import { CircuitState, DerivedSignals, ScopeSample } from '../engine/circuitEngine';
import type { UiLocale } from '../utils/i18n';
import type { ThemeMode } from '../utils/theme';
import { RotaryPotentiometer } from './RotaryPotentiometer';

const MOBILE_FREQ_PRESETS = [0.5, 1, 2, 5, 10] as const;

interface ControlDeckProps {
  state: CircuitState;
  signals: DerivedSignals;
  scopeHistory?: ScopeSample[];
  scopeOpen?: boolean;
  onToggleScope?: () => void;
  showTraces: boolean;
  showLabels: boolean;
  compact?: boolean;
  layoutMode?: 'bottom' | 'right';
  locale?: UiLocale;
  theme?: ThemeMode;
  onToggleTraces: () => void;
  onToggleLabels: () => void;
  onTogglePower: () => void;
  onToggleMode: () => void;
  onToggleDir: () => void;
  onChangeFreq: (hz: number) => void;
  onManualStepPress?: () => void;
  onManualStepRelease?: () => void;
  onManualStepClick: () => void;
  onResetPress?: () => void;
  onResetRelease?: () => void;
  onResetClick: () => void;
  onJumpToValue: (val: number) => void;
  onChangeDisplayColor: (color: 'red' | 'green') => void;
}

function buildWavePath(values: number[], yHigh: number, yLow: number, width: number): string {
  if (values.length === 0) return '';
  const stepX = width / Math.max(1, values.length - 1);
  let d = `M 0 ${values[0] > 0.5 ? yHigh : yLow}`;
  for (let i = 1; i < values.length; i++) {
    const x = i * stepX;
    const prevY = values[i - 1] > 0.5 ? yHigh : yLow;
    const currY = values[i] > 0.5 ? yHigh : yLow;
    if (values[i] > 0.05 && values[i] < 0.95) {
      const yInterp = yLow - values[i] * (yLow - yHigh);
      d += ` L ${x.toFixed(1)} ${yInterp.toFixed(1)}`;
    } else {
      d += ` L ${x.toFixed(1)} ${prevY.toFixed(1)} L ${x.toFixed(1)} ${currY.toFixed(1)}`;
    }
  }
  return d;
}

/** Recessed CNC slotted fastener screw mark for rack ears */
const RackScrew: React.FC<{ angle?: number; isLight?: boolean }> = ({ angle = 32, isLight = false }) => (
  <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 shrink-0 opacity-75" aria-hidden="true">
    <circle
      cx={6}
      cy={6}
      r={5.2}
      fill={isLight ? '#CBD5E1' : '#090C11'}
      stroke={isLight ? 'rgba(15,23,42,0.22)' : 'rgba(255,255,255,0.12)'}
      strokeWidth={0.7}
    />
    <circle
      cx={6}
      cy={6}
      r={3.6}
      fill={isLight ? '#E2E8F0' : '#1E2430'}
      stroke={isLight ? '#94A3B8' : '#0C1017'}
      strokeWidth={0.5}
    />
    <g transform={`rotate(${angle} 6 6)`}>
      <line
        x1={3.2}
        y1={6}
        x2={8.8}
        y2={6}
        stroke={isLight ? '#475569' : '#070A0F'}
        strokeWidth={1.15}
        strokeLinecap="round"
      />
      <line
        x1={3.4}
        y1={5.3}
        x2={8.6}
        y2={5.3}
        stroke={isLight ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.18)'}
        strokeWidth={0.45}
      />
    </g>
  </svg>
);

/** Pinpoint recessed hardware status lamp (zero neon bloom) */
const PinpointLamp: React.FC<{ active: boolean; color: 'emerald' | 'cyan' | 'amber' | 'red' }> = ({
  active,
  color,
}) => {
  const activeColor =
    color === 'emerald'
      ? 'bg-emerald-500 dark:bg-emerald-400 border-emerald-700/40 dark:border-emerald-200/50'
      : color === 'cyan'
        ? 'bg-cyan-600 dark:bg-cyan-400 border-cyan-800/40 dark:border-cyan-200/50'
        : color === 'amber'
          ? 'bg-amber-600 dark:bg-amber-400 border-amber-800/40 dark:border-amber-200/50'
          : 'bg-red-600 dark:bg-red-400 border-red-800/40 dark:border-red-200/50';

  return (
    <span
      aria-hidden="true"
      className={`inline-block w-[5px] h-[5px] rounded-full border transition-colors duration-150 ${
        active ? activeColor : 'bg-slate-300 border-slate-400/60 dark:bg-[#1A202B] dark:border-white/[0.06]'
      }`}
    />
  );
};

/** Precision 2-position Braun/Keysight mechanical slide-rocker toggle */
const MechanicalRocker: React.FC<{
  caption: string;
  subCaption?: string;
  designator: string;
  leftLabel: string;
  rightLabel: string;
  isRight: boolean;
  lampActive: boolean;
  lampColor: 'emerald' | 'cyan' | 'amber';
  strip?: boolean;
  onToggle: () => void;
}> = ({ caption, subCaption, designator, leftLabel, rightLabel, isRight, lampActive, lampColor, strip = false, onToggle }) => {
  return (
    <div className={`flex flex-col justify-between ${strip ? 'gap-1' : 'gap-2'} min-w-[92px]`}>
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <PinpointLamp active={lampActive} color={lampColor} />
          <span className="font-mono text-[9.5px] uppercase tracking-[0.11em] text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
            {caption}
          </span>
        </div>
        <span className="tech-ltr text-[9px] text-slate-500">{designator}</span>
      </div>

      {/* Machined 2-position recessed rocker well */}
      <button
        type="button"
        role="switch"
        aria-checked={isRight}
        aria-label={`${caption} (${designator})`}
        onClick={onToggle}
        dir="ltr"
        className={`group relative ${
          strip ? 'h-11 sm:h-[26px]' : 'h-11 sm:h-[30px]'
        } w-full rounded-[2px] bg-[#D4DAE3] dark:bg-[#080B10] border border-slate-300 dark:border-white/[0.09] shadow-[inset_0_2px_4px_rgba(15,23,42,0.18)] dark:shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)] p-[3px] grid grid-cols-2 items-center cursor-pointer focus-visible:outline-1 focus-visible:outline-amber-500`}
      >
        {/* Sliding machined metal actuator block */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-[3px] bottom-[3px] w-[calc(50%-3px)] rounded-[1px] border border-slate-300 dark:border-white/[0.14] bg-gradient-to-b from-white via-[#F1F5F9] to-[#DCE3ED] dark:from-[#343C4A] dark:via-[#262C37] dark:to-[#1A1F28] shadow-[0_1px_2px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.16)] transition-transform duration-150 ease-out ${
            isRight ? 'translate-x-[calc(100%+0px)]' : 'translate-x-0'
          }`}
          style={{ left: '3px' }}
        >
          {/* Subtle machined center grip grooves */}
          <span className="absolute inset-y-1.5 left-1/2 -translate-x-1/2 flex gap-[2px] opacity-35">
            <span className="w-[1px] bg-slate-500 dark:bg-black/80" />
            <span className="w-[1px] bg-white/80 dark:bg-white/30" />
            <span className="w-[1px] bg-slate-500 dark:bg-black/80" />
          </span>
        </span>

        {/* Left state legend */}
        <span
          className={`relative z-10 font-mono text-[9.5px] font-semibold tracking-wider text-center transition-colors ${
            !isRight
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-500 group-hover:text-slate-800 dark:group-hover:text-slate-400'
          }`}
        >
          {leftLabel}
        </span>

        {/* Right state legend */}
        <span
          className={`relative z-10 font-mono text-[9.5px] font-semibold tracking-wider text-center transition-colors ${
            isRight
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-600 dark:text-slate-500 group-hover:text-slate-800 dark:group-hover:text-slate-400'
          }`}
        >
          {rightLabel}
        </span>
      </button>

      {subCaption && (
        <span className="text-[10px] text-slate-600 dark:text-slate-500 leading-none truncate">{subCaption}</span>
      )}
    </div>
  );
};

/** Recessed square Braun/Teenage Engineering studio mechanical keycap */
const StudioKeycap: React.FC<{
  caption: string;
  legendTop: string;
  legendSub: string;
  shortcut: string;
  accent?: 'amber' | 'neutral';
  pressed?: boolean;
  disabled?: boolean;
  strip?: boolean;
  onPress?: () => void;
  onRelease?: () => void;
  onClick: () => void;
}> = ({
  caption,
  legendTop,
  legendSub,
  shortcut,
  accent = 'neutral',
  pressed = false,
  disabled = false,
  strip = false,
  onPress,
  onRelease,
  onClick,
}) => {
  const pointerActiveRef = useRef(false);
  const usePointerPair = Boolean(onPress && onRelease);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || !usePointerPair) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    pointerActiveRef.current = true;
    onPress?.();
  };

  const handlePointerFinish = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!pointerActiveRef.current) return;
    pointerActiveRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
    onRelease?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">{caption}</span>
      {/* Milled switch recess bezel */}
      <div
        dir="ltr"
        className={`${
          strip ? 'w-[92px] h-[58px] sm:w-[72px] sm:h-[54px]' : 'w-[96px] h-[62px] sm:w-[80px] sm:h-[60px]'
        } rounded-[3px] bg-[#CBD5E1] dark:bg-[#06080D] p-[3px] border border-slate-300 dark:border-white/[0.08] shadow-[inset_0_2px_5px_rgba(15,23,42,0.2)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]`}
      >
        <button
          type="button"
          disabled={disabled}
          onPointerDown={usePointerPair ? handlePointerDown : undefined}
          onPointerUp={usePointerPair ? handlePointerFinish : undefined}
          onPointerCancel={usePointerPair ? handlePointerFinish : undefined}
          onLostPointerCapture={usePointerPair ? handlePointerFinish : undefined}
          onKeyDown={usePointerPair ? handleKeyDown : undefined}
          onClick={usePointerPair ? undefined : onClick}
          className={`relative w-full h-full rounded-[2px] flex flex-col items-start justify-between ${
            strip ? 'p-1.5' : 'p-2'
          } text-left select-none touch-none transition-all duration-75 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-1 focus-visible:outline-amber-500 ${
            accent === 'amber'
              ? 'bg-gradient-to-b from-white via-[#F4F6F9] to-[#E2E8F0] dark:from-[#2A2F3A] dark:via-[#212630] dark:to-[#171B23] border border-slate-300 dark:border-white/[0.14]'
              : 'bg-gradient-to-b from-[#F8FAFC] via-[#EEF2F7] to-[#DCE3ED] dark:from-[#252A34] dark:via-[#1D212B] dark:to-[#151820] border border-slate-300 dark:border-white/[0.11]'
          } ${
            pressed
              ? 'translate-y-[2px] shadow-[0_0px_0_#94A3B8,inset_0_1px_2px_rgba(15,23,42,0.2)] dark:shadow-[0_0px_0_#0A0D12,inset_0_1px_2px_rgba(0,0,0,0.65)]'
              : 'shadow-[0_2px_0_#94A3B8,inset_0_1px_0_#FFFFFF] dark:shadow-[0_2px_0_#0A0D12,inset_0_1px_0_rgba(255,255,255,0.14)] active:translate-y-[2px] active:shadow-[0_0px_0_#94A3B8,inset_0_1px_2px_rgba(15,23,42,0.2)] dark:active:shadow-[0_0px_0_#0A0D12,inset_0_1px_2px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Subtle Braun tactile accent indicator strip on top edge */}
          <span
            aria-hidden="true"
            className={`w-4 h-[2px] rounded-[0.5px] ${
              accent === 'amber' ? 'bg-amber-600 dark:bg-amber-500' : 'bg-slate-400 dark:bg-slate-400/70'
            }`}
          />

          <div className="flex flex-col leading-tight">
            <span className="font-mono text-[10.5px] font-semibold tracking-wider text-slate-900 dark:text-slate-100">
              {legendTop}
            </span>
            <span className="font-mono text-[9px] tabular-nums text-slate-600 dark:text-slate-400">{legendSub}</span>
          </div>

          {/* Engraved keyboard shortcut legend in bottom-right corner */}
          <span className="hidden sm:inline absolute bottom-1 right-1 font-mono text-[8px] tracking-wider text-slate-500 border border-slate-300 dark:border-white/[0.08] px-1 py-[0.5px] rounded-[1px] leading-tight">
            {shortcut}
          </span>
        </button>
      </div>
    </div>
  );
};

export const ControlDeck: React.FC<ControlDeckProps> = React.memo(({
  state,
  signals,
  scopeHistory: externalScopeHistory,
  scopeOpen: controlledScopeOpen,
  onToggleScope,
  showTraces,
  showLabels,
  compact = false,
  layoutMode = 'bottom',
  locale = 'en',
  theme = 'dark',
  onToggleTraces,
  onToggleLabels,
  onTogglePower,
  onToggleMode,
  onToggleDir,
  onChangeFreq,
  onManualStepPress,
  onManualStepRelease,
  onManualStepClick,
  onResetPress,
  onResetRelease,
  onResetClick,
  onJumpToValue,
  onChangeDisplayColor,
}) => {
  const [internalScopeOpen, setInternalScopeOpen] = useState(false);
  const scopeOpen = controlledScopeOpen ?? internalScopeOpen;
  const handleToggleScope = onToggleScope ?? (() => setInternalScopeOpen((v) => !v));
  const activeScopeHistory = externalScopeHistory ?? state.scopeHistory;

  const isAr = locale === 'ar';
  const isLight = theme === 'light';
  const isRightRail = layoutMode === 'right';
  const isStrip = layoutMode === 'bottom' && !compact;
  const countNum = state.hundreds * 100 + state.tens * 10 + state.units;
  const formattedCount = state.powerOn ? `${state.hundreds}${state.tens}${state.units}` : '---';

  const limitStateLabel = !state.powerOn
    ? 'RAIL OFF'
    : state.mrPulseActive
      ? 'MR_ALL → 000'
      : state.plPulseActive
        ? '/PL_ALL → 100'
        : countNum === 100 && state.dirUp
          ? 'TOP LIMIT 100'
          : countNum === 0 && !state.dirUp
            ? 'BOT LIMIT 000'
            : state.dirUp
              ? 'NOMINAL UP'
              : 'NOMINAL DN';

  const limitStateTone = !state.powerOn
    ? 'text-slate-500'
    : state.mrPulseActive || (countNum === 100 && state.dirUp)
      ? 'text-red-400'
      : state.plPulseActive || (countNum === 0 && !state.dirUp)
        ? 'text-amber-400'
        : 'text-emerald-400';

  const scopeW = 540;
  const btnRawPath = scopeOpen
    ? buildWavePath(
        activeScopeHistory.map((s) => s.btnRaw),
        11,
        27,
        scopeW
      )
    : '';
  const clkMainPath = scopeOpen
    ? buildWavePath(
        activeScopeHistory.map((s) => s.clkMain),
        41,
        57,
        scopeW
      )
    : '';
  const activeClkPath = scopeOpen
    ? buildWavePath(
        activeScopeHistory.map((s) => (state.dirUp ? s.cpuIn : s.cpdIn)),
        71,
        87,
        scopeW
      )
    : '';
  const wrapPulsePath = scopeOpen
    ? buildWavePath(
        activeScopeHistory.map((s) => (s.mrPulse > 0.5 || s.plPulse < 0.5 ? 1 : 0)),
        101,
        117,
        scopeW
      )
    : '';

  return (
    <section
      aria-label={isAr ? 'وحدة التحكم القياسية للمعمل' : 'Precision Hardware Instrument Rack'}
      dir={isAr ? 'rtl' : 'ltr'}
      className={`w-full rounded-[4px] border border-slate-300 dark:border-white/[0.09] bg-gradient-to-b from-[#F4F6F9] via-[#EAECEF] to-[#DFE4EC] dark:from-[#171C26] dark:via-[#131720] dark:to-[#0E1219] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_3px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] overflow-hidden transition-colors duration-200 ${
        isAr ? 'font-arabic' : ''
      }`}
    >
      {/* Main Machined Anodized Rack Faceplate */}
      <div className="flex items-stretch">
        {/* Left Rack Ear with CNC Fastener Screws (hidden in slim right-rail mode) */}
        {!isRightRail && (
          <div
            aria-hidden="true"
            className="hidden sm:flex flex-col items-center justify-between w-5 shrink-0 py-2.5 bg-[#E1E5EE] dark:bg-[#10141C] border-e border-slate-300 dark:border-white/[0.08]"
          >
            <RackScrew angle={28} isLight={isLight} />
            <div className="w-[2px] h-7 rounded-full bg-slate-400/50 dark:bg-[#070A0F] border border-white/60 dark:border-white/[0.05]" />
            <RackScrew angle={112} isLight={isLight} />
          </div>
        )}

        {/* Instrument Modules Grid / Strip / Right Rail */}
        <div
          className={`flex-1 min-w-0 grid ${
            isRightRail
              ? 'grid-cols-1 divide-y divide-slate-300/80 dark:divide-white/[0.08]'
              : compact
                ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 divide-slate-300/80 dark:divide-white/[0.08]'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(225px,1.18fr)_minmax(290px,1.52fr)_auto_auto_minmax(180px,1fr)] divide-y md:divide-y-0 divide-slate-300/80 dark:divide-white/[0.08]'
          }`}
        >
          {/* MODULE 1: Dedicated Recessed Smoked-Glass 7-Segment Telemetry Bay */}
          <div
            className={`${
              isRightRail ? 'p-3' : 'px-3 py-2 lg:border-e border-slate-300/80 dark:border-white/[0.08]'
            } flex flex-col justify-between gap-1.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400 font-medium">
                {isAr ? 'شاشة القياس' : 'TELEMETRY BAY'}
              </span>
              <span className="tech-ltr text-[9.5px] text-slate-500">DS1–DS3 · BCD</span>
            </div>

            {/* Flush-mounted smoked-glass telemetry window (dark recessed instrument bezel on both faceplates) */}
            <div
              dir="ltr"
              className={`relative rounded-[2px] bg-[#0B1019] dark:bg-[#06090F] border border-slate-400/80 dark:border-white/[0.08] shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)] ${
                isStrip ? 'px-2.5 py-1.5' : 'px-3 py-2.5'
              } overflow-hidden`}
            >
              {/* Subtle top smoked-glass reflection line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/[0.15] to-transparent"
              />

              <div className="flex items-center justify-between gap-2.5">
                {/* Recessed 3-digit 7-Segment Count Readout */}
                <div className="flex flex-col">
                  <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-slate-400">
                    COUNT
                  </span>
                  <div
                    className={`font-mono ${
                      isStrip ? 'text-[26px]' : 'text-[30px]'
                    } leading-none font-bold tabular-nums tracking-[0.04em] mt-0.5 ${
                      !state.powerOn
                        ? 'text-slate-600'
                        : state.displayColor === 'red'
                          ? 'text-[#F87171]'
                          : 'text-[#34D399]'
                    }`}
                  >
                    {formattedCount}
                  </div>
                </div>

                {/* Hairline vertical glass divider */}
                <div className={`${isStrip ? 'h-8' : 'h-10'} w-[1px] bg-white/[0.10] shrink-0`} aria-hidden="true" />

                {/* Key-Value Precision Instrument Telemetry */}
                <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-2 gap-y-1 font-mono tabular-nums">
                  <div className="col-span-2 flex items-baseline justify-between gap-1 border-b border-white/[0.08] pb-0.5">
                    <span className="text-[8px] uppercase tracking-[0.12em] text-slate-400">LIMIT</span>
                    <span className={`text-[10px] font-semibold truncate ${limitStateTone}`}>
                      {limitStateLabel}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8px] uppercase tracking-[0.12em] text-slate-400">FREQ</span>
                    <span className="text-[10.5px] font-medium text-amber-300">
                      {state.powerOn ? `${state.freqHz.toFixed(2)} Hz` : '0.00 Hz'}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[8px] uppercase tracking-[0.12em] text-slate-400">RAIL</span>
                    <span
                      className={`text-[10.5px] font-medium ${
                        state.powerOn ? 'text-emerald-300' : 'text-slate-500'
                      }`}
                    >
                      {state.powerOn ? '5.00V' : '0.00V'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quiet BCD Bus Register footer inside glass */}
              <div className={`${isStrip ? 'mt-1 pt-1' : 'mt-2 pt-1.5'} border-t border-white/[0.08] flex items-center justify-between text-[9px] font-mono tabular-nums text-slate-400`}>
                <span>
                  H:<span className="text-slate-200">{signals.hBits.map((b) => (b ? '1' : '0')).reverse().join('')}</span>
                </span>
                <span>
                  T:<span className="text-slate-200">{signals.tBits.map((b) => (b ? '1' : '0')).reverse().join('')}</span>
                </span>
                <span>
                  U:<span className="text-slate-200">{signals.uBits.map((b) => (b ? '1' : '0')).reverse().join('')}</span>
                </span>
              </div>
            </div>
          </div>

          {/* MODULE 2: Precision 2-Position Mechanical Rocker Switches (SW1, SW2, SW3) */}
          <div
            className={`${
              isRightRail ? 'p-3' : 'px-3 py-2 lg:border-e border-slate-300/80 dark:border-white/[0.08]'
            } flex flex-col justify-between gap-1.5`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400 font-medium">
                {isAr ? 'مفاتيح التحكم الميكانيكية' : 'HARDWARE SWITCH BANK'}
              </span>
              <span className="tech-ltr text-[9.5px] text-slate-500">SW1 · SW2 · SW3</span>
            </div>

            <div className={`grid ${isRightRail ? 'grid-cols-3 gap-2' : 'grid-cols-3 gap-2.5'} items-end`}>
              <MechanicalRocker
                caption="POWER"
                subCaption={isAr ? (state.powerOn ? 'نشط' : 'مفصول') : state.powerOn ? '5V Rail ON' : 'Rail OFF'}
                designator="SW1"
                leftLabel="OFF"
                rightLabel="ON"
                isRight={state.powerOn}
                lampActive={state.powerOn}
                lampColor="emerald"
                strip={isStrip || isRightRail}
                onToggle={onTogglePower}
              />

              <MechanicalRocker
                caption="CLOCK"
                subCaption={isAr ? (state.modeAuto ? 'مذبذب' : 'يدوي') : state.modeAuto ? 'NE555 Auto' : 'Manual U2A'}
                designator="SW2"
                leftLabel="MAN"
                rightLabel="AUTO"
                isRight={state.modeAuto}
                lampActive={state.powerOn && state.modeAuto}
                lampColor="cyan"
                strip={isStrip || isRightRail}
                onToggle={onToggleMode}
              />

              <MechanicalRocker
                caption="DIR"
                subCaption={isAr ? (state.dirUp ? 'تصاعدي ↑' : 'تنازلي ↓') : state.dirUp ? '000 → 100' : '100 → 000'}
                designator="SW3"
                leftLabel="UP"
                rightLabel="DOWN"
                isRight={!state.dirUp}
                lampActive={state.powerOn && !state.dirUp}
                lampColor="amber"
                strip={isStrip || isRightRail}
                onToggle={onToggleDir}
              />
            </div>
          </div>

          {isRightRail ? (
            /* In Right Rail mode, combine RV1 Rotary Pot + STEP/RESET Keycaps side-by-side cleanly */
            <div className="p-3 grid grid-cols-[auto_1fr] items-center gap-3">
              <div className="flex flex-col items-center gap-1 pe-3 border-e border-slate-300/80 dark:border-white/[0.08]">
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400 font-medium">
                    OSC
                  </span>
                  <span className="tech-ltr text-[9px] text-slate-500">RV1</span>
                </div>
                <RotaryPotentiometer
                  value={state.freqHz}
                  min={0.5}
                  max={10.0}
                  step={0.1}
                  disabled={!state.powerOn}
                  onChange={onChangeFreq}
                  theme={theme}
                  compact
                  sublabel={`${signals.rv1Kohm.toFixed(1)}kΩ · ${signals.periodMs}ms`}
                />
              </div>

              <div className="flex items-center justify-center gap-2.5">
                <StudioKeycap
                  caption="STEP"
                  legendTop={isAr ? 'خطوة' : 'CLK'}
                  legendSub={state.dirUp ? 'STEP +1' : 'STEP -1'}
                  shortcut="SPACE"
                  accent="amber"
                  pressed={state.btnClkPressed}
                  disabled={!state.powerOn || state.modeAuto}
                  strip
                  onPress={onManualStepPress}
                  onRelease={onManualStepRelease}
                  onClick={onManualStepClick}
                />
                <StudioKeycap
                  caption="RESET"
                  legendTop={isAr ? 'تصفير' : 'RST'}
                  legendSub="MR → 000"
                  shortcut="R"
                  accent="neutral"
                  pressed={state.btnRstPressed}
                  disabled={!state.powerOn}
                  strip
                  onPress={onResetPress}
                  onRelease={onResetRelease}
                  onClick={onResetClick}
                />
              </div>
            </div>
          ) : (
            <>
              {/* MODULE 3: Physical Rotary Potentiometer Dial (RV1 NE555 Oscillator) */}
              <div className="px-3 py-2 sm:py-1.5 lg:border-e border-slate-300/80 dark:border-white/[0.08] flex flex-col items-center justify-between gap-0.5">
                <div className="w-full flex items-center justify-between gap-2">
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400 font-medium">
                    OSC FREQ
                  </span>
                  <span className="tech-ltr text-[9px] text-slate-500">RV1</span>
                </div>

                <RotaryPotentiometer
                  value={state.freqHz}
                  min={0.5}
                  max={10.0}
                  step={0.1}
                  disabled={!state.powerOn}
                  onChange={onChangeFreq}
                  theme={theme}
                  compact={isStrip}
                  sublabel={`RV1 ${signals.rv1Kohm.toFixed(1)}kΩ · ${signals.periodMs}ms`}
                />

                {/* Mobile-only quick frequency preset tap bar (< md; desktop unchanged) */}
                <div className="flex md:hidden items-center justify-center gap-1.5 mt-1.5 w-full" dir="ltr">
                  {MOBILE_FREQ_PRESETS.map((hz) => {
                    const active = Math.abs(state.freqHz - hz) < 0.06;
                    return (
                      <button
                        key={hz}
                        type="button"
                        disabled={!state.powerOn}
                        onClick={() => onChangeFreq(hz)}
                        className={`flex-1 min-h-[36px] rounded-[2px] border font-mono text-[10.5px] tabular-nums transition-colors cursor-pointer disabled:opacity-40 ${
                          active
                            ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-amber-700 dark:border-amber-400 font-semibold'
                            : 'bg-white/85 dark:bg-[#0B0E15] border-slate-300 dark:border-white/[0.10] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {hz}Hz
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* MODULE 4: Recessed Square Studio Mechanical Keycaps (STEP & RESET) */}
              <div className="px-3 py-2.5 sm:py-2 lg:border-e border-slate-300/80 dark:border-white/[0.08] flex items-center justify-center gap-4 sm:gap-2.5">
                <StudioKeycap
                  caption="STEP"
                  legendTop={isAr ? 'خطوة' : 'CLK'}
                  legendSub={state.dirUp ? 'STEP +1' : 'STEP -1'}
                  shortcut="SPACE"
                  accent="amber"
                  pressed={state.btnClkPressed}
                  disabled={!state.powerOn || state.modeAuto}
                  strip={isStrip}
                  onPress={onManualStepPress}
                  onRelease={onManualStepRelease}
                  onClick={onManualStepClick}
                />
                <StudioKeycap
                  caption="RESET"
                  legendTop={isAr ? 'تصفير' : 'RST'}
                  legendSub="MR → 000"
                  shortcut="R"
                  accent="neutral"
                  pressed={state.btnRstPressed}
                  disabled={!state.powerOn}
                  strip={isStrip}
                  onPress={onResetPress}
                  onRelease={onResetRelease}
                  onClick={onResetClick}
                />
              </div>
            </>
          )}

          {/* MODULE 5: Workbench Overlays, Display Color, Presets & Logic Analyzer Scope */}
          <div className={`${isRightRail ? 'p-3' : 'px-3 py-2'} flex flex-col justify-between gap-1.5`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400 font-medium">
                {isAr ? 'أدوات الفحص' : 'INSPECTION'}
              </span>
              <span className="tech-ltr text-[9px] text-slate-500">CAD / LAB</span>
            </div>

            {/* Row 1: Trace Overlay & Labels Precision Toggles */}
            <div className="grid grid-cols-2 gap-1.5" dir="ltr">
              <button
                type="button"
                role="switch"
                aria-checked={showTraces}
                onClick={onToggleTraces}
                className={`h-9 sm:h-7 px-2 rounded-[2px] border font-mono text-[10px] tracking-wider flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                  showTraces
                    ? 'bg-amber-50 dark:bg-[#1F2633] border-amber-500/60 dark:border-amber-500/45 text-amber-800 dark:text-amber-300 font-semibold'
                    : 'bg-white/80 dark:bg-[#0B0E15] border-slate-300 dark:border-white/[0.08] text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <PinpointLamp active={showTraces} color="amber" />
                  <span>TRACES</span>
                </span>
                <span className="text-[8.5px] text-slate-500">T</span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={showLabels}
                onClick={onToggleLabels}
                className={`h-9 sm:h-7 px-2 rounded-[2px] border font-mono text-[10px] tracking-wider flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                  showLabels
                    ? 'bg-amber-50 dark:bg-[#1F2633] border-amber-500/60 dark:border-amber-500/45 text-amber-800 dark:text-amber-300 font-semibold'
                    : 'bg-white/80 dark:bg-[#0B0E15] border-slate-300 dark:border-white/[0.08] text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <PinpointLamp active={showLabels} color="amber" />
                  <span>LABELS</span>
                </span>
                <span className="text-[8.5px] text-slate-500">L</span>
              </button>
            </div>

            {/* Row 2: LED Color + Boundary Jump Presets + Scope Toggle */}
            <div className="flex items-center justify-between gap-1.5" dir="ltr">
              <div className="inline-flex rounded-[2px] bg-[#D4DAE3] dark:bg-[#080B10] border border-slate-300 dark:border-white/[0.08] p-[2px]">
                <button
                  type="button"
                  onClick={() => onChangeDisplayColor('red')}
                  className={`px-2 py-1.5 sm:px-1.5 sm:py-0.5 font-mono text-[9.5px] rounded-[1px] transition-colors cursor-pointer ${
                    state.displayColor === 'red'
                      ? 'bg-white dark:bg-[#262C37] text-red-700 dark:text-red-300 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'
                  }`}
                >
                  RED
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDisplayColor('green')}
                  className={`px-2 py-1.5 sm:px-1.5 sm:py-0.5 font-mono text-[9.5px] rounded-[1px] transition-colors cursor-pointer ${
                    state.displayColor === 'green'
                      ? 'bg-white dark:bg-[#262C37] text-emerald-700 dark:text-emerald-300 font-semibold shadow-2xs'
                      : 'text-slate-600 dark:text-slate-500 hover:text-slate-900 dark:hover:text-slate-300'
                  }`}
                >
                  GRN
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={!state.powerOn}
                  onClick={() => onJumpToValue(98)}
                  title="Load 098 to inspect 099 → 100 → 000 wrap"
                  className="h-9 sm:h-6 px-2.5 sm:px-1.5 rounded-[2px] font-mono text-[9.5px] tabular-nums bg-white/80 dark:bg-[#0B0E15] border border-slate-300 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  098
                </button>
                <button
                  type="button"
                  disabled={!state.powerOn}
                  onClick={() => onJumpToValue(2)}
                  title="Load 002 to inspect 000 → 100 borrow wrap"
                  className="h-9 sm:h-6 px-2.5 sm:px-1.5 rounded-[2px] font-mono text-[9.5px] tabular-nums bg-white/80 dark:bg-[#0B0E15] border border-slate-300 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  002
                </button>
              </div>

              <button
                type="button"
                aria-expanded={scopeOpen}
                onClick={handleToggleScope}
                className={`h-9 sm:h-6 px-2.5 sm:px-2 rounded-[2px] border font-mono text-[9.5px] tracking-wider flex items-center gap-1 transition-colors cursor-pointer ${
                  scopeOpen
                    ? 'bg-cyan-50 dark:bg-[#1F2633] border-cyan-600/50 dark:border-cyan-500/45 text-cyan-800 dark:text-cyan-300 font-semibold'
                    : 'bg-white/80 dark:bg-[#0B0E15] border-slate-300 dark:border-white/[0.08] text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <PinpointLamp active={scopeOpen} color="cyan" />
                <span>SCOPE</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Rack Ear with CNC Fastener Screws (hidden in slim right-rail mode) */}
        {!isRightRail && (
          <div
            aria-hidden="true"
            className="hidden sm:flex flex-col items-center justify-between w-5 shrink-0 py-2.5 bg-[#E1E5EE] dark:bg-[#10141C] border-s border-slate-300 dark:border-white/[0.08]"
          >
            <RackScrew angle={-22} isLight={isLight} />
            <div className="w-[2px] h-7 rounded-full bg-slate-400/50 dark:bg-[#070A0F] border border-white/60 dark:border-white/[0.05]" />
            <RackScrew angle={64} isLight={isLight} />
          </div>
        )}
      </div>

      {/* Expandable Recessed 4-Channel Logic Analyzer Oscilloscope Tray */}
      {scopeOpen && (
        <div className="border-t border-slate-300 dark:border-white/[0.08] bg-slate-100 dark:bg-[#090C12] px-4 py-3" dir="ltr">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2.5 text-[10.5px] font-mono">
              <span className="uppercase tracking-[0.12em] text-slate-700 dark:text-slate-300 font-semibold">
                4-CH LOGIC ANALYZER & DEBOUNCE SCOPE
              </span>
              <span className="hairline-sep" aria-hidden="true" />
              <span className="text-red-600 dark:text-red-400 font-semibold">5.0V HIGH</span>
              <span className="hairline-sep" aria-hidden="true" />
              <span className="text-blue-700 dark:text-blue-400 font-semibold">0.0V LOW</span>
              <span className="hairline-sep" aria-hidden="true" />
              <span className="text-amber-700 dark:text-yellow-300 font-semibold">ACTIVE CLK</span>
            </div>
            <div className="flex items-center gap-3 text-[10.5px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span>BOUNCE SUPPRESSED: {state.bounceSuppressCount}</span>
              <span className="hairline-sep" aria-hidden="true" />
              <span>SPACE: STEP · R: RESET · T: TRACES · L: LABELS · P: PWR · 0: FIT</span>
            </div>
          </div>

          <div className="rounded-[2px] border border-slate-300 dark:border-white/[0.07] bg-white dark:bg-[#06080D] p-2.5 shadow-[inset_0_1px_4px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)]">
            <svg viewBox={`0 0 ${scopeW} 126`} className="w-full h-[126px] block" preserveAspectRatio="none">
              <line
                x1={0}
                y1={32}
                x2={scopeW}
                y2={32}
                stroke={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.12)'}
                strokeWidth={0.7}
              />
              <line
                x1={0}
                y1={62}
                x2={scopeW}
                y2={62}
                stroke={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.12)'}
                strokeWidth={0.7}
              />
              <line
                x1={0}
                y1={92}
                x2={scopeW}
                y2={92}
                stroke={isLight ? 'rgba(15,23,42,0.12)' : 'rgba(148,163,184,0.12)'}
                strokeWidth={0.7}
              />

              <text x={4} y={9} fill={isLight ? '#475569' : '#94A3B8'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH1 BTN_RAW (Switch Contact)
              </text>
              <text x={4} y={39} fill={isLight ? '#B45309' : '#FACC15'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH2 CLK_MAIN (74HC14 / NE555)
              </text>
              <text x={4} y={69} fill={isLight ? '#0369A1' : '#38BDF8'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH3 {state.dirUp ? 'CPU_IN (Active-LOW Up)' : 'CPD_IN (Active-LOW Down)'}
              </text>
              <text x={4} y={99} fill={isLight ? '#DC2626' : '#F87171'} fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH4 MR_ALL / /PL_ALL (Wrap Pulse)
              </text>

              {state.powerOn && (
                <>
                  <path d={btnRawPath} fill="none" stroke={isLight ? '#475569' : '#94A3B8'} strokeWidth={1.3} />
                  <path d={clkMainPath} fill="none" stroke={isLight ? '#B45309' : '#FACC15'} strokeWidth={1.5} />
                  <path d={activeClkPath} fill="none" stroke={isLight ? '#0369A1' : '#38BDF8'} strokeWidth={1.4} />
                  <path d={wrapPulsePath} fill="none" stroke={isLight ? '#DC2626' : '#F87171'} strokeWidth={1.5} />
                </>
              )}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
});
ControlDeck.displayName = 'ControlDeck';
