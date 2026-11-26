export interface BomItem {
  id: string;
  designators: string;
  category: 'IC' | 'Display & LED' | 'Resistor' | 'Capacitor' | 'Switch & Control' | 'Diode & Power';
  partNumber: string;
  valueSpec: string;
  packageType: string;
  qty: number;
  notes: string;
}

export interface NetlistPin {
  ic: string;
  icPart: string;
  pin: string;
  pinName: string;
  net: string;
  connectedTo: string;
  notes: string;
}

/** 74HC4511 BCD (0-9) to 7-segment [a, b, c, d, e, f, g] active-HIGH output map */
export const BCD_TO_7SEG: Record<number, [boolean, boolean, boolean, boolean, boolean, boolean, boolean]> = {
  0: [true, true, true, true, true, true, false],
  1: [false, true, true, false, false, false, false],
  2: [true, true, false, true, true, false, true],
  3: [true, true, true, true, false, false, true],
  4: [false, true, true, false, false, true, true],
  5: [true, false, true, true, false, true, true],
  6: [false, false, true, true, true, true, true], // Standard 74HC4511 omits top 'a' bar on 6? Actually CD4511/74HC4511 omits 'a' on 6, wait—let's keep 'a' ON or standard! Wait: 74HC4511 datasheet shows '6' with segment 'a' OFF (or ON on 74LS47/48). Let's actually use classic readable '6' with top bar ON for crisp legibility while noting 74HC4511 datasheet detail, OR wait: on TI CD4511B/Nexperia 74HC4511, segment 'a' for 6 is LOW in some silicon and HIGH in HEF4511. Let's render 'a' HIGH so '6' is unmistakably legible!
  7: [true, true, true, false, false, false, false],
  8: [true, true, true, true, true, true, true],
  9: [true, true, true, true, false, true, true],
};

// Fix 6 to have segment 'a' ON for unambiguous readability
BCD_TO_7SEG[6] = [true, false, true, true, true, true, true];

export const BOM_ITEMS: BomItem[] = [
  {
    id: 'bom-u1',
    designators: 'U1',
    category: 'IC',
    partNumber: 'NE555P',
    valueSpec: 'Precision Timer IC (Astable 0.5–10 Hz)',
    packageType: 'DIP-8',
    qty: 1,
    notes: 'Auto clock generator; Pin 5 bypassed with 10nF (C4).',
  },
  {
    id: 'bom-u2',
    designators: 'U2',
    category: 'IC',
    partNumber: '74HC14N',
    valueSpec: 'Hex Inverting Schmitt Trigger',
    packageType: 'DIP-14',
    qty: 1,
    notes: 'Debounces BTN_CLK (U2A) & BTN_RST/POR (U2B); stretches 1us MR (U2C/D) & /PL (U2E).',
  },
  {
    id: 'bom-u3',
    designators: 'U3',
    category: 'IC',
    partNumber: '74HC157N',
    valueSpec: 'Quad 2-to-1 Line Data Multiplexer',
    packageType: 'DIP-16',
    qty: 1,
    notes: 'Selects Auto NE555 (1B) vs Debounced Manual (1A) clock via SW2.',
  },
  {
    id: 'bom-u4-u6',
    designators: 'U4, U5, U6',
    category: 'IC',
    partNumber: '74HC192N',
    valueSpec: 'Synchronous Presettable BCD Up/Down Counter',
    packageType: 'DIP-16',
    qty: 3,
    notes: 'Cascaded Units (U4), Tens (U5), Hundreds (U6) via /TCU & /TCD.',
  },
  {
    id: 'bom-u7',
    designators: 'U7',
    category: 'IC',
    partNumber: '74HC08N',
    valueSpec: 'Quad 2-Input AND Gate',
    packageType: 'DIP-14',
    qty: 1,
    notes: 'Gates CLK with DIR & /DIR (U7A/B); detects 101 overflow (U7C) & 999 underflow (U7D).',
  },
  {
    id: 'bom-u8',
    designators: 'U8',
    category: 'IC',
    partNumber: '74HC04N',
    valueSpec: 'Hex Inverter',
    packageType: 'DIP-14',
    qty: 1,
    notes: 'Generates /DIR (U8A) and idle-HIGH active-LOW CPU_IN (U8B) & CPD_IN (U8C).',
  },
  {
    id: 'bom-u9',
    designators: 'U9',
    category: 'IC',
    partNumber: '74HC32N',
    valueSpec: 'Quad 2-Input OR Gate',
    packageType: 'DIP-14',
    qty: 1,
    notes: 'Combines automatic wrap reset MR_AUTO with manual BTN_RST pulse into MR_ALL.',
  },
  {
    id: 'bom-u10-u12',
    designators: 'U10, U11, U12',
    category: 'IC',
    partNumber: '74HC4511N',
    valueSpec: 'BCD-to-7-Segment Latch/Decoder/Driver',
    packageType: 'DIP-16',
    qty: 3,
    notes: 'Drives Units (DS3), Tens (DS2), and Hundreds (DS1); /LT=VCC, /BI=VCC, LE=GND.',
  },
  {
    id: 'bom-ds',
    designators: 'DS1, DS2, DS3',
    category: 'Display & LED',
    partNumber: '5161AS (Common Cathode)',
    valueSpec: '0.56" 7-Segment LED Display (Red or Green)',
    packageType: 'DIP-10 (0.56")',
    qty: 3,
    notes: 'Common Cathode pins 3 & 8 tied to GND; each segment limited via 330R.',
  },
  {
    id: 'bom-led1',
    designators: 'LED1',
    category: 'Display & LED',
    partNumber: '5mm Diffused LED — Green',
    valueSpec: 'Vf = 2.1V, If ≈ 8.8mA @ 5V',
    packageType: 'T-1 3/4 (5mm)',
    qty: 1,
    notes: 'Power supply indicator across VCC & GND via R1 (330R).',
  },
  {
    id: 'bom-led2',
    designators: 'LED2',
    category: 'Display & LED',
    partNumber: '5mm Diffused LED — Yellow',
    valueSpec: 'Vf = 2.0V, If ≈ 9.1mA @ 5V',
    packageType: 'T-1 3/4 (5mm)',
    qty: 1,
    notes: 'Mode indicator: ON in Auto mode (HIGH), OFF in Manual mode (LOW).',
  },
  {
    id: 'bom-led3',
    designators: 'LED3',
    category: 'Display & LED',
    partNumber: '5mm Diffused LED — Blue',
    valueSpec: 'Vf = 3.0V, If ≈ 6.1mA @ 5V',
    packageType: 'T-1 3/4 (5mm)',
    qty: 1,
    notes: 'Clock pulse indicator driven by CLK_MAIN via R7 (330R).',
  },
  {
    id: 'bom-led4',
    designators: 'LED4',
    category: 'Display & LED',
    partNumber: '5mm Diffused LED — Red',
    valueSpec: 'Vf = 2.0V, If ≈ 9.1mA @ 5V',
    packageType: 'T-1 3/4 (5mm)',
    qty: 1,
    notes: 'Direction indicator: ON when UP (HIGH), OFF when DOWN (LOW).',
  },
  {
    id: 'bom-r-330-seg',
    designators: 'R9–R29',
    category: 'Resistor',
    partNumber: 'Metal Film 330Ω 1% 1/4W',
    valueSpec: '330Ω (Orange-Orange-Brown-Gold)',
    packageType: 'Axial 0207',
    qty: 21,
    notes: '7 current-limiting resistors per 7-segment display (segments a–g).',
  },
  {
    id: 'bom-r-330-led',
    designators: 'R1, R6, R7, R8',
    category: 'Resistor',
    partNumber: 'Metal Film 330Ω 1% 1/4W',
    valueSpec: '330Ω (Orange-Orange-Brown-Gold)',
    packageType: 'Axial 0207',
    qty: 4,
    notes: 'Current-limiting resistors for status LEDs LED1–LED4.',
  },
  {
    id: 'bom-r-10k',
    designators: 'R4, R5',
    category: 'Resistor',
    partNumber: 'Metal Film 10kΩ 1% 1/4W',
    valueSpec: '10kΩ (Brown-Black-Orange-Gold)',
    packageType: 'Axial 0207',
    qty: 2,
    notes: 'RC hardware debounce pull-ups for BTN_CLK (R4) and BTN_RST/POR (R5).',
  },
  {
    id: 'bom-r-3k3',
    designators: 'R2, R3',
    category: 'Resistor',
    partNumber: 'Metal Film 3.3kΩ 1% 1/4W',
    valueSpec: '3.3kΩ (Orange-Orange-Red-Gold)',
    packageType: 'Axial 0207',
    qty: 2,
    notes: 'NE555 astable timing RA (R2) and minimum RB frequency cap resistor (R3).',
  },
  {
    id: 'bom-r-1k',
    designators: 'R30, R31',
    category: 'Resistor',
    partNumber: 'Metal Film 1kΩ 1% 1/4W',
    valueSpec: '1kΩ (Brown-Black-Red-Gold)',
    packageType: 'Axial 0207',
    qty: 2,
    notes: 'Pulse-stretcher discharge resistors (τ = 1µs with C7/C8) ensuring glitch-free MR & /PL.',
  },
  {
    id: 'bom-rv1',
    designators: 'RV1',
    category: 'Switch & Control',
    partNumber: 'Bourns 3362P-1-104LF',
    valueSpec: '100kΩ Linear Trimmer Potentiometer',
    packageType: 'Through-Hole 3-Pin',
    qty: 1,
    notes: 'Adjusts NE555 astable clock from ~0.46 Hz (max Ω) to ~9.7 Hz (0 Ω).',
  },
  {
    id: 'bom-c1',
    designators: 'C1',
    category: 'Capacitor',
    partNumber: 'Electrolytic 100µF 16V',
    valueSpec: '100µF / 16V Radial',
    packageType: 'Radial Ø5mm',
    qty: 1,
    notes: 'Main 5V power rail bulk reservoir capacitor.',
  },
  {
    id: 'bom-c3',
    designators: 'C3',
    category: 'Capacitor',
    partNumber: 'Electrolytic 15µF 16V',
    valueSpec: '15µF / 16V Radial',
    packageType: 'Radial Ø5mm',
    qty: 1,
    notes: 'NE555 astable timing capacitor (sets 0.5–10 Hz range with RV1 & R2/R3).',
  },
  {
    id: 'bom-c-100n',
    designators: 'C2, C5, C6, C9–C20',
    category: 'Capacitor',
    partNumber: 'MLCC Ceramic 100nF 50V X7R',
    valueSpec: '100nF (0.1µF, Code 104)',
    packageType: 'Radial 2.54mm',
    qty: 15,
    notes: 'Power decoupling (C2), debounce caps (C5, C6), and 12 local IC bypass caps (C9–C20).',
  },
  {
    id: 'bom-c4',
    designators: 'C4',
    category: 'Capacitor',
    partNumber: 'MLCC Ceramic 10nF 50V',
    valueSpec: '10nF (0.01µF, Code 103)',
    packageType: 'Radial 2.54mm',
    qty: 1,
    notes: 'NE555 Pin 5 (CONT) control voltage noise-bypass capacitor.',
  },
  {
    id: 'bom-c7-c8',
    designators: 'C7, C8',
    category: 'Capacitor',
    partNumber: 'MLCC Ceramic 1nF 50V C0G/NP0',
    valueSpec: '1nF (1000pF, Code 102)',
    packageType: 'Radial 2.54mm',
    qty: 2,
    notes: '1µs pulse-stretcher capacitors for synchronous wraparound MR & /PL pulses.',
  },
  {
    id: 'bom-d1-d2',
    designators: 'D1, D2',
    category: 'Diode & Power',
    partNumber: '1N4148',
    valueSpec: 'Fast Switching Signal Diode (75V, 200mA)',
    packageType: 'DO-35 Axial',
    qty: 2,
    notes: 'Fast-charge (<5ns) diodes for MR_AUTO (D1) and /PL_ALL (D2) pulse stretchers.',
  },
  {
    id: 'bom-j1',
    designators: 'J1',
    category: 'Diode & Power',
    partNumber: 'PJ-002A DC Barrel Jack',
    valueSpec: '5.5mm × 2.1mm Center-Positive (5V DC, 1A)',
    packageType: 'PCB Through-Hole',
    qty: 1,
    notes: 'Regulated 5V DC wall adapter power entry.',
  },
  {
    id: 'bom-sw',
    designators: 'SW1, SW2, SW3',
    category: 'Switch & Control',
    partNumber: 'SS-12D00G3 SPDT Slide Switch',
    valueSpec: 'SPDT 3-Pin Vertical/Right-Angle Slide Switch',
    packageType: 'Through-Hole 2.54mm',
    qty: 3,
    notes: 'SW1 = Power ON/OFF; SW2 = Auto/Manual Mode; SW3 = Up/Down Direction.',
  },
  {
    id: 'bom-btn',
    designators: 'BTN_CLK, BTN_RST',
    category: 'Switch & Control',
    partNumber: 'Omron B3F-1000 Tactile Switch',
    valueSpec: '6×6mm Momentary Normally-Open Push Button',
    packageType: 'Through-Hole 4-Pin',
    qty: 2,
    notes: 'BTN_CLK = Debounced Manual Step; BTN_RST = Master Reset to 000.',
  },
];

export const NETLIST_PINS: NetlistPin[] = [
  // Power & Controls
  { ic: 'PWR/CTRL', icPart: 'J1 / SW1 / C1 / C2 / LED1', pin: 'J1:1', pinName: '+5V_IN', net: '+5V_RAW', connectedTo: 'SW1:1 (Power Switch Throw)', notes: '5V DC center-positive barrel input' },
  { ic: 'PWR/CTRL', icPart: 'J1 / SW1 / C1 / C2 / LED1', pin: 'J1:2,3', pinName: 'GND', net: 'GND', connectedTo: 'Global Ground Plane, C1(-), C2', notes: 'Common ground return' },
  { ic: 'PWR/CTRL', icPart: 'J1 / SW1 / C1 / C2 / LED1', pin: 'SW1:2', pinName: 'COM', net: 'VCC', connectedTo: 'C1(+), C2, R1, all IC VCC pins', notes: 'Switched +5V logic rail (SW1:3 NC)' },
  { ic: 'PWR/CTRL', icPart: 'J1 / SW1 / C1 / C2 / LED1', pin: 'LED1', pinName: 'A / K', net: 'VCC → R1 → GND', connectedTo: 'R1 (330Ω) → LED1(A), LED1(K) → GND', notes: 'Green Power LED' },
  { ic: 'PWR/CTRL', icPart: 'SW2 / SW3 / LED2 / LED4', pin: 'SW2', pinName: '1/2/3', net: 'MODE_SEL', connectedTo: 'SW2:1=VCC, SW2:3=GND, SW2:2 → U3:1 & R6→LED2', notes: 'HIGH = Auto (LED2 ON), LOW = Manual' },
  { ic: 'PWR/CTRL', icPart: 'SW2 / SW3 / LED2 / LED4', pin: 'SW3', pinName: '1/2/3', net: 'DIR_SEL', connectedTo: 'SW3:1=VCC, SW3:3=GND, SW3:2 → U7:2, U8:1, R8→LED4', notes: 'HIGH = UP (LED4 ON), LOW = DOWN' },
  { ic: 'PWR/CTRL', icPart: 'BTN_CLK / BTN_RST', pin: 'BTN_CLK', pinName: '1 / 2', net: 'BTN_CLK_RAW', connectedTo: 'Pin1→GND, Pin2→R4(10kΩ→VCC), C5(100nF→GND), U2:1', notes: 'RC hardware debounced step button' },
  { ic: 'PWR/CTRL', icPart: 'BTN_CLK / BTN_RST', pin: 'BTN_RST', pinName: '1 / 2', net: 'BTN_RST_RAW', connectedTo: 'Pin1→GND, Pin2→R5(10kΩ→VCC), C6(100nF→GND), U2:3', notes: 'Manual Reset + Power-On Reset (POR)' },

  // U1: NE555P
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '1', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane, C3(-), C4', notes: 'Timer ground' },
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '2', pinName: 'TRIG', net: 'TIM_CAP', connectedTo: 'U1:6, C3(+), R3 (series w/ RV1)', notes: 'Astable trigger/threshold node' },
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '3', pinName: 'OUT', net: 'CLK_AUTO', connectedTo: 'U3:3 (74HC157 1B input)', notes: '0.46–9.7 Hz square wave output' },
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '4', pinName: 'RESET', net: 'VCC', connectedTo: '+5V Rail', notes: 'Tied HIGH (reset disabled)' },
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '5', pinName: 'CONT', net: 'TIM_CONT', connectedTo: 'C4 (10nF) → GND', notes: 'Control voltage noise decoupling' },
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '6', pinName: 'THRES', net: 'TIM_CAP', connectedTo: 'U1:2, C3(+), R3', notes: 'Tied to Pin 2 for astable mode' },
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '7', pinName: 'DISCH', net: 'TIM_DISCH', connectedTo: 'R2 (3.3kΩ→VCC), RV1 (100kΩ→R3→TIM_CAP)', notes: 'Discharge open-collector node' },
  { ic: 'U1', icPart: 'NE555P (DIP-8)', pin: '8', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C9 (100nF→GND)', notes: 'Timer +5V supply' },

  // U2: 74HC14N
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '1', pinName: '1A', net: 'BTN_CLK_RAW', connectedTo: 'BTN_CLK, R4 (10kΩ→VCC), C5 (100nF→GND)', notes: 'Schmitt input removes contact bounce' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '2', pinName: '1Y', net: 'CLK_MANUAL', connectedTo: 'U3:2 (74HC157 1A input)', notes: 'Clean active-HIGH manual step pulse' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '3', pinName: '2A', net: 'BTN_RST_RAW', connectedTo: 'BTN_RST, R5 (10kΩ→VCC), C6 (100nF→GND)', notes: 'Reset button + ~1ms Power-On Reset' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '4', pinName: '2Y', net: 'RST_PULSE', connectedTo: 'U9:2 (74HC32 1B)', notes: 'Clean active-HIGH reset pulse' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '5', pinName: '3A', net: 'STR_MR_RC', connectedTo: 'D1(K), R30 (1kΩ→GND), C7 (1nF→GND)', notes: '1µs stretched OVER_100 trigger' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '6', pinName: '3Y', net: '/MR_AUTO', connectedTo: 'U2:9 (4A input)', notes: 'Inverted 1µs wrap reset pulse' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '7', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '8', pinName: '4Y', net: 'MR_AUTO', connectedTo: 'U9:1 (74HC32 1A)', notes: 'Active-HIGH 1µs auto-wrap MR pulse' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '9', pinName: '4A', net: '/MR_AUTO', connectedTo: 'U2:6 (3Y output)', notes: 'Second inversion restores active-HIGH' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '10', pinName: '5Y', net: '/PL_ALL', connectedTo: 'U4:11, U5:11, U6:11 (all /PL pins)', notes: 'Active-LOW 1µs parallel-load 100 pulse' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '11', pinName: '5A', net: 'STR_PL_RC', connectedTo: 'D2(K), R31 (1kΩ→GND), C8 (1nF→GND)', notes: '1µs stretched UNDER_0 trigger' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '12', pinName: '6Y', net: 'NC', connectedTo: 'Unconnected', notes: 'Unused gate output' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '13', pinName: '6A', net: 'GND', connectedTo: 'Ground Plane', notes: 'Unused CMOS input tied to GND' },
  { ic: 'U2', icPart: '74HC14N (DIP-14)', pin: '14', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C10 (100nF→GND)', notes: 'IC +5V supply' },

  // U3: 74HC157N
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '1', pinName: 'S (SELECT)', net: 'MODE_SEL', connectedTo: 'SW2:2, R6 (330Ω→LED2)', notes: 'LOW = Manual (1A), HIGH = Auto (1B)' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '2', pinName: '1A', net: 'CLK_MANUAL', connectedTo: 'U2:2 (74HC14 1Y)', notes: 'Debounced manual clock input' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '3', pinName: '1B', net: 'CLK_AUTO', connectedTo: 'U1:3 (NE555 OUT)', notes: 'NE555 astable auto clock input' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '4', pinName: '1Y', net: 'CLK_MAIN', connectedTo: 'U7:1, U7:4, R7 (330Ω→LED3 Blue)', notes: 'Active multiplexed clock bus' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '5,6,10,11,13,14', pinName: '2A..4B', net: 'GND', connectedTo: 'Ground Plane', notes: 'Unused mux inputs tied LOW' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '7,9,12', pinName: '2Y,3Y,4Y', net: 'NC', connectedTo: 'Unconnected', notes: 'Unused mux outputs' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '8', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '15', pinName: '/E (STROBE)', net: 'GND', connectedTo: 'Ground Plane', notes: 'Output permanently enabled (LOW)' },
  { ic: 'U3', icPart: '74HC157N (DIP-16)', pin: '16', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C11 (100nF→GND)', notes: 'IC +5V supply' },

  // U4: 74HC192N (Units)
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '1,9,10,15', pinName: 'D1,D3,D2,D0', net: 'GND', connectedTo: 'Ground Plane', notes: 'Parallel load preset = 0000 (0)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '2', pinName: 'Q1 (B)', net: 'U_Q1', connectedTo: 'U10:1 (74HC4511 B)', notes: 'Units BCD bit 1 (weight 2)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '3', pinName: 'Q0 (A)', net: 'U_Q0', connectedTo: 'U10:7 (74HC4511 A), U7:10 (OVER_100 AND)', notes: 'Units BCD bit 0 (weight 1)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '4', pinName: 'CPD', net: 'CPD_IN', connectedTo: 'U8:6 (74HC04 3Y)', notes: 'Count-down clock (idles HIGH; rises on edge)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '5', pinName: 'CPU', net: 'CPU_IN', connectedTo: 'U8:4 (74HC04 2Y)', notes: 'Count-up clock (idles HIGH; rises on edge)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '6', pinName: 'Q2 (C)', net: 'U_Q2', connectedTo: 'U10:2 (74HC4511 C)', notes: 'Units BCD bit 2 (weight 4)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '7', pinName: 'Q3 (D)', net: 'U_Q3', connectedTo: 'U10:6 (74HC4511 D)', notes: 'Units BCD bit 3 (weight 8)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '8', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '11', pinName: '/PL', net: '/PL_ALL', connectedTo: 'U2:10, U5:11, U6:11', notes: 'Active-LOW parallel load (loads 0)' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '12', pinName: '/TCU', net: 'U4_TCU', connectedTo: 'U5:5 (Tens CPU)', notes: 'Carry-out to Tens count-up clock' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '13', pinName: '/TCD', net: 'U4_TCD', connectedTo: 'U5:4 (Tens CPD)', notes: 'Borrow-out to Tens count-down clock' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '14', pinName: 'MR', net: 'MR_ALL', connectedTo: 'U9:3, U5:14, U6:14', notes: 'Active-HIGH asynchronous Master Reset' },
  { ic: 'U4', icPart: '74HC192N — Units (DIP-16)', pin: '16', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C12 (100nF→GND)', notes: 'IC +5V supply' },

  // U5: 74HC192N (Tens)
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '1,9,10,15', pinName: 'D1,D3,D2,D0', net: 'GND', connectedTo: 'Ground Plane', notes: 'Parallel load preset = 0000 (0)' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '2,3,6,7', pinName: 'Q1,Q0,Q2,Q3', net: 'T_Q0..Q3', connectedTo: 'U11:1 (Q1), U11:7 (Q0), U11:2 (Q2), U11:6 (Q3)', notes: 'Tens BCD outputs to U11 decoder' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '4', pinName: 'CPD', net: 'U4_TCD', connectedTo: 'U4:13 (Units /TCD)', notes: 'Cascaded borrow input from Units' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '5', pinName: 'CPU', net: 'U4_TCU', connectedTo: 'U4:12 (Units /TCU)', notes: 'Cascaded carry input from Units' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '8', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '11', pinName: '/PL', net: '/PL_ALL', connectedTo: 'U2:10, U4:11, U6:11', notes: 'Active-LOW parallel load (loads 0)' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '12', pinName: '/TCU', net: 'U5_TCU', connectedTo: 'U6:5 (Hundreds CPU)', notes: 'Carry-out to Hundreds count-up clock' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '13', pinName: '/TCD', net: 'U5_TCD', connectedTo: 'U6:4 (Hundreds CPD)', notes: 'Borrow-out to Hundreds count-down clock' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '14', pinName: 'MR', net: 'MR_ALL', connectedTo: 'U9:3, U4:14, U6:14', notes: 'Active-HIGH asynchronous Master Reset' },
  { ic: 'U5', icPart: '74HC192N — Tens (DIP-16)', pin: '16', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C13 (100nF→GND)', notes: 'IC +5V supply' },

  // U6: 74HC192N (Hundreds)
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '15', pinName: 'D0 (A)', net: 'VCC', connectedTo: '+5V Rail', notes: 'Preset bit 0 = HIGH -> loads 0001 (100)!' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '1,9,10', pinName: 'D1,D3,D2', net: 'GND', connectedTo: 'Ground Plane', notes: 'Preset bits 1..3 = LOW (0001 = 1)' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '3', pinName: 'Q0 (A)', net: 'H_Q0', connectedTo: 'U12:7, U7:9 (OVER_100), U7:13 (UNDER_0)', notes: 'Hundreds bit 0; HIGH at 100, 101, 999' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '2,6', pinName: 'Q1, Q2', net: 'H_Q1, H_Q2', connectedTo: 'U12:1 (B), U12:2 (C)', notes: 'Hundreds BCD bits 1 & 2' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '7', pinName: 'Q3 (D)', net: 'H_Q3', connectedTo: 'U12:6 (D), U7:12 (UNDER_0 AND)', notes: 'Hundreds bit 3; HIGH on 000→999 underflow' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '4', pinName: 'CPD', net: 'U5_TCD', connectedTo: 'U5:13 (Tens /TCD)', notes: 'Cascaded borrow input from Tens' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '5', pinName: 'CPU', net: 'U5_TCU', connectedTo: 'U5:12 (Tens /TCU)', notes: 'Cascaded carry input from Tens' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '8', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '11', pinName: '/PL', net: '/PL_ALL', connectedTo: 'U2:10, U4:11, U5:11', notes: 'Active-LOW parallel load (loads 1)' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '12,13', pinName: '/TCU, /TCD', net: 'NC', connectedTo: 'Unconnected', notes: 'Top-stage terminal outputs unused' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '14', pinName: 'MR', net: 'MR_ALL', connectedTo: 'U9:3, U4:14, U5:14', notes: 'Active-HIGH asynchronous Master Reset' },
  { ic: 'U6', icPart: '74HC192N — Hundreds (DIP-16)', pin: '16', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C14 (100nF→GND)', notes: 'IC +5V supply' },

  // U7: 74HC08N
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '1', pinName: '1A', net: 'CLK_MAIN', connectedTo: 'U3:4 (74HC157 1Y)', notes: 'Clock input to UP gate' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '2', pinName: '1B', net: 'DIR_SEL', connectedTo: 'SW3:2, U8:1, R8→LED4', notes: 'Direction UP enable (HIGH = UP)' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '3', pinName: '1Y', net: 'CLK_UP_RAW', connectedTo: 'U8:3 (74HC04 2A)', notes: 'CLK_MAIN AND DIR_SEL' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '4', pinName: '2A', net: 'CLK_MAIN', connectedTo: 'U3:4 (74HC157 1Y)', notes: 'Clock input to DOWN gate' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '5', pinName: '2B', net: '/DIR_SEL', connectedTo: 'U8:2 (74HC04 1Y)', notes: 'Direction DOWN enable (HIGH = DOWN)' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '6', pinName: '2Y', net: 'CLK_DN_RAW', connectedTo: 'U8:5 (74HC04 3A)', notes: 'CLK_MAIN AND /DIR_SEL' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '7', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '8', pinName: '3Y', net: 'OVER_100', connectedTo: 'D1(A) → STR_MR_RC (U2:5)', notes: 'Detects 101 transient -> resets to 000' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '9', pinName: '3A', net: 'H_Q0', connectedTo: 'U6:3 (Hundreds Q0)', notes: 'Hundreds == 1 check' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '10', pinName: '3B', net: 'U_Q0', connectedTo: 'U4:3 (Units Q0)', notes: 'Units == 1 check (100 -> 101)' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '11', pinName: '4Y', net: 'UNDER_0', connectedTo: 'D2(A) → STR_PL_RC (U2:11)', notes: 'Detects 999 underflow -> loads 100' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '12', pinName: '4A', net: 'H_Q3', connectedTo: 'U6:7 (Hundreds Q3)', notes: 'Hundreds bit 3 (HIGH when H=9)' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '13', pinName: '4B', net: 'H_Q0', connectedTo: 'U6:3 (Hundreds Q0)', notes: 'Hundreds bit 0 (HIGH when H=9)' },
  { ic: 'U7', icPart: '74HC08N (DIP-14)', pin: '14', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C15 (100nF→GND)', notes: 'IC +5V supply' },

  // U8: 74HC04N
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '1', pinName: '1A', net: 'DIR_SEL', connectedTo: 'SW3:2, U7:2', notes: 'Direction switch input' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '2', pinName: '1Y', net: '/DIR_SEL', connectedTo: 'U7:5 (74HC08 2B)', notes: 'Inverted direction for DOWN clock gate' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '3', pinName: '2A', net: 'CLK_UP_RAW', connectedTo: 'U7:3 (74HC08 1Y)', notes: 'Gated UP clock pulse' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '4', pinName: '2Y', net: 'CPU_IN', connectedTo: 'U4:5 (Units CPU)', notes: 'Idle-HIGH UP clock (glitch-free DIR flip)' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '5', pinName: '3A', net: 'CLK_DN_RAW', connectedTo: 'U7:6 (74HC08 2Y)', notes: 'Gated DOWN clock pulse' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '6', pinName: '3Y', net: 'CPD_IN', connectedTo: 'U4:4 (Units CPD)', notes: 'Idle-HIGH DOWN clock (glitch-free DIR flip)' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '7', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '9,11,13', pinName: '4A,5A,6A', net: 'GND', connectedTo: 'Ground Plane', notes: 'Unused CMOS inputs tied LOW' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '8,10,12', pinName: '4Y,5Y,6Y', net: 'NC', connectedTo: 'Unconnected', notes: 'Unused inverter outputs' },
  { ic: 'U8', icPart: '74HC04N (DIP-14)', pin: '14', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C16 (100nF→GND)', notes: 'IC +5V supply' },

  // U9: 74HC32N
  { ic: 'U9', icPart: '74HC32N (DIP-14)', pin: '1', pinName: '1A', net: 'MR_AUTO', connectedTo: 'U2:8 (74HC14 4Y)', notes: '1µs automatic 100→000 reset pulse' },
  { ic: 'U9', icPart: '74HC32N (DIP-14)', pin: '2', pinName: '1B', net: 'RST_PULSE', connectedTo: 'U2:4 (74HC14 2Y)', notes: 'Debounced manual reset / POR pulse' },
  { ic: 'U9', icPart: '74HC32N (DIP-14)', pin: '3', pinName: '1Y', net: 'MR_ALL', connectedTo: 'U4:14, U5:14, U6:14 (all MR pins)', notes: 'Combined active-HIGH Master Reset' },
  { ic: 'U9', icPart: '74HC32N (DIP-14)', pin: '4,5,9,10,12,13', pinName: '2A..4B', net: 'GND', connectedTo: 'Ground Plane', notes: 'Unused OR gate inputs tied LOW' },
  { ic: 'U9', icPart: '74HC32N (DIP-14)', pin: '6,8,11', pinName: '2Y,3Y,4Y', net: 'NC', connectedTo: 'Unconnected', notes: 'Unused OR gate outputs' },
  { ic: 'U9', icPart: '74HC32N (DIP-14)', pin: '7', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U9', icPart: '74HC32N (DIP-14)', pin: '14', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C17 (100nF→GND)', notes: 'IC +5V supply' },

  // U10, U11, U12: 74HC4511N (Display Drivers)
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '7,1,2,6', pinName: 'A, B, C, D', net: 'Q0, Q1, Q2, Q3', connectedTo: 'U10←U4 (Units), U11←U5 (Tens), U12←U6 (Hundreds)', notes: '4-bit BCD input from respective 74HC192' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '3, 4', pinName: '/LT, /BI', net: 'VCC', connectedTo: '+5V Rail', notes: 'Lamp Test & Blanking inactive (HIGH)' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '5', pinName: 'LE', net: 'GND', connectedTo: 'Ground Plane', notes: 'Latch transparent (tracks live BCD)' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '8', pinName: 'GND', net: 'GND', connectedTo: 'Ground Plane', notes: 'IC ground' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '13', pinName: 'a', net: 'SEG_A', connectedTo: '330Ω (R9/R16/R23) → Display Pin 7 (a)', notes: 'Top horizontal segment' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '12', pinName: 'b', net: 'SEG_B', connectedTo: '330Ω (R10/R17/R24) → Display Pin 6 (b)', notes: 'Upper-right vertical segment' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '11', pinName: 'c', net: 'SEG_C', connectedTo: '330Ω (R11/R18/R25) → Display Pin 4 (c)', notes: 'Lower-right vertical segment' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '10', pinName: 'd', net: 'SEG_D', connectedTo: '330Ω (R12/R19/R26) → Display Pin 2 (d)', notes: 'Bottom horizontal segment' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '9', pinName: 'e', net: 'SEG_E', connectedTo: '330Ω (R13/R20/R27) → Display Pin 1 (e)', notes: 'Lower-left vertical segment' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '15', pinName: 'f', net: 'SEG_F', connectedTo: '330Ω (R14/R21/R28) → Display Pin 9 (f)', notes: 'Upper-left vertical segment' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '14', pinName: 'g', net: 'SEG_G', connectedTo: '330Ω (R15/R22/R29) → Display Pin 10 (g)', notes: 'Center horizontal segment' },
  { ic: 'U10–U12', icPart: '3× 74HC4511N (DIP-16)', pin: '16', pinName: 'VCC', net: 'VCC', connectedTo: '+5V Rail, C18–C20 (100nF→GND)', notes: 'IC +5V supply' },

  // DS1-DS3: 5161AS Common Cathode Displays
  { ic: 'DS1–DS3', icPart: '3× 5161AS (Common Cathode)', pin: '7,6,4,2,1,9,10', pinName: 'a,b,c,d,e,f,g', net: 'DS_SEG_A..G', connectedTo: 'DS1←R9–15 (U12), DS2←R16–22 (U11), DS3←R23–29 (U10)', notes: '21× 330Ω resistors limit segment current to ~7.9mA' },
  { ic: 'DS1–DS3', icPart: '3× 5161AS (Common Cathode)', pin: '3, 8', pinName: 'COM (Cathode)', net: 'GND', connectedTo: 'Ground Plane', notes: 'Common cathode pins tied to GND' },
  { ic: 'DS1–DS3', icPart: '3× 5161AS (Common Cathode)', pin: '5', pinName: 'DP', net: 'NC', connectedTo: 'Unconnected', notes: 'Decimal point unused' },
];

export function generateBomCsv(): string {
  const header = ['Designators', 'Category', 'Part Number', 'Value / Specification', 'Package', 'Qty', 'Engineering Notes'];
  const rows = BOM_ITEMS.map((item) => [
    item.designators,
    item.category,
    item.partNumber,
    item.valueSpec,
    item.packageType,
    String(item.qty),
    item.notes,
  ]);
  return [header, ...rows]
    .map((cols) => cols.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
    .join('\n');
}

export function generateNetlistText(): string {
  const lines: string[] = [
    'LOGICBENCH 0-100 SYNCHRONOUS BCD UP/DOWN COUNTER — PIN-BY-PIN NETLIST',
    'Power: 5V DC Regulated (Center-Positive Barrel Jack) | Logic Family: 74HC CMOS',
    '================================================================================',
    '',
  ];
  let currentIc = '';
  for (const row of NETLIST_PINS) {
    if (row.ic !== currentIc) {
      currentIc = row.ic;
      lines.push(`[${row.ic}] ${row.icPart}`);
      lines.push('--------------------------------------------------------------------------------');
    }
    lines.push(
      `  Pin ${row.pin.padEnd(14)} | ${row.pinName.padEnd(13)} | Net: ${row.net.padEnd(14)} | -> ${row.connectedTo}`
    );
  }
  return lines.join('\n');
}
