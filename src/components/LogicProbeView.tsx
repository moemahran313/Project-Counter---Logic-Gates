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
      role: 'Quad AND (Dir & 101-Only Interlock)',
      pins: [
        { p: 'Pin 3 (1Y)', net: 'CLK_UP_RAW', sig: signals.cpuIn === 'CLK' ? 'CLK' : state.powerOn ? 'LOW' : 'OFF' },
        { p: 'Pin 6 (2Y)', net: 'CLK_DN_RAW', sig: signals.cpdIn === 'CLK' ? 'CLK' : state.powerOn ? 'LOW' : 'OFF' },
        { p: 'Pin 8 (3Y)', net: 'H_IS_1 (H0·/H3)', sig: state.powerOn ? (state.hundreds === 1 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 11 (4Y)', net: 'OVER_100 (H1·U0)', sig: signals.over100 },
      ],
    },
    {
      ref: 'U8',
      part: '74HC04N',
      role: 'Hex Inverter (Idle-HIGH Clocks & /H_Q3)',
      pins: [
        { p: 'Pin 2 (1Y)', net: '/DIR_SEL', sig: signals.dirSelInv },
        { p: 'Pin 4 (2Y)', net: 'CPU_IN → U4:5', sig: signals.cpuIn },
        { p: 'Pin 6 (3Y)', net: 'CPD_IN → U4:4', sig: signals.cpdIn },
        { p: 'Pin 8 (4Y)', net: '/H_Q3 → U7:10', sig: state.powerOn ? (signals.under0 === 'HIGH' ? 'LOW' : 'HIGH') : 'OFF' },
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
            Real-time pin logic levels across all discrete 74HC ICs plus Rev B silicon-verified 0–100 interlock architecture.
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
          <h2 className="text-sm font-semibold text-slate-100 mb-2">01. Glitch-Free Direction &amp; Switch Protection</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Because 74HC192 requires the inactive clock pin to stay HIGH, U7A/B + U8B/C drive <code className="font-mono text-slate-200">CPU_IN</code> and <code className="font-mono text-slate-200">CPD_IN</code> idle-HIGH so flipping SW3 never injects spurious counts. <code className="font-mono text-slate-200">R34/R35 (10kΩ)</code> pull-downs eliminate break-before-make floating states on SW2 and SW3.
          </p>
        </div>

        <div className="bg-[#111620] border border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-2">02. Audited 101 vs 999 Interlock (Zero Race)</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            At <code className="font-mono text-slate-200">999</code> underflow, both <code className="font-mono text-slate-200">H_Q0</code> and <code className="font-mono text-slate-200">U_Q0</code> are HIGH—which would falsely fire naive <code className="font-mono text-slate-200">MR</code> logic. Rev B uses <code className="font-mono text-slate-200">U8D (/H_Q3)</code> to interlock <code className="font-mono text-slate-200">U7C/D (OVER_100 = H_Q0 · /H_Q3 · U_Q0)</code> strictly OFF during 999, guaranteeing clean 1µs <code className="font-mono text-slate-200">/PL_ALL</code> loads to <code className="font-mono text-slate-200">100</code> and clean 1µs <code className="font-mono text-slate-200">MR_ALL</code> resets from <code className="font-mono text-slate-200">101 → 000</code>.
          </p>
        </div>

        <div className="bg-[#111620] border border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-semibold text-slate-100 mb-2">03. Protected 5V Rail, Debounce &amp; POR</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            <code className="font-mono text-slate-200">F1 (500mA PPTC)</code> and <code className="font-mono text-slate-200">D3 (1N5819)</code> protect all 12 CMOS ICs from reverse polarity with zero voltage drop. <code className="font-mono text-slate-200">R32/R33 (2.2kΩ)</code> limit tactile switch discharge spikes into <code className="font-mono text-slate-200">C5/C6 (100nF)</code>, while <code className="font-mono text-slate-200">R5/C6 → U2B</code> automatically fires a ~1ms Power-On Reset to <code className="font-mono text-slate-200">000</code>.
          </p>
        </div>
      </div>
    </div>
  );
};
