import React from 'react';
import { Power, RotateCcw, StepForward, Activity, ArrowUpDown } from 'lucide-react';
import { CircuitState, DerivedSignals } from '../engine/circuitEngine';

interface ControlDeckProps {
  state: CircuitState;
  signals: DerivedSignals;
  showTraces: boolean;
  onToggleTraces: () => void;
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
    // Digital square wave step (or analog bounce chatter for intermediate float values)
    if (values[i] > 0.05 && values[i] < 0.95) {
      const yInterp = yLow - values[i] * (yLow - yHigh);
      d += ` L ${x.toFixed(1)} ${yInterp.toFixed(1)}`;
    } else {
      d += ` L ${x.toFixed(1)} ${prevY.toFixed(1)} L ${x.toFixed(1)} ${currY.toFixed(1)}`;
    }
  }
  return d;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  state,
  signals,
  showTraces,
  onToggleTraces,
  onTogglePower,
  onToggleMode,
  onToggleDir,
  onChangeFreq,
  onManualStepClick,
  onResetClick,
  onJumpToValue,
  onChangeDisplayColor,
}) => {
  const countNum = state.hundreds * 100 + state.tens * 10 + state.units;
  const formattedCount = state.powerOn
    ? `${state.hundreds}${state.tens}${state.units}`
    : '---';

  const boundaryNote = !state.powerOn
    ? 'Board unpowered (0.00 V)'
    : countNum === 100 && state.dirUp
      ? 'Boundary 100 · Next UP clock triggers U7C → MR_ALL (000)'
      : countNum === 0 && !state.dirUp
        ? 'Boundary 000 · Next DOWN clock triggers U7D → /PL_ALL (100)'
        : state.dirUp
          ? 'Counting UP · 000 → 100 wrap'
          : 'Counting DOWN · 100 → 000 wrap';

  const scopeW = 286;
  const btnRawPath = buildWavePath(
    state.scopeHistory.map((s) => s.btnRaw),
    10,
    28,
    scopeW
  );
  const clkMainPath = buildWavePath(
    state.scopeHistory.map((s) => s.clkMain),
    42,
    60,
    scopeW
  );
  const activeClkPath = buildWavePath(
    state.scopeHistory.map((s) => (state.dirUp ? s.cpuIn : s.cpdIn)),
    74,
    92,
    scopeW
  );
  const wrapPulsePath = buildWavePath(
    state.scopeHistory.map((s) => (s.mrPulse > 0.5 || s.plPulse < 0.5 ? 1 : 0)),
    106,
    124,
    scopeW
  );

  return (
    <aside className="w-full xl:w-[352px] shrink-0 flex flex-col gap-5 bg-[#111620] border border-slate-800 rounded-lg p-5">
      {/* Section 1: Live Register Readout */}
      <div className="pb-4 border-b border-slate-800">
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <span className="text-xs font-medium text-slate-400">Live Counter Output</span>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {state.powerOn ? '5.00 V' : '0.00 V'} · {state.modeAuto ? 'AUTO' : 'MANUAL'}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-3">
          <div
            className={`text-4xl font-mono font-bold tabular-nums tracking-tight ${
              !state.powerOn
                ? 'text-slate-600'
                : state.displayColor === 'red'
                  ? 'text-red-400'
                  : 'text-emerald-400'
            }`}
          >
            {formattedCount}
          </div>
          <div className="text-right font-mono text-xs tabular-nums text-slate-400">
            <div>
              H:{signals.hBits.map((b) => (b ? '1' : '0')).reverse().join('')}
            </div>
            <div>
              T:{signals.tBits.map((b) => (b ? '1' : '0')).reverse().join('')} · U:
              {signals.uBits.map((b) => (b ? '1' : '0')).reverse().join('')}
            </div>
          </div>
        </div>

        <p className="mt-2 text-xs text-slate-400 leading-relaxed">{boundaryNote}</p>
      </div>

      {/* Section 2: Logic Probe Mode (Copper Trace Highlighting) */}
      <div className="pb-4 border-b border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-sm font-medium text-slate-100">Show Live Signal Traces</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showTraces}
            onClick={onToggleTraces}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-md border transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
              showTraces
                ? 'bg-amber-500 border-amber-400'
                : 'bg-slate-800 border-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-sm bg-slate-950 transition-transform ${
                showTraces ? 'translate-x-5.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400">
          <span className="text-red-400 font-medium">Red: 5V HIGH</span>
          <span aria-hidden="true">·</span>
          <span className="text-blue-400 font-medium">Blue: 0V LOW</span>
          <span aria-hidden="true">·</span>
          <span className="text-yellow-300 font-medium">Yellow: Clock</span>
        </div>
      </div>

      {/* Section 3: Synchronized Hardware Switches */}
      <div className="flex flex-col gap-3.5 pb-4 border-b border-slate-800">
        {/* SW1 Power */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-200">Main 5V Power</div>
            <div className="text-[11px] font-mono text-slate-500">SW1 · J1 Barrel Jack</div>
          </div>
          <button
            type="button"
            onClick={onTogglePower}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              state.powerOn
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25'
                : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {state.powerOn ? 'Power ON' : 'Power OFF'}
          </button>
        </div>

        {/* SW2 Clock Mode */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-200">Clock Mode</div>
            <div className="text-[11px] font-mono text-slate-500">SW2 · U3 74HC157</div>
          </div>
          <div className="inline-flex rounded-md bg-slate-900 border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => {
                if (!state.modeAuto) onToggleMode();
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.modeAuto
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Auto
            </button>
            <button
              type="button"
              onClick={() => {
                if (state.modeAuto) onToggleMode();
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !state.modeAuto
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Manual
            </button>
          </div>
        </div>

        {/* SW3 Count Direction */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-200">Count Direction</div>
            <div className="text-[11px] font-mono text-slate-500">SW3 · U7/U8 Gates</div>
          </div>
          <div className="inline-flex rounded-md bg-slate-900 border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => {
                if (!state.dirUp) onToggleDir();
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.dirUp
                  ? 'bg-red-500 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Up (HIGH)
            </button>
            <button
              type="button"
              onClick={() => {
                if (state.dirUp) onToggleDir();
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !state.dirUp
                  ? 'bg-blue-500 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Down (LOW)
            </button>
          </div>
        </div>

        {/* 7-Segment LED Color */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-slate-200">7-Segment LED Color</div>
            <div className="text-[11px] font-mono text-slate-500">DS1–DS3 · 5161AS</div>
          </div>
          <div className="inline-flex rounded-md bg-slate-900 border border-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => onChangeDisplayColor('red')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.displayColor === 'red'
                  ? 'bg-slate-700 text-red-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Red
            </button>
            <button
              type="button"
              onClick={() => onChangeDisplayColor('green')}
              className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.displayColor === 'green'
                  ? 'bg-slate-700 text-emerald-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Green
            </button>
          </div>
        </div>
      </div>

      {/* Section 4: NE555 Potentiometer Speed Control */}
      <div className="pb-4 border-b border-slate-800">
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <label htmlFor="rv1-slider" className="text-xs font-medium text-slate-200">
            NE555 Clock Potentiometer (RV1)
          </label>
          <span className="text-sm font-mono font-semibold tabular-nums text-amber-400">
            {state.freqHz.toFixed(1)} Hz
          </span>
        </div>
        <input
          id="rv1-slider"
          type="range"
          min={0.5}
          max={10.0}
          step={0.1}
          value={state.freqHz}
          onChange={(e) => onChangeFreq(parseFloat(e.target.value))}
          className="w-full bench-slider"
        />
        <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
          <span>RV1 = {signals.rv1Kohm.toFixed(1)} kΩ</span>
          <span>T = {signals.periodMs} ms</span>
        </div>
      </div>

      {/* Section 5: Tactile Push Buttons & Boundary Quick Tests */}
      <div className="flex flex-col gap-2.5 pb-4 border-b border-slate-800">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onManualStepClick}
            disabled={!state.powerOn || state.modeAuto}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <StepForward className="w-3.5 h-3.5 shrink-0" />
            Step ({state.dirUp ? '+1' : '-1'})
          </button>
          <button
            type="button"
            onClick={onResetClick}
            disabled={!state.powerOn}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md text-xs font-semibold bg-slate-800 text-slate-100 border border-slate-700 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            Reset 000
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[11px] text-slate-400 flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3 text-slate-500" />
            Boundary test:
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!state.powerOn}
              onClick={() => onJumpToValue(98)}
              className="px-2 py-1 rounded-sm text-[11px] font-mono tabular-nums bg-slate-900 border border-slate-700 text-slate-300 hover:border-amber-500/60 hover:text-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
            >
              Load 098
            </button>
            <button
              type="button"
              disabled={!state.powerOn}
              onClick={() => onJumpToValue(2)}
              className="px-2 py-1 rounded-sm text-[11px] font-mono tabular-nums bg-slate-900 border border-slate-700 text-slate-300 hover:border-amber-500/60 hover:text-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
            >
              Load 002
            </button>
          </div>
        </div>
      </div>

      {/* Section 6: Real-Time Hardware Debounce & Logic Analyzer Scope */}
      <div>
        <div className="flex items-baseline justify-between mb-2">
          <span className="text-xs font-medium text-slate-200">Logic Analyzer &amp; Debounce Scope</span>
          <span className="text-[11px] font-mono tabular-nums text-slate-400">
            Bounces suppressed: {state.bounceSuppressCount}
          </span>
        </div>
        <div className="rounded-md border border-slate-800 bg-[#080B10] p-2.5">
          <svg viewBox={`0 0 ${scopeW} 134`} className="w-full h-auto block">
            {/* Subtle horizontal channel dividers */}
            <line x1={0} y1={34} x2={scopeW} y2={34} stroke="#1E293B" strokeWidth={0.8} />
            <line x1={0} y1={66} x2={scopeW} y2={66} stroke="#1E293B" strokeWidth={0.8} />
            <line x1={0} y1={98} x2={scopeW} y2={98} stroke="#1E293B" strokeWidth={0.8} />

            {/* Channel Labels */}
            <text x={3} y={9} fill="#94A3B8" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              CH1 BTN_RAW (Switch Contact)
            </text>
            <text x={3} y={41} fill="#FACC15" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              CH2 CLK_MAIN (74HC14 / NE555)
            </text>
            <text x={3} y={73} fill="#38BDF8" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              CH3 {state.dirUp ? 'CPU_IN (Active-LOW Up)' : 'CPD_IN (Active-LOW Down)'}
            </text>
            <text x={3} y={105} fill="#F87171" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              CH4 MR_ALL / /PL_ALL (Wrap Pulse)
            </text>

            {/* Live Waveforms */}
            {state.powerOn && (
              <>
                <path d={btnRawPath} fill="none" stroke="#94A3B8" strokeWidth={1.4} />
                <path d={clkMainPath} fill="none" stroke="#FACC15" strokeWidth={1.6} />
                <path d={activeClkPath} fill="none" stroke="#38BDF8" strokeWidth={1.5} />
                <path d={wrapPulsePath} fill="none" stroke="#F87171" strokeWidth={1.6} />
              </>
            )}
          </svg>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 font-mono">
          Shortcuts: Space (Manual Step) · R (Reset) · T (Traces) · P (Power)
        </p>
      </div>
    </aside>
  );
};
