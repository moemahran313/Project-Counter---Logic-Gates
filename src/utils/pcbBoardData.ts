export interface PlacedComponent {
  ref: string;
  value: string;
  footprint: string;
  x: number; // mm (0..180)
  y: number; // mm (0..125)
  rot: number; // degrees (0 for all parts so geometry is 100% unambiguous)
  pins: Record<string, string>; // pinNumber -> netName
  kind:
    | 'dip8'
    | 'dip14'
    | 'dip16'
    | 'seg7'
    | 'res_h'
    | 'res_v'
    | 'cap_elec'
    | 'cap_cer'
    | 'diode_h'
    | 'diode_v'
    | 'led'
    | 'sw3'
    | 'btn4'
    | 'pot3'
    | 'barrel'
    | 'fuse';
}

export interface LocalPad {
  pin: string;
  shape: 'rect' | 'circle';
  lx: number;
  ly: number;
  size: number;
  drill: number;
}

export interface WorldPad {
  ref: string;
  pin: string;
  x: number;
  y: number;
  size: number;
  drill: number;
  net: string;
  netId: number;
}

export interface RoutedSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  layer: 'F.Cu' | 'B.Cu';
  netId: number;
  netName: string;
}

export interface RoutedVia {
  x: number;
  y: number;
  size: number;
  drill: number;
  netId: number;
  netName: string;
}

export interface WireJumper {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  netId: number;
  netName: string;
  padSize: number;
  drill: number;
}

export interface RouteGeometry {
  segments: RoutedSegment[];
  vias: RoutedVia[];
  jumpers: WireJumper[];
  unroutedConnections: Array<{ net: string; from: string; to: string }>;
  totalConnections: number;
  routedConnections: number;
  unconnectedGndPads: number;
}

export interface RouteResult {
  segments: RoutedSegment[];
  vias: RoutedVia[];
  jumpers: WireJumper[];
  unroutedConnections: Array<{ net: string; from: string; to: string }>;
  totalConnections: number;
  routedConnections: number;
  drcSummary: {
    padShorts: number;
    trackPadClearanceErrors: number;
    trackTrackClearanceErrors: number;
    viaClearanceErrors: number;
    jumperClearanceErrors: number;
    smallDrillErrors: number;
    fcuSegments: number;
    courtyardOverlaps: number;
    edgeViolations: number;
    unconnectedGndPads: number;
  };
}

export const BOARD_W_MM = 180;
export const BOARD_H_MM = 125;
export const MOUNTING_HOLES: Array<[number, number]> = [
  [6.35, 6.35],
  [BOARD_W_MM - 6.35, 6.35],
  [6.35, BOARD_H_MM - 6.35],
  [BOARD_W_MM - 6.35, BOARD_H_MM - 6.35],
];

/** Exact local pad coordinates for every footprint kind (all rot=0; 1.60mm+ B.Cu pads for easy non-PTH hand soldering) */
export function getLocalPads(kind: PlacedComponent['kind']): LocalPad[] {
  if (kind === 'dip8' || kind === 'dip14' || kind === 'dip16') {
    const count = kind === 'dip8' ? 8 : kind === 'dip14' ? 14 : 16;
    const half = count / 2;
    const pads: LocalPad[] = [];
    for (let i = 0; i < half; i++) {
      pads.push({ pin: String(i + 1), shape: i === 0 ? 'rect' : 'circle', lx: i * 2.54, ly: 3.81, size: 1.6, drill: 0.8 });
    }
    for (let i = 0; i < half; i++) {
      pads.push({
        pin: String(half + i + 1),
        shape: 'circle',
        lx: (half - 1 - i) * 2.54,
        ly: -3.81,
        size: 1.6,
        drill: 0.8,
      });
    }
    return pads;
  }
  if (kind === 'seg7') {
    const pads: LocalPad[] = [];
    for (let i = 0; i < 5; i++) {
      pads.push({ pin: String(i + 1), shape: i === 0 ? 'rect' : 'circle', lx: i * 2.54, ly: 7.62, size: 1.6, drill: 0.8 });
    }
    for (let i = 0; i < 5; i++) {
      pads.push({ pin: String(6 + i), shape: 'circle', lx: (4 - i) * 2.54, ly: -7.62, size: 1.6, drill: 0.8 });
    }
    return pads;
  }
  if (kind === 'res_h') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.6, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 10.16, ly: 0, size: 1.6, drill: 0.8 },
    ];
  }
  if (kind === 'res_v') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.6, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 0, ly: 10.16, size: 1.6, drill: 0.8 },
    ];
  }
  if (kind === 'diode_h') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.6, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 7.62, ly: 0, size: 1.6, drill: 0.8 },
    ];
  }
  if (kind === 'diode_v') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.6, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 0, ly: 7.62, size: 1.6, drill: 0.8 },
    ];
  }
  if (kind === 'cap_elec' || kind === 'cap_cer' || kind === 'led') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.6, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 2.54, ly: 0, size: 1.6, drill: 0.8 },
    ];
  }
  if (kind === 'fuse') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.7, drill: 1.0 },
      { pin: '2', shape: 'circle', lx: 5.08, ly: 0, size: 1.7, drill: 1.0 },
    ];
  }
  if (kind === 'sw3' || kind === 'pot3') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.6, drill: 0.9 },
      { pin: '2', shape: 'circle', lx: 2.54, ly: 0, size: 1.6, drill: 0.9 },
      { pin: '3', shape: 'circle', lx: 5.08, ly: 0, size: 1.6, drill: 0.9 },
    ];
  }
  if (kind === 'btn4') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.7, drill: 1.0 },
      { pin: '2', shape: 'circle', lx: 6.35, ly: 0, size: 1.7, drill: 1.0 },
      { pin: '3', shape: 'circle', lx: 0, ly: 5.08, size: 1.7, drill: 1.0 },
      { pin: '4', shape: 'circle', lx: 6.35, ly: 5.08, size: 1.7, drill: 1.0 },
    ];
  }
  // barrel jack PJ-002A (aligned to 0.635mm grid)
  return [
    { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 2.8, drill: 1.8 },
    { pin: '2', shape: 'circle', lx: -6.35, ly: 0, size: 2.8, drill: 1.8 },
    { pin: '3', shape: 'circle', lx: -3.175, ly: 4.445, size: 2.8, drill: 1.8 },
  ];
}

/** Local courtyard bounding box [xMin, yMin, xMax, yMax] for DRC & F.CrtYd (encloses full physical component body) */
export function getLocalCourtyard(kind: PlacedComponent['kind']): [number, number, number, number] {
  const pads = getLocalPads(kind);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of pads) {
    const r = p.size / 2 + 0.35;
    if (p.lx - r < minX) minX = p.lx - r;
    if (p.lx + r > maxX) maxX = p.lx + r;
    if (p.ly - r < minY) minY = p.ly - r;
    if (p.ly + r > maxY) maxY = p.ly + r;
  }
  if (kind === 'res_h' || kind === 'diode_h') {
    minY = Math.min(minY, -1.5);
    maxY = Math.max(maxY, 1.5);
  } else if (kind === 'res_v' || kind === 'diode_v') {
    minX = Math.min(minX, -1.5);
    maxX = Math.max(maxX, 1.5);
  } else if (kind === 'dip8' || kind === 'dip14' || kind === 'dip16') {
    minX -= 0.25;
    maxX += 0.25;
  } else if (kind === 'seg7') {
    minX -= 0.5; maxX += 0.5; minY -= 0.9; maxY += 0.9;
  } else if (kind === 'cap_elec' || kind === 'cap_cer' || kind === 'led') {
    minX = Math.min(minX, -1.4);
    maxX = Math.max(maxX, 3.94);
    minY = Math.min(minY, -2.6);
    maxY = Math.max(maxY, 2.6);
  } else if (kind === 'fuse') {
    minX = Math.min(minX, -1.4);
    maxX = Math.max(maxX, 6.48);
    minY = Math.min(minY, -2.1);
    maxY = Math.max(maxY, 2.1);
  } else if (kind === 'sw3') {
    minX = Math.min(minX, -1.8);
    maxX = Math.max(maxX, 6.88);
    minY = Math.min(minY, -2.4);
    maxY = Math.max(maxY, 2.4);
  } else if (kind === 'pot3') {
    minX = Math.min(minX, -1.35);
    maxX = Math.max(maxX, 6.43);
    minY = Math.min(minY, -3.5);
    maxY = Math.max(maxY, 3.5);
  } else if (kind === 'barrel') {
    minX -= 2.0; maxX += 1.0; minY -= 1.5; maxY += 1.0;
  }
  return [minX, minY, maxX, maxY];
}

/**
 * Complete, DRC-spaced 180mm x 125mm PCB placement & netlist database.
 * Every single component sits on an exact 2.54mm / 1.27mm grid with generous routing channels.
 */
export function buildPlacedComponents(): PlacedComponent[] {
  const comps: PlacedComponent[] = [];

  // ==================== STAGE 1: 5V POWER SUPPLY & PROTECTION ====================
  comps.push({
    ref: 'J1',
    value: 'PJ-002A_5V_DC',
    footprint: 'Connector_BarrelJack:BarrelJack_Horizontal',
    x: 20.32,
    y: 20.32,
    rot: 0,
    kind: 'barrel',
    pins: { '1': '+5V_IN', '2': 'GND', '3': 'GND' },
  });

  comps.push({
    ref: 'F1',
    value: '500mA_PPTC',
    footprint: 'Capacitor_THT:C_Disc_D7.5mm_W4.4mm_P5.00mm',
    x: 27.94,
    y: 17.78,
    rot: 0,
    kind: 'fuse',
    pins: { '1': '+5V_IN', '2': '+5V_FUSED' },
  });

  comps.push({
    ref: 'SW1',
    value: 'PWR_SPDT',
    footprint: 'Button_Switch_THT:SW_Slide_SPDT_Straight_CK_OS102011MS2Q',
    x: 38.1,
    y: 17.78,
    rot: 0,
    kind: 'sw3',
    pins: { '1': '+5V_FUSED', '2': 'VCC', '3': '' },
  });

  comps.push({
    ref: 'C1',
    value: '100uF_16V',
    footprint: 'Capacitor_THT:CP_Radial_D5.0mm_P2.50mm',
    x: 48.26,
    y: 17.78,
    rot: 0,
    kind: 'cap_elec',
    pins: { '1': 'VCC', '2': 'GND' },
  });

  comps.push({
    ref: 'C2',
    value: '100nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 55.88,
    y: 17.78,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'VCC', '2': 'GND' },
  });

  comps.push({
    ref: 'D3',
    value: '1N5819',
    footprint: 'Diode_THT:D_DO-41_SOD81_P7.62mm_Horizontal',
    x: 27.94,
    y: 27.94,
    rot: 0,
    kind: 'diode_h',
    pins: { '1': 'VCC', '2': 'GND' },
  });

  comps.push({
    ref: 'R1',
    value: '330R',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 43.18,
    y: 27.94,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'VCC', '2': 'LED1_A' },
  });

  comps.push({
    ref: 'LED1',
    value: 'GREEN_PWR',
    footprint: 'LED_THT:LED_D5.0mm',
    x: 58.42,
    y: 27.94,
    rot: 0,
    kind: 'led',
    pins: { '1': 'GND', '2': 'LED1_A' },
  });

  // ==================== STAGE 2: NE555 CLOCK, SCHMITT DEBOUNCE & 74HC157 MUX ====================
  comps.push({
    ref: 'U1',
    value: 'NE555P',
    footprint: 'Package_DIP:DIP-8_W7.62mm',
    x: 15.24,
    y: 45.72,
    rot: 0,
    kind: 'dip8',
    pins: {
      '1': 'GND',
      '2': 'TIM_CAP',
      '3': 'CLK_AUTO',
      '4': 'VCC',
      '5': 'TIM_CONT',
      '6': 'TIM_CAP',
      '7': 'TIM_DISCH',
      '8': 'VCC',
    },
  });

  comps.push({
    ref: 'R2',
    value: '3.3k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 30.48,
    y: 40.64,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'VCC', '2': 'TIM_DISCH' },
  });

  comps.push({
    ref: 'R3',
    value: '3.3k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 30.48,
    y: 48.26,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'TIM_POT', '2': 'TIM_CAP' },
  });

  comps.push({
    ref: 'RV1',
    value: '100k_LIN',
    footprint: 'Potentiometer_THT:Potentiometer_Bourns_3296W_Vertical',
    x: 43.18,
    y: 45.72,
    rot: 0,
    kind: 'pot3',
    pins: { '1': 'TIM_DISCH', '2': 'TIM_POT', '3': 'TIM_POT' },
  });

  comps.push({
    ref: 'C3',
    value: '15uF_16V',
    footprint: 'Capacitor_THT:CP_Radial_D5.0mm_P2.50mm',
    x: 15.24,
    y: 58.42,
    rot: 0,
    kind: 'cap_elec',
    pins: { '1': 'TIM_CAP', '2': 'GND' },
  });

  comps.push({
    ref: 'C4',
    value: '10nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 22.86,
    y: 58.42,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'TIM_CONT', '2': 'GND' },
  });

  comps.push({
    ref: 'U3',
    value: '74HC157N',
    footprint: 'Package_DIP:DIP-16_W7.62mm',
    x: 55.88,
    y: 48.26,
    rot: 0,
    kind: 'dip16',
    pins: {
      '1': 'MODE_SEL',
      '2': 'CLK_MANUAL',
      '3': 'CLK_AUTO',
      '4': 'CLK_MAIN',
      '5': 'GND',
      '6': 'GND',
      '7': '',
      '8': 'GND',
      '9': '',
      '10': 'GND',
      '11': 'GND',
      '12': '',
      '13': 'GND',
      '14': 'GND',
      '15': 'GND',
      '16': 'VCC',
    },
  });

  comps.push({
    ref: 'R7',
    value: '330R',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 33.02,
    y: 58.42,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'CLK_MAIN', '2': 'LED3_A' },
  });

  comps.push({
    ref: 'LED3',
    value: 'BLUE_CLK',
    footprint: 'LED_THT:LED_D5.0mm',
    x: 48.26,
    y: 58.42,
    rot: 0,
    kind: 'led',
    pins: { '1': 'GND', '2': 'LED3_A' },
  });

  // Manual Clock Button + RC Debounce + Schmitt Trigger U2
  comps.push({
    ref: 'BTN_CLK',
    value: 'STEP_TACT',
    footprint: 'Button_Switch_THT:SW_PUSH_6mm',
    x: 15.24,
    y: 71.12,
    rot: 0,
    kind: 'btn4',
    pins: { '1': 'BTN_CLK_RAW', '2': 'BTN_CLK_RAW', '3': 'GND', '4': 'GND' },
  });

  comps.push({
    ref: 'R4',
    value: '10k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 27.94,
    y: 68.58,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'VCC', '2': 'BTN_CLK_RAW' },
  });

  comps.push({
    ref: 'R32',
    value: '2.2k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 27.94,
    y: 76.2,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'BTN_CLK_RAW', '2': 'BTN_CLK_FILT' },
  });

  comps.push({
    ref: 'C5',
    value: '100nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 43.18,
    y: 73.66,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'BTN_CLK_FILT', '2': 'GND' },
  });

  comps.push({
    ref: 'U2',
    value: '74HC14N',
    footprint: 'Package_DIP:DIP-14_W7.62mm',
    x: 53.34,
    y: 76.2,
    rot: 0,
    kind: 'dip14',
    pins: {
      '1': 'BTN_CLK_FILT',
      '2': 'CLK_MANUAL',
      '3': 'BTN_RST_FILT',
      '4': 'RST_PULSE',
      '5': 'STR_MR_RC',
      '6': '/MR_AUTO',
      '7': 'GND',
      '8': 'MR_AUTO',
      '9': '/MR_AUTO',
      '10': '/PL_ALL',
      '11': 'STR_PL_RC',
      '12': '',
      '13': 'GND',
      '14': 'VCC',
    },
  });

  // Reset Button + POR RC Debounce
  comps.push({
    ref: 'BTN_RST',
    value: 'RST_TACT',
    footprint: 'Button_Switch_THT:SW_PUSH_6mm',
    x: 15.24,
    y: 96.52,
    rot: 0,
    kind: 'btn4',
    pins: { '1': 'BTN_RST_RAW', '2': 'BTN_RST_RAW', '3': 'GND', '4': 'GND' },
  });

  comps.push({
    ref: 'R5',
    value: '10k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 27.94,
    y: 93.98,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'VCC', '2': 'BTN_RST_RAW' },
  });

  comps.push({
    ref: 'R33',
    value: '2.2k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 27.94,
    y: 101.6,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'BTN_RST_RAW', '2': 'BTN_RST_FILT' },
  });

  comps.push({
    ref: 'C6',
    value: '100nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 43.18,
    y: 99.06,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'BTN_RST_FILT', '2': 'GND' },
  });

  // SW2 Mode Switch + Pull-down + LED2
  comps.push({
    ref: 'SW2',
    value: 'MODE_SPDT',
    footprint: 'Button_Switch_THT:SW_Slide_SPDT_Straight_CK_OS102011MS2Q',
    x: 53.34,
    y: 93.98,
    rot: 0,
    kind: 'sw3',
    pins: { '1': 'VCC', '2': 'MODE_SEL', '3': 'GND' },
  });

  comps.push({
    ref: 'R34',
    value: '10k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 53.34,
    y: 101.6,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'MODE_SEL', '2': 'GND' },
  });

  comps.push({
    ref: 'R6',
    value: '330R',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 53.34,
    y: 109.22,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'MODE_SEL', '2': 'LED2_A' },
  });

  comps.push({
    ref: 'LED2',
    value: 'YELLOW_MODE',
    footprint: 'LED_THT:LED_D5.0mm',
    x: 68.58,
    y: 109.22,
    rot: 0,
    kind: 'led',
    pins: { '1': 'GND', '2': 'LED2_A' },
  });

  // ==================== STAGE 4: 3x 7-SEGMENT DISPLAYS + 21x 330R + 3x 74HC4511 ====================
  const digitCols = [
    { ds: 'DS1', dec: 'U12', cnt: 'U6', prefix: 'H', x: 93.98, rStart: 9 },
    { ds: 'DS2', dec: 'U11', cnt: 'U5', prefix: 'T', x: 121.92, rStart: 16 },
    { ds: 'DS3', dec: 'U10', cnt: 'U4', prefix: 'U', x: 149.86, rStart: 23 },
  ];

  const segOrder = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

  for (const col of digitCols) {
    comps.push({
      ref: col.ds,
      value: '5161AS_CC',
      footprint: 'Display_7Segment:7SegmentLED_LTS6760_LTS6780',
      x: col.x,
      y: 21.59,
      rot: 0,
      kind: 'seg7',
      pins: {
        '1': `${col.ds}_E`,
        '2': `${col.ds}_D`,
        '3': 'GND',
        '4': `${col.ds}_C`,
        '5': '',
        '6': `${col.ds}_B`,
        '7': `${col.ds}_A`,
        '8': 'GND',
        '9': `${col.ds}_F`,
        '10': `${col.ds}_G`,
      },
    });

    segOrder.forEach((seg, idx) => {
      const rNum = col.rStart + idx;
      // Generous 3.81mm (150 mil) pitch centered under DS1/DS2/DS3
      comps.push({
        ref: `R${rNum}`,
        value: '330R',
        footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
        x: Math.round((col.x - 6.35 + idx * 3.81) * 1000) / 1000,
        y: 38.1,
        rot: 0,
        kind: 'res_v',
        pins: {
          '1': `${col.ds}_${seg}`,
          '2': `${col.ds}_DRV_${seg}`,
        },
      });
    });

    comps.push({
      ref: col.dec,
      value: '74HC4511N',
      footprint: 'Package_DIP:DIP-16_W7.62mm',
      x: col.x - 2.54,
      y: 63.5,
      rot: 0,
      kind: 'dip16',
      pins: {
        '1': `${col.prefix}_Q1`,
        '2': `${col.prefix}_Q2`,
        '3': 'VCC',
        '4': 'VCC',
        '5': 'GND',
        '6': `${col.prefix}_Q3`,
        '7': `${col.prefix}_Q0`,
        '8': 'GND',
        '9': `${col.ds}_DRV_E`,
        '10': `${col.ds}_DRV_D`,
        '11': `${col.ds}_DRV_C`,
        '12': `${col.ds}_DRV_B`,
        '13': `${col.ds}_DRV_A`,
        '14': `${col.ds}_DRV_G`,
        '15': `${col.ds}_DRV_F`,
        '16': 'VCC',
      },
    });
  }

  // ==================== STAGE 3A: 3x 74HC192 CASCADED BCD UP/DOWN COUNTERS ====================
  comps.push({
    ref: 'U6',
    value: '74HC192N',
    footprint: 'Package_DIP:DIP-16_W7.62mm',
    x: 91.44,
    y: 85.09,
    rot: 0,
    kind: 'dip16',
    pins: {
      '1': 'GND',
      '2': 'H_Q1',
      '3': 'H_Q0',
      '4': 'U5_TCD',
      '5': 'U5_TCU',
      '6': 'H_Q2',
      '7': 'H_Q3',
      '8': 'GND',
      '9': 'GND',
      '10': 'GND',
      '11': '/PL_ALL',
      '12': '',
      '13': '',
      '14': 'MR_ALL',
      '15': 'VCC',
      '16': 'VCC',
    },
  });

  comps.push({
    ref: 'U5',
    value: '74HC192N',
    footprint: 'Package_DIP:DIP-16_W7.62mm',
    x: 119.38,
    y: 85.09,
    rot: 0,
    kind: 'dip16',
    pins: {
      '1': 'GND',
      '2': 'T_Q1',
      '3': 'T_Q0',
      '4': 'U4_TCD',
      '5': 'U4_TCU',
      '6': 'T_Q2',
      '7': 'T_Q3',
      '8': 'GND',
      '9': 'GND',
      '10': 'GND',
      '11': '/PL_ALL',
      '12': 'U5_TCU',
      '13': 'U5_TCD',
      '14': 'MR_ALL',
      '15': 'GND',
      '16': 'VCC',
    },
  });

  comps.push({
    ref: 'U4',
    value: '74HC192N',
    footprint: 'Package_DIP:DIP-16_W7.62mm',
    x: 147.32,
    y: 85.09,
    rot: 0,
    kind: 'dip16',
    pins: {
      '1': 'GND',
      '2': 'U_Q1',
      '3': 'U_Q0',
      '4': 'CPD_IN',
      '5': 'CPU_IN',
      '6': 'U_Q2',
      '7': 'U_Q3',
      '8': 'GND',
      '9': 'GND',
      '10': 'GND',
      '11': '/PL_ALL',
      '12': 'U4_TCU',
      '13': 'U4_TCD',
      '14': 'MR_ALL',
      '15': 'GND',
      '16': 'VCC',
    },
  });

  // ==================== STAGE 3B: DIRECTION CONTROL & AUDITED 0-100 BOUNDARY GATES ====================
  comps.push({
    ref: 'SW3',
    value: 'DIR_SPDT',
    footprint: 'Button_Switch_THT:SW_Slide_SPDT_Straight_CK_OS102011MS2Q',
    x: 78.74,
    y: 93.98,
    rot: 0,
    kind: 'sw3',
    pins: { '1': 'VCC', '2': 'DIR_SEL', '3': 'GND' },
  });

  comps.push({
    ref: 'R35',
    value: '10k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 78.74,
    y: 101.6,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'DIR_SEL', '2': 'GND' },
  });

  comps.push({
    ref: 'R8',
    value: '330R',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 78.74,
    y: 109.22,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'DIR_SEL', '2': 'LED4_A' },
  });

  comps.push({
    ref: 'LED4',
    value: 'RED_DIR',
    footprint: 'LED_THT:LED_D5.0mm',
    x: 78.74,
    y: 116.84,
    rot: 0,
    kind: 'led',
    pins: { '1': 'GND', '2': 'LED4_A' },
  });

  comps.push({
    ref: 'U8',
    value: '74HC04N',
    footprint: 'Package_DIP:DIP-14_W7.62mm',
    x: 96.52,
    y: 110.49,
    rot: 0,
    kind: 'dip14',
    pins: {
      '1': 'DIR_SEL',
      '2': '/DIR_SEL',
      '3': 'CLK_UP_RAW',
      '4': 'CPU_IN',
      '5': 'CLK_DN_RAW',
      '6': 'CPD_IN',
      '7': 'GND',
      '8': '/H_Q3',
      '9': 'H_Q3',
      '10': '',
      '11': 'GND',
      '12': '',
      '13': 'GND',
      '14': 'VCC',
    },
  });

  comps.push({
    ref: 'U7',
    value: '74HC08N',
    footprint: 'Package_DIP:DIP-14_W7.62mm',
    x: 123.19,
    y: 110.49,
    rot: 0,
    kind: 'dip14',
    pins: {
      '1': 'CLK_MAIN',
      '2': 'DIR_SEL',
      '3': 'CLK_UP_RAW',
      '4': 'CLK_MAIN',
      '5': '/DIR_SEL',
      '6': 'CLK_DN_RAW',
      '7': 'GND',
      '8': 'H_IS_1',
      '9': 'H_Q0',
      '10': '/H_Q3',
      '11': 'OVER_100',
      '12': 'H_IS_1',
      '13': 'U_Q0',
      '14': 'VCC',
    },
  });

  comps.push({
    ref: 'U9',
    value: '74HC32N',
    footprint: 'Package_DIP:DIP-14_W7.62mm',
    x: 149.86,
    y: 110.49,
    rot: 0,
    kind: 'dip14',
    pins: {
      '1': 'MR_AUTO',
      '2': 'RST_PULSE',
      '3': 'MR_ALL',
      '4': 'GND',
      '5': 'GND',
      '6': '',
      '7': 'GND',
      '8': '',
      '9': 'GND',
      '10': 'GND',
      '11': '',
      '12': 'GND',
      '13': 'GND',
      '14': 'VCC',
    },
  });

  // 1us Wraparound Pulse-Stretcher Diodes, Resistors & Capacitors
  comps.push({
    ref: 'D1',
    value: '1N4148',
    footprint: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal',
    x: 170.18,
    y: 60.96,
    rot: 0,
    kind: 'diode_v',
    pins: { '1': 'STR_MR_RC', '2': 'OVER_100' },
  });
  comps.push({
    ref: 'R30',
    value: '1k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 175.26,
    y: 60.96,
    rot: 0,
    kind: 'res_v',
    pins: { '1': 'STR_MR_RC', '2': 'GND' },
  });
  comps.push({
    ref: 'C7',
    value: '1nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 170.18,
    y: 74.93,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'STR_MR_RC', '2': 'GND' },
  });

  comps.push({
    ref: 'D2',
    value: '1N4148',
    footprint: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal',
    x: 170.18,
    y: 83.82,
    rot: 0,
    kind: 'diode_v',
    pins: { '1': 'STR_PL_RC', '2': 'H_Q3' },
  });
  comps.push({
    ref: 'R31',
    value: '1k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 175.26,
    y: 83.82,
    rot: 0,
    kind: 'res_v',
    pins: { '1': 'STR_PL_RC', '2': 'GND' },
  });
  comps.push({
    ref: 'C8',
    value: '1nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 170.18,
    y: 97.79,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'STR_PL_RC', '2': 'GND' },
  });

  // 12 Local 100nF Ceramic Decoupling Capacitors (C9..C20)
  const bypassLocations: Array<[string, number, number]> = [
    ['C9', 15.24, 35.56],
    ['C10', 55.88, 66.04],
    ['C11', 55.88, 38.1],
    ['C12', 140.97, 73.66],
    ['C13', 113.03, 73.66],
    ['C14', 83.82, 85.09],
    ['C15', 142.24, 97.79],
    ['C16', 115.57, 97.79],
    ['C17', 170.18, 109.22],
    ['C18', 140.97, 63.5],
    ['C19', 113.03, 63.5],
    ['C20', 83.82, 63.5],
  ];
  for (const [ref, bx, by] of bypassLocations) {
    comps.push({
      ref,
      value: '100nF',
      footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
      x: bx,
      y: by,
      rot: 0,
      kind: 'cap_cer',
      pins: ref === 'C15' || ref === 'C16' ? { '1': 'GND', '2': 'VCC' } : { '1': 'VCC', '2': 'GND' },
    });
  }

  return comps;
}

export function buildNetTable(comps: PlacedComponent[]): Map<string, number> {
  const netSet = new Set<string>(['GND', 'VCC']);
  for (const c of comps) {
    for (const netName of Object.values(c.pins)) {
      if (netName) netSet.add(netName);
    }
  }
  const map = new Map<string, number>();
  map.set('', 0);
  let idx = 1;
  for (const name of netSet) {
    map.set(name, idx++);
  }
  return map;
}

export function collectWorldPads(comps: PlacedComponent[], nets: Map<string, number>): WorldPad[] {
  const pads: WorldPad[] = [];
  for (const c of comps) {
    const locals = getLocalPads(c.kind);
    for (const lp of locals) {
      const net = c.pins[lp.pin] ?? '';
      const netId = nets.get(net) ?? 0;
      pads.push({
        ref: c.ref,
        pin: lp.pin,
        x: Math.round((c.x + lp.lx) * 1000) / 1000,
        y: Math.round((c.y + lp.ly) * 1000) / 1000,
        size: lp.size,
        drill: lp.drill,
        net,
        netId,
      });
    }
  }
  MOUNTING_HOLES.forEach(([hx, hy], idx) => {
    pads.push({
      ref: `H${idx + 1}`,
      pin: '1',
      x: hx,
      y: hy,
      size: 6.0,
      drill: 3.2,
      net: 'GND',
      netId: 1,
    });
  });
  return pads;
}

function distPointToSeg(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function segsDist(
  ax1: number, ay1: number, ax2: number, ay2: number,
  bx1: number, by1: number, bx2: number, by2: number
): number {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) - (p2y - p1y) * (p3x - p1x);
  const d1 = ccw(ax1, ay1, ax2, ay2, bx1, by1);
  const d2 = ccw(ax1, ay1, ax2, ay2, bx2, by2);
  const d3 = ccw(bx1, by1, bx2, by2, ax1, ay1);
  const d4 = ccw(bx1, by1, bx2, by2, ax2, ay2);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return 0;
  }
  return Math.min(
    distPointToSeg(ax1, ay1, bx1, by1, bx2, by2),
    distPointToSeg(ax2, ay2, bx1, by1, bx2, by2),
    distPointToSeg(bx1, by1, ax1, ay1, ax2, ay2),
    distPointToSeg(bx2, by2, ax1, ay1, ax2, ay2)
  );
}

class MinHeap {
  private keys: number[] = [];
  private vals: number[] = [];
  get length() {
    return this.keys.length;
  }
  push(key: number, val: number) {
    let i = this.keys.length;
    this.keys.push(key);
    this.vals.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= this.keys[i]) break;
      [this.keys[p], this.keys[i]] = [this.keys[i], this.keys[p]];
      [this.vals[p], this.vals[i]] = [this.vals[i], this.vals[p]];
      i = p;
    }
  }
  pop(): number {
    const top = this.vals[0];
    const lastK = this.keys.pop()!;
    const lastV = this.vals.pop()!;
    if (this.keys.length > 0) {
      this.keys[0] = lastK;
      this.vals[0] = lastV;
      let i = 0;
      const n = this.keys.length;
      while (true) {
        let s = i;
        const l = (i << 1) + 1;
        const r = l + 1;
        if (l < n && this.keys[l] < this.keys[s]) s = l;
        if (r < n && this.keys[r] < this.keys[s]) s = r;
        if (s === i) break;
        [this.keys[i], this.keys[s]] = [this.keys[s], this.keys[i]];
        [this.vals[i], this.vals[s]] = [this.vals[s], this.vals[i]];
        i = s;
      }
    }
    return top;
  }
}

let cachedGeometry: RouteGeometry | null = null;
let cachedRouteResult: RouteResult | null = null;

/**
 * Fast cached 1-Layer Bottom-Only (B.Cu) A* routing geometry + Top Wire Jumpers.
 * Complies with local non-PTH etching rules (>= 0.60mm width, >= 0.60mm clearance, >= 0.80mm drills, zero F.Cu copper).
 */
export function routePcbGeometry(): RouteGeometry {
  if (cachedGeometry) return cachedGeometry;

  const comps = buildPlacedComponents();
  const nets = buildNetTable(comps);
  const allPads = collectWorldPads(comps, nets);

  const GRID = 0.635;
  const COLS = Math.floor(BOARD_W_MM / GRID) + 1;
  const ROWS = Math.floor(BOARD_H_MM / GRID) + 1;
  const CELLS = COLS * ROWS;

  const toGx = (x: number) => Math.round(x / GRID);
  const toGy = (y: number) => Math.round(y / GRID);

  const JMP_PAD_SIZE = 1.6;
  const JMP_DRILL = 0.85;
  const MAX_TRACK_HALF = 0.325; // half of 0.65mm VCC track

  const padOwner = new Uint16Array(CELLS);
  const padKeepout = new Uint16Array(CELLS);
  const trackOwnerBcu = new Uint16Array(CELLS);
  const jumperHoleNet = new Uint16Array(CELLS);
  const jumperPadBlock = new Uint8Array(CELLS);
  const jumperWireOwner = new Uint16Array(CELLS);
  const courtyardMask = new Uint8Array(CELLS);
  const escapeNet = new Uint16Array(CELLS);
  const escapeCost = new Uint8Array(CELLS);

  // Board perimeter keepout (>= 1.27mm from edges)
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (x < 2 || x > COLS - 3 || y < 2 || y > ROWS - 3) {
        padKeepout[y * COLS + x] = 0xffff;
        jumperPadBlock[y * COLS + x] = 1;
      }
    }
  }

  // Mark physical component bodies so Top Wire Jumpers never land underneath DIP ICs, displays, switches, or caps
  for (const c of comps) {
    const [cx1, cy1, cx2, cy2] = getLocalCourtyard(c.kind);
    const gx1 = Math.max(0, Math.floor((c.x + cx1) / GRID));
    const gy1 = Math.max(0, Math.floor((c.y + cy1) / GRID));
    const gx2 = Math.min(COLS - 1, Math.ceil((c.x + cx2) / GRID));
    const gy2 = Math.min(ROWS - 1, Math.ceil((c.y + cy2) / GRID));
    for (let y = gy1; y <= gy2; y++) {
      for (let x = gx1; x <= gx2; x++) {
        courtyardMask[y * COLS + x] = 1;
      }
    }
  }
  for (const [hx, hy] of MOUNTING_HOLES) {
    const gx = toGx(hx);
    const gy = toGy(hy);
    for (let dy = -6; dy <= 6; dy++) {
      const ny = gy + dy;
      if (ny < 0 || ny >= ROWS) continue;
      for (let dx = -6; dx <= 6; dx++) {
        const nx = gx + dx;
        if (nx < 0 || nx >= COLS) continue;
        if (Math.hypot(nx * GRID - hx, ny * GRID - hy) <= 3.9) {
          courtyardMask[ny * COLS + nx] = 1;
        }
      }
    }
  }

  // Pad keepout + exact per-pad jumper block + orthogonal pin-escape corridor protection
  for (const p of allPads) {
    const gx = toGx(p.x);
    const gy = toGy(p.y);
    const padR = p.size / 2;
    const clearR = padR + MAX_TRACK_HALF + 0.62;
    const jmpClearR = padR + JMP_PAD_SIZE / 2 + 0.65;
    const rCells = Math.ceil(jmpClearR / GRID) + 1;

    for (let dy = -rCells; dy <= rCells; dy++) {
      const ny = gy + dy;
      if (ny < 0 || ny >= ROWS) continue;
      for (let dx = -rCells; dx <= rCells; dx++) {
        const nx = gx + dx;
        if (nx < 0 || nx >= COLS) continue;
        const dist = Math.hypot(nx * GRID - p.x, ny * GRID - p.y);
        const idx = ny * COLS + nx;
        if (dist <= jmpClearR) {
          jumperPadBlock[idx] = 1;
        }
        if (dist <= clearR) {
          if (dx === 0 && dy === 0) {
            padOwner[idx] = p.netId || 0xffff;
          }
          if (padKeepout[idx] === 0) {
            padKeepout[idx] = p.netId || 0xffff;
          } else if (padKeepout[idx] !== p.netId) {
            padKeepout[idx] = 0xfffe;
          }
        }
      }
    }

    // Soft escape corridor cost on cells 2..4 steps out (including ±1 diagonal apron)
    // so earlier traces don't trap neighboring IC pins via Chebyshev-1 B.Cu halo
    if (p.netId >= 1) {
      for (const [edx, edy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const px = -edy;
        const py = edx;
        for (const step of [2, 3, 4]) {
          for (const side of [-1, 0, 1]) {
            if (step === 4 && side !== 0) continue;
            const nx = gx + edx * step + px * side;
            const ny = gy + edy * step + py * side;
            if (nx < 2 || nx > COLS - 3 || ny < 2 || ny > ROWS - 3) continue;
            const nidx = ny * COLS + nx;
            const base = step === 2 ? 255 : step === 3 ? 230 : 210;
            const penalty = side === 0 ? base : Math.floor(base * 0.72);
            if (escapeCost[nidx] < penalty) {
              escapeCost[nidx] = penalty;
              escapeNet[nidx] = escapeNet[nidx] === 0 || escapeNet[nidx] === p.netId ? p.netId : 0xffff;
            }
          }
        }
      }
    }
  }

  const netPadsMap = new Map<number, { name: string; pads: WorldPad[] }>();
  for (const p of allPads) {
    if (p.netId <= 1) continue;
    const entry = netPadsMap.get(p.netId) ?? { name: p.net, pads: [] };
    entry.pads.push(p);
    netPadsMap.set(p.netId, entry);
  }

  const baseNetOrder = Array.from(netPadsMap.entries())
    .map(([netId, data]) => {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of data.pads) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      const span = (maxX - minX) + (maxY - minY);
      const priority = data.name === 'VCC' ? 100000 : data.pads.length * 40 + span;
      return { netId, name: data.name, pads: data.pads, priority };
    })
    .sort((a, b) => a.priority - b.priority);

  // 3 Virtual Search Layers:
  //   0 = B.Cu Copper Trace (can route freely H/V on bottom copper)
  //   1 = Top Wire Jumper Horizontal (moves strictly along X on component side)
  //   2 = Top Wire Jumper Vertical   (moves strictly along Y on component side)
  const TOTAL_NODES = CELLS * 3;
  const gScore = new Int32Array(TOTAL_NODES);
  const cameFrom = new Int32Array(TOTAL_NODES);
  const visitedGen = new Uint32Array(TOTAL_NODES);
  let curGen = 0;

  // Can a B.Cu track (width 0.60-0.65mm) enter (gx, gy)? Requires >= 1.27mm from other-net B.Cu tracks & jumper pads
  const canEnterBcu = (gx: number, gy: number, netId: number): boolean => {
    const margin = netId === 1 ? 2 : 3;
    if (gx < margin || gx > COLS - 1 - margin || gy < margin || gy > ROWS - 1 - margin) return false;
    const idx = gy * COLS + gx;
    const pk = padKeepout[idx];
    if (pk !== 0 && pk !== netId) return false;
    if (trackOwnerBcu[idx] !== 0 && trackOwnerBcu[idx] !== netId) return false;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nidx = (gy + dy) * COLS + (gx + dx);
        if (trackOwnerBcu[nidx] !== 0 && trackOwnerBcu[nidx] !== netId) return false;
      }
    }

    for (let dy = -2; dy <= 2; dy++) {
      const ny = gy + dy;
      if (ny < 0 || ny >= ROWS) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = gx + dx;
        if (nx < 0 || nx >= COLS) continue;
        if (dx * dx + dy * dy > 7) continue;
        const nidx = ny * COLS + nx;
        const jh = jumperHoleNet[nidx];
        if (jh !== 0 && jh !== netId) return false;
      }
    }
    return true;
  };

  // Can we drill a 0.85mm Top Wire Jumper hole (1.60mm B.Cu pad) at (gx, gy)?
  const canPlaceJumperHole = (gx: number, gy: number, netId: number): boolean => {
    if (gx < 4 || gx > COLS - 5 || gy < 4 || gy > ROWS - 5) return false;
    const idx = gy * COLS + gx;
    if (courtyardMask[idx] !== 0) return false;
    if (jumperPadBlock[idx] !== 0) return false;
    if (jumperHoleNet[idx] !== 0) return false;

    const pk = padKeepout[idx];
    if (pk !== 0 && pk !== netId) return false;

    for (let dy = -3; dy <= 3; dy++) {
      const ny = gy + dy;
      if (ny < 0 || ny >= ROWS) continue;
      for (let dx = -3; dx <= 3; dx++) {
        const nx = gx + dx;
        if (nx < 0 || nx >= COLS) continue;
        if (dx * dx + dy * dy > 14) continue;
        const nidx = ny * COLS + nx;
        if (jumperHoleNet[nidx] !== 0) return false;
      }
    }

    for (let dy = -2; dy <= 2; dy++) {
      const ny = gy + dy;
      if (ny < 0 || ny >= ROWS) continue;
      for (let dx = -2; dx <= 2; dx++) {
        const nx = gx + dx;
        if (nx < 0 || nx >= COLS) continue;
        if (dx * dx + dy * dy > 7) continue;
        const nidx = ny * COLS + nx;
        if (trackOwnerBcu[nidx] !== 0 && trackOwnerBcu[nidx] !== netId) return false;
      }
    }
    return true;
  };

  // Top Wire Jumper fly-over path on component side (stay clear of other jumpers so wires never touch)
  const canFlyJumper = (gx: number, gy: number, netId: number, relaxCrossings: boolean): boolean => {
    if (gx < 3 || gx > COLS - 4 || gy < 3 || gy > ROWS - 4) return false;
    const idx = gy * COLS + gx;
    if (jumperHoleNet[idx] !== 0) return false;
    if (!relaxCrossings) {
      for (let dy = -1; dy <= 1; dy++) {
        const ny = gy + dy;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = gx + dx;
          const jw = jumperWireOwner[ny * COLS + nx];
          if (jw !== 0 && jw !== netId) return false;
        }
      }
    } else {
      if (jumperWireOwner[idx] !== 0 && jumperWireOwner[idx] !== netId) return false;
    }
    return true;
  };

  const segments: RoutedSegment[] = [];
  const jumpers: WireJumper[] = [];
  let unroutedConnections: Array<{ net: string; from: string; to: string }> = [];
  let totalConnections = 0;
  let routedConnections = 0;
  let jumperSeq = 1;

  const routePadToTree = (
    targetPad: WorldPad,
    treeCells: Set<number>,
    netId: number,
    netName: string,
    width: number,
    relaxCrossings = false,
    useLocalFlood = false
  ): boolean => {
    curGen++;
    const heap = new MinHeap();
    const tGx = toGx(targetPad.x);
    const tGy = toGy(targetPad.y);
    const tIdx = tGy * COLS + tGx;

    visitedGen[tIdx] = curGen;
    gScore[tIdx] = 0;
    cameFrom[tIdx] = -1;
    heap.push(0, tIdx);

    let bestTreeX = tGx;
    let bestTreeY = tGy;
    if (!useLocalFlood) {
      let bestD = Infinity;
      for (const tn of treeCells) {
        const tx = tn % COLS;
        const ty = (tn - tx) / COLS;
        const d = Math.abs(tx - tGx) + Math.abs(ty - tGy);
        if (d < bestD) {
          bestD = d;
          bestTreeX = tx;
          bestTreeY = ty;
        }
      }
    }

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let goalNode = -1;
    let expansions = 0;
    const MAX_EXPANSIONS = useLocalFlood ? 220000 : relaxCrossings ? 240000 : 120000;

    while (heap.length > 0 && expansions < MAX_EXPANSIONS) {
      const u = heap.pop();
      expansions++;

      const layer = Math.floor(u / CELLS);
      const idx = u - layer * CELLS;

      if (layer === 0 && treeCells.has(idx)) {
        goalNode = u;
        break;
      }

      const gx = idx % COLS;
      const gy = (idx - gx) / COLS;
      const curG = gScore[u];

      if (layer === 0) {
        for (let d = 0; d < 4; d++) {
          const nx = gx + dirs[d][0];
          const ny = gy + dirs[d][1];
          const nidx = ny * COLS + nx;
          if (!treeCells.has(nidx) && !canEnterBcu(nx, ny, netId)) continue;

          let stepCost = 10;
          if (escapeCost[nidx] > 0 && escapeNet[nidx] !== netId) {
            stepCost += escapeCost[nidx];
          }
          const prev = cameFrom[u];
          if (prev !== -1) {
            const pLayer = Math.floor(prev / CELLS);
            if (pLayer === 0) {
              const px = prev % COLS;
              const py = (prev - px) / COLS;
              if ((px !== gx && dirs[d][0] === 0) || (py !== gy && dirs[d][1] === 0)) {
                stepCost += 4;
              }
            }
          }

          const ng = curG + stepCost;
          if (visitedGen[nidx] !== curGen || ng < gScore[nidx]) {
            visitedGen[nidx] = curGen;
            gScore[nidx] = ng;
            cameFrom[nidx] = u;
            const h = useLocalFlood ? 0 : (Math.abs(nx - bestTreeX) + Math.abs(ny - bestTreeY)) * 10;
            heap.push(ng + h, nidx);
          }
        }

        if (canPlaceJumperHole(gx, gy, netId)) {
          let tooCloseToPrevJmp = false;
          let probe = u;
          let safety = 0;
          while (probe !== -1 && safety++ < 64) {
            const p = cameFrom[probe];
            if (p === -1) break;
            if (Math.floor(p / CELLS) !== 0) {
              const pidx = p - Math.floor(p / CELLS) * CELLS;
              const pgx = pidx % COLS;
              const pgy = (pidx - pgx) / COLS;
              if ((pgx - gx) * (pgx - gx) + (pgy - gy) * (pgy - gy) <= 14) {
                tooCloseToPrevJmp = true;
                break;
              }
            }
            probe = p;
          }
          if (!tooCloseToPrevJmp) {
            const jmpHoleEscapePen = escapeCost[idx] > 0 && escapeNet[idx] !== netId ? escapeCost[idx] : 0;
            for (const jLayer of [1, 2]) {
              const vJmp = jLayer * CELLS + idx;
              const ng = curG + 125 + jmpHoleEscapePen;
              if (visitedGen[vJmp] !== curGen || ng < gScore[vJmp]) {
                visitedGen[vJmp] = curGen;
                gScore[vJmp] = ng;
                cameFrom[vJmp] = u;
                const h = useLocalFlood ? 0 : (Math.abs(gx - bestTreeX) + Math.abs(gy - bestTreeY)) * 10;
                heap.push(ng + h, vJmp);
              }
            }
          }
        }
      } else {
        const dirPair = layer === 1 ? [0, 1] : [2, 3];
        for (const d of dirPair) {
          const nx = gx + dirs[d][0];
          const ny = gy + dirs[d][1];
          if (nx < 3 || nx > COLS - 4 || ny < 3 || ny > ROWS - 4) continue;
          const nidx = ny * COLS + nx;
          if (!canFlyJumper(nx, ny, netId, relaxCrossings) && !canPlaceJumperHole(nx, ny, netId)) continue;

          const v = layer * CELLS + nidx;
          const ng = curG + 11;
          if (visitedGen[v] !== curGen || ng < gScore[v]) {
            visitedGen[v] = curGen;
            gScore[v] = ng;
            cameFrom[v] = u;
            const h = useLocalFlood ? 0 : (Math.abs(nx - bestTreeX) + Math.abs(ny - bestTreeY)) * 10;
            heap.push(ng + h, v);
          }
        }

        if (canPlaceJumperHole(gx, gy, netId)) {
          let stepsOnJmp = 0;
          let probe = u;
          while (probe !== -1 && Math.floor(probe / CELLS) === layer && stepsOnJmp < 5) {
            stepsOnJmp++;
            probe = cameFrom[probe];
          }
          let tooCloseLanding = false;
          let back = probe;
          let safety = 0;
          while (back !== -1 && safety++ < 64) {
            if (Math.floor(back / CELLS) !== 0) {
              const bidx = back - Math.floor(back / CELLS) * CELLS;
              const bgx = bidx % COLS;
              const bgy = (bidx - bgx) / COLS;
              if ((bgx - gx) * (bgx - gx) + (bgy - gy) * (bgy - gy) <= 14) {
                tooCloseLanding = true;
                break;
              }
            }
            back = cameFrom[back];
          }
          if (stepsOnJmp >= 5 && !tooCloseLanding) {
            const jmpLandEscapePen = escapeCost[idx] > 0 && escapeNet[idx] !== netId ? escapeCost[idx] : 0;
            const ng = curG + 24 + jmpLandEscapePen;
            if (visitedGen[idx] !== curGen || ng < gScore[idx]) {
              visitedGen[idx] = curGen;
              gScore[idx] = ng;
              cameFrom[idx] = u;
              const h = useLocalFlood ? 0 : (Math.abs(gx - bestTreeX) + Math.abs(gy - bestTreeY)) * 10;
              heap.push(ng + h, idx);
            }
          }
        }
      }
    }

    if (goalNode === -1) return false;

    const pathNodes: number[] = [];
    let cur = goalNode;
    while (cur !== -1) {
      pathNodes.push(cur);
      cur = cameFrom[cur];
    }

    let segStartX = -1, segStartY = -1, prevX = -1, prevY = -1;
    let dirX = 0, dirY = 0;
    let inJumper = false;
    let jmpStartGx = -1, jmpStartGy = -1;

    const flushBcuSeg = () => {
      if (segStartX !== -1 && (segStartX !== prevX || segStartY !== prevY)) {
        segments.push({
          x1: Math.round(segStartX * GRID * 1000) / 1000,
          y1: Math.round(segStartY * GRID * 1000) / 1000,
          x2: Math.round(prevX * GRID * 1000) / 1000,
          y2: Math.round(prevY * GRID * 1000) / 1000,
          width,
          layer: 'B.Cu',
          netId,
          netName,
        });
      }
      segStartX = -1;
      segStartY = -1;
      prevX = -1;
      prevY = -1;
      dirX = 0;
      dirY = 0;
    };

    for (let i = 0; i < pathNodes.length; i++) {
      const node = pathNodes[i];
      const layer = Math.floor(node / CELLS);
      const idx = node - layer * CELLS;
      const gx = idx % COLS;
      const gy = (idx - gx) / COLS;

      if (layer === 0) {
        treeCells.add(idx);
        trackOwnerBcu[idx] = netId;

        if (inJumper) {
          inJumper = false;
          if (jmpStartGx !== gx || jmpStartGy !== gy) {
            const startIdx = jmpStartGy * COLS + jmpStartGx;
            jumperHoleNet[startIdx] = netId;
            jumperHoleNet[idx] = netId;
            trackOwnerBcu[startIdx] = netId;
            trackOwnerBcu[idx] = netId;
            jumpers.push({
              id: `JMP${jumperSeq++}`,
              x1: Math.round(jmpStartGx * GRID * 1000) / 1000,
              y1: Math.round(jmpStartGy * GRID * 1000) / 1000,
              x2: Math.round(gx * GRID * 1000) / 1000,
              y2: Math.round(gy * GRID * 1000) / 1000,
              netId,
              netName,
              padSize: JMP_PAD_SIZE,
              drill: JMP_DRILL,
            });
          }
          segStartX = gx;
          segStartY = gy;
          prevX = gx;
          prevY = gy;
          dirX = 0;
          dirY = 0;
        } else if (segStartX === -1) {
          segStartX = gx;
          segStartY = gy;
          prevX = gx;
          prevY = gy;
          dirX = 0;
          dirY = 0;
        } else {
          const ndx = gx - prevX;
          const ndy = gy - prevY;
          if (dirX === 0 && dirY === 0) {
            dirX = ndx;
            dirY = ndy;
            prevX = gx;
            prevY = gy;
          } else if (ndx === dirX && ndy === dirY) {
            prevX = gx;
            prevY = gy;
          } else {
            flushBcuSeg();
            const lastSeg = segments[segments.length - 1];
            segStartX = toGx(lastSeg.x2);
            segStartY = toGy(lastSeg.y2);
            dirX = ndx;
            dirY = ndy;
            prevX = gx;
            prevY = gy;
          }
        }
      } else {
        jumperWireOwner[idx] = netId;
        if (!inJumper) {
          flushBcuSeg();
          inJumper = true;
          jmpStartGx = gx;
          jmpStartGy = gy;
        }
      }
    }
    flushBcuSeg();
    return true;
  };

  const rasterizeMasks = () => {
    trackOwnerBcu.fill(0);
    jumperHoleNet.fill(0);
    jumperWireOwner.fill(0);
    for (const seg of segments) {
      const gx1 = toGx(seg.x1);
      const gy1 = toGy(seg.y1);
      const gx2 = toGx(seg.x2);
      const gy2 = toGy(seg.y2);
      const steps = Math.max(Math.abs(gx2 - gx1), Math.abs(gy2 - gy1));
      const sx = steps === 0 ? 0 : Math.sign(gx2 - gx1);
      const sy = steps === 0 ? 0 : Math.sign(gy2 - gy1);
      for (let k = 0; k <= steps; k++) {
        const cx = gx1 + sx * k;
        const cy = gy1 + sy * k;
        if (cx >= 0 && cx < COLS && cy >= 0 && cy < ROWS) {
          trackOwnerBcu[cy * COLS + cx] = seg.netId;
        }
      }
    }
    for (const j of jumpers) {
      const gx1 = toGx(j.x1);
      const gy1 = toGy(j.y1);
      const gx2 = toGx(j.x2);
      const gy2 = toGy(j.y2);
      const sIdx = gy1 * COLS + gx1;
      const eIdx = gy2 * COLS + gx2;
      jumperHoleNet[sIdx] = j.netId;
      jumperHoleNet[eIdx] = j.netId;
      trackOwnerBcu[sIdx] = j.netId;
      trackOwnerBcu[eIdx] = j.netId;
      const steps = Math.max(Math.abs(gx2 - gx1), Math.abs(gy2 - gy1));
      const sx = steps === 0 ? 0 : Math.sign(gx2 - gx1);
      const sy = steps === 0 ? 0 : Math.sign(gy2 - gy1);
      for (let k = 1; k < steps; k++) {
        const cx = gx1 + sx * k;
        const cy = gy1 + sy * k;
        if (cx >= 0 && cx < COLS && cy >= 0 && cy < ROWS) {
          jumperWireOwner[cy * COLS + cx] = j.netId;
        }
      }
    }
  };

  const removeNetFromGeometry = (netId: number) => {
    for (let i = segments.length - 1; i >= 0; i--) {
      if (segments[i].netId === netId) segments.splice(i, 1);
    }
    for (let i = jumpers.length - 1; i >= 0; i--) {
      if (jumpers[i].netId === netId) jumpers.splice(i, 1);
    }
    unroutedConnections = unroutedConnections.filter((u) => {
      const targetNet = netPadsMap.get(netId)?.name;
      return u.net !== targetNet;
    });
    rasterizeMasks();
  };

  const routeSingleNet = (net: { netId: number; name: string; pads: WorldPad[] }): {
    total: number;
    routed: number;
    failed: Array<{ net: string; from: string; to: string }>;
  } => {
    if (net.pads.length < 2) return { total: 0, routed: 0, failed: [] };
    const width = net.name === 'VCC' || net.name.startsWith('+5V') ? 0.65 : 0.6;
    const connected: WorldPad[] = [net.pads[0]];
    const remaining: WorldPad[] = net.pads.slice(1);
    const treeCells = new Set<number>();

    const addPadToTree = (p: WorldPad) => {
      treeCells.add(toGy(p.y) * COLS + toGx(p.x));
    };
    addPadToTree(net.pads[0]);

    let total = 0;
    let routed = 0;
    const failed: Array<{ net: string; from: string; to: string }> = [];

    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      let nearestFrom = connected[0];
      for (let i = 0; i < remaining.length; i++) {
        for (const cp of connected) {
          const d = Math.hypot(remaining[i].x - cp.x, remaining[i].y - cp.y);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
            nearestFrom = cp;
          }
        }
      }
      const nextPad = remaining.splice(bestIdx, 1)[0];
      total++;
      let ok = routePadToTree(nextPad, treeCells, net.netId, net.name, width, false, false);
      if (!ok && width > 0.6) {
        ok = routePadToTree(nextPad, treeCells, net.netId, net.name, 0.6, false, false);
      }
      if (!ok) {
        ok = routePadToTree(nextPad, treeCells, net.netId, net.name, 0.6, true, false);
      }
      if (ok) {
        routed++;
      } else {
        failed.push({
          net: net.name,
          from: `${nearestFrom.ref}:${nearestFrom.pin}`,
          to: `${nextPad.ref}:${nextPad.pin}`,
        });
      }
      connected.push(nextPad);
      addPadToTree(nextPad);
    }

    return { total, routed, failed };
  };

  // Pass 0: Strap directly adjacent (2.54mm pitch) same-component GND pads on B.Cu so multi-GND DIP pins share escapes
  for (let i = 0; i < allPads.length; i++) {
    const a = allPads[i];
    if (a.netId !== 1) continue;
    for (let j = i + 1; j < allPads.length; j++) {
      const b = allPads[j];
      if (b.netId !== 1 || a.ref !== b.ref) continue;
      if (Math.hypot(a.x - b.x, a.y - b.y) <= 2.7) {
        segments.push({
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          width: 0.65,
          layer: 'B.Cu',
          netId: 1,
          netName: 'GND',
        });
      }
    }
  }
  rasterizeMasks();

  // Pass 1: Initial deterministic greedy route (short 2-pin signals -> buses -> VCC)
  const netById = new Map<number, { netId: number; name: string; pads: WorldPad[]; priority: number }>();
  for (const net of baseNetOrder) {
    netById.set(net.netId, net);
    const res = routeSingleNet(net);
    totalConnections += res.total;
    routedConnections += res.routed;
    unroutedConnections.push(...res.failed);
  }

  // Pass 2: Localized Rip-Up-and-Reroute rescue for any unrouted signal or VCC connection
  const padLookup = new Map<string, WorldPad>();
  for (const p of allPads) padLookup.set(`${p.ref}:${p.pin}`, p);

  const findNearbyBlockerNetIds = (px: number, py: number, selfNetId: number, radiusMm = 5.0): number[] => {
    const score = new Map<number, number>();
    for (const seg of segments) {
      if (seg.netId <= 1 || seg.netId === selfNetId) continue;
      const d = distPointToSeg(px, py, seg.x1, seg.y1, seg.x2, seg.y2);
      if (d <= radiusMm) {
        const prev = score.get(seg.netId) ?? Infinity;
        if (d < prev) score.set(seg.netId, d);
      }
    }
    for (const j of jumpers) {
      if (j.netId <= 1 || j.netId === selfNetId) continue;
      const d = Math.min(Math.hypot(px - j.x1, py - j.y1), Math.hypot(px - j.x2, py - j.y2));
      if (d <= radiusMm) {
        const prev = score.get(j.netId) ?? Infinity;
        if (d < prev) score.set(j.netId, d);
      }
    }
    return Array.from(score.entries())
      .sort((a, b) => {
        const aHuge = (netById.get(a[0])?.pads.length ?? 0) > 15 ? 1 : 0;
        const bHuge = (netById.get(b[0])?.pads.length ?? 0) > 15 ? 1 : 0;
        if (aHuge !== bHuge) return aHuge - bHuge;
        return a[1] - b[1];
      })
      .map(([id]) => id);
  };

  const collectNetTreeCells = (netId: number, excludePad?: WorldPad): Set<number> => {
    const cells = new Set<number>();
    for (const seg of segments) {
      if (seg.netId !== netId) continue;
      const gx1 = toGx(seg.x1);
      const gy1 = toGy(seg.y1);
      const gx2 = toGx(seg.x2);
      const gy2 = toGy(seg.y2);
      const steps = Math.max(Math.abs(gx2 - gx1), Math.abs(gy2 - gy1));
      const sx = steps === 0 ? 0 : Math.sign(gx2 - gx1);
      const sy = steps === 0 ? 0 : Math.sign(gy2 - gy1);
      for (let k = 0; k <= steps; k++) {
        cells.add((gy1 + sy * k) * COLS + (gx1 + sx * k));
      }
    }
    for (const j of jumpers) {
      if (j.netId !== netId) continue;
      cells.add(toGy(j.y1) * COLS + toGx(j.x1));
      cells.add(toGy(j.y2) * COLS + toGx(j.x2));
    }
    for (const p of netById.get(netId)?.pads ?? []) {
      if (excludePad && p.ref === excludePad.ref && p.pin === excludePad.pin) continue;
      cells.add(toGy(p.y) * COLS + toGx(p.x));
    }
    return cells;
  };

  const netFailedCount = (netName: string) =>
    unroutedConnections.filter((u) => u.net === netName).length;

  for (let round = 0; round < 3 && unroutedConnections.length > 0; round++) {
    const pendingFailures = [...unroutedConnections];
    for (const fail of pendingFailures) {
      const stillIdx = unroutedConnections.findIndex(
        (u) => u.net === fail.net && u.from === fail.from && u.to === fail.to
      );
      if (stillIdx === -1) continue;

      const failNet = baseNetOrder.find((n) => n.name === fail.net);
      if (!failNet) continue;
      const pa = padLookup.get(fail.from);
      const pb = padLookup.get(fail.to);
      if (!pa || !pb) continue;

      const blockersA = findNearbyBlockerNetIds(pa.x, pa.y, failNet.netId, 5.5).slice(0, 5);
      const blockersB = findNearbyBlockerNetIds(pb.x, pb.y, failNet.netId, 5.5).slice(0, 5);
      const candidateBlockers = Array.from(new Set([...blockersB, ...blockersA]));

      const blockerPairs: Array<[number, number]> = [];
      const addPair = (x: number | undefined, y: number | undefined) => {
        if (x === undefined || y === undefined || x === y) return;
        if (!blockerPairs.some(([p, q]) => (p === x && q === y) || (p === y && q === x))) {
          blockerPairs.push([x, y]);
        }
      };
      addPair(blockersB[0], blockersA[0]);
      addPair(blockersB[0], blockersB[1]);
      addPair(blockersA[0], blockersA[1]);
      addPair(blockersB[0], blockersB[2]);
      addPair(blockersB[1], blockersB[2]);
      addPair(blockersB[1], blockersA[0]);
      addPair(blockersB[0], blockersA[1]);

      // For multi-pad nets like VCC, try targeted single-pad rescue (1-, 2-, or 3-blocker) without ripping up whole net!
      if (failNet.pads.length > 3) {
        let solvedMulti = false;
        const w = failNet.name === 'VCC' ? 0.65 : 0.6;
        for (const blkId of candidateBlockers) {
          const blkNet = netById.get(blkId);
          if (!blkNet || blkNet.pads.length > 15) continue;
          const snapSegs = [...segments];
          const snapJmps = [...jumpers];
          const snapUnrouted = [...unroutedConnections];
          const snapSeq = jumperSeq;

          removeNetFromGeometry(blkId);
          const tree = collectNetTreeCells(failNet.netId, pb);
          const okPad =
            routePadToTree(pb, tree, failNet.netId, failNet.name, w, false, false) ||
            routePadToTree(pb, tree, failNet.netId, failNet.name, 0.6, true, false);
          if (okPad) {
            unroutedConnections = unroutedConnections.filter(
              (u) => !(u.net === fail.net && u.from === fail.from && u.to === fail.to)
            );
            const rBlk = routeSingleNet(blkNet);
            unroutedConnections.push(...rBlk.failed);
            if (unroutedConnections.length < snapUnrouted.length) {
              routedConnections += snapUnrouted.length - unroutedConnections.length;
              solvedMulti = true;
              break;
            }
          }
          segments.length = 0;
          segments.push(...snapSegs);
          jumpers.length = 0;
          jumpers.push(...snapJmps);
          unroutedConnections = snapUnrouted;
          jumperSeq = snapSeq;
          rasterizeMasks();
        }
        if (!solvedMulti) {
          for (const [b1, b2] of blockerPairs) {
            const blk1 = netById.get(b1);
            const blk2 = netById.get(b2);
            if (!blk1 || !blk2 || blk1.pads.length > 15 || blk2.pads.length > 15) continue;
            const snapSegs = [...segments];
            const snapJmps = [...jumpers];
            const snapUnrouted = [...unroutedConnections];
            const snapSeq = jumperSeq;

            removeNetFromGeometry(b1);
            removeNetFromGeometry(b2);
            const tree = collectNetTreeCells(failNet.netId, pb);
            const okPad =
              routePadToTree(pb, tree, failNet.netId, failNet.name, w, false, false) ||
              routePadToTree(pb, tree, failNet.netId, failNet.name, 0.6, true, false);
            if (okPad) {
              unroutedConnections = unroutedConnections.filter(
                (u) => !(u.net === fail.net && u.from === fail.from && u.to === fail.to)
              );
              const r1 = routeSingleNet(blk1);
              const r2 = routeSingleNet(blk2);
              unroutedConnections.push(...r1.failed, ...r2.failed);
              if (unroutedConnections.length < snapUnrouted.length) {
                routedConnections += snapUnrouted.length - unroutedConnections.length;
                solvedMulti = true;
                break;
              }
            }
            segments.length = 0;
            segments.push(...snapSegs);
            jumpers.length = 0;
            jumpers.push(...snapJmps);
            unroutedConnections = snapUnrouted;
            jumperSeq = snapSeq;
            rasterizeMasks();
          }
        }
        if (!solvedMulti && blockersB.length >= 3) {
          const b1 = blockersB[0], b2 = blockersB[1], b3 = blockersB[2];
          const blk1 = netById.get(b1), blk2 = netById.get(b2), blk3 = netById.get(b3);
          if (blk1 && blk2 && blk3 && blk1.pads.length <= 15 && blk2.pads.length <= 15 && blk3.pads.length <= 15) {
            const snapSegs = [...segments];
            const snapJmps = [...jumpers];
            const snapUnrouted = [...unroutedConnections];
            const snapSeq = jumperSeq;
            removeNetFromGeometry(b1);
            removeNetFromGeometry(b2);
            removeNetFromGeometry(b3);
            const tree = collectNetTreeCells(failNet.netId, pb);
            const okPad =
              routePadToTree(pb, tree, failNet.netId, failNet.name, w, false, false) ||
              routePadToTree(pb, tree, failNet.netId, failNet.name, 0.6, true, false);
            if (okPad) {
              unroutedConnections = unroutedConnections.filter(
                (u) => !(u.net === fail.net && u.from === fail.from && u.to === fail.to)
              );
              const r1 = routeSingleNet(blk1);
              const r2 = routeSingleNet(blk2);
              const r3 = routeSingleNet(blk3);
              unroutedConnections.push(...r1.failed, ...r2.failed, ...r3.failed);
              if (unroutedConnections.length < snapUnrouted.length) {
                routedConnections += snapUnrouted.length - unroutedConnections.length;
                solvedMulti = true;
              }
            }
            if (!solvedMulti) {
              segments.length = 0;
              segments.push(...snapSegs);
              jumpers.length = 0;
              jumpers.push(...snapJmps);
              unroutedConnections = snapUnrouted;
              jumperSeq = snapSeq;
              rasterizeMasks();
            }
          }
        }
        if (solvedMulti) continue;
      }

      if (failNet.pads.length > 15) continue;

      let solvedWhole = false;
      for (const blkId of candidateBlockers) {
        const blkNet = netById.get(blkId);
        if (!blkNet || blkNet.pads.length > 15) continue;

        const snapSegs = [...segments];
        const snapJmps = [...jumpers];
        const snapUnrouted = [...unroutedConnections];
        const snapSeq = jumperSeq;

        removeNetFromGeometry(failNet.netId);
        removeNetFromGeometry(blkId);

        const r1 = routeSingleNet(failNet);
        const r2 = routeSingleNet(blkNet);
        unroutedConnections.push(...r1.failed, ...r2.failed);

        if (unroutedConnections.length < snapUnrouted.length) {
          routedConnections += snapUnrouted.length - unroutedConnections.length;
          solvedWhole = true;
          break;
        }
        segments.length = 0;
        segments.push(...snapSegs);
        jumpers.length = 0;
        jumpers.push(...snapJmps);
        unroutedConnections = snapUnrouted;
        jumperSeq = snapSeq;
        rasterizeMasks();
      }

      if (!solvedWhole) {
        for (const [b1, b2] of blockerPairs) {
          const blk1 = netById.get(b1);
          const blk2 = netById.get(b2);
          if (!blk1 || !blk2 || blk1.pads.length > 15 || blk2.pads.length > 15) continue;

          const snapSegs = [...segments];
          const snapJmps = [...jumpers];
          const snapUnrouted = [...unroutedConnections];
          const snapSeq = jumperSeq;

          removeNetFromGeometry(failNet.netId);
          removeNetFromGeometry(b1);
          removeNetFromGeometry(b2);

          const r0 = routeSingleNet(failNet);
          const r1 = routeSingleNet(blk1);
          const r2 = routeSingleNet(blk2);
          unroutedConnections.push(...r0.failed, ...r1.failed, ...r2.failed);

          if (unroutedConnections.length < snapUnrouted.length) {
            routedConnections += snapUnrouted.length - unroutedConnections.length;
            solvedWhole = true;
            break;
          }
          segments.length = 0;
          segments.push(...snapSegs);
          jumpers.length = 0;
          jumpers.push(...snapJmps);
          unroutedConnections = snapUnrouted;
          jumperSeq = snapSeq;
          rasterizeMasks();
        }
      }

      if (!solvedWhole && blockersB.length >= 2 && blockersA.length >= 1) {
        const bList = Array.from(new Set([blockersB[0], blockersB[1], blockersA[0], blockersB[2], blockersA[1]].filter((v): v is number => v !== undefined)));
        const small3 = bList.filter((id) => (netById.get(id)?.pads.length ?? 99) <= 15).slice(0, 3);
        if (small3.length === 3) {
          const blk1 = netById.get(small3[0])!;
          const blk2 = netById.get(small3[1])!;
          const blk3 = netById.get(small3[2])!;
          const snapSegs = [...segments];
          const snapJmps = [...jumpers];
          const snapUnrouted = [...unroutedConnections];
          const snapSeq = jumperSeq;

          removeNetFromGeometry(failNet.netId);
          removeNetFromGeometry(blk1.netId);
          removeNetFromGeometry(blk2.netId);
          removeNetFromGeometry(blk3.netId);

          const r0 = routeSingleNet(failNet);
          const r1 = routeSingleNet(blk1);
          const r2 = routeSingleNet(blk2);
          const r3 = routeSingleNet(blk3);
          unroutedConnections.push(...r0.failed, ...r1.failed, ...r2.failed, ...r3.failed);

          if (unroutedConnections.length < snapUnrouted.length) {
            routedConnections += snapUnrouted.length - unroutedConnections.length;
            solvedWhole = true;
          } else {
            segments.length = 0;
            segments.push(...snapSegs);
            jumpers.length = 0;
            jumpers.push(...snapJmps);
            unroutedConnections = snapUnrouted;
            jumperSeq = snapSeq;
            rasterizeMasks();
          }
        }
      }
    }
  }

  // Pass 3: Verify B.Cu GND copper pour continuity (>= 0.60mm pour clearance) & stitch any isolated GND pads
  const gndPads = allPads.filter((p) => p.netId === 1);
  const bcuBlocked = new Uint8Array(CELLS);
  const gndVisited = new Uint8Array(CELLS);
  const queue = new Int32Array(CELLS);
  const gndTreeCells = new Set<number>();

  const recomputeGndPour = () => {
    bcuBlocked.fill(0);
    gndVisited.fill(0);
    gndTreeCells.clear();

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const idx = y * COLS + x;
        if (x < 2 || x > COLS - 3 || y < 2 || y > ROWS - 3) {
          bcuBlocked[idx] = 1;
          continue;
        }
        if (trackOwnerBcu[idx] !== 0 && trackOwnerBcu[idx] !== 1) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
                bcuBlocked[ny * COLS + nx] = 1;
              }
            }
          }
        }
        const jh = jumperHoleNet[idx];
        if (jh !== 0 && jh !== 1) {
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (dx * dx + dy * dy > 7) continue;
              const nx = x + dx;
              const ny = y + dy;
              if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
                bcuBlocked[ny * COLS + nx] = 1;
              }
            }
          }
        }
        const pk = padKeepout[idx];
        if (pk !== 0 && pk !== 1) {
          bcuBlocked[idx] = 1;
        }
      }
    }

    let qHead = 0, qTail = 0;
    const seedIdx = toGy(MOUNTING_HOLES[0][1]) * COLS + toGx(MOUNTING_HOLES[0][0]);
    gndVisited[seedIdx] = 1;
    queue[qTail++] = seedIdx;
    while (qHead < qTail) {
      const idx = queue[qHead++];
      const gx = idx % COLS;
      for (const nidx of [idx - 1, idx + 1, idx - COLS, idx + COLS]) {
        if (nidx < 0 || nidx >= CELLS || gndVisited[nidx] || bcuBlocked[nidx]) continue;
        if (Math.abs((nidx % COLS) - gx) > 1) continue;
        gndVisited[nidx] = 1;
        queue[qTail++] = nidx;
      }
    }
    for (let i = 0; i < CELLS; i++) {
      if (gndVisited[i]) gndTreeCells.add(i);
    }
    for (let i = 0; i < CELLS; i++) {
      if (trackOwnerBcu[i] === 1) gndTreeCells.add(i);
    }
  };

  const absorbLocalGndPocket = (startIdx: number) => {
    if (gndTreeCells.has(startIdx) || bcuBlocked[startIdx]) return;
    let h = 0, t = 0;
    queue[t++] = startIdx;
    gndTreeCells.add(startIdx);
    while (h < t) {
      const ci = queue[h++];
      const cgx = ci % COLS;
      for (const nidx of [ci - 1, ci + 1, ci - COLS, ci + COLS]) {
        if (nidx < 0 || nidx >= CELLS || bcuBlocked[nidx] || gndTreeCells.has(nidx)) continue;
        if (Math.abs((nidx % COLS) - cgx) > 1) continue;
        gndTreeCells.add(nidx);
        queue[t++] = nidx;
      }
    }
  };

  recomputeGndPour();

  // First connect all isolated GND pads that can stitch directly
  const deferredGndPads: WorldPad[] = [];
  for (const gp of gndPads) {
    const idx = toGy(gp.y) * COLS + toGx(gp.x);
    if (!gndTreeCells.has(idx)) {
      totalConnections++;
      const ok =
        routePadToTree(gp, gndTreeCells, 1, 'GND', 0.65, false, false) ||
        routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, false) ||
        routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, true);
      if (ok) {
        routedConnections++;
        absorbLocalGndPocket(idx);
      } else {
        deferredGndPads.push(gp);
      }
    }
  }

  // Rescue any remaining isolated GND pad via localized 1-, 2-, or 3-blocker rip-up (closest blockers first!)
  const rerouteWithRepair = (net: { netId: number; name: string; pads: WorldPad[] }) => {
    const res = routeSingleNet(net);
    if (res.failed.length > 0 && res.failed.length <= 2) {
      const remaining: Array<{ net: string; from: string; to: string }> = [];
      for (const f of res.failed) {
        const fp = padLookup.get(f.to);
        if (!fp) {
          remaining.push(f);
          continue;
        }
        const tree = collectNetTreeCells(net.netId, fp);
        const w = net.name === 'VCC' ? 0.65 : 0.6;
        const fixed =
          routePadToTree(fp, tree, net.netId, net.name, w, false, true) ||
          routePadToTree(fp, tree, net.netId, net.name, 0.6, true, false) ||
          routePadToTree(fp, tree, net.netId, net.name, 0.6, true, true);
        if (!fixed) remaining.push(f);
      }
      res.failed = remaining;
    }
    return res;
  };

  let unconnectedGndPads = 0;
  for (let passG = 0; passG < 2 && deferredGndPads.length > 0; passG++) {
    const stillDeferred: WorldPad[] = [];
    for (const gp of deferredGndPads) {
      const idx = toGy(gp.y) * COLS + toGx(gp.x);
      if (gndTreeCells.has(idx)) {
        routedConnections++;
        continue;
      }

      let rescued = false;
      const blockers = findNearbyBlockerNetIds(gp.x, gp.y, 1, 6.0).slice(0, 6);
      for (const blkId of blockers) {
        const blkNet = netById.get(blkId);
        if (!blkNet || (passG === 0 && blkNet.pads.length > 15)) continue;

        const prevFails = netFailedCount(blkNet.name);
        const snapSegs = [...segments];
        const snapJmps = [...jumpers];
        const snapUnrouted = [...unroutedConnections];
        const snapSeq = jumperSeq;

        removeNetFromGeometry(blkId);
        recomputeGndPour();

        const okGnd =
          gndTreeCells.has(idx) ||
          routePadToTree(gp, gndTreeCells, 1, 'GND', 0.65, false, false) ||
          routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, false) ||
          routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, true);

        if (okGnd) {
          const resBlk = rerouteWithRepair(blkNet);
          unroutedConnections.push(...resBlk.failed);
          if (resBlk.failed.length <= prevFails) {
            recomputeGndPour();
            absorbLocalGndPocket(idx);
            rescued = true;
            break;
          }
        }

        segments.length = 0;
        segments.push(...snapSegs);
        jumpers.length = 0;
        jumpers.push(...snapJmps);
        unroutedConnections = snapUnrouted;
        jumperSeq = snapSeq;
        rasterizeMasks();
        recomputeGndPour();
      }

      if (!rescued && blockers.length >= 2) {
        const smallBlockers = blockers.filter(
          (id) => (netById.get(id)?.pads.length ?? 99) <= (passG === 0 ? 15 : 35)
        );
        for (let i = 0; i < Math.min(3, smallBlockers.length) && !rescued; i++) {
          for (let j = i + 1; j < Math.min(4, smallBlockers.length) && !rescued; j++) {
            const b1 = smallBlockers[i];
            const b2 = smallBlockers[j];
            const blk1 = netById.get(b1);
            const blk2 = netById.get(b2);
            if (!blk1 || !blk2) continue;

            const prevF1 = netFailedCount(blk1.name);
            const prevF2 = netFailedCount(blk2.name);
            const snapSegs = [...segments];
            const snapJmps = [...jumpers];
            const snapUnrouted = [...unroutedConnections];
            const snapSeq = jumperSeq;

            removeNetFromGeometry(b1);
            removeNetFromGeometry(b2);
            recomputeGndPour();

            const okGnd =
              gndTreeCells.has(idx) ||
              routePadToTree(gp, gndTreeCells, 1, 'GND', 0.65, false, false) ||
              routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, false) ||
              routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, true);

            if (okGnd) {
              const r1 = rerouteWithRepair(blk1);
              const r2 = rerouteWithRepair(blk2);
              unroutedConnections.push(...r1.failed, ...r2.failed);
              if (r1.failed.length <= prevF1 && r2.failed.length <= prevF2) {
                recomputeGndPour();
                absorbLocalGndPocket(idx);
                rescued = true;
                break;
              }
            }
            segments.length = 0;
            segments.push(...snapSegs);
            jumpers.length = 0;
            jumpers.push(...snapJmps);
            unroutedConnections = snapUnrouted;
            jumperSeq = snapSeq;
            rasterizeMasks();
            recomputeGndPour();
          }
        }

        // 3-blocker fallback for densely surrounded pads (e.g., center pin 8 on 5161AS or pin 15 on 74HC192)
        if (!rescued && smallBlockers.length >= 3) {
          const b1 = smallBlockers[0], b2 = smallBlockers[1], b3 = smallBlockers[2];
          const blk1 = netById.get(b1), blk2 = netById.get(b2), blk3 = netById.get(b3);
          if (blk1 && blk2 && blk3) {
            const prevF1 = netFailedCount(blk1.name);
            const prevF2 = netFailedCount(blk2.name);
            const prevF3 = netFailedCount(blk3.name);
            const snapSegs = [...segments];
            const snapJmps = [...jumpers];
            const snapUnrouted = [...unroutedConnections];
            const snapSeq = jumperSeq;

            removeNetFromGeometry(b1);
            removeNetFromGeometry(b2);
            removeNetFromGeometry(b3);
            recomputeGndPour();

            const okGnd =
              gndTreeCells.has(idx) ||
              routePadToTree(gp, gndTreeCells, 1, 'GND', 0.65, false, false) ||
              routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, false) ||
              routePadToTree(gp, gndTreeCells, 1, 'GND', 0.6, true, true);

            if (okGnd) {
              const r1 = rerouteWithRepair(blk1);
              const r2 = rerouteWithRepair(blk2);
              const r3 = rerouteWithRepair(blk3);
              unroutedConnections.push(...r1.failed, ...r2.failed, ...r3.failed);
              if (r1.failed.length <= prevF1 && r2.failed.length <= prevF2 && r3.failed.length <= prevF3) {
                recomputeGndPour();
                absorbLocalGndPocket(idx);
                rescued = true;
              }
            }
            if (!rescued) {
              segments.length = 0;
              segments.push(...snapSegs);
              jumpers.length = 0;
              jumpers.push(...snapJmps);
              unroutedConnections = snapUnrouted;
              jumperSeq = snapSeq;
              rasterizeMasks();
              recomputeGndPour();
            }
          }
        }
      }

      if (rescued) {
        routedConnections++;
      } else {
        stillDeferred.push(gp);
      }
    }
    deferredGndPads.length = 0;
    deferredGndPads.push(...stillDeferred);
  }

  for (const gp of deferredGndPads) {
    unconnectedGndPads++;
    unroutedConnections.push({ net: 'GND', from: 'B.Cu_Pour', to: `${gp.ref}:${gp.pin}` });
  }

  // Strip any redundant GND jumper whose both endpoints already lie on the continuous B.Cu GND copper pour
  rasterizeMasks();
  recomputeGndPour();
  for (let i = jumpers.length - 1; i >= 0; i--) {
    const j = jumpers[i];
    if (j.netId === 1) {
      const i1 = toGy(j.y1) * COLS + toGx(j.x1);
      const i2 = toGy(j.y2) * COLS + toGx(j.x2);
      if (gndVisited[i1] && gndVisited[i2]) {
        jumpers.splice(i, 1);
      }
    }
  }

  // Re-number jumpers sequentially after any rip-ups
  jumpers.forEach((j, idx) => {
    j.id = `JMP${idx + 1}`;
  });

  cachedGeometry = {
    segments,
    vias: [],
    jumpers,
    unroutedConnections,
    totalConnections,
    routedConnections,
    unconnectedGndPads,
  };
  return cachedGeometry;
}

export interface KicadSingleLayerNetData {
  /** Expanded net table containing logical nets + jumper-split island sub-nets (e.g. CLK_MAIN__J1) */
  nets: Map<string, number>;
  /** Component pad assignment override: `${ref}:${pin}` -> exact KiCad island net name */
  padNetNames: Map<string, string>;
  /** Mounting hole island net name: `H1` -> 'GND', etc. */
  holeNetNames: string[];
  /** Jumper footprint assignments: JMPx pin1 & pin2 KiCad island net names */
  jumperNets: Array<{ jumper: WireJumper; pin1Net: string; pin2Net: string }>;
  /** B.Cu copper segment KiCad island net IDs */
  segmentNetIds: number[];
}

/**
 * Splits every routed logical net into electrically connected B.Cu copper islands so that each
 * Top Wire Jumper (JMP1..JMPN) bridges two distinct KiCad sub-nets (0 DRC unconnected items!).
 */
export function buildKicadSingleLayerNetData(): KicadSingleLayerNetData {
  const comps = buildPlacedComponents();
  const baseNets = buildNetTable(comps);
  const allPads = collectWorldPads(comps, baseNets);
  const geom = routePcbGeometry();

  const outNets = new Map<string, number>();
  outNets.set('GND', 1);
  let nextNetId = 2;

  const padNetNames = new Map<string, string>();
  const holeNetNames: string[] = MOUNTING_HOLES.map(() => 'GND');
  const jumperNets: Array<{ jumper: WireJumper; pin1Net: string; pin2Net: string }> = new Array(geom.jumpers.length);
  const segmentNetIds: number[] = new Array(geom.segments.length).fill(1);

  const byNet = new Map<
    string,
    {
      padIndices: number[];
      segIndices: number[];
      jmpPins: Array<{ jIdx: number; pin: 1 | 2; x: number; y: number }>;
    }
  >();

  const ensureNet = (name: string) => {
    let e = byNet.get(name);
    if (!e) {
      e = { padIndices: [], segIndices: [], jmpPins: [] };
      byNet.set(name, e);
    }
    return e;
  };

  allPads.forEach((p, idx) => {
    if (!p.net) return;
    ensureNet(p.net).padIndices.push(idx);
  });
  geom.segments.forEach((s, idx) => {
    if (!s.netName) return;
    ensureNet(s.netName).segIndices.push(idx);
  });
  geom.jumpers.forEach((j, jIdx) => {
    const e = ensureNet(j.netName);
    e.jmpPins.push({ jIdx, pin: 1, x: j.x1, y: j.y1 });
    e.jmpPins.push({ jIdx, pin: 2, x: j.x2, y: j.y2 });
  });

  // For GND, determine which segments/pads/jumpers sit on the main GND copper pour
  // (any GND feature not strictly on the end of a jumper-isolated branch is on the pour,
  // or more accurately: flood-fill B.Cu pour mask on GRID=0.635mm!)
  const GRID = 0.635;
  const COLS = Math.floor(BOARD_W_MM / GRID) + 1;
  const ROWS = Math.floor(BOARD_H_MM / GRID) + 1;
  const CELLS = COLS * ROWS;
  const toGx = (x: number) => Math.round(x / GRID);
  const toGy = (y: number) => Math.round(y / GRID);

  const gndPourMask = new Uint8Array(CELLS);
  {
    const blocked = new Uint8Array(CELLS);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (x < 2 || x > COLS - 3 || y < 2 || y > ROWS - 3) blocked[y * COLS + x] = 1;
      }
    }
    for (const s of geom.segments) {
      if (s.netName === 'GND') continue;
      const steps = Math.max(1, Math.ceil(Math.hypot(s.x2 - s.x1, s.y2 - s.y1) / (GRID * 0.5)));
      for (let k = 0; k <= steps; k++) {
        const px = s.x1 + ((s.x2 - s.x1) * k) / steps;
        const py = s.y1 + ((s.y2 - s.y1) * k) / steps;
        const gx = toGx(px);
        const gy = toGy(py);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx;
            const ny = gy + dy;
            if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) blocked[ny * COLS + nx] = 1;
          }
        }
      }
    }
    for (const p of allPads) {
      if (p.net === 'GND') continue;
      const gx = toGx(p.x);
      const gy = toGy(p.y);
      const clearR = p.size / 2 + 0.325 + 0.62;
      const rc = Math.ceil(clearR / GRID) + 1;
      for (let dy = -rc; dy <= rc; dy++) {
        const ny = gy + dy;
        if (ny < 0 || ny >= ROWS) continue;
        for (let dx = -rc; dx <= rc; dx++) {
          const nx = gx + dx;
          if (nx < 0 || nx >= COLS) continue;
          if (Math.hypot(nx * GRID - p.x, ny * GRID - p.y) <= clearR) blocked[ny * COLS + nx] = 1;
        }
      }
    }
    for (const j of geom.jumpers) {
      if (j.netName === 'GND') continue;
      for (const [jx, jy] of [[j.x1, j.y1], [j.x2, j.y2]]) {
        const gx = toGx(jx);
        const gy = toGy(jy);
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (dx * dx + dy * dy > 7) continue;
            const nx = gx + dx;
            const ny = gy + dy;
            if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) blocked[ny * COLS + nx] = 1;
          }
        }
      }
    }
    const q = new Int32Array(CELLS);
    let qh = 0, qt = 0;
    const seed = toGy(MOUNTING_HOLES[0][1]) * COLS + toGx(MOUNTING_HOLES[0][0]);
    gndPourMask[seed] = 1;
    q[qt++] = seed;
    while (qh < qt) {
      const idx = q[qh++];
      const gx = idx % COLS;
      for (const nidx of [idx - 1, idx + 1, idx - COLS, idx + COLS]) {
        if (nidx < 0 || nidx >= CELLS || gndPourMask[nidx] || blocked[nidx]) continue;
        if (Math.abs((nidx % COLS) - gx) > 1) continue;
        gndPourMask[nidx] = 1;
        q[qt++] = nidx;
      }
    }
  }

  for (const [netName, group] of byNet.entries()) {
    const nPads = group.padIndices.length;
    const nSegs = group.segIndices.length;
    const nJmp = group.jmpPins.length;
    const isGnd = netName === 'GND';
    const total = nPads + nSegs + nJmp + (isGnd ? 1 : 0); // last node = GND pour if GND
    if (total === 0) continue;

    const parent = new Int32Array(total);
    for (let i = 0; i < total; i++) parent[i] = i;
    const find = (x: number): number => {
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    };
    const unite = (a: number, b: number) => {
      const ra = find(a);
      const rb = find(b);
      if (ra !== rb) parent[rb] = ra;
    };

    const segOffset = nPads;
    const jmpOffset = nPads + nSegs;
    const pourNode = nPads + nSegs + nJmp;

    // 1. Segment-to-Segment B.Cu connectivity
    for (let i = 0; i < nSegs; i++) {
      const a = geom.segments[group.segIndices[i]];
      for (let j = i + 1; j < nSegs; j++) {
        const b = geom.segments[group.segIndices[j]];
        if (segsDist(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2) <= 0.2) {
          unite(segOffset + i, segOffset + j);
        }
      }
    }

    // 2. Pad-to-Segment & Pad-to-Pad
    for (let i = 0; i < nPads; i++) {
      const p = allPads[group.padIndices[i]];
      for (let j = 0; j < nSegs; j++) {
        const s = geom.segments[group.segIndices[j]];
        if (distPointToSeg(p.x, p.y, s.x1, s.y1, s.x2, s.y2) <= p.size / 2 + 0.15) {
          unite(i, segOffset + j);
        }
      }
      if (isGnd) {
        if (p.ref.startsWith('H') || gndPourMask[toGy(p.y) * COLS + toGx(p.x)] === 1) {
          unite(i, pourNode);
        }
      }
    }

    // 3. JumperPin-to-Segment, JumperPin-to-Pad, & JumperPin-to-GND-Pour (do NOT unite pin1 with pin2!)
    for (let k = 0; k < nJmp; k++) {
      const jp = group.jmpPins[k];
      for (let j = 0; j < nSegs; j++) {
        const s = geom.segments[group.segIndices[j]];
        if (distPointToSeg(jp.x, jp.y, s.x1, s.y1, s.x2, s.y2) <= 0.9) {
          unite(jmpOffset + k, segOffset + j);
        }
      }
      for (let i = 0; i < nPads; i++) {
        const p = allPads[group.padIndices[i]];
        if (Math.hypot(jp.x - p.x, jp.y - p.y) <= p.size / 2 + 0.9) {
          unite(jmpOffset + k, i);
        }
      }
      if (isGnd && gndPourMask[toGy(jp.y) * COLS + toGx(jp.x)] === 1) {
        unite(jmpOffset + k, pourNode);
      }
    }

    // Also unite any GND segments passing through the main pour
    if (isGnd) {
      for (let j = 0; j < nSegs; j++) {
        const s = geom.segments[group.segIndices[j]];
        if (
          gndPourMask[toGy(s.y1) * COLS + toGx(s.x1)] === 1 ||
          gndPourMask[toGy(s.y2) * COLS + toGx(s.x2)] === 1
        ) {
          unite(segOffset + j, pourNode);
        }
      }
    }

    // Tally islands
    const compSizes = new Map<number, number>();
    for (let i = 0; i < nPads; i++) {
      const r = find(i);
      compSizes.set(r, (compSizes.get(r) ?? 0) + 1);
    }
    let primaryRoot = isGnd ? find(pourNode) : find(0);
    if (!isGnd) {
      let bestCnt = -1;
      for (const [r, cnt] of compSizes.entries()) {
        if (cnt > bestCnt) {
          bestCnt = cnt;
          primaryRoot = r;
        }
      }
    }

    const rootToNet = new Map<number, { id: number; name: string }>();
    const assignRoot = (root: number, name: string) => {
      let entry = rootToNet.get(root);
      if (!entry) {
        const id = name === 'GND' ? 1 : nextNetId++;
        outNets.set(name, id);
        entry = { id, name };
        rootToNet.set(root, entry);
      }
      return entry;
    };

    assignRoot(primaryRoot, netName);
    let subSeq = 1;
    const getOrCreateIsland = (nodeIdx: number) => {
      const r = find(nodeIdx);
      const existing = rootToNet.get(r);
      if (existing) return existing;
      return assignRoot(r, `${netName}__J${subSeq++}`);
    };

    for (let i = 0; i < nPads; i++) {
      const p = allPads[group.padIndices[i]];
      const isl = getOrCreateIsland(i);
      if (p.ref.startsWith('H')) {
        const hi = Number(p.ref.slice(1)) - 1;
        if (hi >= 0 && hi < holeNetNames.length) holeNetNames[hi] = isl.name;
      } else {
        padNetNames.set(`${p.ref}:${p.pin}`, isl.name);
      }
    }
    for (let j = 0; j < nSegs; j++) {
      const isl = getOrCreateIsland(segOffset + j);
      segmentNetIds[group.segIndices[j]] = isl.id;
    }
    for (let k = 0; k < nJmp; k++) {
      const jp = group.jmpPins[k];
      const isl = getOrCreateIsland(jmpOffset + k);
      const cur = jumperNets[jp.jIdx] ?? {
        jumper: geom.jumpers[jp.jIdx],
        pin1Net: netName,
        pin2Net: netName,
      };
      if (jp.pin === 1) cur.pin1Net = isl.name;
      else cur.pin2Net = isl.name;
      jumperNets[jp.jIdx] = cur;
    }
  }

  return { nets: outNets, padNetNames, holeNetNames, jumperNets, segmentNetIds };
}

/**
 * Deterministic 1-Layer (B.Cu Only) A* router + strict >=0.60mm local fabrication DRC verifier.
 */
export function routePcbBoard(): RouteResult {
  if (cachedRouteResult) return cachedRouteResult;

  const geom = routePcbGeometry();
  const comps = buildPlacedComponents();
  const nets = buildNetTable(comps);
  const allPads = collectWorldPads(comps, nets);
  const { segments, vias, jumpers, unroutedConnections, totalConnections, routedConnections, unconnectedGndPads } = geom;

  const MIN_FAB_GAP = 0.6;
  const MIN_DRILL = 0.6;

  let padShorts = 0;
  for (let i = 0; i < allPads.length; i++) {
    for (let j = i + 1; j < allPads.length; j++) {
      const a = allPads[i];
      const b = allPads[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y) - a.size / 2 - b.size / 2;
      if (a.netId !== b.netId && d < MIN_FAB_GAP - 0.01) padShorts++;
    }
  }

  let trackPadClearanceErrors = 0;
  for (const seg of segments) {
    for (const p of allPads) {
      if (p.netId === seg.netId) continue;
      const d = distPointToSeg(p.x, p.y, seg.x1, seg.y1, seg.x2, seg.y2) - p.size / 2 - seg.width / 2;
      if (d < MIN_FAB_GAP - 0.01) trackPadClearanceErrors++;
    }
  }

  let trackTrackClearanceErrors = 0;
  for (let i = 0; i < segments.length; i++) {
    const a = segments[i];
    for (let j = i + 1; j < segments.length; j++) {
      const b = segments[j];
      if (a.layer !== b.layer || a.netId === b.netId) continue;
      const d = segsDist(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2) - a.width / 2 - b.width / 2;
      if (d < MIN_FAB_GAP - 0.01) trackTrackClearanceErrors++;
    }
  }

  let jumperClearanceErrors = 0;
  for (let ji = 0; ji < jumpers.length; ji++) {
    const jmp = jumpers[ji];
    if (jmp.drill < MIN_DRILL) jumperClearanceErrors++;
    const pins: Array<[number, number]> = [
      [jmp.x1, jmp.y1],
      [jmp.x2, jmp.y2],
    ];
    for (const [jx, jy] of pins) {
      for (const p of allPads) {
        const d = Math.hypot(jx - p.x, jy - p.y) - jmp.padSize / 2 - p.size / 2;
        if (d < MIN_FAB_GAP - 0.01) jumperClearanceErrors++;
      }
      for (const seg of segments) {
        if (seg.netId === jmp.netId) continue;
        const d = distPointToSeg(jx, jy, seg.x1, seg.y1, seg.x2, seg.y2) - jmp.padSize / 2 - seg.width / 2;
        if (d < MIN_FAB_GAP - 0.01) jumperClearanceErrors++;
      }
      for (let jj = ji + 1; jj < jumpers.length; jj++) {
        const jb = jumpers[jj];
        for (const [bx, by] of [[jb.x1, jb.y1], [jb.x2, jb.y2]]) {
          const d = Math.hypot(jx - bx, jy - by) - jmp.padSize / 2 - jb.padSize / 2;
          if (d < MIN_FAB_GAP - 0.01) jumperClearanceErrors++;
        }
      }
    }
  }

  let smallDrillErrors = 0;
  for (const p of allPads) {
    if (p.drill < MIN_DRILL) smallDrillErrors++;
  }
  for (const seg of segments) {
    if (seg.width < MIN_FAB_GAP - 0.001) smallDrillErrors++;
  }

  const fcuSegments = segments.filter((s) => s.layer === 'F.Cu').length;

  let courtyardOverlaps = 0;
  const boxes = comps.map((c) => {
    const [x1, y1, x2, y2] = getLocalCourtyard(c.kind);
    return { ref: c.ref, x1: c.x + x1, y1: c.y + y1, x2: c.x + x2, y2: c.y + y2 };
  });
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1) {
        courtyardOverlaps++;
      }
    }
  }

  let edgeViolations = 0;
  for (const p of allPads) {
    if (
      p.x - p.size / 2 < 0.8 ||
      p.x + p.size / 2 > BOARD_W_MM - 0.8 ||
      p.y - p.size / 2 < 0.8 ||
      p.y + p.size / 2 > BOARD_H_MM - 0.8
    ) {
      edgeViolations++;
    }
  }

  cachedRouteResult = {
    segments,
    vias,
    jumpers,
    unroutedConnections,
    totalConnections,
    routedConnections,
    drcSummary: {
      padShorts,
      trackPadClearanceErrors,
      trackTrackClearanceErrors,
      viaClearanceErrors: 0,
      jumperClearanceErrors,
      smallDrillErrors,
      fcuSegments,
      courtyardOverlaps,
      edgeViolations,
      unconnectedGndPads,
    },
  };
  return cachedRouteResult;
}
