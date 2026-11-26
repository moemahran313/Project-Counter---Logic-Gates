import { BCD_TO_7SEG } from '../data/hardwareData';

export type SignalState = 'HIGH' | 'LOW' | 'CLK' | 'OFF';

export interface ScopeSample {
  btnRaw: number;     // 0..1 (shows contact bounce spikes on manual press)
  clkMain: number;    // 0 or 1
  cpuIn: number;      // 0 or 1 (idle HIGH)
  cpdIn: number;      // 0 or 1 (idle HIGH)
  mrPulse: number;    // 0 or 1 (active HIGH)
  plPulse: number;    // 0 or 1 (active LOW)
}

export interface CircuitState {
  // User controls
  powerOn: boolean;
  modeAuto: boolean;     // true = AUTO (SW2 HIGH), false = MANUAL (SW2 LOW)
  dirUp: boolean;        // true = UP (SW3 HIGH), false = DOWN (SW3 LOW)
  freqHz: number;        // 0.5 to 10.0 Hz (NE555 RV1)
  displayColor: 'red' | 'green';

  // Physical button states
  btnClkPressed: boolean;
  btnRstPressed: boolean;

  // Live counter registers (3 cascaded 74HC192s)
  hundreds: number;      // 0..9 (valid 0 or 1)
  tens: number;          // 0..9
  units: number;         // 0..9

  // Live clock & pulse signals
  clkAutoLevel: boolean;
  clkManualLevel: boolean;
  clkMainLevel: boolean;
  mrPulseActive: boolean;   // briefly true when MR_ALL fires (reset or 100->000 wrap)
  plPulseActive: boolean;   // briefly true when /PL_ALL fires (000->100 wrap)
  lastEvent: string;        // factual description of most recent logic transition
  bounceSuppressCount: number;

  // Rolling oscilloscope trace buffer
  scopeHistory: ScopeSample[];
}

export interface DerivedSignals {
  vcc: SignalState;
  gnd: SignalState;
  modeSel: SignalState;
  dirSel: SignalState;
  dirSelInv: SignalState;
  clkAuto: SignalState;
  clkManual: SignalState;
  clkMain: SignalState;
  cpuIn: SignalState;
  cpdIn: SignalState;
  u4Tcu: SignalState;
  u4Tcd: SignalState;
  u5Tcu: SignalState;
  u5Tcd: SignalState;
  over100: SignalState;
  under0: SignalState;
  mrAuto: SignalState;
  rstPulse: SignalState;
  mrAll: SignalState;
  plAll: SignalState;
  // BCD bits
  hBits: [boolean, boolean, boolean, boolean];
  tBits: [boolean, boolean, boolean, boolean];
  uBits: [boolean, boolean, boolean, boolean];
  // 7-segment outputs
  hSegs: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  tSegs: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  uSegs: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  // Status LEDs
  ledPwr: boolean;
  ledMode: boolean;
  ledClk: boolean;
  ledDir: boolean;
  // Computed NE555 RV1 resistance in kOhm for the current freqHz
  rv1Kohm: number;
  periodMs: number;
}

export function toBcdBits(val: number): [boolean, boolean, boolean, boolean] {
  const n = Math.max(0, Math.min(9, val));
  return [(n & 1) !== 0, (n & 2) !== 0, (n & 4) !== 0, (n & 8) !== 0];
}

/**
 * Computes NE555 potentiometer resistance RV1 (kOhm) for target frequency
 * using R2 = 3.3k, R3 = 3.3k, C3 = 15uF:
 * f = 1.44 / ((R2 + 2 * (R3 + RV1)) * C3)
 */
export function computeRv1Kohm(freqHz: number): number {
  const f = Math.max(0.46, Math.min(10.0, freqHz));
  const c3 = 15e-6;
  const r2 = 3300;
  const r3 = 3300;
  const rTotal = 1.44 / (f * c3);
  const rv1Ohms = Math.max(0, Math.min(100000, (rTotal - r2) / 2 - r3));
  return Math.round((rv1Ohms / 1000) * 10) / 10;
}

/**
 * Performs one exact 74HC192 + 74HC08/04/32/14 synchronous-boundary clock step.
 * Models the exact physical wraparound:
 * - UP: 099 -> 100 -> (transient 101 -> U7C OVER_100 -> 1us MR_ALL) -> 000
 * - DOWN: 001 -> 000 -> (transient 999 -> U7D UNDER_0 -> 1us /PL_ALL) -> 100
 */
export function stepCounterHardware(
  hundreds: number,
  tens: number,
  units: number,
  dirUp: boolean
): {
  hundreds: number;
  tens: number;
  units: number;
  firedMrWrap: boolean;
  firedPlWrap: boolean;
  eventText: string;
} {
  let h = hundreds;
  let t = tens;
  let u = units;

  if (dirUp) {
    // 74HC192 Count-Up cascade via /TCU
    u += 1;
    if (u > 9) {
      u = 0;
      t += 1;
      if (t > 9) {
        t = 0;
        h = (h + 1) % 10;
      }
    }
    // Audited U8D/U7C/U7D logic: H_IS_1 = H_Q0 AND NOT(H_Q3); OVER_100 = H_IS_1 AND U_Q0
    // Fires strictly on 101 (never on 999 where H_Q3=1) -> 1us MR_ALL resets all 3 ICs to 000
    const hQ0 = (h & 1) !== 0;
    const hQ3 = (h & 8) !== 0;
    const uQ0 = (u & 1) !== 0;
    const hIs1 = hQ0 && !hQ3;
    if (hIs1 && uQ0) {
      return {
        hundreds: 0,
        tens: 0,
        units: 0,
        firedMrWrap: true,
        firedPlWrap: false,
        eventText: '100 → [101] → U7C/D OVER_100 (H0·/H3·U0) → U9A MR_ALL (1µs) → 000',
      };
    }
    return {
      hundreds: h,
      tens: t,
      units: u,
      firedMrWrap: false,
      firedPlWrap: false,
      eventText: `UP edge on U4.CPU → ${h}${t}${u}`,
    };
  } else {
    // 74HC192 Count-Down cascade via /TCD
    u -= 1;
    if (u < 0) {
      u = 9;
      t -= 1;
      if (t < 0) {
        t = 9;
        h = h === 0 ? 9 : h - 1;
      }
    }
    // Audited UNDER_0: H_Q3 (U6:7) directly fires D2->U2E->/PL_ALL (1us) while U8D (/H_Q3=0) interlocks MR_ALL OFF!
    const hQ3 = (h & 8) !== 0;
    if (hQ3) {
      return {
        hundreds: 1,
        tens: 0,
        units: 0,
        firedMrWrap: false,
        firedPlWrap: true,
        eventText: '000 → [999] → U6:7 H_Q3 (U8D blocks MR) → U2E /PL_ALL (1µs) → 100',
      };
    }
    return {
      hundreds: h,
      tens: t,
      units: u,
      firedMrWrap: false,
      firedPlWrap: false,
      eventText: `DOWN edge on U4.CPD → ${h}${t}${u}`,
    };
  }
}

export function deriveCircuitSignals(state: CircuitState): DerivedSignals {
  const rv1Kohm = computeRv1Kohm(state.freqHz);
  const periodMs = Math.round(1000 / state.freqHz);

  if (!state.powerOn) {
    const offBits: [boolean, boolean, boolean, boolean] = [false, false, false, false];
    const offSegs: [boolean, boolean, boolean, boolean, boolean, boolean, boolean] = [
      false, false, false, false, false, false, false,
    ];
    return {
      vcc: 'OFF',
      gnd: 'OFF',
      modeSel: 'OFF',
      dirSel: 'OFF',
      dirSelInv: 'OFF',
      clkAuto: 'OFF',
      clkManual: 'OFF',
      clkMain: 'OFF',
      cpuIn: 'OFF',
      cpdIn: 'OFF',
      u4Tcu: 'OFF',
      u4Tcd: 'OFF',
      u5Tcu: 'OFF',
      u5Tcd: 'OFF',
      over100: 'OFF',
      under0: 'OFF',
      mrAuto: 'OFF',
      rstPulse: 'OFF',
      mrAll: 'OFF',
      plAll: 'OFF',
      hBits: offBits,
      tBits: offBits,
      uBits: offBits,
      hSegs: offSegs,
      tSegs: offSegs,
      uSegs: offSegs,
      ledPwr: false,
      ledMode: false,
      ledClk: false,
      ledDir: false,
      rv1Kohm,
      periodMs,
    };
  }

  const clkMain = state.modeAuto ? state.clkAutoLevel : state.clkManualLevel;
  const clkUpRaw = clkMain && state.dirUp;
  const clkDnRaw = clkMain && !state.dirUp;
  // U8B / U8C: Idle-HIGH active-LOW pulses into 74HC192 CPU / CPD
  const cpuHigh = !clkUpRaw;
  const cpdHigh = !clkDnRaw;

  // 74HC192 Terminal Count outputs (active-LOW when Q=9 & CPU=LOW, or Q=0 & CPD=LOW)
  const u4TcuLow = state.units === 9 && !cpuHigh;
  const u4TcdLow = state.units === 0 && !cpdHigh;
  const u5TcuLow = state.tens === 9 && u4TcuLow;
  const u5TcdLow = state.tens === 0 && u4TcdLow;

  const hBits = toBcdBits(state.hundreds);
  const tBits = toBcdBits(state.tens);
  const uBits = toBcdBits(state.units);

  const hSegs = BCD_TO_7SEG[state.hundreds] ?? BCD_TO_7SEG[0];
  const tSegs = BCD_TO_7SEG[state.tens] ?? BCD_TO_7SEG[0];
  const uSegs = BCD_TO_7SEG[state.units] ?? BCD_TO_7SEG[0];

  const sig = (val: boolean): SignalState => (val ? 'HIGH' : 'LOW');
  const clkSig = (active: boolean, isRunningPath: boolean): SignalState =>
    active ? 'CLK' : isRunningPath && state.modeAuto ? 'LOW' : 'LOW';

  return {
    vcc: 'HIGH',
    gnd: 'LOW',
    modeSel: sig(state.modeAuto),
    dirSel: sig(state.dirUp),
    dirSelInv: sig(!state.dirUp),
    clkAuto: state.clkAutoLevel ? 'CLK' : 'LOW',
    clkManual: state.clkManualLevel ? 'CLK' : 'LOW',
    clkMain: clkSig(clkMain, true),
    cpuIn: !cpuHigh ? 'CLK' : 'HIGH',
    cpdIn: !cpdHigh ? 'CLK' : 'HIGH',
    u4Tcu: u4TcuLow ? 'CLK' : 'HIGH',
    u4Tcd: u4TcdLow ? 'CLK' : 'HIGH',
    u5Tcu: u5TcuLow ? 'CLK' : 'HIGH',
    u5Tcd: u5TcdLow ? 'CLK' : 'HIGH',
    over100: state.mrPulseActive && !state.btnRstPressed ? 'HIGH' : 'LOW',
    under0: state.plPulseActive ? 'HIGH' : 'LOW',
    mrAuto: state.mrPulseActive && !state.btnRstPressed ? 'HIGH' : 'LOW',
    rstPulse: sig(state.btnRstPressed),
    mrAll: sig(state.mrPulseActive || state.btnRstPressed),
    plAll: sig(!state.plPulseActive), // Active-LOW!
    hBits,
    tBits,
    uBits,
    hSegs,
    tSegs,
    uSegs,
    ledPwr: true,
    ledMode: state.modeAuto,
    ledClk: clkMain,
    ledDir: state.dirUp,
    rv1Kohm,
    periodMs,
  };
}

export function createInitialScopeHistory(length = 72): ScopeSample[] {
  return Array.from({ length }, () => ({
    btnRaw: 1,
    clkMain: 0,
    cpuIn: 1,
    cpdIn: 1,
    mrPulse: 0,
    plPulse: 1,
  }));
}
