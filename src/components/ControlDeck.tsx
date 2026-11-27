import React, { useState } from 'react';
import { CircuitState, DerivedSignals } from '../engine/circuitEngine';
import type { UiLocale } from '../utils/i18n';
import { RotaryPotentiometer } from './RotaryPotentiometer';

interface ControlDeckProps {
  state: CircuitState;
  signals: DerivedSignals;
  showTraces: boolean;
  showLabels: boolean;
  compact?: boolean;
  locale?: UiLocale;
  onToggleTraces: () => void;
  onToggleLabels: () => void;
  onTogglePower: () => void;
  onToggleMode: () => void;
  onToggleDir: () => void;
  onChangeFreq: (hz: number) => void;
  onManualStepClick: () => void;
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
const RackScrew: React.FC<{ angle?: number }> = ({ angle = 32 }) => (
  <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 shrink-0 opacity-60" aria-hidden="true">
    <circle cx={6} cy={6} r={5.2} fill="#090C11" stroke="rgba(255,255,255,0.12)" strokeWidth={0.7} />
    <circle cx={6} cy={6} r={3.6} fill="#1E2430" stroke="#0C1017" strokeWidth={0.5} />
    <g transform={`rotate(${angle} 6 6)`}>
      <line x1={3.2} y1={6} x2={8.8} y2={6} stroke="#070A0F" strokeWidth={1.15} strokeLinecap="round" />
      <line x1={3.4} y1={5.3} x2={8.6} y2={5.3} stroke="rgba(255,255,255,0.18)" strokeWidth={0.45} />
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
      ? 'bg-emerald-400 border-emerald-200/50'
      : color === 'cyan'
        ? 'bg-cyan-400 border-cyan-200/50'
        : color === 'amber'
          ? 'bg-amber-400 border-amber-200/50'
          : 'bg-red-400 border-red-200/50';

  return (
    <span
      aria-hidden="true"
      className={`inline-block w-[5px] h-[5px] rounded-full border transition-colors duration-150 ${
        active ? activeColor : 'bg-[#1A202B] border-white/[0.06]'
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
  onToggle: () => void;
}> = ({ caption, subCaption, designator, leftLabel, rightLabel, isRight, lampActive, lampColor, onToggle }) => {
  return (
    <div className="flex flex-col justify-between gap-2 min-w-[104px]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <PinpointLamp active={lampActive} color={lampColor} />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-300 font-medium whitespace-nowrap">
            {caption}
          </span>
        </div>
        <span className="tech-ltr text-[9.5px] text-slate-500">{designator}</span>
      </div>

      {/* Machined 2-position recessed rocker well */}
      <button
        type="button"
        role="switch"
        aria-checked={isRight}
        aria-label={`${caption} (${designator})`}
        onClick={onToggle}
        dir="ltr"
        className="group relative h-[30px] w-full rounded-[2px] bg-[#080B10] border border-white/[0.09] shadow-[inset_0_2px_5px_rgba(0,0,0,0.85)] p-[3px] grid grid-cols-2 items-center cursor-pointer focus-visible:outline-1 focus-visible:outline-amber-400"
      >
        {/* Sliding machined metal actuator block */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-[3px] bottom-[3px] w-[calc(50%-3px)] rounded-[1px] border border-white/[0.14] bg-gradient-to-b from-[#343C4A] via-[#262C37] to-[#1A1F28] shadow-[0_1px_2px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.16)] transition-transform duration-150 ease-out ${
            isRight ? 'translate-x-[calc(100%+0px)]' : 'translate-x-0'
          }`}
          style={{ left: '3px' }}
        >
          {/* Subtle machined center grip grooves */}
          <span className="absolute inset-y-1.5 left-1/2 -translate-x-1/2 flex gap-[2px] opacity-35">
            <span className="w-[1px] bg-black/80" />
            <span className="w-[1px] bg-white/30" />
            <span className="w-[1px] bg-black/80" />
          </span>
        </span>

        {/* Left state legend */}
        <span
          className={`relative z-10 font-mono text-[10px] font-semibold tracking-wider text-center transition-colors ${
            !isRight ? 'text-slate-100' : 'text-slate-500 group-hover:text-slate-400'
          }`}
        >
          {leftLabel}
        </span>

        {/* Right state legend */}
        <span
          className={`relative z-10 font-mono text-[10px] font-semibold tracking-wider text-center transition-colors ${
            isRight ? 'text-slate-100' : 'text-slate-500 group-hover:text-slate-400'
          }`}
        >
          {rightLabel}
        </span>
      </button>

      {subCaption && (
        <span className="text-[10.5px] text-slate-500 leading-none truncate">{subCaption}</span>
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
  onClick: () => void;
}> = ({ caption, legendTop, legendSub, shortcut, accent = 'neutral', pressed = false, disabled = false, onClick }) => {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">{caption}</span>
      {/* Milled switch recess bezel */}
      <div
        dir="ltr"
        className="w-[82px] h-[64px] rounded-[3px] bg-[#06080D] p-[3px] border border-white/[0.08] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9)]"
      >
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={`relative w-full h-full rounded-[2px] flex flex-col items-start justify-between p-2 text-left select-none transition-all duration-75 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-1 focus-visible:outline-amber-400 ${
            accent === 'amber'
              ? 'bg-gradient-to-b from-[#2A2F3A] via-[#212630] to-[#171B23] border border-white/[0.14]'
              : 'bg-gradient-to-b from-[#252A34] via-[#1D212B] to-[#151820] border border-white/[0.11]'
          } ${
            pressed
              ? 'translate-y-[2px] shadow-[0_0px_0_#0A0D12,inset_0_1px_2px_rgba(0,0,0,0.65)]'
              : 'shadow-[0_2px_0_#0A0D12,inset_0_1px_0_rgba(255,255,255,0.14)] active:translate-y-[2px] active:shadow-[0_0px_0_#0A0D12,inset_0_1px_2px_rgba(0,0,0,0.65)]'
          }`}
        >
          {/* Subtle Braun tactile accent indicator strip on top edge */}
          <span
            aria-hidden="true"
            className={`w-4 h-[2px] rounded-[0.5px] ${
              accent === 'amber' ? 'bg-amber-500' : 'bg-slate-400/70'
            }`}
          />

          <div className="flex flex-col leading-tight">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-slate-100">
              {legendTop}
            </span>
            <span className="font-mono text-[9.5px] tabular-nums text-slate-400">{legendSub}</span>
          </div>

          {/* Engraved keyboard shortcut legend in bottom-right corner */}
          <span className="absolute bottom-1.5 right-1.5 font-mono text-[8.5px] tracking-wider text-slate-500 border border-white/[0.08] px-1 py-[0.5px] rounded-[1px] leading-tight">
            {shortcut}
          </span>
        </button>
      </div>
    </div>
  );
};

export const ControlDeck: React.FC<ControlDeckProps> = ({
  state,
  signals,
  showTraces,
  showLabels,
  compact = false,
  locale = 'en',
  onToggleTraces,
  onToggleLabels,
  onTogglePower,
  onToggleMode,
  onToggleDir,
  onChangeFreq,
  onManualStepClick,
  onResetClick,
  onJumpToValue,
  onChangeDisplayColor,
}) => {
  const [scopeOpen, setScopeOpen] = useState(false);
  const isAr = locale === 'ar';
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
  const btnRawPath = buildWavePath(
    state.scopeHistory.map((s) => s.btnRaw),
    11,
    27,
    scopeW
  );
  const clkMainPath = buildWavePath(
    state.scopeHistory.map((s) => s.clkMain),
    41,
    57,
    scopeW
  );
  const activeClkPath = buildWavePath(
    state.scopeHistory.map((s) => (state.dirUp ? s.cpuIn : s.cpdIn)),
    71,
    87,
    scopeW
  );
  const wrapPulsePath = buildWavePath(
    state.scopeHistory.map((s) => (s.mrPulse > 0.5 || s.plPulse < 0.5 ? 1 : 0)),
    101,
    117,
    scopeW
  );

  return (
    <section
      aria-label={isAr ? 'وحدة التحكم القياسية للمعمل' : 'Precision Hardware Instrument Rack'}
      dir={isAr ? 'rtl' : 'ltr'}
      className={`w-full rounded-[4px] border border-white/[0.09] bg-gradient-to-b from-[#171C26] via-[#131720] to-[#0E1219] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] overflow-hidden ${
        isAr ? 'font-arabic' : ''
      }`}
    >
      {/* Main Machined Anodized Rack Faceplate */}
      <div className="flex items-stretch">
        {/* Left Rack Ear with CNC Fastener Screws */}
        <div
          aria-hidden="true"
          className="hidden sm:flex flex-col items-center justify-between w-6 shrink-0 py-3 bg-[#10141C] border-e border-white/[0.08]"
        >
          <RackScrew angle={28} />
          <div className="w-[2px] h-8 rounded-full bg-[#070A0F] border border-white/[0.05]" />
          <RackScrew angle={112} />
        </div>

        {/* Instrument Modules Grid / Strip */}
        <div
          className={`flex-1 min-w-0 grid ${
            compact
              ? 'grid-cols-1 md:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(255px,1.25fr)_minmax(310px,1.55fr)_auto_auto_minmax(195px,1fr)]'
          } divide-y md:divide-y-0 divide-white/[0.08]`}
        >
          {/* MODULE 1: Dedicated Recessed Smoked-Glass 7-Segment Telemetry Bay */}
          <div className="p-3.5 xl:border-e border-white/[0.08] flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                {isAr ? 'شاشة القياس' : 'TELEMETRY BAY'}
              </span>
              <span className="tech-ltr text-[10px] text-slate-500">DS1–DS3 · BCD</span>
            </div>

            {/* Flush-mounted smoked-glass telemetry window */}
            <div
              dir="ltr"
              className="relative rounded-[2px] bg-[#06090F] border border-white/[0.08] shadow-[inset_0_2px_10px_rgba(0,0,0,0.9)] px-3 py-2.5 overflow-hidden"
            >
              {/* Subtle top smoked-glass reflection line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/[0.12] to-transparent"
              />

              <div className="flex items-center justify-between gap-3">
                {/* Recessed 3-digit 7-Segment Count Readout */}
                <div className="flex flex-col">
                  <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-slate-500">
                    COUNT
                  </span>
                  <div
                    className={`font-mono text-[32px] leading-none font-bold tabular-nums tracking-[0.04em] mt-0.5 ${
                      !state.powerOn
                        ? 'text-slate-700'
                        : state.displayColor === 'red'
                          ? 'text-[#F87171]'
                          : 'text-[#34D399]'
                    }`}
                  >
                    {formattedCount}
                  </div>
                </div>

                {/* Hairline vertical glass divider */}
                <div className="h-10 w-[1px] bg-white/[0.08] shrink-0" aria-hidden="true" />

                {/* Key-Value Precision Instrument Telemetry */}
                <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-2.5 gap-y-1.5 font-mono tabular-nums">
                  <div className="col-span-2 flex items-baseline justify-between gap-1.5 border-b border-white/[0.06] pb-1">
                    <span className="text-[8.5px] uppercase tracking-[0.12em] text-slate-500">LIMIT</span>
                    <span className={`text-[10.5px] font-semibold truncate ${limitStateTone}`}>
                      {limitStateLabel}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[8.5px] uppercase tracking-[0.12em] text-slate-500">FREQ</span>
                    <span className="text-[11px] font-medium text-amber-300">
                      {state.powerOn ? `${state.freqHz.toFixed(2)} Hz` : '0.00 Hz'}
                    </span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[8.5px] uppercase tracking-[0.12em] text-slate-500">RAIL</span>
                    <span
                      className={`text-[11px] font-medium ${
                        state.powerOn ? 'text-emerald-300' : 'text-slate-600'
                      }`}
                    >
                      {state.powerOn ? '5.00V' : '0.00V'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quiet BCD Bus Register footer inside glass */}
              <div className="mt-2 pt-1.5 border-t border-white/[0.06] flex items-center justify-between text-[9.5px] font-mono tabular-nums text-slate-500">
                <span>
                  H:<span className="text-slate-300">{signals.hBits.map((b) => (b ? '1' : '0')).reverse().join('')}</span>
                </span>
                <span>
                  T:<span className="text-slate-300">{signals.tBits.map((b) => (b ? '1' : '0')).reverse().join('')}</span>
                </span>
                <span>
                  U:<span className="text-slate-300">{signals.uBits.map((b) => (b ? '1' : '0')).reverse().join('')}</span>
                </span>
              </div>
            </div>
          </div>

          {/* MODULE 2: Precision 2-Position Mechanical Rocker Switches (SW1, SW2, SW3) */}
          <div className="p-3.5 xl:border-e border-white/[0.08] flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                {isAr ? 'مفاتيح التحكم الميكانيكية' : 'HARDWARE SWITCH BANK'}
              </span>
              <span className="tech-ltr text-[10px] text-slate-500">SW1 · SW2 · SW3</span>
            </div>

            <div className="grid grid-cols-3 gap-3 items-end">
              <MechanicalRocker
                caption="POWER"
                subCaption={isAr ? (state.powerOn ? 'تغذية نشطة' : 'مفصول') : state.powerOn ? '5V Rail ON' : 'Rail OFF'}
                designator="SW1"
                leftLabel="OFF"
                rightLabel="ON"
                isRight={state.powerOn}
                lampActive={state.powerOn}
                lampColor="emerald"
                onToggle={onTogglePower}
              />

              <MechanicalRocker
                caption="CLOCK SRC"
                subCaption={isAr ? (state.modeAuto ? 'مذبذب NE555' : 'نبضة يدوية') : state.modeAuto ? 'NE555 Auto' : 'Manual U2A'}
                designator="SW2"
                leftLabel="MAN"
                rightLabel="AUTO"
                isRight={state.modeAuto}
                lampActive={state.powerOn && state.modeAuto}
                lampColor="cyan"
                onToggle={onToggleMode}
              />

              <MechanicalRocker
                caption="DIRECTION"
                subCaption={isAr ? (state.dirUp ? 'تصاعدي ↑' : 'تنازلي ↓') : state.dirUp ? '000 → 100' : '100 → 000'}
                designator="SW3"
                leftLabel="UP"
                rightLabel="DOWN"
                isRight={!state.dirUp}
                lampActive={state.powerOn && !state.dirUp}
                lampColor="amber"
                onToggle={onToggleDir}
              />
            </div>
          </div>

          {/* MODULE 3: Physical Rotary Potentiometer Dial (RV1 NE555 Oscillator) */}
          <div className="px-4 py-3 xl:border-e border-white/[0.08] flex flex-col items-center justify-between gap-1">
            <div className="w-full flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                OSC FREQ
              </span>
              <span className="tech-ltr text-[9.5px] text-slate-500">RV1</span>
            </div>

            <RotaryPotentiometer
              value={state.freqHz}
              min={0.5}
              max={10.0}
              step={0.1}
              disabled={!state.powerOn}
              onChange={onChangeFreq}
              sublabel={`RV1 ${signals.rv1Kohm.toFixed(1)}kΩ · ${signals.periodMs}ms`}
            />
          </div>

          {/* MODULE 4: Recessed Square Studio Mechanical Keycaps (STEP & RESET) */}
          <div className="px-4 py-3.5 xl:border-e border-white/[0.08] flex items-center justify-center gap-3.5">
            <StudioKeycap
              caption="STEP"
              legendTop={isAr ? 'خطوة' : 'CLK'}
              legendSub={state.dirUp ? 'STEP +1' : 'STEP -1'}
              shortcut="SPACE"
              accent="amber"
              pressed={state.btnClkPressed}
              disabled={!state.powerOn || state.modeAuto}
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
              onClick={onResetClick}
            />
          </div>

          {/* MODULE 5: Workbench Overlays, Display Color, Presets & Logic Analyzer Scope */}
          <div className="p-3.5 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-400">
                {isAr ? 'أدوات الفحص' : 'INSPECTION'}
              </span>
              <span className="tech-ltr text-[9.5px] text-slate-500">CAD / LAB</span>
            </div>

            {/* Row 1: Trace Overlay & Labels Precision Toggles */}
            <div className="grid grid-cols-2 gap-1.5" dir="ltr">
              <button
                type="button"
                role="switch"
                aria-checked={showTraces}
                onClick={onToggleTraces}
                className={`h-7 px-2 rounded-[2px] border font-mono text-[10px] tracking-wider flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                  showTraces
                    ? 'bg-[#1F2633] border-amber-500/45 text-amber-300'
                    : 'bg-[#0B0E15] border-white/[0.08] text-slate-400 hover:text-slate-200'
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
                className={`h-7 px-2 rounded-[2px] border font-mono text-[10px] tracking-wider flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                  showLabels
                    ? 'bg-[#1F2633] border-amber-500/45 text-amber-300'
                    : 'bg-[#0B0E15] border-white/[0.08] text-slate-400 hover:text-slate-200'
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
              <div className="inline-flex rounded-[2px] bg-[#080B10] border border-white/[0.08] p-[2px]">
                <button
                  type="button"
                  onClick={() => onChangeDisplayColor('red')}
                  className={`px-1.5 py-0.5 font-mono text-[9.5px] rounded-[1px] transition-colors cursor-pointer ${
                    state.displayColor === 'red'
                      ? 'bg-[#262C37] text-red-300 font-semibold'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  RED
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDisplayColor('green')}
                  className={`px-1.5 py-0.5 font-mono text-[9.5px] rounded-[1px] transition-colors cursor-pointer ${
                    state.displayColor === 'green'
                      ? 'bg-[#262C37] text-emerald-300 font-semibold'
                      : 'text-slate-500 hover:text-slate-300'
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
                  className="h-6 px-1.5 rounded-[2px] font-mono text-[9.5px] tabular-nums bg-[#0B0E15] border border-white/[0.08] text-slate-300 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  098
                </button>
                <button
                  type="button"
                  disabled={!state.powerOn}
                  onClick={() => onJumpToValue(2)}
                  title="Load 002 to inspect 000 → 100 borrow wrap"
                  className="h-6 px-1.5 rounded-[2px] font-mono text-[9.5px] tabular-nums bg-[#0B0E15] border border-white/[0.08] text-slate-300 hover:border-amber-500/50 hover:text-amber-300 disabled:opacity-35 transition-colors cursor-pointer"
                >
                  002
                </button>
              </div>

              <button
                type="button"
                aria-expanded={scopeOpen}
                onClick={() => setScopeOpen((v) => !v)}
                className={`h-6 px-2 rounded-[2px] border font-mono text-[9.5px] tracking-wider flex items-center gap-1 transition-colors cursor-pointer ${
                  scopeOpen
                    ? 'bg-[#1F2633] border-cyan-500/45 text-cyan-300'
                    : 'bg-[#0B0E15] border-white/[0.08] text-slate-400 hover:text-slate-200'
                }`}
              >
                <PinpointLamp active={scopeOpen} color="cyan" />
                <span>SCOPE</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Rack Ear with CNC Fastener Screws */}
        <div
          aria-hidden="true"
          className="hidden sm:flex flex-col items-center justify-between w-6 shrink-0 py-3 bg-[#10141C] border-s border-white/[0.08]"
        >
          <RackScrew angle={-22} />
          <div className="w-[2px] h-8 rounded-full bg-[#070A0F] border border-white/[0.05]" />
          <RackScrew angle={64} />
        </div>
      </div>

      {/* Expandable Recessed 4-Channel Logic Analyzer Oscilloscope Tray */}
      {scopeOpen && (
        <div className="border-t border-white/[0.08] bg-[#090C12] px-4 py-3" dir="ltr">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2.5 text-[10.5px] font-mono">
              <span className="uppercase tracking-[0.12em] text-slate-300 font-semibold">
                4-CH LOGIC ANALYZER & DEBOUNCE SCOPE
              </span>
              <span className="hairline-sep" aria-hidden="true" />
              <span className="text-red-400">5.0V HIGH</span>
              <span className="hairline-sep" aria-hidden="true" />
              <span className="text-blue-400">0.0V LOW</span>
              <span className="hairline-sep" aria-hidden="true" />
              <span className="text-yellow-300">ACTIVE CLK</span>
            </div>
            <div className="flex items-center gap-3 text-[10.5px] font-mono tabular-nums text-slate-400">
              <span>BOUNCE SUPPRESSED: {state.bounceSuppressCount}</span>
              <span className="hairline-sep" aria-hidden="true" />
              <span>SPACE: STEP · R: RESET · T: TRACES · L: LABELS · P: PWR · 0: FIT</span>
            </div>
          </div>

          <div className="rounded-[2px] border border-white/[0.07] bg-[#06080D] p-2.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)]">
            <svg viewBox={`0 0 ${scopeW} 126`} className="w-full h-[126px] block" preserveAspectRatio="none">
              <line x1={0} y1={32} x2={scopeW} y2={32} stroke="rgba(148,163,184,0.12)" strokeWidth={0.7} />
              <line x1={0} y1={62} x2={scopeW} y2={62} stroke="rgba(148,163,184,0.12)" strokeWidth={0.7} />
              <line x1={0} y1={92} x2={scopeW} y2={92} stroke="rgba(148,163,184,0.12)" strokeWidth={0.7} />

              <text x={4} y={9} fill="#94A3B8" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH1 BTN_RAW (Switch Contact)
              </text>
              <text x={4} y={39} fill="#FACC15" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH2 CLK_MAIN (74HC14 / NE555)
              </text>
              <text x={4} y={69} fill="#38BDF8" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH3 {state.dirUp ? 'CPU_IN (Active-LOW Up)' : 'CPD_IN (Active-LOW Down)'}
              </text>
              <text x={4} y={99} fill="#F87171" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
                CH4 MR_ALL / /PL_ALL (Wrap Pulse)
              </text>

              {state.powerOn && (
                <>
                  <path d={btnRawPath} fill="none" stroke="#94A3B8" strokeWidth={1.3} />
                  <path d={clkMainPath} fill="none" stroke="#FACC15" strokeWidth={1.5} />
                  <path d={activeClkPath} fill="none" stroke="#38BDF8" strokeWidth={1.4} />
                  <path d={wrapPulsePath} fill="none" stroke="#F87171" strokeWidth={1.5} />
                </>
              )}
            </svg>
          </div>
        </div>
      )}
    </section>
  );
};
