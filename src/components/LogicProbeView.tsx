import React from 'react';
import { CircuitState, DerivedSignals, SignalState } from '../engine/circuitEngine';

interface LogicProbeViewProps {
  state: CircuitState;
  signals: DerivedSignals;
}

function fmtSig(s: SignalState): { label: string; cls: string } {
  switch (s) {
    case 'HIGH':
      return { label: 'HIGH (5V)', cls: 'text-red-400' };
    case 'LOW':
      return { label: 'LOW (0V)', cls: 'text-blue-400' };
    case 'CLK':
      return { label: 'PULSE', cls: 'text-yellow-300' };
    default:
      return { label: 'OFF', cls: 'text-slate-500' };
  }
}

export const LogicProbeView: React.FC<LogicProbeViewProps> = ({ state, signals }) => {
  const countNum = state.hundreds * 100 + state.tens * 10 + state.units;

  const icCards: Array<{
    ref: string;
    part: string;
    role: string;
    pins: Array<{ p: string; net: string; sig: SignalState }>;
  }> = [
    {
      ref: 'U1',
      part: 'NE555P',
      role: 'Astable Auto Clock',
      pins: [
        { p: 'Pin 3 (OUT)', net: 'CLK_AUTO', sig: signals.clkAuto },
        { p: 'Pin 5 (CONT)', net: 'C4 10nF→GND', sig: state.powerOn ? ('HIGH' as SignalState) : ('OFF' as SignalState) },
        { p: 'Freq / RV1', net: `${state.freqHz.toFixed(1)} Hz / ${signals.rv1Kohm} kΩ`, sig: signals.vcc },
      ],
    },
    {
      ref: 'U2',
      part: '74HC14N',
      role: 'Schmitt Debounce & Pulse Stretch',
      pins: [
        { p: 'Pin 2 (1Y)', net: 'CLK_MANUAL', sig: signals.clkManual },
        { p: 'Pin 4 (2Y)', net: 'RST_PULSE', sig: signals.rstPulse },
        { p: 'Pin 8 (4Y)', net: 'MR_AUTO', sig: signals.mrAuto },
        { p: 'Pin 10 (5Y)', net: '/PL_ALL', sig: signals.plAll },
      ],
    },
    {
      ref: 'U3',
      part: '74HC157N',
      role: '2-to-1 Clock Multiplexer',
      pins: [
        { p: 'Pin 1 (S)', net: 'MODE_SEL', sig: signals.modeSel },
        { p: 'Pin 2 (1A)', net: 'CLK_MANUAL', sig: signals.clkManual },
        { p: 'Pin 3 (1B)', net: 'CLK_AUTO', sig: signals.clkAuto },
        { p: 'Pin 4 (1Y)', net: 'CLK_MAIN', sig: signals.clkMain },
      ],
    },
    {
      ref: 'U7',
      part: '74HC08N',
      role: 'Quad AND (Dir & Boundary Detect)',
      pins: [
        { p: 'Pin 3 (1Y)', net: 'CLK_UP_RAW', sig: signals.cpuIn === 'CLK' ? ('CLK' as SignalState) : state.powerOn ? ('LOW' as SignalState) : ('OFF' as SignalState) },
        { p: 'Pin 6 (2Y)', net: 'CLK_DN_RAW', sig: signals.cpdIn === 'CLK' ? ('CLK' as SignalState) : state.powerOn ? ('LOW' as SignalState) : ('OFF' as SignalState) },
        { p: 'Pin 8 (3Y)', net: 'OVER_100 (H0·U0)', sig: signals.over100 },
        { p: 'Pin 11 (4Y)', net: 'UNDER_0 (H3·H0)', sig: signals.under0 },
      ],
    },
    {
      ref: 'U8',
      part: '74HC04N',
      role: 'Hex Inverter (Idle-HIGH Clocks)',
      pins: [
        { p: 'Pin 2 (1Y)', net: '/DIR_SEL', sig: signals.dirSelInv },
        { p: 'Pin 4 (2Y)', net: 'CPU_IN → U4:5', sig: signals.cpuIn },
        { p: 'Pin 6 (3Y)', net: 'CPD_IN → U4:4', sig: signals.cpdIn },
      ],
    },
    {
      ref: 'U9',
      part: '74HC32N',
      role: 'Quad OR (Master Reset Merge)',
      pins: [
        { p: 'Pin 1 (1A)', net: 'MR_AUTO', sig: signals.mrAuto },
        { p: 'Pin 2 (1B)', net: 'RST_PULSE', sig: signals.rstPulse },
        { p: 'Pin 3 (1Y)', net: 'MR_ALL → U4–U6', sig: signals.mrAll },
      ],
    },
    {
      ref: 'U4',
      part: '74HC192N',
      role: `Units Counter (Digit = ${state.powerOn ? state.units : '-'})`,
      pins: [
        { p: 'Q3..Q0', net: signals.uBits.map((b) => (b ? '1' : '0')).reverse().join(''), sig: state.powerOn ? (state.units > 0 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 12 (/TCU)', net: 'U4_TCU → U5:5', sig: signals.u4Tcu },
        { p: 'Pin 13 (/TCD)', net: 'U4_TCD → U5:4', sig: signals.u4Tcd },
        { p: 'Preset D3..D0', net: '0000 (GND)', sig: signals.gnd },
      ],
    },
    {
      ref: 'U5',
      part: '74HC192N',
      role: `Tens Counter (Digit = ${state.powerOn ? state.tens : '-'})`,
      pins: [
        { p: 'Q3..Q0', net: signals.tBits.map((b) => (b ? '1' : '0')).reverse().join(''), sig: state.powerOn ? (state.tens > 0 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 12 (/TCU)', net: 'U5_TCU → U6:5', sig: signals.u5Tcu },
        { p: 'Pin 13 (/TCD)', net: 'U5_TCD → U6:4', sig: signals.u5Tcd },
        { p: 'Preset D3..D0', net: '0000 (GND)', sig: signals.gnd },
      ],
    },
    {
      ref: 'U6',
      part: '74HC192N',
      role: `Hundreds Counter (Digit = ${state.powerOn ? state.hundreds : '-'})`,
      pins: [
        { p: 'Q3..Q0', net: signals.hBits.map((b) => (b ? '1' : '0')).reverse().join(''), sig: state.powerOn ? (state.hundreds > 0 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 14 (MR)', net: 'MR_ALL', sig: signals.mrAll },
        { p: 'Pin 11 (/PL)', net: '/PL_ALL', sig: signals.plAll },
        { p: 'Preset D3..D0', net: '0001 (D0=VCC)', sig: signals.vcc },
      ],
    },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-col gap-8">
      {/* Header & Live Count Context */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">Live IC Logic Probe &amp; Timing Architecture</h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time pin logic levels across all discrete 74HC ICs plus glitch-free 0–100 boundary design verification.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-300">
          <span>Count: <strong className="text-amber-400 text-sm">{state.powerOn ? String(countNum).padStart(3, '0') : 'OFF'}</strong></span>
          <span className="text-slate-600">·</span>
          <span>Mode: {state.modeAuto ? 'AUTO' : 'MANUAL'}</span>
          <span className="text-slate-600">·</span>
          <span>Dir: {state.dirUp ? 'UP' : 'DOWN'}</span>
        </div>
      </div>

      {/* Live IC State Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {icCards.map((ic) => (
          <div key={ic.ref} className="bg-[#111620] border border-slate-800 rounded-lg p-4">
            <div className="flex items-baseline justify-between gap-2 pb-3 mb-3 border-b border-slate-800/80">
              <div>
                <span className="font-mono text-sm font-semibold text-amber-400">{ic.ref}</span>
                <span className="mx-2 text-slate-600">·</span>
                <span className="font-mono text-sm font-semibold text-slate-100">{ic.part}</span>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-3">{ic.role}</p>
            <div className="flex flex-col gap-2">
              {ic.pins.map((row) => {
                const f = fmtSig(row.sig);
                return (
                  <div key={row.p} className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="text-slate-400">{row.p}</span>
                    <span className="text-slate-300 truncate">{row.net}</span>
                    <span className={`font-semibold shrink-0 ${f.cls}`}>{f.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Hardware Reliability & Glitch-Free Engineering Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 pt-2">
        <div className="bg-[#111620] border border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-2">01. Glitch-Free Direction Gating</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            The 74HC192 requires the inactive clock pin (<code className="font-mono text-slate-200">CPU</code> or <code className="font-mono text-slate-200">CPD</code>) to remain strictly HIGH. By gating <code className="font-mono text-slate-200">CPU_IN = NOT(CLK_MAIN · DIR)</code> and <code className="font-mono text-slate-200">CPD_IN = NOT(CLK_MAIN · /DIR)</code> via U7 (74HC08) and U8 (74HC04), both pins idle HIGH whenever <code className="font-mono text-slate-200">CLK_MAIN</code> is LOW—preventing spurious ±1 counts when flipping SW3.
          </p>
        </div>

        <div className="bg-[#111620] border border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-2">02. Exact 0–100 Wraparound (Zero Race)</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Counting UP holds <code className="font-mono text-slate-200">100</code> solidly on the display. On the next UP edge, the transient <code className="font-mono text-slate-200">101</code> state activates U7C (<code className="font-mono text-slate-200">H_Q0 · U_Q0</code>), firing a diode-RC 1µs pulse through U2C/U2D and U9A into <code className="font-mono text-slate-200">MR_ALL</code>—deterministically clearing U4–U6 to <code className="font-mono text-slate-200">000</code>. Counting DOWN from <code className="font-mono text-slate-200">000</code> triggers <code className="font-mono text-slate-200">999</code> (<code className="font-mono text-slate-200">H_Q3 · H_Q0</code> on U7D), pulsing <code className="font-mono text-slate-200">/PL_ALL</code> LOW for 1µs to parallel-load <code className="font-mono text-slate-200">0001 0000 0000</code> (<code className="font-mono text-slate-200">100</code>).
          </p>
        </div>

        <div className="bg-[#111620] border border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-2">03. Hardware Debounce &amp; Power-On Reset</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Mechanical tactile contacts bounce for 2–10 ms. <code className="font-mono text-slate-200">R4 (10kΩ)</code> and <code className="font-mono text-slate-200">C5 (100nF)</code> low-pass filter contact chatter before entering U2A (74HC14 Schmitt Trigger, ~0.9V hysteresis), guaranteeing strictly +1 or −1 step per press. The identical RC network on <code className="font-mono text-slate-200">BTN_RST</code> (<code className="font-mono text-slate-200">R5/C6</code>) holds U2B output HIGH for ~1 ms on 5V power-up, providing automatic Power-On Reset to <code className="font-mono text-slate-200">000</code>.
          </p>
        </div>
      </div>
    </div>
  );
};
