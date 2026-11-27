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

export interface RouteGeometry {
  segments: RoutedSegment[];
  vias: RoutedVia[];
  unroutedConnections: Array<{ net: string; from: string; to: string }>;
  totalConnections: number;
  routedConnections: number;
  unconnectedGndPads: number;
}

export interface RouteResult {
  segments: RoutedSegment[];
  vias: RoutedVia[];
  unroutedConnections: Array<{ net: string; from: string; to: string }>;
  totalConnections: number;
  routedConnections: number;
  drcSummary: {
    padShorts: number;
    trackPadClearanceErrors: number;
    trackTrackClearanceErrors: number;
    viaClearanceErrors: number;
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

/** Exact local pad coordinates for every footprint kind (all rot=0 for zero ambiguity) */
export function getLocalPads(kind: PlacedComponent['kind']): LocalPad[] {
  if (kind === 'dip8' || kind === 'dip14' || kind === 'dip16') {
    const count = kind === 'dip8' ? 8 : kind === 'dip14' ? 14 : 16;
    const half = count / 2;
    const pads: LocalPad[] = [];
    for (let i = 0; i < half; i++) {
      pads.push({ pin: String(i + 1), shape: i === 0 ? 'rect' : 'circle', lx: i * 2.54, ly: 3.81, size: 1.5, drill: 0.8 });
    }
    for (let i = 0; i < half; i++) {
      pads.push({
        pin: String(half + i + 1),
        shape: 'circle',
        lx: (half - 1 - i) * 2.54,
        ly: -3.81,
        size: 1.5,
        drill: 0.8,
      });
    }
    return pads;
  }
  if (kind === 'seg7') {
    const pads: LocalPad[] = [];
    for (let i = 0; i < 5; i++) {
      pads.push({ pin: String(i + 1), shape: i === 0 ? 'rect' : 'circle', lx: i * 2.54, ly: 7.62, size: 1.5, drill: 0.8 });
    }
    for (let i = 0; i < 5; i++) {
      pads.push({ pin: String(6 + i), shape: 'circle', lx: (4 - i) * 2.54, ly: -7.62, size: 1.5, drill: 0.8 });
    }
    return pads;
  }
  if (kind === 'res_h') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.5, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 10.16, ly: 0, size: 1.5, drill: 0.8 },
    ];
  }
  if (kind === 'res_v') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.5, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 0, ly: 10.16, size: 1.5, drill: 0.8 },
    ];
  }
  if (kind === 'diode_h') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.5, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 7.62, ly: 0, size: 1.5, drill: 0.8 },
    ];
  }
  if (kind === 'diode_v') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.5, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 0, ly: 7.62, size: 1.5, drill: 0.8 },
    ];
  }
  if (kind === 'cap_elec' || kind === 'cap_cer' || kind === 'led') {
    return [
      { pin: '1', shape: 'rect', lx: 0, ly: 0, size: 1.5, drill: 0.8 },
      { pin: '2', shape: 'circle', lx: 2.54, ly: 0, size: 1.5, drill: 0.8 },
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
    x: 27.94,
    y: 40.64,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'VCC', '2': 'TIM_DISCH' },
  });

  comps.push({
    ref: 'R3',
    value: '3.3k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 27.94,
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
      y: 20.32,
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
      // Generous 3.81mm (150 mil = 6 x 0.635mm grid) pitch centered under DS1/DS2/DS3 -> zero courtyard or silkscreen overlap!
      comps.push({
        ref: `R${rNum}`,
        value: '330R',
        footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
        x: Math.round((col.x - 6.35 + idx * 3.81) * 1000) / 1000,
        y: 34.29,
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
      y: 58.42,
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
    y: 81.28,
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
    y: 81.28,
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
    y: 81.28,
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
    y: 96.52,
    rot: 0,
    kind: 'sw3',
    pins: { '1': 'VCC', '2': 'DIR_SEL', '3': 'GND' },
  });

  comps.push({
    ref: 'R35',
    value: '10k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 78.74,
    y: 104.14,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'DIR_SEL', '2': 'GND' },
  });

  comps.push({
    ref: 'R8',
    value: '330R',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 78.74,
    y: 111.76,
    rot: 0,
    kind: 'res_h',
    pins: { '1': 'DIR_SEL', '2': 'LED4_A' },
  });

  comps.push({
    ref: 'LED4',
    value: 'RED_DIR',
    footprint: 'LED_THT:LED_D5.0mm',
    x: 93.98,
    y: 111.76,
    rot: 0,
    kind: 'led',
    pins: { '1': 'GND', '2': 'LED4_A' },
  });

  comps.push({
    ref: 'U8',
    value: '74HC04N',
    footprint: 'Package_DIP:DIP-14_W7.62mm',
    x: 101.6,
    y: 104.14,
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
    x: 124.46,
    y: 104.14,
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
    x: 147.32,
    y: 104.14,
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
    y: 66.04,
    rot: 0,
    kind: 'diode_v',
    pins: { '1': 'STR_MR_RC', '2': 'OVER_100' },
  });
  comps.push({
    ref: 'R30',
    value: '1k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 175.26,
    y: 66.04,
    rot: 0,
    kind: 'res_v',
    pins: { '1': 'STR_MR_RC', '2': 'GND' },
  });
  comps.push({
    ref: 'C7',
    value: '1nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 170.18,
    y: 81.28,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'STR_MR_RC', '2': 'GND' },
  });

  comps.push({
    ref: 'D2',
    value: '1N4148',
    footprint: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal',
    x: 170.18,
    y: 88.9,
    rot: 0,
    kind: 'diode_v',
    pins: { '1': 'STR_PL_RC', '2': 'H_Q3' },
  });
  comps.push({
    ref: 'R31',
    value: '1k',
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal',
    x: 175.26,
    y: 88.9,
    rot: 0,
    kind: 'res_v',
    pins: { '1': 'STR_PL_RC', '2': 'GND' },
  });
  comps.push({
    ref: 'C8',
    value: '1nF',
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm',
    x: 170.18,
    y: 104.14,
    rot: 0,
    kind: 'cap_cer',
    pins: { '1': 'STR_PL_RC', '2': 'GND' },
  });

  // 12 Local 100nF Ceramic Decoupling Capacitors (C9..C20)
  const bypassLocations: Array<[string, number, number]> = [
    ['C9', 15.24, 35.56],
    ['C10', 55.88, 66.04],
    ['C11', 55.88, 38.1],
    ['C12', 140.97, 81.28],
    ['C13', 113.03, 81.28],
    ['C14', 83.82, 81.28],
    ['C15', 124.46, 93.98],
    ['C16', 101.6, 93.98],
    ['C17', 147.32, 93.98],
    ['C18', 140.97, 58.42],
    ['C19', 113.03, 58.42],
    ['C20', 83.82, 58.42],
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
      pins: { '1': 'VCC', '2': 'GND' },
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

/** Fast cached 2-layer A* routing geometry (shared by 2D PCB Simulator and KiCad Exporter) */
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

  const padOwner = new Uint16Array(CELLS);
  const padKeepout = new Uint16Array(CELLS);
  const trackOwner0 = new Uint16Array(CELLS);
  const trackOwner1 = new Uint16Array(CELLS);
  const viaMask = new Uint8Array(CELLS);

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (x < 2 || x > COLS - 3 || y < 2 || y > ROWS - 3) {
        padKeepout[y * COLS + x] = 0xffff;
      }
    }
  }

  for (const p of allPads) {
    const gx = toGx(p.x);
    const gy = toGy(p.y);
    const padR = p.size / 2;
    const clearR = padR + 0.16 + 0.28;
    const rCells = Math.ceil(clearR / GRID) + 1;

    for (let dy = -rCells; dy <= rCells; dy++) {
      const ny = gy + dy;
      if (ny < 0 || ny >= ROWS) continue;
      for (let dx = -rCells; dx <= rCells; dx++) {
        const nx = gx + dx;
        if (nx < 0 || nx >= COLS) continue;
        const dist = Math.hypot(nx * GRID - p.x, ny * GRID - p.y);
        const idx = ny * COLS + nx;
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
  }

  const netPadsMap = new Map<number, { name: string; pads: WorldPad[] }>();
  for (const p of allPads) {
    if (p.netId <= 1) continue;
    const entry = netPadsMap.get(p.netId) ?? { name: p.net, pads: [] };
    entry.pads.push(p);
    netPadsMap.set(p.netId, entry);
  }

  const sortedNets = Array.from(netPadsMap.entries())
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

  const segments: RoutedSegment[] = [];
  const vias: RoutedVia[] = [];
  const unroutedConnections: Array<{ net: string; from: string; to: string }> = [];
  let totalConnections = 0;
  let routedConnections = 0;

  const TOTAL_NODES = CELLS * 2;
  const gScore = new Int32Array(TOTAL_NODES);
  const cameFrom = new Int32Array(TOTAL_NODES);
  const visitedGen = new Uint32Array(TOTAL_NODES);
  let curGen = 0;

  const canEnterCell = (layer: number, gx: number, gy: number, netId: number, isPower: boolean): boolean => {
    if (gx < 2 || gx > COLS - 3 || gy < 2 || gy > ROWS - 3) return false;
    const idx = gy * COLS + gx;
    const pk = padKeepout[idx];
    if (pk !== 0 && pk !== netId) return false;
    const tr = layer === 0 ? trackOwner0 : trackOwner1;
    if (tr[idx] !== 0 && tr[idx] !== netId) return false;

    if (isPower) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nidx = (gy + dy) * COLS + (gx + dx);
          if (tr[nidx] !== 0 && tr[nidx] !== netId) return false;
        }
      }
    }
    return true;
  };

  const canPlaceVia = (gx: number, gy: number, netId: number): boolean => {
    const idx = gy * COLS + gx;
    if (padOwner[idx] !== 0) return false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 2 || nx > COLS - 3 || ny < 2 || ny > ROWS - 3) return false;
        const nidx = ny * COLS + nx;
        const pk = padKeepout[nidx];
        if (pk !== 0 && pk !== netId) return false;
        if (trackOwner0[nidx] !== 0 && trackOwner0[nidx] !== netId) return false;
        if (trackOwner1[nidx] !== 0 && trackOwner1[nidx] !== netId) return false;
      }
    }
    return true;
  };

  const routePadToTree = (
    targetPad: WorldPad,
    treeCells: Set<number>,
    netId: number,
    netName: string,
    width: number
  ): boolean => {
    curGen++;
    const heap = new MinHeap();
    const isPower = width >= 0.4;
    const tGx = toGx(targetPad.x);
    const tGy = toGy(targetPad.y);
    const tIdx = tGy * COLS + tGx;

    for (let l = 0; l < 2; l++) {
      const node = l * CELLS + tIdx;
      visitedGen[node] = curGen;
      gScore[node] = 0;
      cameFrom[node] = -1;
      heap.push(0, node);
    }

    let bestTreeX = tGx;
    let bestTreeY = tGy;
    let bestD = Infinity;
    for (const tn of treeCells) {
      const ti = tn >= CELLS ? tn - CELLS : tn;
      const tx = ti % COLS;
      const ty = (ti - tx) / COLS;
      const d = Math.abs(tx - tGx) + Math.abs(ty - tGy);
      if (d < bestD) {
        bestD = d;
        bestTreeX = tx;
        bestTreeY = ty;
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
    const MAX_EXPANSIONS = 75000;

    while (heap.length > 0 && expansions < MAX_EXPANSIONS) {
      const u = heap.pop();
      expansions++;

      if (treeCells.has(u)) {
        goalNode = u;
        break;
      }

      const layer = u >= CELLS ? 1 : 0;
      const idx = layer === 1 ? u - CELLS : u;
      const gx = idx % COLS;
      const gy = (idx - gx) / COLS;
      const curG = gScore[u];

      for (let d = 0; d < 4; d++) {
        const nx = gx + dirs[d][0];
        const ny = gy + dirs[d][1];
        const nidx = ny * COLS + nx;
        const v = layer * CELLS + nidx;

        if (!treeCells.has(v) && !canEnterCell(layer, nx, ny, netId, isPower)) continue;

        const isHoriz = dirs[d][0] !== 0;
        let stepCost = layer === 0 ? (isHoriz ? 10 : 13) : isHoriz ? 18 : 13;
        if (layer === 1) stepCost += 2;

        const prev = cameFrom[u];
        if (prev !== -1) {
          const prevIdx = prev >= CELLS ? prev - CELLS : prev;
          const px = prevIdx % COLS;
          const py = (prevIdx - px) / COLS;
          if ((px !== gx && dirs[d][0] === 0) || (py !== gy && dirs[d][1] === 0)) {
            stepCost += 4;
          }
        }

        const ng = curG + stepCost;
        if (visitedGen[v] !== curGen || ng < gScore[v]) {
          visitedGen[v] = curGen;
          gScore[v] = ng;
          cameFrom[v] = u;
          const h = (Math.abs(nx - bestTreeX) + Math.abs(ny - bestTreeY)) * 10;
          heap.push(ng + h, v);
        }
      }

      const otherLayer = 1 - layer;
      const vVia = otherLayer * CELLS + idx;
      if (canPlaceVia(gx, gy, netId) || padOwner[idx] === netId) {
        const ng = curG + (padOwner[idx] === netId ? 2 : 34);
        if (visitedGen[vVia] !== curGen || ng < gScore[vVia]) {
          visitedGen[vVia] = curGen;
          gScore[vVia] = ng;
          cameFrom[vVia] = u;
          const h = (Math.abs(gx - bestTreeX) + Math.abs(gy - bestTreeY)) * 10;
          heap.push(ng + h, vVia);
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

    let segStartX = -1, segStartY = -1, segLayer = -1, prevX = -1, prevY = -1;
    let dirX = 0, dirY = 0;

    const flushSeg = () => {
      if (segStartX !== -1 && (segStartX !== prevX || segStartY !== prevY)) {
        segments.push({
          x1: Math.round(segStartX * GRID * 1000) / 1000,
          y1: Math.round(segStartY * GRID * 1000) / 1000,
          x2: Math.round(prevX * GRID * 1000) / 1000,
          y2: Math.round(prevY * GRID * 1000) / 1000,
          width,
          layer: segLayer === 0 ? 'F.Cu' : 'B.Cu',
          netId,
          netName,
        });
      }
    };

    for (let i = 0; i < pathNodes.length; i++) {
      const node = pathNodes[i];
      const layer = node >= CELLS ? 1 : 0;
      const idx = layer === 1 ? node - CELLS : node;
      const gx = idx % COLS;
      const gy = (idx - gx) / COLS;

      treeCells.add(node);
      if (layer === 0) trackOwner0[idx] = netId;
      else trackOwner1[idx] = netId;

      if (i === 0) {
        segStartX = gx;
        segStartY = gy;
        segLayer = layer;
        prevX = gx;
        prevY = gy;
        dirX = 0;
        dirY = 0;
      } else if (layer !== segLayer) {
        flushSeg();
        if (padOwner[idx] !== netId && viaMask[idx] === 0) {
          viaMask[idx] = 1;
          trackOwner0[idx] = netId;
          trackOwner1[idx] = netId;
          vias.push({
            x: Math.round(gx * GRID * 1000) / 1000,
            y: Math.round(gy * GRID * 1000) / 1000,
            size: 0.6,
            drill: 0.3,
            netId,
            netName,
          });
        }
        segStartX = gx;
        segStartY = gy;
        segLayer = layer;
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
          flushSeg();
          segStartX = prevX;
          segStartY = prevY;
          dirX = ndx;
          dirY = ndy;
          prevX = gx;
          prevY = gy;
        }
      }
    }
    flushSeg();
    return true;
  };

  for (const net of sortedNets) {
    if (net.pads.length < 2) continue;
    const width = net.name === 'VCC' || net.name.startsWith('+5V') ? 0.45 : 0.25;
    const connected: WorldPad[] = [net.pads[0]];
    const remaining: WorldPad[] = net.pads.slice(1);
    const treeCells = new Set<number>();

    const addPadToTree = (p: WorldPad) => {
      const idx = toGy(p.y) * COLS + toGx(p.x);
      treeCells.add(idx);
      treeCells.add(CELLS + idx);
    };
    addPadToTree(net.pads[0]);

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
      totalConnections++;
      const ok = routePadToTree(nextPad, treeCells, net.netId, net.name, width);
      if (ok) {
        routedConnections++;
        connected.push(nextPad);
        addPadToTree(nextPad);
      } else {
        const okRetry = width > 0.25 ? routePadToTree(nextPad, treeCells, net.netId, net.name, 0.25) : false;
        if (okRetry) {
          routedConnections++;
          connected.push(nextPad);
          addPadToTree(nextPad);
        } else {
          unroutedConnections.push({
            net: net.name,
            from: `${nearestFrom.ref}:${nearestFrom.pin}`,
            to: `${nextPad.ref}:${nextPad.pin}`,
          });
          connected.push(nextPad);
          addPadToTree(nextPad);
        }
      }
    }
  }

  // Verify B.Cu GND plane continuity & stitch isolated GND pads
  const gndPads = allPads.filter((p) => p.netId === 1);
  const bcuBlocked = new Uint8Array(CELLS);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const idx = y * COLS + x;
      if (x < 2 || x > COLS - 3 || y < 2 || y > ROWS - 3) {
        bcuBlocked[idx] = 1;
        continue;
      }
      if (trackOwner1[idx] !== 0 && trackOwner1[idx] !== 1) {
        bcuBlocked[idx] = 1;
      }
      const pk = padKeepout[idx];
      if (pk !== 0 && pk !== 1) {
        bcuBlocked[idx] = 1;
      }
    }
  }

  const gndVisited = new Uint8Array(CELLS);
  const queue = new Int32Array(CELLS);
  let qHead = 0, qTail = 0;
  const seedIdx = toGy(MOUNTING_HOLES[0][1]) * COLS + toGx(MOUNTING_HOLES[0][0]);
  gndVisited[seedIdx] = 1;
  queue[qTail++] = seedIdx;
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const gx = idx % COLS;
    const neighbors = [idx - 1, idx + 1, idx - COLS, idx + COLS];
    for (const nidx of neighbors) {
      if (nidx < 0 || nidx >= CELLS) continue;
      if (gndVisited[nidx] || bcuBlocked[nidx]) continue;
      const ngx = nidx % COLS;
      if (Math.abs(ngx - gx) > 1) continue;
      gndVisited[nidx] = 1;
      queue[qTail++] = nidx;
    }
  }

  const gndTreeCells = new Set<number>();
  for (let i = 0; i < CELLS; i++) {
    if (gndVisited[i]) gndTreeCells.add(CELLS + i);
  }
  let unconnectedGndPads = 0;
  for (const gp of gndPads) {
    const idx = toGy(gp.y) * COLS + toGx(gp.x);
    if (!gndVisited[idx]) {
      totalConnections++;
      const ok = routePadToTree(gp, gndTreeCells, 1, 'GND', 0.3);
      if (ok) {
        routedConnections++;
      } else {
        unconnectedGndPads++;
        unroutedConnections.push({ net: 'GND', from: 'B.Cu_Pour', to: `${gp.ref}:${gp.pin}` });
      }
    }
  }

  cachedGeometry = {
    segments,
    vias,
    unroutedConnections,
    totalConnections,
    routedConnections,
    unconnectedGndPads,
  };
  return cachedGeometry;
}

/**
 * Deterministic 2-layer A* router + exact geometric DRC verifier.
 */
export function routePcbBoard(): RouteResult {
  if (cachedRouteResult) return cachedRouteResult;

  const geom = routePcbGeometry();
  const comps = buildPlacedComponents();
  const nets = buildNetTable(comps);
  const allPads = collectWorldPads(comps, nets);
  const { segments, vias, unroutedConnections, totalConnections, routedConnections, unconnectedGndPads } = geom;

  let padShorts = 0;
  for (let i = 0; i < allPads.length; i++) {
    for (let j = i + 1; j < allPads.length; j++) {
      const a = allPads[i];
      const b = allPads[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y) - a.size / 2 - b.size / 2;
      if (a.netId !== b.netId && d < 0.2) padShorts++;
    }
  }

  let trackPadClearanceErrors = 0;
  for (const seg of segments) {
    for (const p of allPads) {
      if (p.netId === seg.netId) continue;
      const d = distPointToSeg(p.x, p.y, seg.x1, seg.y1, seg.x2, seg.y2) - p.size / 2 - seg.width / 2;
      if (d < 0.18) trackPadClearanceErrors++;
    }
  }

  let trackTrackClearanceErrors = 0;
  for (let i = 0; i < segments.length; i++) {
    const a = segments[i];
    for (let j = i + 1; j < segments.length; j++) {
      const b = segments[j];
      if (a.layer !== b.layer || a.netId === b.netId) continue;
      const d = segsDist(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1, b.x2, b.y2) - a.width / 2 - b.width / 2;
      if (d < 0.18) trackTrackClearanceErrors++;
    }
  }

  let viaClearanceErrors = 0;
  for (const v of vias) {
    for (const p of allPads) {
      if (p.netId === v.netId) continue;
      const d = Math.hypot(v.x - p.x, v.y - p.y) - p.size / 2 - v.size / 2;
      if (d < 0.18) viaClearanceErrors++;
    }
    for (const seg of segments) {
      if (seg.netId === v.netId) continue;
      const d = distPointToSeg(v.x, v.y, seg.x1, seg.y1, seg.x2, seg.y2) - v.size / 2 - seg.width / 2;
      if (d < 0.18) viaClearanceErrors++;
    }
  }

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
    unroutedConnections,
    totalConnections,
    routedConnections,
    drcSummary: {
      padShorts,
      trackPadClearanceErrors,
      trackTrackClearanceErrors,
      viaClearanceErrors,
      courtyardOverlaps,
      edgeViolations,
      unconnectedGndPads,
    },
  };
  return cachedRouteResult;
}
