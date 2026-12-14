import { CircuitState, DerivedSignals, SignalState } from '../engine/circuitEngine';
import { PlacedComponent } from './pcbBoardData';

export type StageBackdrop = 'slate' | 'esd' | 'obsidian' | 'blueprint';

export interface ProbeInfo {
  net: string;
  signal: SignalState;
  detail: string;
}

const SEG_INDEX_MAP: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
  F: 5,
  G: 6,
};

export function getResistorBands(value: string): [string, string, string, string] {
  switch (value) {
    case '330R':
      return ['#EA580C', '#EA580C', '#7C2D12', '#CA8A04']; // Orange-Orange-Brown-Gold
    case '1k':
      return ['#7C2D12', '#111827', '#DC2626', '#CA8A04']; // Brown-Black-Red-Gold
    case '2.2k':
      return ['#DC2626', '#DC2626', '#DC2626', '#CA8A04']; // Red-Red-Red-Gold
    case '3.3k':
      return ['#EA580C', '#EA580C', '#DC2626', '#CA8A04']; // Orange-Orange-Red-Gold
    case '10k':
    default:
      return ['#7C2D12', '#111827', '#EA580C', '#CA8A04']; // Brown-Black-Orange-Gold
  }
}

export function getNetSignal(netName: string, state: CircuitState, signals: DerivedSignals): SignalState {
  if (netName === '+5V_IN' || netName === '+5V_FUSED') return 'HIGH';
  if (!state.powerOn) return 'OFF';

  switch (netName) {
    case 'VCC':
      return signals.vcc;
    case 'GND':
      return 'LOW';
    case 'LED1_A':
      return signals.ledPwr ? 'HIGH' : 'LOW';
    case 'LED2_A':
    case 'MODE_SEL':
      return signals.modeSel;
    case 'LED3_A':
    case 'CLK_MAIN':
      return signals.clkMain;
    case 'LED4_A':
    case 'DIR_SEL':
      return signals.dirSel;
    case '/DIR_SEL':
      return signals.dirSelInv;
    case 'CLK_AUTO':
    case 'TIM_CAP':
    case 'TIM_DISCH':
    case 'TIM_POT':
    case 'TIM_CONT':
      return signals.clkAuto;
    case 'CLK_MANUAL':
      return signals.clkManual;
    case 'BTN_CLK_RAW':
    case 'BTN_CLK_FILT':
      return state.btnClkPressed ? 'LOW' : 'HIGH';
    case 'BTN_RST_RAW':
    case 'BTN_RST_FILT':
      return state.btnRstPressed ? 'LOW' : 'HIGH';
    case 'RST_PULSE':
      return signals.rstPulse;
    case 'CLK_UP_RAW':
      return signals.clkMain === 'CLK' && state.dirUp ? 'CLK' : 'LOW';
    case 'CLK_DN_RAW':
      return signals.clkMain === 'CLK' && !state.dirUp ? 'CLK' : 'LOW';
    case 'CPU_IN':
      return signals.cpuIn;
    case 'CPD_IN':
      return signals.cpdIn;
    case 'U4_TCU':
      return signals.u4Tcu;
    case 'U4_TCD':
      return signals.u4Tcd;
    case 'U5_TCU':
      return signals.u5Tcu;
    case 'U5_TCD':
      return signals.u5Tcd;
    case '/H_Q3':
      return !signals.hBits[3] ? 'HIGH' : 'LOW';
    case 'H_IS_1':
      return signals.hBits[0] && !signals.hBits[3] ? 'HIGH' : 'LOW';
    case 'OVER_100':
    case 'STR_MR_RC':
    case 'MR_AUTO':
      return signals.over100;
    case '/MR_AUTO':
      return signals.mrAuto === 'HIGH' ? 'LOW' : 'HIGH';
    case 'MR_ALL':
      return signals.mrAll;
    case 'STR_PL_RC':
      return signals.under0;
    case '/PL_ALL':
      return signals.plAll;
    default:
      break;
  }

  // BCD bits: H_Q0..3, T_Q0..3, U_Q0..3
  if (netName.length === 4 && netName[1] === '_' && netName[2] === 'Q') {
    const bitIdx = parseInt(netName[3], 10);
    if (bitIdx >= 0 && bitIdx <= 3) {
      if (netName[0] === 'H') return signals.hBits[bitIdx] ? 'HIGH' : 'LOW';
      if (netName[0] === 'T') return signals.tBits[bitIdx] ? 'HIGH' : 'LOW';
      if (netName[0] === 'U') return signals.uBits[bitIdx] ? 'HIGH' : 'LOW';
    }
  }

  // 7-Segment drive & anode nets: DS1_A..G, DS1_DRV_A..G, DS2_..., DS3_...
  if (netName.startsWith('DS')) {
    const digit = netName[2];
    const segLetter = netName[netName.length - 1];
    const segIdx = SEG_INDEX_MAP[segLetter];
    if (segIdx !== undefined) {
      if (digit === '1') return signals.hSegs[segIdx] ? 'HIGH' : 'LOW';
      if (digit === '2') return signals.tSegs[segIdx] ? 'HIGH' : 'LOW';
      if (digit === '3') return signals.uSegs[segIdx] ? 'HIGH' : 'LOW';
    }
  }

  return 'LOW';
}

export function getNetDetail(netName: string, state: CircuitState): string {
  switch (netName) {
    case '+5V_IN':
      return 'J1 DC barrel jack input (+5V unregulated entry before F1 polyfuse)';
    case '+5V_FUSED':
      return '500mA PPTC protected 5V rail entering SW1 main power switch';
    case 'VCC':
      return 'Main +5V DC CMOS power distribution bus feeding U1–U12 & pull-ups';
    case 'GND':
      return 'Continuous B.Cu copper ground plane & M3 mounting holes';
    case 'CLK_AUTO':
      return `U1 NE555P Pin 3 astable clock output (${state.freqHz.toFixed(1)} Hz) → U3:3`;
    case 'CLK_MANUAL':
      return 'U2A 74HC14N debounced manual step pulse → U3:2 (74HC157 1A)';
    case 'MODE_SEL':
      return 'SW2 Auto/Manual selector → U3:1 (74HC157 S) & R6/LED2 (Yellow)';
    case 'CLK_MAIN':
      return 'U3:4 selected system clock → LED3 (Blue) & U7A/U7B direction gates';
    case 'DIR_SEL':
      return 'SW3 Up/Down selector → LED4 (Red), U8A inverter & U7A UP gate';
    case '/DIR_SEL':
      return 'U8A inverted direction select → U7B DOWN clock enable gate';
    case 'CPU_IN':
      return 'U8B idle-HIGH Count-Up clock → U4:5 (Units 74HC192 CPU)';
    case 'CPD_IN':
      return 'U8C idle-HIGH Count-Down clock → U4:4 (Units 74HC192 CPD)';
    case 'U4_TCU':
      return 'Units terminal carry (U4:12) → Tens Count-Up clock (U5:5)';
    case 'U4_TCD':
      return 'Units terminal borrow (U4:13) → Tens Count-Down clock (U5:4)';
    case 'U5_TCU':
      return 'Tens terminal carry (U5:12) → Hundreds Count-Up clock (U6:5)';
    case 'U5_TCD':
      return 'Tens terminal borrow (U5:13) → Hundreds Count-Down clock (U6:4)';
    case 'OVER_100':
      return 'U7D (H0·/H3·U0) detects transient 101 → D1/R30/C7 1µs MR stretcher';
    case 'MR_ALL':
      return 'U9A (MR_AUTO OR RST_PULSE) → U4, U5, U6 Pin 14 active-HIGH Master Reset';
    case '/PL_ALL':
      return 'U2E stretched active-LOW Parallel Load → U4, U5, U6 Pin 11 (loads 100)';
    case 'RST_PULSE':
      return 'U2B debounced BTN_RST / Power-On Reset pulse → U9A Pin 2';
    default:
      if (netName.startsWith('DS')) return `7-segment display anode bus (${netName})`;
      if (netName.includes('_Q')) return `4-bit BCD counter output bus (${netName})`;
      return `Routed 1-layer B.Cu copper net (${netName})`;
  }
}

export function getComponentDetail(comp: PlacedComponent, state: CircuitState, signals: DerivedSignals): ProbeInfo {
  const poweredSig: SignalState = state.powerOn ? 'HIGH' : 'OFF';
  switch (comp.ref) {
    case 'J1':
      return { net: 'J1 (PJ-002A 5V DC Jack)', signal: 'HIGH', detail: 'Center-positive 5.5×2.1mm 5V DC power input' };
    case 'F1':
      return { net: 'F1 (500mA PPTC Polyfuse)', signal: 'HIGH', detail: 'Resettable overcurrent protection in series with +5V input' };
    case 'SW1':
      return { net: 'SW1 (Main Power Switch)', signal: poweredSig, detail: `Click on PCB to toggle 5V rail · Currently ${state.powerOn ? 'ON (5.0V)' : 'OFF (0V)'}` };
    case 'SW2':
      return { net: 'SW2 (Clock Mode Switch)', signal: signals.modeSel, detail: `Click on PCB to toggle · Currently ${state.modeAuto ? 'AUTO (NE555)' : 'MANUAL (BTN_CLK)'}` };
    case 'SW3':
      return { net: 'SW3 (Direction Switch)', signal: signals.dirSel, detail: `Click on PCB to toggle · Currently ${state.dirUp ? 'UP (000→100)' : 'DOWN (100→000)'}` };
    case 'RV1':
      return { net: `RV1 (100kΩ Speed Trimmer · ${signals.rv1Kohm.toFixed(1)} kΩ)`, signal: signals.clkAuto, detail: `Click on PCB to step NE555 preset · Currently ${state.freqHz.toFixed(1)} Hz` };
    case 'BTN_CLK':
      return { net: 'BTN_CLK (Manual Step Push Button)', signal: signals.clkManual, detail: 'Press on PCB to inject single debounced clock pulse (in Manual mode)' };
    case 'BTN_RST':
      return { net: 'BTN_RST (Master Reset Push Button)', signal: signals.rstPulse, detail: 'Press on PCB to force U4, U5, U6 asynchronously to 000' };
    case 'U1':
      return { net: 'U1 (NE555P Astable Timer)', signal: signals.clkAuto, detail: `Generating ${state.freqHz.toFixed(1)} Hz square wave on Pin 3 (CLK_AUTO)` };
    case 'U2':
      return { net: 'U2 (74HC14N Hex Schmitt Trigger)', signal: poweredSig, detail: 'U2A/B debounce buttons + POR; U2C–E stretch MR & /PL pulses to 1µs' };
    case 'U3':
      return { net: 'U3 (74HC157N Quad 2:1 Mux)', signal: signals.clkMain, detail: `Routes ${state.modeAuto ? 'NE555 CLK_AUTO' : 'BTN_CLK MANUAL'} to CLK_MAIN (Pin 4)` };
    case 'U4':
      return { net: `U4 (74HC192N Units Counter = ${state.units})`, signal: poweredSig, detail: `BCD=${signals.uBits.map((b) => (b ? '1' : '0')).reverse().join('')} · Preset D=0000` };
    case 'U5':
      return { net: `U5 (74HC192N Tens Counter = ${state.tens})`, signal: poweredSig, detail: `BCD=${signals.tBits.map((b) => (b ? '1' : '0')).reverse().join('')} · Preset D=0000` };
    case 'U6':
      return { net: `U6 (74HC192N Hundreds Counter = ${state.hundreds})`, signal: poweredSig, detail: `BCD=${signals.hBits.map((b) => (b ? '1' : '0')).reverse().join('')} · Preset D0=VCC (loads 1)` };
    case 'U7':
      return { net: 'U7 (74HC08N Quad AND Gate)', signal: poweredSig, detail: 'U7A/B direction clock gating · U7C/D strict 101 OVER_100 detector' };
    case 'U8':
      return { net: 'U8 (74HC04N Hex Inverter)', signal: poweredSig, detail: 'U8A /DIR · U8B/C idle-HIGH CPU/CPD · U8D /H_Q3 999 interlock' };
    case 'U9':
      return { net: 'U9 (74HC32N Quad OR Gate)', signal: signals.mrAll, detail: 'U9A combines MR_AUTO OR RST_PULSE → MR_ALL reset bus' };
    case 'U10':
      return { net: `U10 (74HC4511N Units Driver · Digit ${state.units})`, signal: poweredSig, detail: 'BCD-to-7-Segment latch/decoder driving DS3 via R23–R29 (330Ω)' };
    case 'U11':
      return { net: `U11 (74HC4511N Tens Driver · Digit ${state.tens})`, signal: poweredSig, detail: 'BCD-to-7-Segment latch/decoder driving DS2 via R16–R22 (330Ω)' };
    case 'U12':
      return { net: `U12 (74HC4511N Hundreds Driver · Digit ${state.hundreds})`, signal: poweredSig, detail: 'BCD-to-7-Segment latch/decoder driving DS1 via R9–R15 (330Ω)' };
    case 'DS1':
      return { net: `DS1 (5161AS Hundreds = ${state.powerOn ? state.hundreds : '-'})`, signal: poweredSig, detail: 'Common-Cathode 7-Segment LED display driven by U12' };
    case 'DS2':
      return { net: `DS2 (5161AS Tens = ${state.powerOn ? state.tens : '-'})`, signal: poweredSig, detail: 'Common-Cathode 7-Segment LED display driven by U11' };
    case 'DS3':
      return { net: `DS3 (5161AS Units = ${state.powerOn ? state.units : '-'})`, signal: poweredSig, detail: 'Common-Cathode 7-Segment LED display driven by U10' };
    case 'LED1':
      return { net: 'LED1 (Green Power Indicator)', signal: signals.ledPwr ? 'HIGH' : 'OFF', detail: '5V VCC rail indicator through R1 (330Ω)' };
    case 'LED2':
      return { net: 'LED2 (Yellow Auto Mode LED)', signal: signals.ledMode ? 'HIGH' : 'LOW', detail: `Lit when SW2 is in AUTO mode (${state.modeAuto ? 'ON' : 'OFF'})` };
    case 'LED3':
      return { net: 'LED3 (Blue Clock Pulse LED)', signal: signals.clkMain, detail: 'Flashes in sync with active CLK_MAIN pulses' };
    case 'LED4':
      return { net: 'LED4 (Red Count-Up Indicator)', signal: signals.ledDir ? 'HIGH' : 'LOW', detail: `Lit when SW3 is UP (${state.dirUp ? 'ON' : 'OFF'})` };
    default:
      return {
        net: `${comp.ref} (${comp.value})`,
        signal: poweredSig,
        detail: `${comp.footprint.split(':')[1] ?? comp.footprint} · Nets: ${Object.values(comp.pins).filter(Boolean).join(', ')}`,
      };
  }
}
