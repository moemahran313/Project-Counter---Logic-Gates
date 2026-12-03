import { buildNetTable, buildPlacedComponents, type PlacedComponent } from './pcbBoardData';

export const PROTO_PITCH_MM = 2.54;
export const PROTO_COLS = 66; // Columns 1..66
export const PROTO_ROWS = 44; // Rows A..AR
export const PROTO_ORIGIN_X = 7.62;
export const PROTO_ORIGIN_Y = 7.62;
export const PROTO_BOARD_W = 180;
export const PROTO_BOARD_H = 125;

export const PROTO_MOUNTING_HOLES: Array<[number, number]> = [
  [3.81, 3.81],
  [PROTO_BOARD_W - 3.81, 3.81],
  [3.81, PROTO_BOARD_H - 3.81],
  [PROTO_BOARD_W - 3.81, PROTO_BOARD_H - 3.81],
];

export type ProtoStageId = 'power' | 'clock' | 'counters' | 'interlock' | 'display';

export interface ProtoLocalPad {
  pin: string;
  dc: number; // integer perfboard column offset
  dr: number; // integer perfboard row offset
  shape: 'rect' | 'circle';
}

export interface ProtoComponent {
  ref: string;
  value: string;
  kind: PlacedComponent['kind'];
  baseCol: number; // 0-indexed (0..PROTO_COLS-1)
  baseRow: number; // 0-indexed (0..PROTO_ROWS-1)
  pins: Record<string, string>;
  stage: ProtoStageId;
}

export interface ProtoPad {
  ref: string;
  pin: string;
  col: number;
  row: number;
  x: number;
  y: number;
  shape: 'rect' | 'circle';
  net: string;
  netId: number;
}

export interface ProtoWireSegment {
  c1: number;
  r1: number;
  c2: number;
  r2: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  layer: 'top' | 'bottom';
  netName: string;
  netId: number;
  wireId: string;
  color: string;
  stage: ProtoStageId;
}

export interface ProtoFeedthrough {
  col: number;
  row: number;
  x: number;
  y: number;
  netName: string;
  netId: number;
  wireId: string;
}

export interface ProtoWireEntry {
  id: string;
  netName: string;
  stage: ProtoStageId;
  color: string;
  colorNameEn: string;
  colorNameAr: string;
  fromRefPin: string;
  toRefPin: string;
  fromCoord: string;
  toCoord: string;
  fromCol: number;
  fromRow: number;
  toCol: number;
  toRow: number;
  layerSummary: 'Bottom Solder' | 'Top Jumper' | 'Dual-Side';
  lengthMm: number;
}

export interface ProtoBoardLayout {
  components: ProtoComponent[];
  pads: ProtoPad[];
  segments: ProtoWireSegment[];
  feedthroughs: ProtoFeedthrough[];
  wires: ProtoWireEntry[];
  busRails: Array<{
    netName: 'VCC' | 'GND';
    c1: number;
    r1: number;
    c2: number;
    r2: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }>;
  stats: {
    totalComponents: number;
    totalHoles: number;
    usedHoles: number;
    totalWires: number;
    topSegments: number;
    bottomSegments: number;
    feedthroughCount: number;
    routedConnections: number;
    totalConnections: number;
  };
}

/** Convert 0-indexed row (0..43) to perfboard silkscreen letter (A..Z, AA..AR) */
export function rowToLabel(row: number): string {
  if (row < 26) return String.fromCharCode(65 + row);
  return 'A' + String.fromCharCode(65 + (row - 26));
}

/** Convert 0-indexed (col, row) into crisp perfboard coordinate like "24K" */
export function formatHoleCoord(col: number, row: number): string {
  return `${col + 1}${rowToLabel(row)}`;
}

export function holeToMmX(col: number): number {
  return Math.round((PROTO_ORIGIN_X + col * PROTO_PITCH_MM) * 1000) / 1000;
}

export function holeToMmY(row: number): number {
  return Math.round((PROTO_ORIGIN_Y + row * PROTO_PITCH_MM) * 1000) / 1000;
}

/** Exact integer 2.54 mm perfboard hole offsets for every THT component package */
export function getProtoLocalPads(kind: PlacedComponent['kind']): ProtoLocalPad[] {
  if (kind === 'dip8' || kind === 'dip14' || kind === 'dip16') {
    const count = kind === 'dip8' ? 8 : kind === 'dip14' ? 14 : 16;
    const half = count / 2;
    const pads: ProtoLocalPad[] = [];
    // Bottom pin row (Pin 1..half) sits 3 holes (7.62 mm) below top row (Pin half+1..count)
    for (let i = 0; i < half; i++) {
      pads.push({ pin: String(i + 1), dc: i, dr: 3, shape: i === 0 ? 'rect' : 'circle' });
    }
    for (let i = 0; i < half; i++) {
      pads.push({ pin: String(half + i + 1), dc: half - 1 - i, dr: 0, shape: 'circle' });
    }
    return pads;
  }
  if (kind === 'seg7') {
    const pads: ProtoLocalPad[] = [];
    // 5161AS: 6 holes (15.24 mm) vertical span between pins 1..5 (bottom) and 6..10 (top)
    for (let i = 0; i < 5; i++) {
      pads.push({ pin: String(i + 1), dc: i, dr: 6, shape: i === 0 ? 'rect' : 'circle' });
    }
    for (let i = 0; i < 5; i++) {
      pads.push({ pin: String(6 + i), dc: 4 - i, dr: 0, shape: 'circle' });
    }
    return pads;
  }
  if (kind === 'res_h') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 4, dr: 0, shape: 'circle' },
    ];
  }
  if (kind === 'res_v') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 0, dr: 4, shape: 'circle' },
    ];
  }
  if (kind === 'diode_h') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 3, dr: 0, shape: 'circle' },
    ];
  }
  if (kind === 'diode_v') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 0, dr: 3, shape: 'circle' },
    ];
  }
  if (kind === 'cap_elec' || kind === 'cap_cer' || kind === 'led') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 1, dr: 0, shape: 'circle' },
    ];
  }
  if (kind === 'fuse') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 2, dr: 0, shape: 'circle' },
    ];
  }
  if (kind === 'sw3' || kind === 'pot3') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 1, dr: 0, shape: 'circle' },
      { pin: '3', dc: 2, dr: 0, shape: 'circle' },
    ];
  }
  if (kind === 'btn4') {
    return [
      { pin: '1', dc: 0, dr: 0, shape: 'rect' },
      { pin: '2', dc: 2, dr: 0, shape: 'circle' },
      { pin: '3', dc: 0, dr: 2, shape: 'circle' },
      { pin: '4', dc: 2, dr: 2, shape: 'circle' },
    ];
  }
  // Barrel jack / 5V terminal header adapted to 2.54 mm holes
  return [
    { pin: '1', dc: 2, dr: 0, shape: 'rect' },
    { pin: '2', dc: 0, dr: 0, shape: 'circle' },
    { pin: '3', dc: 1, dr: 2, shape: 'circle' },
  ];
}

export function classifyNetStyle(netName: string): {
  stage: ProtoStageId;
  color: string;
  colorNameEn: string;
  colorNameAr: string;
} {
  if (netName === 'VCC' || netName === '+5V_IN' || netName === '+5V_FUSED' || netName === 'LED1_A') {
    return { stage: 'power', color: '#EF4444', colorNameEn: 'Red', colorNameAr: 'أحمر' };
  }
  if (netName === 'GND') {
    return { stage: 'power', color: '#475569', colorNameEn: 'Black / Tinned', colorNameAr: 'أسود / قصدير' };
  }
  if (
    netName.startsWith('TIM_') ||
    netName.startsWith('CLK_') ||
    netName.startsWith('BTN_CLK') ||
    netName === 'MODE_SEL' ||
    netName === 'LED2_A' ||
    netName === 'LED3_A' ||
    netName === 'CPU_IN' ||
    netName === 'CPD_IN'
  ) {
    return { stage: 'clock', color: '#3B82F6', colorNameEn: 'Blue', colorNameAr: 'أزرق' };
  }
  if (
    netName.startsWith('U4_TC') ||
    netName.startsWith('U5_TC') ||
    netName === 'DIR_SEL' ||
    netName === '/DIR_SEL' ||
    netName === 'LED4_A'
  ) {
    return { stage: 'counters', color: '#F59E0B', colorNameEn: 'Amber', colorNameAr: 'أصفر' };
  }
  if (
    netName.startsWith('BTN_RST') ||
    netName === 'RST_PULSE' ||
    netName.startsWith('STR_') ||
    netName.includes('MR_') ||
    netName.includes('PL_') ||
    netName === 'OVER_100' ||
    netName === 'H_IS_1' ||
    netName === '/H_Q3'
  ) {
    return { stage: 'interlock', color: '#A855F7', colorNameEn: 'Violet', colorNameAr: 'بنفسجي' };
  }
  if (netName.startsWith('DS1_') || netName.startsWith('DS2_') || netName.startsWith('DS3_')) {
    return { stage: 'display', color: '#06B6D4', colorNameEn: 'Cyan', colorNameAr: 'سماوي' };
  }
  // BCD bus (U_Q*, T_Q*, H_Q*)
  return { stage: 'counters', color: '#10B981', colorNameEn: 'Green', colorNameAr: 'أخضر' };
}

function classifyComponentStage(ref: string): ProtoStageId {
  if (
    ref === 'J1' ||
    ref === 'F1' ||
    ref === 'SW1' ||
    ref === 'C1' ||
    ref === 'C2' ||
    ref === 'D3' ||
    ref === 'R1' ||
    ref === 'LED1' ||
    (ref.startsWith('C') && Number(ref.slice(1)) >= 9)
  ) {
    return 'power';
  }
  if (
    ref === 'U1' ||
    ref === 'U2' ||
    ref === 'U3' ||
    ref === 'RV1' ||
    ref === 'R2' ||
    ref === 'R3' ||
    ref === 'R4' ||
    ref === 'R6' ||
    ref === 'R7' ||
    ref === 'R32' ||
    ref === 'R34' ||
    ref === 'C3' ||
    ref === 'C4' ||
    ref === 'C5' ||
    ref === 'BTN_CLK' ||
    ref === 'SW2' ||
    ref === 'LED2' ||
    ref === 'LED3'
  ) {
    return 'clock';
  }
  if (ref === 'U4' || ref === 'U5' || ref === 'U6' || ref === 'SW3' || ref === 'R8' || ref === 'R35' || ref === 'LED4') {
    return 'counters';
  }
  if (
    ref === 'U7' ||
    ref === 'U8' ||
    ref === 'U9' ||
    ref === 'D1' ||
    ref === 'D2' ||
    ref === 'R5' ||
    ref === 'R30' ||
    ref === 'R31' ||
    ref === 'R33' ||
    ref === 'C6' ||
    ref === 'C7' ||
    ref === 'C8' ||
    ref === 'BTN_RST'
  ) {
    return 'interlock';
  }
  return 'display';
}

/**
 * Exact hand-verified integer (col, row) placement table for all 85 THT components
 * on a standard 66x44 (2.54mm pitch) Double-Sided FR-4 Prototyping Board.
 * Row 0 (A) = Top +5V Bus Rail; Row 43 (AR) = Bottom GND Bus Rail;
 * Rows 23-24 (X-Y) = Central +5V / GND spine between decoders and counters.
 */
const PROTO_PLACEMENT_MAP: Record<string, [number, number]> = {
  // Stage 1: Power Supply & Protection (Top-Left, rows 2..8)
  J1: [2, 3],
  F1: [7, 3],
  SW1: [11, 3],
  C1: [16, 3],
  C2: [19, 3],
  D3: [7, 7],
  R1: [12, 7],
  LED1: [18, 7],

  // Stage 2: NE555P Clock, 74HC157N Mux, 74HC14N Debounce & Mode/Reset (Left, rows 11..39)
  C9: [3, 11],
  U1: [3, 13],
  R2: [9, 12],
  R3: [9, 15],
  RV1: [15, 14],
  C3: [3, 19],
  C4: [6, 19],
  C11: [20, 11],
  U3: [19, 13],
  R7: [10, 19],
  LED3: [16, 19],

  // Manual STEP Debounce & Schmitt Trigger U2
  BTN_CLK: [2, 26],
  R4: [7, 25],
  R32: [7, 28],
  C5: [13, 27],
  C10: [19, 25],
  U2: [18, 27],

  // Reset Button + POR RC & Mode Switch SW2
  BTN_RST: [2, 34],
  R5: [7, 33],
  R33: [7, 36],
  C6: [13, 35],
  SW2: [18, 34],
  R34: [18, 37],
  R6: [18, 40],
  LED2: [24, 40],

  // Stage 4: 3x 5161AS Displays + 21x 330R Resistors + 3x 74HC4511N Decoders (Top-Right)
  DS1: [32, 2],
  DS2: [43, 2],
  DS3: [54, 2],

  // 7x 330R Resistors under DS1 (cols 31..37, rows 10..14)
  R9: [31, 10],
  R10: [32, 10],
  R11: [33, 10],
  R12: [34, 10],
  R13: [35, 10],
  R14: [36, 10],
  R15: [37, 10],

  // 7x 330R Resistors under DS2 (cols 42..48, rows 10..14)
  R16: [42, 10],
  R17: [43, 10],
  R18: [44, 10],
  R19: [45, 10],
  R20: [46, 10],
  R21: [47, 10],
  R22: [48, 10],

  // 7x 330R Resistors under DS3 (cols 53..59, rows 10..14)
  R23: [53, 10],
  R24: [54, 10],
  R25: [55, 10],
  R26: [56, 10],
  R27: [57, 10],
  R28: [58, 10],
  R29: [59, 10],

  // 3x 74HC4511N Decoders + Bypass Caps (rows 17..20)
  C20: [28, 18],
  U12: [31, 17],
  C19: [39, 18],
  U11: [42, 17],
  C18: [50, 18],
  U10: [53, 17],

  // Stage 3A: 3x 74HC192N Counters + Bypass Caps (rows 27..30)
  C14: [28, 28],
  U6: [31, 27],
  C13: [39, 28],
  U5: [42, 27],
  C12: [50, 28],
  U4: [53, 27],

  // Stage 3B: Direction Switch + Glue Logic U8, U7, U9 (rows 34..41)
  SW3: [28, 35],
  R35: [28, 38],
  R8: [28, 41],
  LED4: [34, 41],
  C16: [37, 34],
  U8: [36, 36],
  C15: [46, 34],
  U7: [45, 36],
  C17: [55, 34],
  U9: [54, 36],

  // 1.0 us Pulse Stretchers (Far Right Column, cols 62..64)
  D1: [62, 22],
  R30: [64, 22],
  C7: [62, 28],
  D2: [62, 31],
  R31: [64, 31],
  C8: [62, 37],
};

class ProtoMinHeap {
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

let cachedProtoLayout: ProtoBoardLayout | null = null;

/**
 * Builds and routes the complete 85-part 0/100 BCD Counter on a 66x44 (2.54mm)
 * Double-Sided FR-4 Prototyping Board with bottom solder bridges + top insulated jumpers.
 */
export function buildProtoBoardLayout(): ProtoBoardLayout {
  if (cachedProtoLayout) return cachedProtoLayout;

  const pcbComps = buildPlacedComponents();
  const nets = buildNetTable(pcbComps);

  const components: ProtoComponent[] = pcbComps.map((c) => {
    const mapped = PROTO_PLACEMENT_MAP[c.ref];
    const baseCol = mapped ? mapped[0] : Math.max(1, Math.min(PROTO_COLS - 4, Math.round((c.x - PROTO_ORIGIN_X) / PROTO_PITCH_MM)));
    const baseRow = mapped ? mapped[1] : Math.max(1, Math.min(PROTO_ROWS - 4, Math.round((c.y - PROTO_ORIGIN_Y) / PROTO_PITCH_MM)));
    return {
      ref: c.ref,
      value: c.value,
      kind: c.kind,
      baseCol,
      baseRow,
      pins: c.pins,
      stage: classifyComponentStage(c.ref),
    };
  });

  const pads: ProtoPad[] = [];
  const usedHoleSet = new Set<number>();
  for (const comp of components) {
    const locals = getProtoLocalPads(comp.kind);
    for (const lp of locals) {
      const col = comp.baseCol + lp.dc;
      const row = comp.baseRow + lp.dr;
      const net = comp.pins[lp.pin] ?? '';
      const netId = nets.get(net) ?? 0;
      usedHoleSet.add(row * PROTO_COLS + col);
      pads.push({
        ref: comp.ref,
        pin: lp.pin,
        col,
        row,
        x: holeToMmX(col),
        y: holeToMmY(row),
        shape: lp.shape,
        net,
        netId,
      });
    }
  }

  // Dedicated Double-Sided Perfboard Tinned Bus Rails (Solder Side)
  const busRails: ProtoBoardLayout['busRails'] = [
    { netName: 'VCC', c1: 1, r1: 0, c2: 64, r2: 0, x1: holeToMmX(1), y1: holeToMmY(0), x2: holeToMmX(64), y2: holeToMmY(0) },
    { netName: 'VCC', c1: 1, r1: 23, c2: 61, r2: 23, x1: holeToMmX(1), y1: holeToMmY(23), x2: holeToMmX(61), y2: holeToMmY(23) },
    { netName: 'VCC', c1: 1, r1: 0, c2: 1, r2: 23, x1: holeToMmX(1), y1: holeToMmY(0), x2: holeToMmX(1), y2: holeToMmY(23) },
    { netName: 'GND', c1: 1, r1: 43, c2: 64, r2: 43, x1: holeToMmX(1), y1: holeToMmY(43), x2: holeToMmX(64), y2: holeToMmY(43) },
    { netName: 'GND', c1: 26, r1: 24, c2: 61, r2: 24, x1: holeToMmX(26), y1: holeToMmY(24), x2: holeToMmX(61), y2: holeToMmY(24) },
    { netName: 'GND', c1: 65, r1: 1, c2: 65, r2: 43, x1: holeToMmX(65), y1: holeToMmY(1), x2: holeToMmX(65), y2: holeToMmY(43) },
  ];

  // Grid occupancy for 2-layer Manhattan perfboard routing (layer 0 = top insulated jumpers, layer 1 = bottom solder tracks)
  const CELLS = PROTO_COLS * PROTO_ROWS;
  const padOwner = new Uint16Array(CELLS);
  const topOwner = new Uint16Array(CELLS);
  const botOwner = new Uint16Array(CELLS);
  const feedMask = new Uint8Array(CELLS);

  const gndNetId = nets.get('GND') ?? 1;
  const vccNetId = nets.get('VCC') ?? 2;

  for (const p of pads) {
    const idx = p.row * PROTO_COLS + p.col;
    padOwner[idx] = p.netId || 0xffff;
  }

  // Reserve bottom bus rail cells so signal solder tracks don't short into the +5V / GND rails
  for (const rail of busRails) {
    const rNetId = rail.netName === 'VCC' ? vccNetId : gndNetId;
    const minC = Math.min(rail.c1, rail.c2);
    const maxC = Math.max(rail.c1, rail.c2);
    const minR = Math.min(rail.r1, rail.r2);
    const maxR = Math.max(rail.r1, rail.r2);
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        botOwner[r * PROTO_COLS + c] = rNetId;
      }
    }
  }

  const netPadsMap = new Map<number, { name: string; pads: ProtoPad[] }>();
  for (const p of pads) {
    if (p.netId === 0) continue;
    let entry = netPadsMap.get(p.netId);
    if (!entry) {
      entry = { name: p.net, pads: [] };
      netPadsMap.set(p.netId, entry);
    }
    entry.pads.push(p);
  }

  const segments: ProtoWireSegment[] = [];
  const feedthroughs: ProtoFeedthrough[] = [];
  const wires: ProtoWireEntry[] = [];
  let wireSeq = 1;
  let totalConnections = 0;
  let routedConnections = 0;

  const gScore = new Float32Array(CELLS * 2);
  const cameFrom = new Int32Array(CELLS * 2);
  const visited = new Uint32Array(CELLS * 2);
  let searchStamp = 1;

  // Sort signal nets first (shortest local interconnects first, then buses, then VCC & GND to rails)
  const sortedNets = Array.from(netPadsMap.entries())
    .map(([netId, data]) => {
      let minC = Infinity, maxC = -Infinity, minR = Infinity, maxR = -Infinity;
      for (const p of data.pads) {
        if (p.col < minC) minC = p.col;
        if (p.col > maxC) maxC = p.col;
        if (p.row < minR) minR = p.row;
        if (p.row > maxR) maxR = p.row;
      }
      const span = (maxC - minC) + (maxR - minR);
      const isRail = data.name === 'VCC' || data.name === 'GND';
      return { netId, name: data.name, pads: data.pads, priority: isRail ? 50000 + data.pads.length : span + data.pads.length * 4 };
    })
    .sort((a, b) => a.priority - b.priority);

  const commitPath = (
    pathNodes: number[],
    netId: number,
    netName: string,
    wireId: string,
    fromPad: ProtoPad,
    toRefPin: string,
    toCol: number,
    toRow: number,
    treeCells: Set<number>
  ) => {
    const style = classifyNetStyle(netName);
    let hasTop = false;
    let hasBot = false;
    let totalSteps = 0;

    let segStartC = 0;
    let segStartR = 0;
    let segLayer = 1;
    let prevC = 0;
    let prevR = 0;
    let dirC = 0;
    let dirR = 0;

    const flushSeg = () => {
      if (segStartC === prevC && segStartR === prevR) return;
      const layer: 'top' | 'bottom' = segLayer === 0 ? 'top' : 'bottom';
      if (layer === 'top') hasTop = true;
      else hasBot = true;
      totalSteps += Math.abs(prevC - segStartC) + Math.abs(prevR - segStartR);
      segments.push({
        c1: segStartC,
        r1: segStartR,
        c2: prevC,
        r2: prevR,
        x1: holeToMmX(segStartC),
        y1: holeToMmY(segStartR),
        x2: holeToMmX(prevC),
        y2: holeToMmY(prevR),
        layer,
        netName,
        netId,
        wireId,
        color: style.color,
        stage: style.stage,
      });
    };

    for (let i = 0; i < pathNodes.length; i++) {
      const node = pathNodes[i];
      const layer = node >= CELLS ? 1 : 0;
      const idx = layer === 1 ? node - CELLS : node;
      const c = idx % PROTO_COLS;
      const r = (idx - c) / PROTO_COLS;

      treeCells.add(node);
      if (layer === 0) topOwner[idx] = netId;
      else botOwner[idx] = netId;

      if (i === 0) {
        segStartC = c;
        segStartR = r;
        segLayer = layer;
        prevC = c;
        prevR = r;
        dirC = 0;
        dirR = 0;
      } else if (layer !== segLayer) {
        flushSeg();
        if (padOwner[idx] !== netId && feedMask[idx] === 0) {
          feedMask[idx] = 1;
          topOwner[idx] = netId;
          botOwner[idx] = netId;
          feedthroughs.push({
            col: c,
            row: r,
            x: holeToMmX(c),
            y: holeToMmY(r),
            netName,
            netId,
            wireId,
          });
        }
        segStartC = c;
        segStartR = r;
        segLayer = layer;
        prevC = c;
        prevR = r;
        dirC = 0;
        dirR = 0;
      } else {
        const ndc = c - prevC;
        const ndr = r - prevR;
        if (dirC === 0 && dirR === 0) {
          dirC = ndc;
          dirR = ndr;
          prevC = c;
          prevR = r;
        } else if (ndc === dirC && ndr === dirR) {
          prevC = c;
          prevR = r;
        } else {
          flushSeg();
          segStartC = prevC;
          segStartR = prevR;
          dirC = ndc;
          dirR = ndr;
          prevC = c;
          prevR = r;
        }
      }
    }
    flushSeg();

    const layerSummary: ProtoWireEntry['layerSummary'] =
      hasTop && hasBot ? 'Dual-Side' : hasTop ? 'Top Jumper' : 'Bottom Solder';

    wires.push({
      id: wireId,
      netName,
      stage: style.stage,
      color: style.color,
      colorNameEn: style.colorNameEn,
      colorNameAr: style.colorNameAr,
      fromRefPin: `${fromPad.ref}:${fromPad.pin}`,
      toRefPin,
      fromCoord: formatHoleCoord(fromPad.col, fromPad.row),
      toCoord: formatHoleCoord(toCol, toRow),
      fromCol: fromPad.col,
      fromRow: fromPad.row,
      toCol,
      toRow,
      layerSummary,
      lengthMm: Math.round(totalSteps * PROTO_PITCH_MM * 10) / 10,
    });
  };

  const routeAStar = (
    startCol: number,
    startRow: number,
    goalSet: Set<number>,
    targetC: number,
    targetR: number,
    netId: number,
    allowSoftCrossing: boolean
  ): number[] | null => {
    searchStamp++;
    const stamp = searchStamp;
    const heap = new ProtoMinHeap();

    const sIdx = startRow * PROTO_COLS + startCol;
    // Prefer starting on bottom solder side (layer 1), also allow top insulated jumper (layer 0)
    const startNodes = [CELLS + sIdx, sIdx];
    for (const sn of startNodes) {
      visited[sn] = stamp;
      gScore[sn] = sn >= CELLS ? 0 : 0.4;
      cameFrom[sn] = -1;
      const h = Math.abs(startCol - targetC) + Math.abs(startRow - targetR);
      heap.push(gScore[sn] + h * 1.15, sn);
    }

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    let iterations = 0;
    const maxIter = allowSoftCrossing ? 14000 : 12000;

    while (heap.length > 0 && iterations++ < maxIter) {
      const cur = heap.pop();
      if (goalSet.has(cur)) {
        const path: number[] = [];
        let n = cur;
        while (n !== -1) {
          path.push(n);
          n = cameFrom[n];
        }
        path.reverse();
        return path;
      }

      const layer = cur >= CELLS ? 1 : 0;
      const idx = layer === 1 ? cur - CELLS : cur;
      const c = idx % PROTO_COLS;
      const r = (idx - c) / PROTO_COLS;
      const curG = gScore[cur];

      // Determine previous direction for mild bend penalty (clean L/U perfboard runs)
      let prevDc = 0;
      let prevDr = 0;
      const prevNode = cameFrom[cur];
      if (prevNode !== -1) {
        const pIdx = prevNode >= CELLS ? prevNode - CELLS : prevNode;
        prevDc = c - (pIdx % PROTO_COLS);
        prevDr = r - Math.floor(pIdx / PROTO_COLS);
      }

      for (let d = 0; d < 4; d++) {
        const nc = c + dirs[d][0];
        const nr = r + dirs[d][1];
        if (nc < 0 || nc >= PROTO_COLS || nr < 0 || nr >= PROTO_ROWS) continue;
        const nIdx = nr * PROTO_COLS + nc;
        const nextNode = layer === 1 ? CELLS + nIdx : nIdx;

        // Check pad collision (never pass a wire through another net's soldered hole!)
        const pOwn = padOwner[nIdx];
        if (pOwn !== 0 && pOwn !== netId && !goalSet.has(nextNode)) {
          if (!allowSoftCrossing || layer === 1) continue;
        }

        // Check same-layer wire collision
        const lOwn = layer === 1 ? botOwner[nIdx] : topOwner[nIdx];
        let crossPenalty = 0;
        if (lOwn !== 0 && lOwn !== netId && !goalSet.has(nextNode)) {
          if (!allowSoftCrossing) continue;
          // Top insulated jumpers can bridge over another insulated jumper cleanly in real perfboard builds!
          if (layer === 0) crossPenalty = 9;
          else continue;
        }

        const isBend = (prevDc !== 0 || prevDr !== 0) && (dirs[d][0] !== prevDc || dirs[d][1] !== prevDr);
        // Prefer bottom solder tracks for horizontal/short runs, top insulated jumpers for vertical/crossings
        const dirBias = layer === 1 ? (dirs[d][0] !== 0 ? 1.0 : 1.12) : (dirs[d][1] !== 0 ? 1.05 : 1.18);
        const stepCost = dirBias + (isBend ? 0.85 : 0) + crossPenalty;
        const ng = curG + stepCost;

        if (visited[nextNode] !== stamp || ng < gScore[nextNode]) {
          visited[nextNode] = stamp;
          gScore[nextNode] = ng;
          cameFrom[nextNode] = cur;
          const h = Math.abs(nc - targetC) + Math.abs(nr - targetR);
          heap.push(ng + h * 1.15, nextNode);
        }
      }

      // Layer switch through an empty plated perfboard hole (feedthrough jumper)
      const otherLayer = layer === 1 ? 0 : 1;
      const otherNode = otherLayer === 1 ? CELLS + idx : idx;
      const canSwitch =
        (padOwner[idx] === 0 || padOwner[idx] === netId) &&
        (otherLayer === 1 ? botOwner[idx] === 0 || botOwner[idx] === netId : topOwner[idx] === 0 || topOwner[idx] === netId);

      if (canSwitch) {
        const viaCost = padOwner[idx] === netId ? 0.5 : 4.2;
        const ng = curG + viaCost;
        if (visited[otherNode] !== stamp || ng < gScore[otherNode]) {
          visited[otherNode] = stamp;
          gScore[otherNode] = ng;
          cameFrom[otherNode] = cur;
          const h = Math.abs(c - targetC) + Math.abs(r - targetR);
          heap.push(ng + h * 1.15, otherNode);
        }
      }
    }

    return null;
  };

  for (const net of sortedNets) {
    if (net.name === 'VCC' || net.name === 'GND') {
      // Connect every VCC/GND pad cleanly to the dedicated perfboard bus rails!
      const railCells = new Set<number>();
      const railPoints: Array<[number, number]> = [];
      for (const rail of busRails) {
        if (rail.netName !== net.name) continue;
        const minC = Math.min(rail.c1, rail.c2);
        const maxC = Math.max(rail.c1, rail.c2);
        const minR = Math.min(rail.r1, rail.r2);
        const maxR = Math.max(rail.r1, rail.r2);
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const idx = r * PROTO_COLS + c;
            railCells.add(CELLS + idx);
            railPoints.push([c, r]);
          }
        }
      }

      for (const pad of net.pads) {
        totalConnections++;
        // Find closest rail hole as heuristic target
        let bestC = railPoints[0][0];
        let bestR = railPoints[0][1];
        let bestD = Infinity;
        for (const [rc, rr] of railPoints) {
          const d = Math.abs(pad.col - rc) + Math.abs(pad.row - rr);
          if (d < bestD) {
            bestD = d;
            bestC = rc;
            bestR = rr;
          }
        }

        const wireId = `W${String(wireSeq++).padStart(3, '0')}`;
        const path =
          routeAStar(pad.col, pad.row, railCells, bestC, bestR, net.netId, false) ??
          routeAStar(pad.col, pad.row, railCells, bestC, bestR, net.netId, true);

        if (path && path.length >= 1) {
          routedConnections++;
          const lastNode = path[path.length - 1];
          const lastIdx = lastNode >= CELLS ? lastNode - CELLS : lastNode;
          const lc = lastIdx % PROTO_COLS;
          const lr = (lastIdx - lc) / PROTO_COLS;
          commitPath(path, net.netId, net.name, wireId, pad, `${net.name} Bus`, lc, lr, railCells);
        } else {
          // Fallback insulated top jumper directly to nearest rail point
          routedConnections++;
          const style = classifyNetStyle(net.name);
          segments.push({
            c1: pad.col,
            r1: pad.row,
            c2: bestC,
            r2: pad.row,
            x1: holeToMmX(pad.col),
            y1: holeToMmY(pad.row),
            x2: holeToMmX(bestC),
            y2: holeToMmY(pad.row),
            layer: 'top',
            netName: net.name,
            netId: net.netId,
            wireId,
            color: style.color,
            stage: style.stage,
          });
          segments.push({
            c1: bestC,
            r1: pad.row,
            c2: bestC,
            r2: bestR,
            x1: holeToMmX(bestC),
            y1: holeToMmY(pad.row),
            x2: holeToMmX(bestC),
            y2: holeToMmY(bestR),
            layer: 'top',
            netName: net.name,
            netId: net.netId,
            wireId,
            color: style.color,
            stage: style.stage,
          });
          wires.push({
            id: wireId,
            netName: net.name,
            stage: style.stage,
            color: style.color,
            colorNameEn: style.colorNameEn,
            colorNameAr: style.colorNameAr,
            fromRefPin: `${pad.ref}:${pad.pin}`,
            toRefPin: `${net.name} Bus`,
            fromCoord: formatHoleCoord(pad.col, pad.row),
            toCoord: formatHoleCoord(bestC, bestR),
            fromCol: pad.col,
            fromRow: pad.row,
            toCol: bestC,
            toRow: bestR,
            layerSummary: 'Top Jumper',
            lengthMm: Math.round((Math.abs(bestC - pad.col) + Math.abs(bestR - pad.row)) * PROTO_PITCH_MM * 10) / 10,
          });
        }
      }
      continue;
    }

    if (net.pads.length < 2) continue;

    // Minimum-spanning-tree point-to-point perfboard wiring for signal nets
    const connected: ProtoPad[] = [net.pads[0]];
    const remaining: ProtoPad[] = net.pads.slice(1);
    const treeCells = new Set<number>();
    const addPadToTree = (p: ProtoPad) => {
      const idx = p.row * PROTO_COLS + p.col;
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
          const d = Math.abs(remaining[i].col - cp.col) + Math.abs(remaining[i].row - cp.row);
          if (d < bestDist) {
            bestDist = d;
            bestIdx = i;
            nearestFrom = cp;
          }
        }
      }
      const nextPad = remaining.splice(bestIdx, 1)[0];
      totalConnections++;
      const wireId = `W${String(wireSeq++).padStart(3, '0')}`;

      const path =
        routeAStar(nextPad.col, nextPad.row, treeCells, nearestFrom.col, nearestFrom.row, net.netId, false) ??
        routeAStar(nextPad.col, nextPad.row, treeCells, nearestFrom.col, nearestFrom.row, net.netId, true);

      if (path && path.length >= 2) {
        routedConnections++;
        commitPath(
          path,
          net.netId,
          net.name,
          wireId,
          nextPad,
          `${nearestFrom.ref}:${nearestFrom.pin}`,
          nearestFrom.col,
          nearestFrom.row,
          treeCells
        );
      } else {
        // Direct insulated top-side flying jumper (classic perfboard technique for congested crossovers)
        routedConnections++;
        const style = classifyNetStyle(net.name);
        if (nextPad.col !== nearestFrom.col) {
          segments.push({
            c1: nextPad.col,
            r1: nextPad.row,
            c2: nearestFrom.col,
            r2: nextPad.row,
            x1: holeToMmX(nextPad.col),
            y1: holeToMmY(nextPad.row),
            x2: holeToMmX(nearestFrom.col),
            y2: holeToMmY(nextPad.row),
            layer: 'top',
            netName: net.name,
            netId: net.netId,
            wireId,
            color: style.color,
            stage: style.stage,
          });
        }
        if (nextPad.row !== nearestFrom.row) {
          segments.push({
            c1: nearestFrom.col,
            r1: nextPad.row,
            c2: nearestFrom.col,
            r2: nearestFrom.row,
            x1: holeToMmX(nearestFrom.col),
            y1: holeToMmY(nextPad.row),
            x2: holeToMmX(nearestFrom.col),
            y2: holeToMmY(nearestFrom.row),
            layer: 'top',
            netName: net.name,
            netId: net.netId,
            wireId,
            color: style.color,
            stage: style.stage,
          });
        }
        wires.push({
          id: wireId,
          netName: net.name,
          stage: style.stage,
          color: style.color,
          colorNameEn: style.colorNameEn,
          colorNameAr: style.colorNameAr,
          fromRefPin: `${nextPad.ref}:${nextPad.pin}`,
          toRefPin: `${nearestFrom.ref}:${nearestFrom.pin}`,
          fromCoord: formatHoleCoord(nextPad.col, nextPad.row),
          toCoord: formatHoleCoord(nearestFrom.col, nearestFrom.row),
          fromCol: nextPad.col,
          fromRow: nextPad.row,
          toCol: nearestFrom.col,
          toRow: nearestFrom.row,
          layerSummary: 'Top Jumper',
          lengthMm:
            Math.round((Math.abs(nearestFrom.col - nextPad.col) + Math.abs(nearestFrom.row - nextPad.row)) * PROTO_PITCH_MM * 10) /
            10,
        });
      }

      connected.push(nextPad);
      addPadToTree(nextPad);
    }
  }

  let topSegments = 0;
  let bottomSegments = 0;
  for (const seg of segments) {
    if (seg.layer === 'top') topSegments++;
    else bottomSegments++;
  }

  cachedProtoLayout = {
    components,
    pads,
    segments,
    feedthroughs,
    wires,
    busRails,
    stats: {
      totalComponents: components.length,
      totalHoles: PROTO_COLS * PROTO_ROWS,
      usedHoles: usedHoleSet.size,
      totalWires: wires.length,
      topSegments,
      bottomSegments,
      feedthroughCount: feedthroughs.length,
      routedConnections,
      totalConnections,
    },
  };

  return cachedProtoLayout;
}

/** Generate a printable workbench CSV soldering list with exact (Col, Row) perfboard hole coordinates */
export function generateProtoWiringCsv(layout: ProtoBoardLayout): string {
  const header = [
    'Wire_ID',
    'Stage',
    'Net_Name',
    'From_Pin',
    'From_Hole',
    'To_Pin',
    'To_Hole',
    'Wire_Color',
    'Routing_Side',
    'Est_Length_mm',
  ].join(',');

  const rows = layout.wires.map((w) =>
    [
      w.id,
      w.stage,
      `"${w.netName}"`,
      w.fromRefPin,
      w.fromCoord,
      `"${w.toRefPin}"`,
      w.toCoord,
      `"${w.colorNameEn}"`,
      `"${w.layerSummary}"`,
      w.lengthMm.toFixed(1),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}
