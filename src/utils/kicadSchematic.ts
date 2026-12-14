import { buildKicadSingleLayerNetData, buildPlacedComponents, PlacedComponent } from './kicadExporter';

/**
 * KiCad 8/9 Simulation-Ready Schematic (.kicad_sch), XSPICE/ngspice Model Library (.lib),
 * and Pre-Configured Simulator Workbook (.wbk) Generator.
 *
 * Strictly 100% pin-to-net parity with the 1-Layer Bottom-Only (B.Cu + JMP1..N) PCB.
 */

const ROOT_SCH_UUID = '7b2a4e10-9c3d-4f81-a6e2-01003d5c0001';
const PROJECT_NAME_3D = 'logicbench_0_100_3d';
const SPICE_LIB_FILE = 'logicbench_0_100_3d.lib';

function createSchUuidGenerator() {
  let seq = 1;
  return (tag: string): string => {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    const key = `${tag}#${seq++}`;
    for (let i = 0; i < key.length; i++) {
      const ch = key.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 0x01000193);
      h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
    }
    const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const p2 = ((h2 >>> 16) & 0xffff).toString(16).padStart(4, '0');
    const p3 = (0x4000 | (h2 & 0x0fff)).toString(16).padStart(4, '0');
    const p4 = (0x8000 | (((h1 ^ h2) >>> 16) & 0x3fff)).toString(16).padStart(4, '0');
    const p5 = `${((h1 + seq) >>> 0).toString(16).padStart(8, '0')}${(seq & 0xffff).toString(16).padStart(4, '0')}`;
    return `${p1}-${p2}-${p3}-${p4}-${p5}`;
  };
}

function fmt(n: number): string {
  const r = Math.round(n * 1000) / 1000;
  return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

interface LibPinDef {
  num: string;
  name: string;
  side: 'left' | 'right' | 'top' | 'bottom';
  /** Library coordinates (Y-UP in KiCad lib_symbols) */
  lx: number;
  ly: number;
  length: number;
  elecType: 'input' | 'output' | 'bidirectional' | 'passive' | 'power_in' | 'power_out' | 'unspecified';
}

interface LibSymbolDef {
  libId: string;
  shortName: string;
  refPrefix: string;
  pins: LibPinDef[];
  /** Body half-dimensions for box/passive graphics */
  bodyKind:
    | 'ic'
    | 'res_h'
    | 'cap_v'
    | 'cap_pol_v'
    | 'diode_h'
    | 'led_h'
    | 'fuse_h'
    | 'barrel'
    | 'sw_spdt'
    | 'sw_push'
    | 'pot'
    | 'vdc'
    | 'jumper_h';
  boxHalfW?: number;
  boxHalfH?: number;
  refOffset: [number, number]; // lib Y-UP offsets
  valOffset: [number, number];
}

function makeDipSymbol(
  libId: string,
  shortName: string,
  leftPins: Array<[string, string, LibPinDef['elecType']]>,
  rightPins: Array<[string, string, LibPinDef['elecType']]>,
  boxHalfW = 10.16
): LibSymbolDef {
  const rows = Math.max(leftPins.length, rightPins.length);
  const pitch = 2.54;
  const span = (rows - 1) * pitch;
  const topY = Math.round((span / 2) / 1.27) * 1.27;
  const boxHalfH = topY + 2.54;
  const pinLen = 3.81;

  const pins: LibPinDef[] = [];
  leftPins.forEach(([num, name, elecType], idx) => {
    pins.push({
      num,
      name,
      side: 'left',
      lx: -(boxHalfW + pinLen),
      ly: topY - idx * pitch,
      length: pinLen,
      elecType,
    });
  });
  rightPins.forEach(([num, name, elecType], idx) => {
    pins.push({
      num,
      name,
      side: 'right',
      lx: boxHalfW + pinLen,
      ly: topY - idx * pitch,
      length: pinLen,
      elecType,
    });
  });

  return {
    libId,
    shortName,
    refPrefix: shortName.startsWith('SEG7') ? 'DS' : 'U',
    pins,
    bodyKind: 'ic',
    boxHalfW,
    boxHalfH,
    refOffset: [0, boxHalfH + 2.54],
    valOffset: [0, -(boxHalfH + 2.54)],
  };
}

function buildLibraryDefs(): Map<string, LibSymbolDef> {
  const defs: LibSymbolDef[] = [
    // Horizontal Resistor (2 pins: 1 left, 2 right)
    {
      libId: 'LogicBench:R_Horiz',
      shortName: 'R_Horiz',
      refPrefix: 'R',
      bodyKind: 'res_h',
      pins: [
        { num: '1', name: '~', side: 'left', lx: -5.08, ly: 0, length: 2.54, elecType: 'passive' },
        { num: '2', name: '~', side: 'right', lx: 5.08, ly: 0, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [0, 2.54],
      valOffset: [0, -2.54],
    },
    // Vertical Non-Polarized Capacitor (1 top, 2 bottom)
    {
      libId: 'LogicBench:C_Vert',
      shortName: 'C_Vert',
      refPrefix: 'C',
      bodyKind: 'cap_v',
      pins: [
        { num: '1', name: '~', side: 'top', lx: 0, ly: 3.81, length: 2.54, elecType: 'passive' },
        { num: '2', name: '~', side: 'bottom', lx: 0, ly: -3.81, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [3.81, 1.27],
      valOffset: [3.81, -1.27],
    },
    // Vertical Polarized Capacitor (1 top +, 2 bottom -)
    {
      libId: 'LogicBench:CP_Vert',
      shortName: 'CP_Vert',
      refPrefix: 'C',
      bodyKind: 'cap_pol_v',
      pins: [
        { num: '1', name: '+', side: 'top', lx: 0, ly: 3.81, length: 2.54, elecType: 'passive' },
        { num: '2', name: '-', side: 'bottom', lx: 0, ly: -3.81, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [3.81, 1.27],
      valOffset: [3.81, -1.27],
    },
    // Horizontal Diode (Pin 1 = K on right, Pin 2 = A on left — matches PCB footprints!)
    {
      libId: 'LogicBench:D_Horiz',
      shortName: 'D_Horiz',
      refPrefix: 'D',
      bodyKind: 'diode_h',
      pins: [
        { num: '2', name: 'A', side: 'left', lx: -5.08, ly: 0, length: 3.81, elecType: 'passive' },
        { num: '1', name: 'K', side: 'right', lx: 5.08, ly: 0, length: 3.81, elecType: 'passive' },
      ],
      refOffset: [0, 2.54],
      valOffset: [0, -2.54],
    },
    // Horizontal LED (Pin 2 = A on left, Pin 1 = K on right — matches PCB footprints!)
    {
      libId: 'LogicBench:LED_Horiz',
      shortName: 'LED_Horiz',
      refPrefix: 'LED',
      bodyKind: 'led_h',
      pins: [
        { num: '2', name: 'A', side: 'left', lx: -5.08, ly: 0, length: 3.81, elecType: 'passive' },
        { num: '1', name: 'K', side: 'right', lx: 5.08, ly: 0, length: 3.81, elecType: 'passive' },
      ],
      refOffset: [0, 3.81],
      valOffset: [0, -2.54],
    },
    // Horizontal Top Wire Jumper (1 mOhm SPICE zero-ohm bridge for single-layer PCB)
    {
      libId: 'LogicBench:Wire_Jumper',
      shortName: 'Wire_Jumper',
      refPrefix: 'JMP',
      bodyKind: 'jumper_h',
      pins: [
        { num: '1', name: '~', side: 'left', lx: -5.08, ly: 0, length: 2.54, elecType: 'passive' },
        { num: '2', name: '~', side: 'right', lx: 5.08, ly: 0, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [0, 2.54],
      valOffset: [0, -2.54],
    },
    // Horizontal PPTC Fuse
    {
      libId: 'LogicBench:Fuse_Horiz',
      shortName: 'Fuse_Horiz',
      refPrefix: 'F',
      bodyKind: 'fuse_h',
      pins: [
        { num: '1', name: '~', side: 'left', lx: -5.08, ly: 0, length: 2.54, elecType: 'passive' },
        { num: '2', name: '~', side: 'right', lx: 5.08, ly: 0, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [0, 2.54],
      valOffset: [0, -2.54],
    },
    // 5V DC Barrel Jack (3 pins)
    {
      libId: 'LogicBench:Barrel_Jack',
      shortName: 'Barrel_Jack',
      refPrefix: 'J',
      bodyKind: 'barrel',
      boxHalfW: 5.08,
      boxHalfH: 5.08,
      pins: [
        { num: '1', name: '+5V', side: 'right', lx: 7.62, ly: 2.54, length: 2.54, elecType: 'power_out' },
        { num: '2', name: 'GND', side: 'right', lx: 7.62, ly: 0, length: 2.54, elecType: 'passive' },
        { num: '3', name: 'SW', side: 'right', lx: 7.62, ly: -2.54, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [0, 7.62],
      valOffset: [0, -7.62],
    },
    // SPDT Slide Switch (3 pins: 1 top-left, 3 bottom-left, 2 common right)
    {
      libId: 'LogicBench:SW_SPDT',
      shortName: 'SW_SPDT',
      refPrefix: 'SW',
      bodyKind: 'sw_spdt',
      boxHalfW: 5.08,
      boxHalfH: 3.81,
      pins: [
        { num: '1', name: 'A', side: 'left', lx: -7.62, ly: 2.54, length: 2.54, elecType: 'passive' },
        { num: '3', name: 'B', side: 'left', lx: -7.62, ly: -2.54, length: 2.54, elecType: 'passive' },
        { num: '2', name: 'COM', side: 'right', lx: 7.62, ly: 0, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [0, 6.35],
      valOffset: [0, -6.35],
    },
    // 4-Pin Tactile Push Button (1 & 2 left, 3 & 4 right)
    {
      libId: 'LogicBench:SW_Push4',
      shortName: 'SW_Push4',
      refPrefix: 'BTN',
      bodyKind: 'sw_push',
      boxHalfW: 5.08,
      boxHalfH: 3.81,
      pins: [
        { num: '1', name: '1', side: 'left', lx: -7.62, ly: 2.54, length: 2.54, elecType: 'passive' },
        { num: '2', name: '2', side: 'left', lx: -7.62, ly: -2.54, length: 2.54, elecType: 'passive' },
        { num: '3', name: '3', side: 'right', lx: 7.62, ly: 2.54, length: 2.54, elecType: 'passive' },
        { num: '4', name: '4', side: 'right', lx: 7.62, ly: -2.54, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [0, 6.35],
      valOffset: [0, -6.35],
    },
    // 3-Pin Linear Potentiometer
    {
      libId: 'LogicBench:R_Pot',
      shortName: 'R_Pot',
      refPrefix: 'RV',
      bodyKind: 'pot',
      boxHalfW: 5.08,
      boxHalfH: 3.81,
      pins: [
        { num: '1', name: 'CW', side: 'left', lx: -7.62, ly: 2.54, length: 2.54, elecType: 'passive' },
        { num: '2', name: 'WIP', side: 'right', lx: 7.62, ly: 0, length: 2.54, elecType: 'passive' },
        { num: '3', name: 'CCW', side: 'left', lx: -7.62, ly: -2.54, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [0, 6.35],
      valOffset: [0, -6.35],
    },
    // Simulation DC Voltage Source (on_board no, in_bom no)
    {
      libId: 'Simulation_SPICE:VDC',
      shortName: 'VDC',
      refPrefix: 'V',
      bodyKind: 'vdc',
      pins: [
        { num: '1', name: '+', side: 'top', lx: 0, ly: 5.08, length: 2.54, elecType: 'passive' },
        { num: '2', name: '-', side: 'bottom', lx: 0, ly: -5.08, length: 2.54, elecType: 'passive' },
      ],
      refOffset: [5.08, 1.27],
      valOffset: [5.08, -1.27],
    },
    // NE555P Timer (DIP-8)
    makeDipSymbol(
      'LogicBench:NE555P',
      'NE555P',
      [
        ['8', 'VCC', 'power_in'],
        ['4', '/RST', 'input'],
        ['7', 'DISCH', 'output'],
        ['6', 'THRS', 'input'],
        ['2', 'TRIG', 'input'],
      ],
      [
        ['3', 'OUT', 'output'],
        ['5', 'CONT', 'input'],
        ['1', 'GND', 'power_in'],
      ],
      8.89
    ),
    // 74HC14N Hex Schmitt Inverter (DIP-14)
    makeDipSymbol(
      'LogicBench:74HC14N',
      '74HC14N',
      [
        ['14', 'VCC', 'power_in'],
        ['1', '1A', 'input'],
        ['3', '2A', 'input'],
        ['5', '3A', 'input'],
        ['9', '4A', 'input'],
        ['11', '5A', 'input'],
        ['13', '6A', 'input'],
      ],
      [
        ['7', 'GND', 'power_in'],
        ['2', '1Y', 'output'],
        ['4', '2Y', 'output'],
        ['6', '3Y', 'output'],
        ['8', '4Y', 'output'],
        ['10', '5Y', 'output'],
        ['12', '6Y', 'output'],
      ],
      8.89
    ),
    // 74HC157N Quad 2-to-1 Multiplexer (DIP-16)
    makeDipSymbol(
      'LogicBench:74HC157N',
      '74HC157N',
      [
        ['16', 'VCC', 'power_in'],
        ['1', 'SEL', 'input'],
        ['15', '/E', 'input'],
        ['2', '1A', 'input'],
        ['3', '1B', 'input'],
        ['5', '2A', 'input'],
        ['6', '2B', 'input'],
        ['11', '3A', 'input'],
        ['10', '3B', 'input'],
        ['14', '4A', 'input'],
        ['13', '4B', 'input'],
      ],
      [
        ['8', 'GND', 'power_in'],
        ['4', '1Y', 'output'],
        ['7', '2Y', 'output'],
        ['9', '3Y', 'output'],
        ['12', '4Y', 'output'],
      ],
      8.89
    ),
    // 74HC192N Synchronous BCD Up/Down Counter (DIP-16)
    makeDipSymbol(
      'LogicBench:74HC192N',
      '74HC192N',
      [
        ['16', 'VCC', 'power_in'],
        ['5', 'CPU', 'input'],
        ['4', 'CPD', 'input'],
        ['14', 'MR', 'input'],
        ['11', '/PL', 'input'],
        ['15', 'P0', 'input'],
        ['1', 'P1', 'input'],
        ['10', 'P2', 'input'],
        ['9', 'P3', 'input'],
      ],
      [
        ['8', 'GND', 'power_in'],
        ['3', 'Q0', 'output'],
        ['2', 'Q1', 'output'],
        ['6', 'Q2', 'output'],
        ['7', 'Q3', 'output'],
        ['12', '/TCU', 'output'],
        ['13', '/TCD', 'output'],
      ],
      10.16
    ),
    // 74HC04N Hex Inverter (DIP-14)
    makeDipSymbol(
      'LogicBench:74HC04N',
      '74HC04N',
      [
        ['14', 'VCC', 'power_in'],
        ['1', '1A', 'input'],
        ['3', '2A', 'input'],
        ['5', '3A', 'input'],
        ['9', '4A', 'input'],
        ['11', '5A', 'input'],
        ['13', '6A', 'input'],
      ],
      [
        ['7', 'GND', 'power_in'],
        ['2', '1Y', 'output'],
        ['4', '2Y', 'output'],
        ['6', '3Y', 'output'],
        ['8', '4Y', 'output'],
        ['10', '5Y', 'output'],
        ['12', '6Y', 'output'],
      ],
      8.89
    ),
    // 74HC08N Quad 2-Input AND (DIP-14)
    makeDipSymbol(
      'LogicBench:74HC08N',
      '74HC08N',
      [
        ['14', 'VCC', 'power_in'],
        ['1', '1A', 'input'],
        ['2', '1B', 'input'],
        ['4', '2A', 'input'],
        ['5', '2B', 'input'],
        ['9', '3A', 'input'],
        ['10', '3B', 'input'],
        ['12', '4A', 'input'],
        ['13', '4B', 'input'],
      ],
      [
        ['7', 'GND', 'power_in'],
        ['3', '1Y', 'output'],
        ['6', '2Y', 'output'],
        ['8', '3Y', 'output'],
        ['11', '4Y', 'output'],
      ],
      8.89
    ),
    // 74HC32N Quad 2-Input OR (DIP-14)
    makeDipSymbol(
      'LogicBench:74HC32N',
      '74HC32N',
      [
        ['14', 'VCC', 'power_in'],
        ['1', '1A', 'input'],
        ['2', '1B', 'input'],
        ['4', '2A', 'input'],
        ['5', '2B', 'input'],
        ['9', '3A', 'input'],
        ['10', '3B', 'input'],
        ['12', '4A', 'input'],
        ['13', '4B', 'input'],
      ],
      [
        ['7', 'GND', 'power_in'],
        ['3', '1Y', 'output'],
        ['6', '2Y', 'output'],
        ['8', '3Y', 'output'],
        ['11', '4Y', 'output'],
      ],
      8.89
    ),
    // 74HC4511N BCD-to-7-Segment Decoder (DIP-16)
    makeDipSymbol(
      'LogicBench:74HC4511N',
      '74HC4511N',
      [
        ['16', 'VCC', 'power_in'],
        ['7', 'D0', 'input'],
        ['1', 'D1', 'input'],
        ['2', 'D2', 'input'],
        ['6', 'D3', 'input'],
        ['3', '/LT', 'input'],
        ['4', '/BI', 'input'],
        ['5', 'LE', 'input'],
      ],
      [
        ['8', 'GND', 'power_in'],
        ['13', 'a', 'output'],
        ['12', 'b', 'output'],
        ['11', 'c', 'output'],
        ['10', 'd', 'output'],
        ['9', 'e', 'output'],
        ['15', 'f', 'output'],
        ['14', 'g', 'output'],
      ],
      10.16
    ),
    // 5161AS Common-Cathode 7-Segment Display (10 pins)
    makeDipSymbol(
      'LogicBench:SEG7_5161AS',
      'SEG7_5161AS',
      [
        ['7', 'A', 'input'],
        ['6', 'B', 'input'],
        ['4', 'C', 'input'],
        ['2', 'D', 'input'],
        ['1', 'E', 'input'],
        ['9', 'F', 'input'],
        ['10', 'G', 'input'],
      ],
      [
        ['3', 'CC1', 'power_in'],
        ['8', 'CC2', 'power_in'],
        ['5', 'DP', 'input'],
      ],
      8.89
    ),
  ];

  const map = new Map<string, LibSymbolDef>();
  for (const d of defs) map.set(d.libId, d);
  return map;
}

function renderLibSymbol(def: LibSymbolDef): string {
  const pinAngle = (side: LibPinDef['side']): number => {
    if (side === 'left') return 0;
    if (side === 'right') return 180;
    if (side === 'top') return 270;
    return 90;
  };

  let graphics = '';
  if (def.bodyKind === 'ic' || def.bodyKind === 'barrel' || def.bodyKind === 'sw_spdt' || def.bodyKind === 'sw_push' || def.bodyKind === 'pot') {
    const hw = def.boxHalfW ?? 8.89;
    const hh = def.boxHalfH ?? 6.35;
    graphics = `
        (rectangle (start ${fmt(-hw)} ${fmt(hh)}) (end ${fmt(hw)} ${fmt(-hh)})
          (stroke (width 0.254) (type default))
          (fill (type background))
        )`;
  } else if (def.bodyKind === 'res_h') {
    graphics = `
        (rectangle (start -2.54 1.016) (end 2.54 -1.016)
          (stroke (width 0.254) (type default))
          (fill (type none))
        )`;
  } else if (def.bodyKind === 'fuse_h') {
    graphics = `
        (rectangle (start -2.54 1.016) (end 2.54 -1.016)
          (stroke (width 0.254) (type default))
          (fill (type none))
        )
        (polyline (pts (xy -2.54 0) (xy 2.54 0))
          (stroke (width 0.1524) (type default))
          (fill (type none))
        )`;
  } else if (def.bodyKind === 'cap_v') {
    graphics = `
        (polyline (pts (xy -2.032 0.762) (xy 2.032 0.762))
          (stroke (width 0.3048) (type default))
          (fill (type none))
        )
        (polyline (pts (xy -2.032 -0.762) (xy 2.032 -0.762))
          (stroke (width 0.3048) (type default))
          (fill (type none))
        )
        (polyline (pts (xy 0 1.27) (xy 0 0.762)) (stroke (width 0.254) (type default)) (fill (type none)))
        (polyline (pts (xy 0 -1.27) (xy 0 -0.762)) (stroke (width 0.254) (type default)) (fill (type none)))`;
  } else if (def.bodyKind === 'cap_pol_v') {
    graphics = `
        (rectangle (start -2.032 1.016) (end 2.032 0.508)
          (stroke (width 0.254) (type default))
          (fill (type none))
        )
        (rectangle (start -2.032 -0.508) (end 2.032 -1.016)
          (stroke (width 0.254) (type default))
          (fill (type outline))
        )
        (polyline (pts (xy -1.524 1.778) (xy -0.762 1.778)) (stroke (width 0.2032) (type default)) (fill (type none)))
        (polyline (pts (xy -1.143 2.159) (xy -1.143 1.397)) (stroke (width 0.2032) (type default)) (fill (type none)))
        (polyline (pts (xy 0 1.27) (xy 0 1.016)) (stroke (width 0.254) (type default)) (fill (type none)))
        (polyline (pts (xy 0 -1.27) (xy 0 -1.016)) (stroke (width 0.254) (type default)) (fill (type none)))`;
  } else if (def.bodyKind === 'diode_h' || def.bodyKind === 'led_h') {
    graphics = `
        (polyline (pts (xy -1.27 1.27) (xy -1.27 -1.27) (xy 1.27 0) (xy -1.27 1.27))
          (stroke (width 0.254) (type default))
          (fill (type none))
        )
        (polyline (pts (xy 1.27 1.27) (xy 1.27 -1.27))
          (stroke (width 0.3048) (type default))
          (fill (type none))
        )`;
    if (def.bodyKind === 'led_h') {
      graphics += `
        (polyline (pts (xy -0.254 1.778) (xy 0.762 2.794)) (stroke (width 0.1524) (type default)) (fill (type none)))
        (polyline (pts (xy 0.762 1.524) (xy 1.778 2.54)) (stroke (width 0.1524) (type default)) (fill (type none)))`;
    }
  } else if (def.bodyKind === 'jumper_h') {
    graphics = `
        (arc (start -2.54 0) (mid 0 1.651) (end 2.54 0)
          (stroke (width 0.3048) (type default))
          (fill (type none))
        )`;
  } else if (def.bodyKind === 'vdc') {
    graphics = `
        (circle (center 0 0) (radius 2.54)
          (stroke (width 0.254) (type default))
          (fill (type background))
        )
        (polyline (pts (xy -0.635 1.016) (xy 0.635 1.016)) (stroke (width 0.2032) (type default)) (fill (type none)))
        (polyline (pts (xy 0 1.651) (xy 0 0.381)) (stroke (width 0.2032) (type default)) (fill (type none)))
        (polyline (pts (xy -0.635 -1.016) (xy 0.635 -1.016)) (stroke (width 0.2032) (type default)) (fill (type none)))`;
  }

  const hidePinNames =
    def.bodyKind === 'res_h' ||
    def.bodyKind === 'cap_v' ||
    def.bodyKind === 'cap_pol_v' ||
    def.bodyKind === 'fuse_h' ||
    def.bodyKind === 'jumper_h' ||
    def.bodyKind === 'vdc';

  const pinsBlock = def.pins
    .map(
      (p) => `        (pin ${p.elecType} line (at ${fmt(p.lx)} ${fmt(p.ly)} ${pinAngle(p.side)}) (length ${fmt(p.length)})
          (name "${esc(p.name)}" (effects (font (size 1.016 1.016))))
          (number "${esc(p.num)}" (effects (font (size 1.016 1.016))))
        )`
    )
    .join('\n');

  return `    (symbol "${esc(def.libId)}" ${hidePinNames ? '(pin_numbers hide) (pin_names (offset 0.508) hide)' : '(pin_names (offset 1.016))'} (exclude_from_sim no) (in_bom yes) (on_board yes)
      (property "Reference" "${esc(def.refPrefix)}" (at ${fmt(def.refOffset[0])} ${fmt(def.refOffset[1])} 0) (effects (font (size 1.27 1.27))))
      (property "Value" "${esc(def.shortName)}" (at ${fmt(def.valOffset[0])} ${fmt(def.valOffset[1])} 0) (effects (font (size 1.27 1.27))))
      (property "Footprint" "" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes)))
      (property "Datasheet" "" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes)))
      (symbol "${esc(def.shortName)}_0_1"${graphics}
      )
      (symbol "${esc(def.shortName)}_1_1"
${pinsBlock}
      )
    )`;
}

function renderPowerGndLibSymbol(): string {
  return `    (symbol "power:GND" (power) (pin_numbers hide) (pin_names (offset 0) hide) (exclude_from_sim no) (in_bom yes) (on_board yes)
      (property "Reference" "#PWR" (at 0 -6.35 0) (effects (font (size 1.27 1.27)) (hide yes)))
      (property "Value" "GND" (at 0 -3.81 0) (effects (font (size 1.016 1.016))))
      (property "Footprint" "" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes)))
      (property "Datasheet" "" (at 0 0 0) (effects (font (size 1.27 1.27)) (hide yes)))
      (symbol "GND_0_1"
        (polyline (pts (xy 0 0) (xy 0 -1.27) (xy 1.27 -1.27) (xy 0 -2.54) (xy -1.27 -1.27) (xy 0 -1.27))
          (stroke (width 0.254) (type default))
          (fill (type none))
        )
      )
      (symbol "GND_1_1"
        (pin power_in line (at 0 0 270) (length 0) (hide yes)
          (name "GND" (effects (font (size 1.27 1.27))))
          (number "1" (effects (font (size 1.27 1.27))))
        )
      )
    )`;
}

interface SimMapping {
  libId: string;
  spiceValue: string;
  simDevice: string;
  simLibrary?: string;
  simName?: string;
  simPins: string;
  simType?: string;
  simParams?: string;
}

function getComponentSimMapping(c: PlacedComponent): SimMapping {
  // Resistors
  if (c.kind === 'res_h' || c.kind === 'res_v') {
    const cleanVal = c.value.replace(/R$/i, '');
    return {
      libId: 'LogicBench:R_Horiz',
      spiceValue: cleanVal,
      simDevice: 'R',
      simPins: '1=+ 2=-',
    };
  }
  // Capacitors
  if (c.kind === 'cap_elec' || c.kind === 'cap_cer') {
    const cleanVal = c.value
      .replace(/_\d+V$/i, '')
      .replace(/uF$/i, 'u')
      .replace(/nF$/i, 'n')
      .replace(/pF$/i, 'p');
    return {
      libId: c.kind === 'cap_elec' ? 'LogicBench:CP_Vert' : 'LogicBench:C_Vert',
      spiceValue: cleanVal,
      simDevice: 'C',
      simPins: '1=+ 2=-',
    };
  }
  // Diodes
  if (c.kind === 'diode_h' || c.kind === 'diode_v') {
    const subckt = c.value.includes('5819') ? 'D_1N5819' : 'D_1N4148';
    return {
      libId: 'LogicBench:D_Horiz',
      spiceValue: c.value,
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: subckt,
      simPins: '1=k 2=a',
    };
  }
  // LEDs
  if (c.kind === 'led') {
    return {
      libId: 'LogicBench:LED_Horiz',
      spiceValue: c.value,
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'LED_5MM',
      simPins: '1=k 2=a',
    };
  }
  // Barrel jack
  if (c.kind === 'barrel') {
    return {
      libId: 'LogicBench:Barrel_Jack',
      spiceValue: c.value,
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'BARREL_JACK',
      simPins: '1=vpos 2=gnd_sleeve 3=gnd_sw',
    };
  }
  // Fuse
  if (c.kind === 'fuse') {
    return {
      libId: 'LogicBench:Fuse_Horiz',
      spiceValue: c.value,
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'PPTC_500MA',
      simPins: '1=p1 2=p2',
    };
  }
  // SPDT switches (default ON / AUTO / UP = position 1->2)
  if (c.kind === 'sw3') {
    return {
      libId: 'LogicBench:SW_SPDT',
      spiceValue: c.value,
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'SW_SPDT_POS1',
      simPins: '1=p1 2=p2 3=p3',
    };
  }
  // Tactile buttons (normally open)
  if (c.kind === 'btn4') {
    return {
      libId: 'LogicBench:SW_Push4',
      spiceValue: c.value,
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'TACT_OPEN',
      simPins: '1=p1 2=p2 3=p3 4=p4',
    };
  }
  // Potentiometer
  if (c.kind === 'pot3') {
    return {
      libId: 'LogicBench:R_Pot',
      spiceValue: '100k_LIN',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'POT_100K_SIM',
      simPins: '1=p1 2=p2 3=p3',
    };
  }
  // 7-Segment Displays
  if (c.kind === 'seg7') {
    return {
      libId: 'LogicBench:SEG7_5161AS',
      spiceValue: c.value,
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'SEG7_5161AS',
      simPins: '1=e 2=d 3=cc1 4=c 5=dp 6=b 7=a 8=cc2 9=f 10=g',
    };
  }
  // ICs
  if (c.value === 'NE555P') {
    return {
      libId: 'LogicBench:NE555P',
      spiceValue: 'NE555P',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'NE555_SIM',
      simPins: '1=gnd 2=trig 3=out 4=reset 5=cont 6=thrs 7=disch 8=vcc',
    };
  }
  if (c.value === '74HC14N') {
    return {
      libId: 'LogicBench:74HC14N',
      spiceValue: '74HC14N',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'IC_74HC14',
      simPins: '1=a1 2=y1 3=a2 4=y2 5=a3 6=y3 7=gnd 8=y4 9=a4 10=y5 11=a5 12=y6 13=a6 14=vcc',
    };
  }
  if (c.value === '74HC157N') {
    return {
      libId: 'LogicBench:74HC157N',
      spiceValue: '74HC157N',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'IC_74HC157',
      simPins: '1=sel 2=i1a 3=i1b 4=y1 5=i2a 6=i2b 7=y2 8=gnd 9=y3 10=i3b 11=i3a 12=y4 13=i4b 14=i4a 15=en_n 16=vcc',
    };
  }
  if (c.value === '74HC192N') {
    return {
      libId: 'LogicBench:74HC192N',
      spiceValue: '74HC192N',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'IC_74HC192',
      simPins: '1=p1 2=q1 3=q0 4=cpd 5=cpu 6=q2 7=q3 8=gnd 9=p3 10=p2 11=pl_n 12=tcu_n 13=tcd_n 14=mr 15=p0 16=vcc',
    };
  }
  if (c.value === '74HC04N') {
    return {
      libId: 'LogicBench:74HC04N',
      spiceValue: '74HC04N',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'IC_74HC04',
      simPins: '1=a1 2=y1 3=a2 4=y2 5=a3 6=y3 7=gnd 8=y4 9=a4 10=y5 11=a5 12=y6 13=a6 14=vcc',
    };
  }
  if (c.value === '74HC08N') {
    return {
      libId: 'LogicBench:74HC08N',
      spiceValue: '74HC08N',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'IC_74HC08',
      simPins: '1=a1 2=b1 3=y1 4=a2 5=b2 6=y2 7=gnd 8=y3 9=a3 10=b3 11=y4 12=a4 13=b4 14=vcc',
    };
  }
  if (c.value === '74HC32N') {
    return {
      libId: 'LogicBench:74HC32N',
      spiceValue: '74HC32N',
      simDevice: 'SUBCKT',
      simLibrary: SPICE_LIB_FILE,
      simName: 'IC_74HC32',
      simPins: '1=a1 2=b1 3=y1 4=a2 5=b2 6=y2 7=gnd 8=y3 9=a3 10=b3 11=y4 12=a4 13=b4 14=vcc',
    };
  }
  // 74HC4511N
  return {
    libId: 'LogicBench:74HC4511N',
    spiceValue: '74HC4511N',
    simDevice: 'SUBCKT',
    simLibrary: SPICE_LIB_FILE,
    simName: 'IC_74HC4511',
    simPins: '1=b1 2=b2 3=lt_n 4=bi_n 5=le 6=b3 7=b0 8=gnd 9=se 10=sd 11=sc 12=sb 13=sa 14=sg 15=sf 16=vcc',
  };
}

/** Organized A1 (841 x 594 mm) sheet coordinates (all on exact 1.27mm / 2.54mm grid) */
function getSchematicPositions(): Record<string, [number, number]> {
  const pos: Record<string, [number, number]> = {
    // ZONE 1: Stage 1 — 5V Power Supply & Protection (x: 30..295, y: 35..175)
    V1: [53.34, 86.36],
    J1: [96.52, 86.36],
    F1: [149.86, 76.2],
    SW1: [208.28, 76.2],
    C1: [256.54, 76.2],
    C2: [279.4, 76.2],
    D3: [96.52, 134.62],
    R1: [170.18, 134.62],
    LED1: [236.22, 134.62],

    // ZONE 2A: NE555 Clock & 74HC157 Mode Mux (x: 30..295, y: 190..360)
    U1: [86.36, 241.3],
    R2: [154.94, 215.9],
    RV1: [154.94, 241.3],
    R3: [154.94, 266.7],
    C3: [68.58, 299.72],
    C4: [104.14, 299.72],
    U3: [238.76, 251.46],
    R7: [154.94, 325.12],
    LED3: [226.06, 325.12],

    // ZONE 2B: Manual Step, Reset POR Debounce, 74HC14 Schmitt & SW2 Mode (x: 30..295, y: 375..545)
    BTN_CLK: [63.5, 406.4],
    R4: [121.92, 396.24],
    R32: [121.92, 416.56],
    C5: [167.64, 406.4],
    BTN_RST: [63.5, 462.28],
    R5: [121.92, 452.12],
    R33: [121.92, 472.44],
    C6: [167.64, 462.28],
    U2: [241.3, 434.34],
    SW2: [63.5, 518.16],
    R34: [127.0, 518.16],
    R6: [185.42, 518.16],
    LED2: [246.38, 518.16],

    // ZONE 3A: 3x 74HC192 Cascaded BCD Counters (x: 310..570, y: 35..265)
    U4: [439.42, 81.28],
    U5: [439.42, 152.4],
    U6: [439.42, 223.52],

    // ZONE 3B: Direction Control, 0-100 Boundary Interlock & Pulse Stretchers (x: 310..570, y: 280..545)
    U8: [378.46, 330.2],
    U7: [378.46, 411.48],
    U9: [378.46, 495.3],
    SW3: [495.3, 317.5],
    R35: [495.3, 342.9],
    R8: [495.3, 368.3],
    LED4: [495.3, 393.7],
    // 1us MR Pulse Stretcher (OVER_100 -> D1 -> STR_MR_RC)
    D1: [495.3, 434.34],
    R30: [495.3, 457.2],
    C7: [548.64, 444.5],
    // 1us /PL Pulse Stretcher (H_Q3 -> D2 -> STR_PL_RC)
    D2: [495.3, 497.84],
    R31: [495.3, 520.7],
    C8: [548.64, 508.0],

    // ZONE 4: 3x 74HC4511 Decoders + 21x 330R + 3x 5161AS 7-Segment Displays (x: 585..815, y: 35..430)
    // Hundreds Row (y center ~ 96.52)
    U12: [629.92, 96.52],
    DS1: [774.7, 96.52],
    // Tens Row (y center ~ 228.6)
    U11: [629.92, 228.6],
    DS2: [774.7, 228.6],
    // Units Row (y center ~ 360.68)
    U10: [629.92, 360.68],
    DS3: [774.7, 360.68],
  };

  // 21x Segment Resistors (7 stacked cleanly in each digit row between 74HC4511 and 5161AS)
  const digitRowStarts: Array<[number, number]> = [
    [9, 60.96],   // R9..R15 (DS1 Hundreds)
    [16, 193.04], // R16..R22 (DS2 Tens)
    [23, 325.12], // R23..R29 (DS3 Units)
  ];
  for (const [rStart, y0] of digitRowStarts) {
    for (let i = 0; i < 7; i++) {
      pos[`R${rStart + i}`] = [703.58, y0 + i * 11.43];
    }
  }

  // ZONE 5: 12x Local 100nF Decoupling Capacitors (C9..C20) along bottom-right
  for (let i = 0; i < 12; i++) {
    pos[`C${9 + i}`] = [604.52 + i * 17.78, 482.6];
  }

  return pos;
}

/**
 * Generates a complete, KiCad 8 & KiCad 9 compatible simulation-ready schematic (.kicad_sch)
 * with 100% netlist parity to buildPlacedComponents() and embedded ngspice Sim.* properties.
 */
export function generateKicadSchematic(): string {
  const uuid = createSchUuidGenerator();
  const libMap = buildLibraryDefs();
  const pcbComps = buildPlacedComponents();
  const netData = buildKicadSingleLayerNetData();
  const positions = getSchematicPositions();

  // Build lib_symbols section
  const libSymbolsXml = [
    ...Array.from(libMap.values()).map(renderLibSymbol),
    renderPowerGndLibSymbol(),
  ].join('\n');

  const placedSymbols: string[] = [];
  const wires: string[] = [];
  const labels: string[] = [];
  const noConnects: string[] = [];
  let pwrSeq = 1;

  const emitGndSymbol = (gx: number, gy: number) => {
    const pwrRef = `#PWR${String(pwrSeq++).padStart(3, '0')}`;
    placedSymbols.push(`  (symbol (lib_id "power:GND") (at ${fmt(gx)} ${fmt(gy)} 0) (unit 1)
    (exclude_from_sim no) (in_bom yes) (on_board yes) (dnp no)
    (uuid "${uuid(`gnd-${pwrRef}`)}")
    (property "Reference" "${pwrRef}" (at ${fmt(gx)} ${fmt(gy + 6.35)} 0)
      (effects (font (size 1.27 1.27)) (hide yes))
    )
    (property "Value" "GND" (at ${fmt(gx)} ${fmt(gy + 3.81)} 0)
      (effects (font (size 1.016 1.016)))
    )
    (property "Footprint" "" (at ${fmt(gx)} ${fmt(gy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))
    (property "Datasheet" "" (at ${fmt(gx)} ${fmt(gy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))
    (pin "1" (uuid "${uuid(`gnd-p1-${pwrRef}`)}"))
    (instances
      (project "${PROJECT_NAME_3D}"
        (path "/${ROOT_SCH_UUID}"
          (reference "${pwrRef}")
          (unit 1)
        )
      )
    )
  )`);
  };

  const emitWire = (x1: number, y1: number, x2: number, y2: number, tag: string) => {
    wires.push(`  (wire (pts (xy ${fmt(x1)} ${fmt(y1)}) (xy ${fmt(x2)} ${fmt(y2)}))
    (stroke (width 0) (type default))
    (uuid "${uuid(`w-${tag}`)}")
  )`);
  };

  const emitNetLabel = (text: string, x: number, y: number, align: 'left' | 'right' | 'center', tag: string) => {
    const justify = align === 'left' ? 'left bottom' : align === 'right' ? 'right bottom' : 'bottom';
    labels.push(`  (label "${esc(text)}" (at ${fmt(x)} ${fmt(y)} 0) (fields_autoplaced yes)
    (effects (font (size 1.143 1.143)) (justify ${justify}))
    (uuid "${uuid(`lbl-${tag}`)}")
  )`);
  };

  const emitNoConnect = (x: number, y: number, tag: string) => {
    noConnects.push(`  (no_connect (at ${fmt(x)} ${fmt(y)}) (uuid "${uuid(`nc-${tag}`)}"))`);
  };

  const placeDevice = (opts: {
    ref: string;
    value: string;
    footprint: string;
    libId: string;
    sx: number;
    sy: number;
    pins: Record<string, string>;
    inBom: boolean;
    onBoard: boolean;
    sim: SimMapping;
  }) => {
    const def = libMap.get(opts.libId);
    if (!def) throw new Error(`Missing lib_symbol ${opts.libId}`);

    const pinUuids = def.pins
      .map((p) => `    (pin "${esc(p.num)}" (uuid "${uuid(`pin-${opts.ref}-${p.num}`)}"))`)
      .join('\n');

    const simProps: string[] = [];
    if (opts.sim.simLibrary) {
      simProps.push(
        `    (property "Sim.Library" "${esc(opts.sim.simLibrary)}" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))`
      );
    }
    if (opts.sim.simName) {
      simProps.push(
        `    (property "Sim.Name" "${esc(opts.sim.simName)}" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))`
      );
    }
    simProps.push(
      `    (property "Sim.Device" "${esc(opts.sim.simDevice)}" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))`
    );
    if (opts.sim.simType) {
      simProps.push(
        `    (property "Sim.Type" "${esc(opts.sim.simType)}" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))`
      );
    }
    if (opts.sim.simParams) {
      simProps.push(
        `    (property "Sim.Params" "${esc(opts.sim.simParams)}" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))`
      );
    }
    simProps.push(
      `    (property "Sim.Pins" "${esc(opts.sim.simPins)}" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0) (effects (font (size 1.27 1.27)) (hide yes)))`
    );

    // Note: placed property coordinates use sheet Y-DOWN: (sx + rx, sy - ry)
    const refX = opts.sx + def.refOffset[0];
    const refY = opts.sy - def.refOffset[1];
    const valX = opts.sx + def.valOffset[0];
    const valY = opts.sy - def.valOffset[1];

    placedSymbols.push(`  (symbol (lib_id "${esc(opts.libId)}") (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0) (unit 1)
    (exclude_from_sim no) (in_bom ${opts.inBom ? 'yes' : 'no'}) (on_board ${opts.onBoard ? 'yes' : 'no'}) (dnp no)
    (uuid "${uuid(`sym-${opts.ref}`)}")
    (property "Reference" "${esc(opts.ref)}" (at ${fmt(refX)} ${fmt(refY)} 0)
      (effects (font (size 1.27 1.27)))
    )
    (property "Value" "${esc(opts.value)}" (at ${fmt(valX)} ${fmt(valY)} 0)
      (effects (font (size 1.143 1.143)))
    )
    (property "Footprint" "${esc(opts.footprint)}" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0)
      (effects (font (size 1.27 1.27)) (hide yes))
    )
    (property "Datasheet" "" (at ${fmt(opts.sx)} ${fmt(opts.sy)} 0)
      (effects (font (size 1.27 1.27)) (hide yes))
    )
${simProps.join('\n')}
${pinUuids}
    (instances
      (project "${PROJECT_NAME_3D}"
        (path "/${ROOT_SCH_UUID}"
          (reference "${esc(opts.ref)}")
          (unit 1)
        )
      )
    )
  )`);

    // Connect every pin with exact (sx + lx, sy - ly) world sheet coordinates
    for (const p of def.pins) {
      const wx = opts.sx + p.lx;
      const wy = opts.sy - p.ly;
      const net = opts.pins[p.num] ?? '';

      if (!net) {
        emitNoConnect(wx, wy, `${opts.ref}-${p.num}`);
        continue;
      }

      const stub = 3.81;
      if (p.side === 'left') {
        const ex = wx - stub;
        emitWire(wx, wy, ex, wy, `${opts.ref}-${p.num}`);
        if (net === 'GND') {
          emitWire(ex, wy, ex, wy + 1.27, `${opts.ref}-${p.num}-gnd`);
          emitGndSymbol(ex, wy + 1.27);
        } else {
          emitNetLabel(net, ex, wy, 'right', `${opts.ref}-${p.num}`);
        }
      } else if (p.side === 'right') {
        const ex = wx + stub;
        emitWire(wx, wy, ex, wy, `${opts.ref}-${p.num}`);
        if (net === 'GND') {
          emitWire(ex, wy, ex, wy + 1.27, `${opts.ref}-${p.num}-gnd`);
          emitGndSymbol(ex, wy + 1.27);
        } else {
          emitNetLabel(net, ex, wy, 'left', `${opts.ref}-${p.num}`);
        }
      } else if (p.side === 'top') {
        const ey = wy - 2.54;
        emitWire(wx, wy, wx, ey, `${opts.ref}-${p.num}`);
        if (net === 'GND') {
          emitGndSymbol(wx, ey);
        } else {
          emitNetLabel(net, wx, ey, 'center', `${opts.ref}-${p.num}`);
        }
      } else {
        // bottom
        const ey = wy + 2.54;
        emitWire(wx, wy, wx, ey, `${opts.ref}-${p.num}`);
        if (net === 'GND') {
          emitGndSymbol(wx, ey);
        } else {
          emitNetLabel(net, wx, ey, 'center', `${opts.ref}-${p.num}`);
        }
      }
    }
  };

  // 1. Place V1 — 5V DC Simulation Voltage Source (excluded from BOM & PCB!)
  const [v1x, v1y] = positions.V1;
  placeDevice({
    ref: 'V1',
    value: '5',
    footprint: '',
    libId: 'Simulation_SPICE:VDC',
    sx: v1x,
    sy: v1y,
    pins: { '1': '+5V_IN', '2': 'GND' },
    inBom: false,
    onBoard: false,
    sim: {
      libId: 'Simulation_SPICE:VDC',
      spiceValue: '5',
      simDevice: 'V',
      simType: 'DC',
      simParams: 'dc=5',
      simPins: '1=+ 2=-',
    },
  });

  // 2. Place ALL 85 PCB Components with 100% single-layer B.Cu netlist parity
  for (const c of pcbComps) {
    const xy = positions[c.ref];
    if (!xy) throw new Error(`Missing schematic placement for ${c.ref}`);
    const sim = getComponentSimMapping(c);
    const remappedPins: Record<string, string> = {};
    for (const [pinNum, origNet] of Object.entries(c.pins)) {
      if (!origNet) {
        remappedPins[pinNum] = '';
      } else {
        remappedPins[pinNum] = netData.padNetNames.get(`${c.ref}:${pinNum}`) ?? origNet;
      }
    }
    placeDevice({
      ref: c.ref,
      value: sim.spiceValue,
      footprint: c.footprint,
      libId: sim.libId,
      sx: xy[0],
      sy: xy[1],
      pins: remappedPins,
      inBom: true,
      onBoard: true,
      sim,
    });
  }

  // 2B. Place ALL Top Wire Jumpers (JMP1..JMPN) into Stage 6 so schematic <-> PCB 1-layer netlist matches 100%
  const jmpTotal = netData.jumperNets.length;
  const jmpCols = Math.max(4, Math.ceil(jmpTotal / 24));
  const jmpRows = Math.max(1, Math.ceil(jmpTotal / jmpCols));
  const jmpZoneX1 = 825.5;
  const jmpColPitch = 53.34;
  const jmpRowPitch = 20.32;
  const jmpZoneX2 = Math.max(1155.7, jmpZoneX1 + jmpCols * jmpColPitch + 12.7);
  netData.jumperNets.forEach(({ jumper: j, pin1Net, pin2Net }, idx) => {
    const col = Math.floor(idx / jmpRows);
    const row = idx % jmpRows;
    const jx = jmpZoneX1 + 26.67 + col * jmpColPitch;
    const jy = 55.88 + row * jmpRowPitch;
    const len = Math.hypot(j.x2 - j.x1, j.y2 - j.y1);
    placeDevice({
      ref: j.id,
      value: '0.001',
      footprint: `Jumper:WireJumper_P${len.toFixed(2)}mm_D0.85mm`,
      libId: 'LogicBench:Wire_Jumper',
      sx: jx,
      sy: jy,
      pins: { '1': pin1Net, '2': pin2Net },
      inBom: false,
      onBoard: true,
      sim: {
        libId: 'LogicBench:Wire_Jumper',
        spiceValue: '0.001',
        simDevice: 'R',
        simPins: '1=+ 2=-',
      },
    });
  });

  // 3. Draw Clean Graphical Section Frames & Titles
  const zones: Array<{ x1: number; y1: number; x2: number; y2: number; title: string }> = [
    { x1: 27.94, y1: 35.56, x2: 297.18, y2: 175.26, title: 'STAGE 1 — 5V DC POWER SUPPLY, PROTECTION & SIM SOURCE (V1)' },
    { x1: 27.94, y1: 185.42, x2: 297.18, y2: 546.1, title: 'STAGE 2 — NE555 ASTABLE CLOCK, SCHMITT DEBOUNCE & 74HC157 MODE MUX' },
    { x1: 307.34, y1: 35.56, x2: 571.5, y2: 266.7, title: 'STAGE 3A — 3x 74HC192 CASCADED SYNCHRONOUS BCD UP/DOWN COUNTERS (000–100)' },
    { x1: 307.34, y1: 276.86, x2: 571.5, y2: 546.1, title: 'STAGE 3B — DIRECTION CONTROL, 101/999 BOUNDARY INTERLOCK & 1us PULSE STRETCHERS' },
    { x1: 581.66, y1: 35.56, x2: 812.8, y2: 431.8, title: 'STAGE 4 — 3x 74HC4511 DECODERS, 21x 330R & 3x 5161AS 7-SEGMENT DISPLAYS' },
    { x1: 581.66, y1: 441.96, x2: 812.8, y2: 546.1, title: 'STAGE 5 — 12x 100nF LOCAL IC DECOUPLING CAPACITORS (C9–C20) & NGSPICE GUIDE' },
    { x1: jmpZoneX1, y1: 35.56, x2: jmpZoneX2, y2: 546.1, title: `STAGE 6 — 1-LAYER TOP WIRE JUMPERS (JMP1–JMP${jmpTotal}, 0.001 OHM SPICE BRIDGES)` },
  ];

  const zoneGraphics = zones
    .map(
      (z, idx) => `  (rectangle (start ${fmt(z.x1)} ${fmt(z.y1)}) (end ${fmt(z.x2)} ${fmt(z.y2)})
    (stroke (width 0.3048) (type dash) (color 40 110 175 1))
    (fill (type none))
    (uuid "${uuid(`zrect-${idx}`)}")
  )
  (text "${esc(z.title)}" (exclude_from_sim no)
    (at ${fmt(z.x1 + 3.81)} ${fmt(z.y1 + 5.08)} 0)
    (effects (font (size 2.032 2.032) bold) (justify left bottom))
    (uuid "${uuid(`ztxt-${idx}`)}")
  )`
    )
    .join('\n');

  const simGuideNotes = `  (text "NGSPICE SIMULATION GUIDE (KiCad 8/9/10):\\n1. Open Inspect -> Simulator (auto-loads logicbench_0_100_3d.wbk) and click the blue Play button.\\n2. Tab 1 plots the decoded 0 -> 100 -> 0 staircase + OVER_100/MR_ALL reset pulse (~120 clocks in 15s).\\n3. Tab 2 plots stacked logic signals: CLK_MAIN, U_Q0, T_Q0, H_Q0, MR_ALL.\\n4. To test DOWN counting (000 -> 100 -> 099..): edit SW3 Sim.Name from SW_SPDT_POS1 to SW_SPDT_POS3." (exclude_from_sim no)
    (at 591.82 541.02 0)
    (effects (font (size 1.27 1.27)) (justify left bottom))
    (uuid "${uuid('sim-guide-note')}")
  )`;

  return `(kicad_sch
  (version 20231120)
  (generator "eeschema")
  (generator_version "8.0")
  (uuid "${ROOT_SCH_UUID}")
  (paper "A0")
  (title_block
    (title "BCD Counter Project (0–100 Discrete 74HC Up/Down Counter — 1-Layer B.Cu Edition)")
    (date "2026-12-06")
    (rev "Rev C-1L — Single-Layer + Sim")
    (company "Muhammad Mahran (TH-3)")
    (comment 1 "100% Netlist Parity with 1-Layer B.Cu PCB (85 THT Parts + ${jmpTotal} Top Wire Jumpers)")
    (comment 2 "Ready for KiCad 8/9 ngspice Simulator: Inspect -> Simulator -> Run")
  )
  (lib_symbols
${libSymbolsXml}
  )
${zoneGraphics}
${simGuideNotes}
${wires.join('\n')}
${labels.join('\n')}
${noConnects.join('\n')}
${placedSymbols.join('\n')}
  (sheet_instances
    (path "/"
      (page "1")
    )
  )
)
`;
}

/**
 * Generates pure ngspice + XSPICE behavioral subcircuit models (logicbench_0_100_3d.lib)
 * for every IC, display, diode, LED, switch, button, fuse, and potentiometer in the 0-100 BCD counter.
 */
export function generateSpiceLibrary(): string {
  return `* ==============================================================================
* BCD Counter Project — Muhammad Mahran (TH-3)
* KiCad 8/9 Built-in ngspice + XSPICE Behavioral Model Library
* File: logicbench_0_100_3d.lib
* ==============================================================================

* Global XSPICE Digital/Analog Bridge & Gate Models (5V HCMOS)
.model lb_adc adc_bridge(in_low=1.5 in_high=3.5)
.model lb_adc_schmitt adc_bridge(in_low=1.6 in_high=3.1)
.model lb_dac dac_bridge(out_low=0.05 out_high=4.95 out_undef=2.5 t_rise=25n t_fall=25n)
.model lb_inv d_inverter(rise_delay=5n fall_delay=5n)
.model lb_and d_and(rise_delay=5n fall_delay=5n)
.model lb_or d_or(rise_delay=5n fall_delay=5n)
.model lb_dff d_dff(clk_delay=12n set_delay=8n reset_delay=8n ic=0 rise_delay=3n fall_delay=3n)
.model lb_sr d_srlatch(sr_delay=5n enable_delay=5n set_delay=5n reset_delay=5n ic=0 rise_delay=3n fall_delay=3n)
.model lb_pu d_pullup(load=1pF)

* Standard Discrete Diode & LED Models
.model mod_1n4148 D(IS=2.52n RS=0.568 N=1.752 CJO=4p TT=4n BV=100 IBV=100u)
.model mod_1n5819 D(IS=31.7u RS=0.051 N=1.08 CJO=110p BV=40 IBV=1m)
.model mod_led_5mm D(IS=1e-18 RS=8 N=2.2 CJO=15p BV=5)
.model mod_sw_555 sw(vt=2.5 vh=0.2 ron=15 roff=10Meg)

* ------------------------------------------------------------------------------
* DISCRETE PASSIVES, CONNECTORS, SWITCHES & DIODES
* ------------------------------------------------------------------------------
.subckt D_1N4148 k a
D1 a k mod_1n4148
Rbleed1 k 0 100Meg
Rbleed2 a 0 100Meg
.ends D_1N4148

.subckt D_1N5819 k a
D1 a k mod_1n5819
Rbleed1 k 0 100Meg
Rbleed2 a 0 100Meg
.ends D_1N5819

.subckt LED_5MM k a
D1 a k mod_led_5mm
Rbleed1 k 0 100Meg
Rbleed2 a 0 100Meg
.ends LED_5MM

.subckt BARREL_JACK vpos gnd_sleeve gnd_sw
R_gnd gnd_sleeve gnd_sw 0.05
R_bleed vpos gnd_sleeve 100Meg
.ends BARREL_JACK

.subckt PPTC_500MA p1 p2
R_fuse p1 p2 0.15
.ends PPTC_500MA

* SPDT Slide Switch: Position 1 (connects pin 1 to common pin 2 — ON / AUTO / UP)
.subckt SW_SPDT_POS1 p1 p2 p3
R_on p1 p2 0.05
R_off p2 p3 100Meg
R_g3 p3 0 100Meg
.ends SW_SPDT_POS1

* SPDT Slide Switch: Position 3 (connects pin 3 to common pin 2 — OFF / MANUAL / DOWN)
.subckt SW_SPDT_POS3 p1 p2 p3
R_off p1 p2 100Meg
R_on p2 p3 0.05
R_g1 p1 0 100Meg
.ends SW_SPDT_POS3

* 4-Pin Tactile Push Button (Normally Open: 1-2 shorted, 3-4 shorted)
.subckt TACT_OPEN p1 p2 p3 p4
R12 p1 p2 0.05
R34 p3 p4 0.05
Ropen p1 p3 100Meg
.ends TACT_OPEN

* 100k Linear Potentiometer (set to 1k from CW to wiper -> ~8 Hz NE555 for fast 0-100 sim)
.subckt POT_100K_SIM p1 p2 p3
R_top p1 p2 1k
R_bot p2 p3 99k
.ends POT_100K_SIM

* ------------------------------------------------------------------------------
* NE555P ANALOG/MIXED-SIGNAL ASTABLE TIMER
* Pin order: 1=gnd 2=trig 3=out 4=reset 5=cont 6=thrs 7=disch 8=vcc
* ------------------------------------------------------------------------------
.subckt NE555_SIM gnd trig out reset cont thrs disch vcc
R_div1 vcc cont 5k
R_div2 cont vref_lo 5k
R_div3 vref_lo gnd 5k
B_thrs thrs_cmp 0 V = 2.5 * (1 + tanh(20 * (V(thrs) - V(cont))))
B_trig trig_cmp 0 V = 2.5 * (1 + tanh(20 * (V(vref_lo) - V(trig))))
a_adc [thrs_cmp trig_cmp reset] [d_r d_s d_rstn] lb_adc
a_inv_rst d_rstn d_rst lb_inv
a_en d_en lb_pu
a_sr d_s d_r d_en NULL d_rst d_q d_qb lb_sr
a_dac [d_q d_qb] [q_ana qb_ana] lb_dac
R_out q_ana out 50
S_disch disch gnd qb_ana 0 mod_sw_555
R_b1 trig 0 100Meg
R_b2 thrs 0 100Meg
R_b3 reset 0 100Meg
R_b4 disch 0 100Meg
.ends NE555_SIM

* ------------------------------------------------------------------------------
* 74HC14N HEX SCHMITT-TRIGGER INVERTER (true hysteresis: Vt- = 1.6V, Vt+ = 3.1V)
* ------------------------------------------------------------------------------
.subckt IC_74HC14 a1 y1 a2 y2 a3 y3 gnd y4 a4 y5 a5 y6 a6 vcc
a_in [a1 a2 a3 a4 a5 a6] [da1 da2 da3 da4 da5 da6] lb_adc_schmitt
a_i1 da1 dy1 lb_inv
a_i2 da2 dy2 lb_inv
a_i3 da3 dy3 lb_inv
a_i4 da4 dy4 lb_inv
a_i5 da5 dy5 lb_inv
a_i6 da6 dy6 lb_inv
a_out [dy1 dy2 dy3 dy4 dy5 dy6] [y1 y2 y3 y4 y5 y6] lb_dac
R_p vcc gnd 100k
R_b1 a1 0 100Meg
R_b2 a2 0 100Meg
R_b3 a3 0 100Meg
R_b4 a4 0 100Meg
R_b5 a5 0 100Meg
R_b6 a6 0 100Meg
R_o6 y6 0 100Meg
.ends IC_74HC14

* ------------------------------------------------------------------------------
* 74HC04N HEX INVERTER
* ------------------------------------------------------------------------------
.subckt IC_74HC04 a1 y1 a2 y2 a3 y3 gnd y4 a4 y5 a5 y6 a6 vcc
a_in [a1 a2 a3 a4 a5 a6] [da1 da2 da3 da4 da5 da6] lb_adc
a_i1 da1 dy1 lb_inv
a_i2 da2 dy2 lb_inv
a_i3 da3 dy3 lb_inv
a_i4 da4 dy4 lb_inv
a_i5 da5 dy5 lb_inv
a_i6 da6 dy6 lb_inv
a_out [dy1 dy2 dy3 dy4 dy5 dy6] [y1 y2 y3 y4 y5 y6] lb_dac
R_p vcc gnd 100k
R_b1 a1 0 100Meg
R_b2 a2 0 100Meg
R_b3 a3 0 100Meg
R_b4 a4 0 100Meg
R_b5 a5 0 100Meg
R_b6 a6 0 100Meg
R_o5 y5 0 100Meg
R_o6 y6 0 100Meg
.ends IC_74HC04

* ------------------------------------------------------------------------------
* 74HC08N QUAD 2-INPUT AND GATE
* ------------------------------------------------------------------------------
.subckt IC_74HC08 a1 b1 y1 a2 b2 y2 gnd y3 a3 b3 y4 a4 b4 vcc
a_in [a1 b1 a2 b2 a3 b3 a4 b4] [da1 db1 da2 db2 da3 db3 da4 db4] lb_adc
a_g1 [da1 db1] dy1 lb_and
a_g2 [da2 db2] dy2 lb_and
a_g3 [da3 db3] dy3 lb_and
a_g4 [da4 db4] dy4 lb_and
a_out [dy1 dy2 dy3 dy4] [y1 y2 y3 y4] lb_dac
R_p vcc gnd 100k
R_b1 a1 0 100Meg
R_b2 b1 0 100Meg
R_b3 a2 0 100Meg
R_b4 b2 0 100Meg
R_b5 a3 0 100Meg
R_b6 b3 0 100Meg
R_b7 a4 0 100Meg
R_b8 b4 0 100Meg
.ends IC_74HC08

* ------------------------------------------------------------------------------
* 74HC32N QUAD 2-INPUT OR GATE
* ------------------------------------------------------------------------------
.subckt IC_74HC32 a1 b1 y1 a2 b2 y2 gnd y3 a3 b3 y4 a4 b4 vcc
a_in [a1 b1 a2 b2 a3 b3 a4 b4] [da1 db1 da2 db2 da3 db3 da4 db4] lb_adc
a_g1 [da1 db1] dy1 lb_or
a_g2 [da2 db2] dy2 lb_or
a_g3 [da3 db3] dy3 lb_or
a_g4 [da4 db4] dy4 lb_or
a_out [dy1 dy2 dy3 dy4] [y1 y2 y3 y4] lb_dac
R_p vcc gnd 100k
R_b1 a1 0 100Meg
R_b2 b1 0 100Meg
R_b3 a2 0 100Meg
R_b4 b2 0 100Meg
R_b5 a3 0 100Meg
R_b6 b3 0 100Meg
R_b7 a4 0 100Meg
R_b8 b4 0 100Meg
R_o2 y2 0 100Meg
R_o3 y3 0 100Meg
R_o4 y4 0 100Meg
.ends IC_74HC32

* ------------------------------------------------------------------------------
* 74HC157N QUAD 2-TO-1 MULTIPLEXER (active-low /E)
* ------------------------------------------------------------------------------
.subckt IC_74HC157 sel i1a i1b y1 i2a i2b y2 gnd y3 i3b i3a y4 i4b i4a en_n vcc
a_in [sel en_n i1a i1b i2a i2b i3a i3b i4a i4b] [dsel den_n d1a d1b d2a d2b d3a d3b d4a d4b] lb_adc
a_nsel dsel dnsel lb_inv
a_en den_n den lb_inv

a_m1a [den dnsel d1a] m1a lb_and
a_m1b [den dsel d1b] m1b lb_and
a_y1 [m1a m1b] dy1 lb_or

a_m2a [den dnsel d2a] m2a lb_and
a_m2b [den dsel d2b] m2b lb_and
a_y2 [m2a m2b] dy2 lb_or

a_m3a [den dnsel d3a] m3a lb_and
a_m3b [den dsel d3b] m3b lb_and
a_y3 [m3a m3b] dy3 lb_or

a_m4a [den dnsel d4a] m4a lb_and
a_m4b [den dsel d4b] m4b lb_and
a_y4 [m4a m4b] dy4 lb_or

a_out [dy1 dy2 dy3 dy4] [y1 y2 y3 y4] lb_dac
R_p vcc gnd 100k
R_b1 sel 0 100Meg
R_b2 en_n 0 100Meg
R_o2 y2 0 100Meg
R_o3 y3 0 100Meg
R_o4 y4 0 100Meg
.ends IC_74HC157

* ------------------------------------------------------------------------------
* 74HC192N SYNCHRONOUS BCD UP/DOWN DECADE COUNTER
* Pin order: 1=p1 2=q1 3=q0 4=cpd 5=cpu 6=q2 7=q3 8=gnd 9=p3 10=p2 11=pl_n
*            12=tcu_n 13=tcd_n 14=mr 15=p0 16=vcc
* ------------------------------------------------------------------------------
.subckt IC_74HC192 p1 q1 q0 cpd cpu q2 q3 gnd p3 p2 pl_n tcu_n tcd_n mr p0 vcc
a_in [cpu cpd mr pl_n p0 p1 p2 p3] [d_cpu d_cpd d_mr d_pln dp0 dp1 dp2 dp3] lb_adc
a_inv_cpu d_cpu d_cpun lb_inv
a_inv_cpd d_cpd d_cpdn lb_inv
a_inv_mr  d_mr  d_mrn  lb_inv
a_inv_pl  d_pln d_pl   lb_inv
a_inv_p0  dp0   dp0n   lb_inv
a_inv_p1  dp1   dp1n   lb_inv
a_inv_p2  dp2   dp2n   lb_inv
a_inv_p3  dp3   dp3n   lb_inv

* Combined rising-edge clock (CPU & CPD) + direction latch (set when CPU=0, reset when CPD=0)
a_clk [d_cpu d_cpd] d_clk lb_and
a_set_up [d_cpun d_cpd] d_set_up lb_and
a_rst_up [d_cpdn d_cpu] d_rst_up lb_and
a_en_dir d_en_dir lb_pu
a_dir_latch d_set_up d_rst_up d_en_dir NULL NULL dir_up dir_dn lb_sr

* Async MR (priority) & /PL set/reset signals per flip-flop
a_s0 [d_mrn d_pl dp0]  s0 lb_and
a_r0a [d_pl dp0n] r0a lb_and
a_r0 [d_mr r0a] r0 lb_or

a_s1 [d_mrn d_pl dp1]  s1 lb_and
a_r1a [d_pl dp1n] r1a lb_and
a_r1 [d_mr r1a] r1 lb_or

a_s2 [d_mrn d_pl dp2]  s2 lb_and
a_r2a [d_pl dp2n] r2a lb_and
a_r2 [d_mr r2a] r2 lb_or

a_s3 [d_mrn d_pl dp3]  s3 lb_and
a_r3a [d_pl dp3n] r3a lb_and
a_r3 [d_mr r3a] r3 lb_or

* 4 D Flip-Flops (BCD state Q3..Q0 and complements NQ3..NQ0)
a_ff0 d_next0 d_clk s0 r0 dq0 nq0 lb_dff
a_ff1 d_next1 d_clk s1 r1 dq1 nq1 lb_dff
a_ff2 d_next2 d_clk s2 r2 dq2 nq2 lb_dff
a_ff3 d_next3 d_clk s3 r3 dq3 nq3 lb_dff

* Next-State UP Equations (0->1->...->9->0)
* up0 = nq0
* up1 = (nq3 & nq1 & dq0) | (dq1 & nq0)
a_u1a [nq3 nq1 dq0] u1a lb_and
a_u1b [dq1 nq0] u1b lb_and
a_up1 [u1a u1b] up1 lb_or
* up2 = (dq2 & nq1) | (dq2 & nq0) | (nq2 & dq1 & dq0)
a_u2a [dq2 nq1] u2a lb_and
a_u2b [dq2 nq0] u2b lb_and
a_u2c [nq2 dq1 dq0] u2c lb_and
a_up2 [u2a u2b u2c] up2 lb_or
* up3 = (dq2 & dq1 & dq0) | (dq3 & nq0)
a_u3a [dq2 dq1 dq0] u3a lb_and
a_u3b [dq3 nq0] u3b lb_and
a_up3 [u3a u3b] up3 lb_or

* Next-State DOWN Equations (0->9->8->...->1->0)
* dn0 = nq0
* dn1 = (dq1 & dq0) | (dq2 & nq1 & nq0) | (dq3 & nq1 & nq0)
a_d1a [dq1 dq0] d1a lb_and
a_d1b [dq2 nq1 nq0] d1b lb_and
a_d1c [dq3 nq1 nq0] d1c lb_and
a_dn1 [d1a d1b d1c] dn1 lb_or
* dn2 = (dq2 & dq0) | (dq2 & dq1) | (dq3 & nq0)
a_d2a [dq2 dq0] d2a lb_and
a_d2b [dq2 dq1] d2b lb_and
a_d2c [dq3 nq0] d2c lb_and
a_dn2 [d2a d2b d2c] dn2 lb_or
* dn3 = (dq3 & dq0) | (nq3 & nq2 & nq1 & nq0)
a_d3a [dq3 dq0] d3a lb_and
a_d3b [nq3 nq2 nq1 nq0] d3b lb_and
a_dn3 [d3a d3b] dn3 lb_or

* Direction Mux -> D inputs
a_n0_sel [nq0 nq0] d_next0 lb_or
a_n1u [dir_up up1] n1u lb_and
a_n1d [dir_dn dn1] n1d lb_and
a_n1  [n1u n1d] d_next1 lb_or
a_n2u [dir_up up2] n2u lb_and
a_n2d [dir_dn dn2] n2d lb_and
a_n2  [n2u n2d] d_next2 lb_or
a_n3u [dir_up up3] n3u lb_and
a_n3d [dir_dn dn3] n3d lb_and
a_n3  [n3u n3d] d_next3 lb_or

* Terminal Count Outputs (active LOW):
* /TCU = !(Q=9 & !CPU), /TCD = !(Q=0 & !CPD)
a_is9 [dq3 nq2 nq1 dq0 d_cpun] tcu_hi lb_and
a_tcu tcu_hi d_tcun lb_inv
a_is0 [nq3 nq2 nq1 nq0 d_cpdn] tcd_hi lb_and
a_tcd tcd_hi d_tcdn lb_inv

a_out [dq0 dq1 dq2 dq3 d_tcun d_tcdn] [q0 q1 q2 q3 tcu_n tcd_n] lb_dac
R_p vcc gnd 50k
R_otcu tcu_n 0 100Meg
R_otcd tcd_n 0 100Meg
.ends IC_74HC192

* ------------------------------------------------------------------------------
* 74HC4511N BCD-TO-7-SEGMENT DECODER/DRIVER
* Pin order: 1=b1 2=b2 3=lt_n 4=bi_n 5=le 6=b3 7=b0 8=gnd 9=se 10=sd 11=sc 12=sb
*            13=sa 14=sg 15=sf 16=vcc
* ------------------------------------------------------------------------------
.subckt IC_74HC4511 b1 b2 lt_n bi_n le b3 b0 gnd se sd sc sb sa sg sf vcc
a_in [b0 b1 b2 b3 lt_n bi_n le] [d0 d1 d2 d3 d_ltn d_bin d_le] lb_adc
a_n0 d0 n0 lb_inv
a_n1 d1 n1 lb_inv
a_n2 d2 n2 lb_inv
a_n3 d3 n3 lb_inv
a_lt d_ltn d_lt lb_inv

* Exact BCD Minterms 0..9 (10..15 blanked)
a_m0 [n3 n2 n1 n0] m0 lb_and
a_m1 [n3 n2 n1 d0] m1 lb_and
a_m2 [n3 n2 d1 n0] m2 lb_and
a_m3 [n3 n2 d1 d0] m3 lb_and
a_m4 [n3 d2 n1 n0] m4 lb_and
a_m5 [n3 d2 n1 d0] m5 lb_and
a_m6 [n3 d2 d1 n0] m6 lb_and
a_m7 [n3 d2 d1 d0] m7 lb_and
a_m8 [d3 n2 n1 n0] m8 lb_and
a_m9 [d3 n2 n1 d0] m9 lb_and

* Segment Decodes
a_sa0 [m0 m2 m3 m5 m7 m8 m9] sa0 lb_or
a_sb0 [m0 m1 m2 m3 m4 m7 m8 m9] sb0 lb_or
a_sc0 [m0 m1 m3 m4 m5 m6 m7 m8 m9] sc0 lb_or
a_sd0 [m0 m2 m3 m5 m6 m8] sd0 lb_or
a_se0 [m0 m2 m6 m8] se0 lb_or
a_sf0 [m0 m4 m5 m6 m8 m9] sf0 lb_or
a_sg0 [m2 m3 m4 m5 m6 m8 m9] sg0 lb_or

* Lamp Test (/LT) & Blanking (/BI) Gating
a_sae [d_bin sa0] sae lb_and
a_sbe [d_bin sb0] sbe lb_and
a_sce [d_bin sc0] sce lb_and
a_sde [d_bin sd0] sde lb_and
a_see [d_bin se0] see lb_and
a_sfe [d_bin sf0] sfe lb_and
a_sge [d_bin sg0] sge lb_and

a_oa [d_lt sae] da lb_or
a_ob [d_lt sbe] db lb_or
a_oc [d_lt sce] dc lb_or
a_od [d_lt sde] dd lb_or
a_oe [d_lt see] de lb_or
a_of [d_lt sfe] df lb_or
a_og [d_lt sge] dg lb_or

a_out [da db dc dd de df dg] [sa sb sc sd se sf sg] lb_dac
R_p vcc gnd 50k
R_bleed_le le 0 100Meg
.ends IC_74HC4511

* ------------------------------------------------------------------------------
* 5161AS COMMON-CATHODE 7-SEGMENT LED DISPLAY
* Pin order: 1=e 2=d 3=cc1 4=c 5=dp 6=b 7=a 8=cc2 9=f 10=g
* ------------------------------------------------------------------------------
.subckt SEG7_5161AS e d cc1 c dp b a cc2 f g
R_cc cc1 cc2 0.01
Da a cc1 mod_led_5mm
Db b cc1 mod_led_5mm
Dc c cc1 mod_led_5mm
Dd d cc1 mod_led_5mm
De e cc1 mod_led_5mm
Df f cc1 mod_led_5mm
Dg g cc1 mod_led_5mm
R_dp dp cc1 100Meg
.ends SEG7_5161AS
`;
}

/**
 * Generates an official KiCad 8/9/10 Simulator Workbook (version 6 — logicbench_0_100_3d.wbk)
 * so Inspect -> Simulator auto-loads .tran 2m 15 uic and plots both:
 *  - Tab 1: Exact decoded 0 -> 100 -> 0 numerical count staircase + OVER_100 / MR_ALL reset pulse
 *  - Tab 2: Stacked digital logic analyzer view (CLK_MAIN, U_Q0, T_Q0, H_Q0, MR_ALL)
 */
export function generateSimWorkbook(): string {
  const countExpr =
    '(V(/U_Q0)+2*V(/U_Q1)+4*V(/U_Q2)+8*V(/U_Q3)+10*V(/T_Q0)+20*V(/T_Q1)+40*V(/T_Q2)+80*V(/T_Q3)+100*V(/H_Q0))/5';
  const overScaled = 'V(/OVER_100)*15';
  const mrScaled = 'V(/MR_ALL)*15';

  const u0Stacked = 'V(/U_Q0)+6';
  const t0Stacked = 'V(/T_Q0)+12';
  const h0Stacked = 'V(/H_Q0)+18';
  const mrStacked = 'V(/MR_ALL)+24';

  const wbk = {
    last_sch_text_sim_command: '',
    tabs: [
      {
        analysis: 'TRAN',
        commands: ['.tran 2m 15 uic', '.kicad adjustpaths', '.save all'],
        dottedSecondary: true,
        margins: {
          bottom: 45,
          left: 70,
          right: 70,
          top: 30,
        },
        measurements: [],
        showGrid: true,
        traces: [
          { color: 'rgb(56, 189, 248)', signal: countExpr, trace_type: 257 },
          { color: 'rgb(250, 204, 21)', signal: overScaled, trace_type: 257 },
          { color: 'rgb(244, 63, 94)', signal: mrScaled, trace_type: 257 },
        ],
      },
      {
        analysis: 'TRAN',
        commands: ['.tran 2m 15 uic', '.kicad adjustpaths', '.save all'],
        dottedSecondary: true,
        margins: {
          bottom: 45,
          left: 70,
          right: 70,
          top: 30,
        },
        measurements: [],
        showGrid: true,
        traces: [
          { color: 'rgb(56, 189, 248)', signal: 'V(/CLK_MAIN)', trace_type: 257 },
          { color: 'rgb(74, 222, 128)', signal: u0Stacked, trace_type: 257 },
          { color: 'rgb(250, 204, 21)', signal: t0Stacked, trace_type: 257 },
          { color: 'rgb(192, 132, 252)', signal: h0Stacked, trace_type: 257 },
          { color: 'rgb(244, 63, 94)', signal: mrStacked, trace_type: 257 },
        ],
      },
    ],
    user_defined_signals: [countExpr, overScaled, mrScaled, u0Stacked, t0Stacked, h0Stacked, mrStacked],
    version: 6,
  };
  return JSON.stringify(wbk, null, 2) + '\n';
}
