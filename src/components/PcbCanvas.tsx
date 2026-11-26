import React, { useState } from 'react';
import { CircuitState, DerivedSignals, SignalState } from '../engine/circuitEngine';

export interface ProbeInfo {
  net: string;
  signal: SignalState;
  detail: string;
}

interface PcbCanvasProps {
  state: CircuitState;
  signals: DerivedSignals;
  showTraces: boolean;
  onTogglePower: () => void;
  onToggleMode: () => void;
  onToggleDir: () => void;
  onManualStepPress: () => void;
  onManualStepRelease: () => void;
  onResetPress: () => void;
  onResetRelease: () => void;
  onChangeFreq: (hz: number) => void;
}

interface TraceDef {
  id: string;
  d: string;
  signal: SignalState;
  net: string;
  detail: string;
  width?: number;
}

function getTraceStroke(signal: SignalState, showTraces: boolean): string {
  if (!showTraces) {
    // Realistic matte copper-under-soldermask / ENIG trace tone
    return '#1E6B45';
  }
  switch (signal) {
    case 'HIGH':
      return '#EF4444'; // 5V HIGH = Red
    case 'LOW':
      return '#3B82F6'; // 0V LOW = Blue
    case 'CLK':
      return '#FACC15'; // Clock = Pulsing Yellow
    case 'OFF':
    default:
      return '#334155'; // Unpowered
  }
}

/** Realistic top-down DIP IC package (horizontal orientation, pin 1 bottom-left) */
const DipIc: React.FC<{
  x: number;
  y: number;
  pins: 8 | 14 | 16;
  designator: string;
  partNumber: string;
  subtitle?: string;
  powered: boolean;
  onHover: (info: ProbeInfo | null) => void;
  probeDetail: string;
}> = ({ x, y, pins, designator, partNumber, subtitle, powered, onHover, probeDetail }) => {
  const perSide = pins / 2;
  const pitch = 15;
  const bodyW = perSide * pitch + 14;
  const bodyH = 44;

  const pinIndices = Array.from({ length: perSide }, (_, i) => i);

  return (
    <g
      transform={`translate(${x}, ${y})`}
      className="cursor-crosshair"
      onMouseEnter={() =>
        onHover({
          net: `${designator} (${partNumber})`,
          signal: powered ? 'HIGH' : 'OFF',
          detail: probeDetail,
        })
      }
      onMouseLeave={() => onHover(null)}
    >
      {/* Silkscreen courtyard */}
      <rect
        x={-4}
        y={-12}
        width={bodyW + 8}
        height={bodyH + 24}
        rx={2}
        fill="none"
        stroke="rgba(241,245,249,0.22)"
        strokeWidth={0.8}
        strokeDasharray="3 2"
      />
      {/* Top & bottom gold pads + tinned IC legs */}
      {pinIndices.map((idx) => {
        const px = 14 + idx * pitch;
        return (
          <g key={idx}>
            {/* Top pin pad (pins N down to N/2+1) */}
            <circle cx={px} cy={-6} r={4.2} fill="#C9A227" stroke="#8C6D14" strokeWidth={0.8} />
            <rect x={px - 2.3} y={-8} width={4.6} height={8} rx={1} fill="#CBD5E1" />
            {/* Bottom pin pad (pins 1 to N/2) */}
            <circle cx={px} cy={bodyH + 6} r={4.2} fill="#C9A227" stroke="#8C6D14" strokeWidth={0.8} />
            <rect x={px - 2.3} y={bodyH} width={4.6} height={8} rx={1} fill="#CBD5E1" />
          </g>
        );
      })}
      {/* IC epoxy package shadow */}
      <rect x={2} y={2} width={bodyW} height={bodyH} rx={3} fill="rgba(0,0,0,0.45)" />
      {/* IC matte charcoal body */}
      <rect x={0} y={0} width={bodyW} height={bodyH} rx={3} fill="#181C22" stroke="#333B47" strokeWidth={1.1} />
      {/* Top chamfer highlight */}
      <line x1={3} y1={2} x2={bodyW - 3} y2={2} stroke="rgba(255,255,255,0.09)" strokeWidth={1} />
      {/* Pin-1 left semi-circle notch */}
      <path d={`M 0 ${bodyH / 2 - 6} A 6 6 0 0 1 0 ${bodyH / 2 + 6} Z`} fill="#0D1015" stroke="#333B47" strokeWidth={0.8} />
      {/* Pin-1 circular dimple */}
      <circle cx={11} cy={bodyH - 9} r={2.3} fill="#334155" />
      {/* Laser-etched part marking */}
      <text
        x={bodyW / 2 + 3}
        y={subtitle ? 19 : 25}
        textAnchor="middle"
        fill="#E2E8F0"
        fontSize={10.5}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={600}
      >
        {partNumber}
      </text>
      {subtitle && (
        <text
          x={bodyW / 2 + 3}
          y={33}
          textAnchor="middle"
          fill="#94A3B8"
          fontSize={8}
          fontFamily="IBM Plex Mono, monospace"
        >
          {subtitle}
        </text>
      )}
      {/* Silkscreen designator */}
      <text
        x={-2}
        y={-15}
        fill="#F8FAFC"
        fontSize={9.5}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={600}
      >
        {designator}
      </text>
    </g>
  );
};

/** Realistic axial 1/4W resistor with authentic color-code bands */
const AxialResistor: React.FC<{
  x: number;
  y: number;
  vertical?: boolean;
  label?: string;
  bands: [string, string, string, string];
  length?: number;
}> = ({ x, y, vertical = false, label, bands, length = 34 }) => {
  const bodyLen = 20;
  const startBody = (length - bodyLen) / 2;
  return (
    <g transform={`translate(${x}, ${y}) ${vertical ? 'rotate(90)' : ''}`}>
      {/* Gold pads */}
      <circle cx={0} cy={0} r={2.8} fill="#C9A227" />
      <circle cx={length} cy={0} r={2.8} fill="#C9A227" />
      {/* Tinned wire leads */}
      <line x1={0} y1={0} x2={length} y2={0} stroke="#CBD5E1" strokeWidth={1.6} />
      {/* Resistor body (1% metal film blue/tan) */}
      <rect
        x={startBody}
        y={-3.6}
        width={bodyLen}
        height={7.2}
        rx={2.5}
        fill="#C8A97E"
        stroke="#785E3B"
        strokeWidth={0.7}
      />
      {/* Color bands */}
      <rect x={startBody + 3} y={-3.5} width={2.2} height={7} fill={bands[0]} />
      <rect x={startBody + 7} y={-3.5} width={2.2} height={7} fill={bands[1]} />
      <rect x={startBody + 11} y={-3.5} width={2.2} height={7} fill={bands[2]} />
      <rect x={startBody + 15.5} y={-3.5} width={1.8} height={7} fill={bands[3]} />
      {label && !vertical && (
        <text
          x={length / 2}
          y={-6.5}
          textAnchor="middle"
          fill="#E2E8F0"
          fontSize={7.8}
          fontFamily="IBM Plex Mono, monospace"
        >
          {label}
        </text>
      )}
    </g>
  );
};

/** 7-Segment LED Module (5161AS Common Cathode) */
const SevenSegmentModule: React.FC<{
  x: number;
  y: number;
  designator: string;
  digitLabel: string;
  segments: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  powered: boolean;
  color: 'red' | 'green';
}> = ({ x, y, designator, digitLabel, segments, powered, color }) => {
  const [a, b, c, d, e, f, g] = segments;
  const onFill = color === 'red' ? '#FF2E2E' : '#22FF66';
  const glowFilter = color === 'red' ? 'url(#segGlowRed)' : 'url(#segGlowGreen)';
  const offFill = '#22272F';

  const segColor = (lit: boolean) => (powered && lit ? onFill : offFill);
  const segFilter = (lit: boolean) => (powered && lit ? glowFilter : undefined);

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Silkscreen label above */}
      <text
        x={0}
        y={-8}
        fill="#F8FAFC"
        fontSize={10}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={600}
      >
        {designator}
      </text>
      <text
        x={108}
        y={-8}
        textAnchor="end"
        fill="#94A3B8"
        fontSize={9}
        fontFamily="IBM Plex Mono, monospace"
      >
        {digitLabel}
      </text>
      {/* Module shadow */}
      <rect x={3} y={3} width={108} height={142} rx={5} fill="rgba(0,0,0,0.5)" />
      {/* Matte black housing */}
      <rect x={0} y={0} width={108} height={142} rx={5} fill="#14171D" stroke="#334155" strokeWidth={1.4} />
      {/* Inner recessed dark face */}
      <rect x={8} y={8} width={92} height={126} rx={3} fill="#090B0E" stroke="#1E293B" strokeWidth={1} />

      {/* Slanted 7-segment geometry (authentic 7-degree italic digit slant) */}
      <g transform="translate(18, 16) skewX(-5) translate(6, 0)">
        {/* a: top */}
        <polygon
          points="10,0 54,0 48,9 16,9"
          fill={segColor(a)}
          filter={segFilter(a)}
        />
        {/* b: upper right */}
        <polygon
          points="56,3 63,10 59,48 51,52 47,46 50,11"
          fill={segColor(b)}
          filter={segFilter(b)}
        />
        {/* c: lower right */}
        <polygon
          points="51,57 58,62 54,101 47,107 43,99 46,63"
          fill={segColor(c)}
          filter={segFilter(c)}
        />
        {/* d: bottom */}
        <polygon
          points="8,109 14,100 42,100 46,109"
          fill={segColor(d)}
          filter={segFilter(d)}
        />
        {/* e: lower left */}
        <polygon
          points="12,57 18,63 14,98 7,106 3,99 6,62"
          fill={segColor(e)}
          filter={segFilter(e)}
        />
        {/* f: upper left */}
        <polygon
          points="9,3 17,11 14,46 9,52 3,47 6,10"
          fill={segColor(f)}
          filter={segFilter(f)}
        />
        {/* g: center */}
        <polygon
          points="13,54 19,49 46,49 51,54 45,59 18,59"
          fill={segColor(g)}
          filter={segFilter(g)}
        />
        {/* Decimal point (unused, unlit) */}
        <circle cx={67} cy={104} r={4} fill={offFill} />
      </g>
    </g>
  );
};

/** Status LED (5mm diffused) with realistic dome & radial glow */
const StatusLed: React.FC<{
  x: number;
  y: number;
  designator: string;
  label: string;
  lit: boolean;
  color: 'green' | 'yellow' | 'blue' | 'red';
}> = ({ x, y, designator, label, lit, color }) => {
  const palette = {
    green: { on: '#22C55E', core: '#BBF7D0', off: '#143321', glow: 'rgba(34,197,94,0.65)' },
    yellow: { on: '#FACC15', core: '#FEF9C3', off: '#3A3210', glow: 'rgba(250,204,21,0.65)' },
    blue: { on: '#38BDF8', core: '#E0F2FE', off: '#112A3E', glow: 'rgba(56,189,248,0.75)' },
    red: { on: '#EF4444', core: '#FECACA', off: '#3B1517', glow: 'rgba(239,68,68,0.65)' },
  }[color];

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Outer glow halo when lit */}
      {lit && <circle cx={0} cy={0} r={20} fill={palette.glow} opacity={0.42} filter="url(#ledBlur)" />}
      {/* Silkscreen ring with cathode flat */}
      <circle cx={0} cy={0} r={11.5} fill="none" stroke="rgba(241,245,249,0.55)" strokeWidth={1} />
      {/* LED bezel */}
      <circle cx={0} cy={0} r={9.5} fill="#0F172A" stroke="#334155" strokeWidth={1} />
      {/* LED dome */}
      <circle cx={0} cy={0} r={7.8} fill={lit ? palette.on : palette.off} />
      {/* Specular highlight / hot center */}
      <circle cx={lit ? 0 : -2.2} cy={lit ? 0 : -2.2} r={lit ? 3.5 : 2} fill={lit ? palette.core : 'rgba(255,255,255,0.22)'} />
      {/* Silkscreen labels */}
      <text x={0} y={-15} textAnchor="middle" fill="#F8FAFC" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
        {designator}
      </text>
      <text x={0} y={22} textAnchor="middle" fill={lit ? '#F8FAFC' : '#94A3B8'} fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
        {label}
      </text>
    </g>
  );
};

/** Interactive SPDT Slide Switch directly clickable on the PCB */
const PcbSlideSwitch: React.FC<{
  x: number;
  y: number;
  designator: string;
  leftLabel: string;
  rightLabel: string;
  isRight: boolean;
  onClick: () => void;
}> = ({ x, y, designator, leftLabel, rightLabel, isRight, onClick }) => {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={onClick}
      className="cursor-pointer group"
      role="switch"
      aria-checked={isRight}
      aria-label={`${designator} ${isRight ? rightLabel : leftLabel}`}
    >
      {/* Silkscreen title */}
      <text x={28} y={-10} textAnchor="middle" fill="#F8FAFC" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
        {designator}
      </text>
      {/* Outer metal shroud */}
      <rect
        x={0}
        y={0}
        width={56}
        height={26}
        rx={3}
        fill="#272E3A"
        stroke="#94A3B8"
        strokeWidth={1.3}
      />
      {/* Recessed track */}
      <rect x={5} y={5} width={46} height={16} rx={2} fill="#0D1117" />
      {/* 3 solder pads below */}
      <circle cx={12} cy={31} r={3} fill="#C9A227" />
      <circle cx={28} cy={31} r={3} fill="#C9A227" />
      <circle cx={44} cy={31} r={3} fill="#C9A227" />
      {/* Sliding actuator nub */}
      <g
        style={{
          transform: `translateX(${isRight ? 24 : 0}px)`,
          transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <rect
          x={6}
          y={4}
          width={20}
          height={18}
          rx={2}
          fill={isRight ? '#F59E0B' : '#CBD5E1'}
          stroke="#0F172A"
          strokeWidth={1}
        />
        {/* Grip ridges */}
        <line x1={12} y1={7} x2={12} y2={19} stroke="rgba(15,23,42,0.45)" strokeWidth={1.2} />
        <line x1={16} y1={7} x2={16} y2={19} stroke="rgba(15,23,42,0.45)" strokeWidth={1.2} />
        <line x1={20} y1={7} x2={20} y2={19} stroke="rgba(15,23,42,0.45)" strokeWidth={1.2} />
      </g>
      {/* Position labels */}
      <text
        x={0}
        y={44}
        textAnchor="start"
        fill={!isRight ? '#F8FAFC' : '#94A3B8'}
        fontSize={8.5}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={!isRight ? 700 : 400}
      >
        {leftLabel}
      </text>
      <text
        x={56}
        y={44}
        textAnchor="end"
        fill={isRight ? '#FCD34D' : '#94A3B8'}
        fontSize={8.5}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={isRight ? 700 : 400}
      >
        {rightLabel}
      </text>
    </g>
  );
};

/** Interactive Tactile Push Button (6x6mm Omron style) */
const PcbPushButton: React.FC<{
  x: number;
  y: number;
  designator: string;
  label: string;
  capColor: string;
  pressed: boolean;
  onPress: () => void;
  onRelease: () => void;
}> = ({ x, y, designator, label, capColor, pressed, onPress, onRelease }) => {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      className="cursor-pointer select-none"
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      onPointerUp={onRelease}
      onPointerLeave={() => {
        if (pressed) onRelease();
      }}
      role="button"
      aria-label={`${designator} ${label}`}
    >
      <text x={20} y={-8} textAnchor="middle" fill="#F8FAFC" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
        {designator}
      </text>
      {/* 4 corner gold solder pads */}
      <circle cx={-3} cy={4} r={3.2} fill="#C9A227" />
      <circle cx={43} cy={4} r={3.2} fill="#C9A227" />
      <circle cx={-3} cy={36} r={3.2} fill="#C9A227" />
      <circle cx={43} cy={36} r={3.2} fill="#C9A227" />
      {/* Silver metal housing */}
      <rect x={0} y={0} width={40} height={40} rx={4} fill="#CBD5E1" stroke="#64748B" strokeWidth={1.3} />
      {/* 4 plastic corner rivets */}
      <circle cx={6} cy={6} r={2.4} fill="#1E293B" />
      <circle cx={34} cy={6} r={2.4} fill="#1E293B" />
      <circle cx={6} cy={34} r={2.4} fill="#1E293B" />
      <circle cx={34} cy={34} r={2.4} fill="#1E293B" />
      {/* Tactile plunger cap */}
      <circle
        cx={20}
        cy={20}
        r={pressed ? 11.2 : 12.6}
        fill={capColor}
        stroke="#0F172A"
        strokeWidth={1.4}
      />
      <circle cx={17} cy={17} r={3.5} fill="rgba(255,255,255,0.22)" />
      <text x={20} y={53} textAnchor="middle" fill="#E2E8F0" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
        {label}
      </text>
    </g>
  );
};

export const PcbCanvas: React.FC<PcbCanvasProps> = ({
  state,
  signals,
  showTraces,
  onTogglePower,
  onToggleMode,
  onToggleDir,
  onManualStepPress,
  onManualStepRelease,
  onResetPress,
  onResetRelease,
  onChangeFreq,
}) => {
  const [probe, setProbe] = useState<ProbeInfo | null>(null);

  // Potentiometer rotation angle (-135 deg at 0.5Hz to +135 deg at 10Hz)
  const potAngle = -135 + ((state.freqHz - 0.5) / 9.5) * 270;

  // Define realistic 45-degree mitered copper traces across all stages
  const traces: TraceDef[] = [
    // Main VCC +5V bus (thick power trace)
    {
      id: 'tr-vcc-main',
      d: 'M 74 102 L 114 102 M 170 102 L 238 102 L 260 124 L 260 250 L 1060 250 L 1060 540',
      signal: signals.vcc,
      net: 'VCC (+5V Rail)',
      detail: 'J1 → SW1 → C1/C2 → U1–U12 VCC pins & pull-ups',
      width: 3.4,
    },
    // Power LED trace
    {
      id: 'tr-pwr-led',
      d: 'M 196 110 L 196 176 L 208 176',
      signal: signals.vcc,
      net: 'VCC → R1 → LED1',
      detail: '330Ω current-limited 5V power indicator (Green)',
      width: 2.2,
    },
    // NE555 CLK_AUTO (U1:3 -> U3:3)
    {
      id: 'tr-clk-auto',
      d: 'M 134 346 L 134 366 L 348 366 L 364 350 L 364 346',
      signal: signals.clkAuto,
      net: 'CLK_AUTO (NE555 OUT)',
      detail: `U1:3 → U3:3 (74HC157 1B) · ${state.freqHz.toFixed(1)} Hz astable square wave`,
      width: 2.5,
    },
    // BTN_CLK -> R4/C5 -> U2:1
    {
      id: 'tr-btn-clk-raw',
      d: 'M 114 468 L 154 468 L 166 480 L 196 480',
      signal: state.powerOn ? (state.btnClkPressed ? 'LOW' : 'HIGH') : 'OFF',
      net: 'BTN_CLK_RAW',
      detail: 'BTN_CLK → R4 (10kΩ) + C5 (100nF) → U2:1 (74HC14 Schmitt debounce)',
      width: 2.2,
    },
    // U2:2 CLK_MANUAL -> U3:2
    {
      id: 'tr-clk-manual',
      d: 'M 212 422 L 212 384 L 336 384 L 350 370 L 350 346',
      signal: signals.clkManual,
      net: 'CLK_MANUAL',
      detail: 'U2:2 (74HC14 1Y) → U3:2 (74HC157 1A) · Debounced manual step pulse',
      width: 2.5,
    },
    // SW2 MODE_SEL -> U3:1 & LED2
    {
      id: 'tr-mode-sel',
      d: 'M 224 584 L 224 540 L 290 540 L 334 496 L 334 346 M 224 584 L 288 584',
      signal: signals.modeSel,
      net: 'MODE_SEL (SW2)',
      detail: 'SW2:2 → U3:1 (74HC157 S) & R6 → LED2 (Yellow Auto Mode)',
      width: 2.3,
    },
    // U3:4 CLK_MAIN -> LED3 & U7:1,4
    {
      id: 'tr-clk-main',
      d: 'M 380 346 L 380 374 L 418 374 L 418 338 M 380 374 L 380 510 L 408 538 L 748 538 L 748 548',
      signal: signals.clkMain,
      net: 'CLK_MAIN (Active Clock)',
      detail: 'U3:4 (74HC157 1Y) → R7/LED3 (Blue) & U7:1, U7:4 (74HC08)',
      width: 2.8,
    },
    // SW3 DIR_SEL -> LED4, U8:1, U7:2
    {
      id: 'tr-dir-sel',
      d: 'M 442 586 L 500 586 M 442 586 L 442 618 L 578 618 L 578 598 M 578 618 L 764 618 L 764 598',
      signal: signals.dirSel,
      net: 'DIR_SEL (SW3)',
      detail: 'SW3:2 → R8/LED4 (Red UP), U8:1 (74HC04), U7:2 (74HC08)',
      width: 2.3,
    },
    // U8:2 /DIR_SEL -> U7:5
    {
      id: 'tr-dir-inv',
      d: 'M 594 598 L 594 630 L 792 630 L 792 598',
      signal: signals.dirSelInv,
      net: '/DIR_SEL',
      detail: 'U8:2 (74HC04 1Y) → U7:5 (74HC08 2B DOWN enable)',
      width: 2.1,
    },
    // U8:4 CPU_IN & U8:6 CPD_IN -> U4:5 & U4:4 (Units 74HC192)
    {
      id: 'tr-cpu-in',
      d: 'M 624 542 L 624 494 L 938 494 L 938 456',
      signal: signals.cpuIn,
      net: 'CPU_IN (Count Up Clock)',
      detail: 'U8:4 (74HC04 2Y) → U4:5 (Units 74HC192 CPU, idle HIGH)',
      width: 2.5,
    },
    {
      id: 'tr-cpd-in',
      d: 'M 654 542 L 654 504 L 922 504 L 922 456',
      signal: signals.cpdIn,
      net: 'CPD_IN (Count Down Clock)',
      detail: 'U8:6 (74HC04 3Y) → U4:4 (Units 74HC192 CPD, idle HIGH)',
      width: 2.5,
    },
    // Ripple Carry / Borrow Cascade: U4 -> U5 -> U6
    {
      id: 'tr-u4-tcu',
      d: 'M 946 400 L 946 382 L 852 382 L 838 396 L 838 456 L 750 456',
      signal: signals.u4Tcu,
      net: 'U4_TCU (Units Carry → Tens CPU)',
      detail: 'U4:12 (/TCU) → U5:5 (Tens 74HC192 CPU)',
      width: 2.2,
    },
    {
      id: 'tr-u4-tcd',
      d: 'M 930 400 L 930 374 L 846 374 L 830 390 L 830 464 L 734 464 L 734 456',
      signal: signals.u4Tcd,
      net: 'U4_TCD (Units Borrow → Tens CPD)',
      detail: 'U4:13 (/TCD) → U5:4 (Tens 74HC192 CPD)',
      width: 2.2,
    },
    {
      id: 'tr-u5-tcu',
      d: 'M 756 400 L 756 382 L 662 382 L 648 396 L 648 456 L 560 456',
      signal: signals.u5Tcu,
      net: 'U5_TCU (Tens Carry → Hundreds CPU)',
      detail: 'U5:12 (/TCU) → U6:5 (Hundreds 74HC192 CPU)',
      width: 2.2,
    },
    {
      id: 'tr-u5-tcd',
      d: 'M 740 400 L 740 374 L 656 374 L 640 390 L 640 464 L 544 464 L 544 456',
      signal: signals.u5Tcd,
      net: 'U5_TCD (Tens Borrow → Hundreds CPD)',
      detail: 'U5:13 (/TCD) → U6:4 (Hundreds 74HC192 CPD)',
      width: 2.2,
    },
    // BTN_RST -> U2:3 -> U9:2 (RST_PULSE)
    {
      id: 'tr-rst-pulse',
      d: 'M 114 590 L 154 590 L 176 568 L 176 480 M 228 480 L 228 650 L 926 650 L 926 598',
      signal: signals.rstPulse,
      net: 'RST_PULSE (Manual Reset & POR)',
      detail: 'BTN_RST + R5/C6 → U2:3→4 → U9:2 (74HC32 1B)',
      width: 2.2,
    },
    // Boundary OVER_100 (U7C -> D1/C7 -> U2C/D -> U9A -> MR_ALL -> U4,U5,U6:14)
    {
      id: 'tr-mr-all',
      d: 'M 942 542 L 942 478 L 520 478 L 520 400 M 710 478 L 710 400 M 900 478 L 900 400',
      signal: signals.mrAll,
      net: 'MR_ALL (Master Reset Bus)',
      detail: 'U9:3 (74HC32 1Y) → U4:14, U5:14, U6:14 (active-HIGH reset to 000)',
      width: 2.5,
    },
    // Boundary /PL_ALL (U7D -> D2/C8 -> U2E -> U4,U5,U6:11)
    {
      id: 'tr-pl-all',
      d: 'M 280 422 L 280 406 L 478 406 L 478 486 L 972 486 L 972 400 M 782 486 L 782 400 M 592 486 L 592 400',
      signal: signals.plAll,
      net: '/PL_ALL (Parallel Load 100 Bus)',
      detail: 'U2:10 (74HC14 5Y) → U4:11, U5:11, U6:11 (active-LOW load 100)',
      width: 2.4,
    },
  ];

  // 4-bit BCD bus traces: U6->U12 (Hundreds), U5->U11 (Tens), U4->U10 (Units)
  const bcdGroups = [
    { name: 'H', xBase: 518, bits: signals.hBits, from: 'U6', to: 'U12' },
    { name: 'T', xBase: 708, bits: signals.tBits, from: 'U5', to: 'U11' },
    { name: 'U', xBase: 898, bits: signals.uBits, from: 'U4', to: 'U10' },
  ];

  // 7-segment output traces: U12->DS1, U11->DS2, U10->DS3 through 21x 330R resistors
  const segGroups = [
    { name: 'DS1', xBase: 516, segs: signals.hSegs, driver: 'U12', rStart: 9 },
    { name: 'DS2', xBase: 706, segs: signals.tSegs, driver: 'U11', rStart: 16 },
    { name: 'DS3', xBase: 896, segs: signals.uSegs, driver: 'U10', rStart: 23 },
  ];

  const segLetters = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

  return (
    <div className="relative w-full flex flex-col">
      {/* Main responsive PCB SVG Container */}
      <div className="relative w-full overflow-hidden rounded-lg border border-slate-800 bg-[#080B10]">
        <svg
          viewBox="0 0 1160 710"
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Interactive 0 to 100 Up/Down Counter 2D PCB Simulator"
        >
          <defs>
            {/* Dark green FR-4 solder mask gradient */}
            <linearGradient id="pcbBoardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0E472B" />
              <stop offset="50%" stopColor="#0B3B24" />
              <stop offset="100%" stopColor="#082E1C" />
            </linearGradient>

            {/* Subtle copper pour diagonal texture */}
            <pattern id="fr4Weave" width="12" height="12" patternUnits="userSpaceOnUse">
              <path d="M 0 6 L 12 6 M 6 0 L 6 12" stroke="rgba(255,255,255,0.022)" strokeWidth="0.6" />
            </pattern>

            {/* 7-segment LED glow filters */}
            <filter id="segGlowRed" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="segGlowGreen" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="ledBlur" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
            <filter id="traceGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.2" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer PCB drop shadow */}
          <rect x={22} y={22} width={1126} height={676} rx={12} fill="rgba(0,0,0,0.65)" />

          {/* Main FR-4 PCB substrate */}
          <rect
            x={16}
            y={16}
            width={1128}
            height={678}
            rx={12}
            fill="url(#pcbBoardGrad)"
            stroke="#1E6B45"
            strokeWidth={2}
          />
          <rect x={16} y={16} width={1128} height={678} rx={12} fill="url(#fr4Weave)" />

          {/* White silkscreen board perimeter */}
          <rect
            x={26}
            y={26}
            width={1108}
            height={658}
            rx={8}
            fill="none"
            stroke="rgba(241,245,249,0.32)"
            strokeWidth={1.1}
          />

          {/* 4 Corner M3 Brass/ENIG Mounting Holes */}
          {[
            [44, 44],
            [1116, 44],
            [44, 666],
            [1116, 666],
          ].map(([cx, cy], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={13} fill="#C9A227" stroke="#856511" strokeWidth={1.2} />
              <circle cx={cx} cy={cy} r={7.5} fill="#080B10" stroke="#57420B" strokeWidth={1} />
            </g>
          ))}

          {/* PCB Silkscreen Title & Zone Dividers */}
          <text
            x={72}
            y={46}
            fill="rgba(241,245,249,0.85)"
            fontSize={11}
            fontFamily="IBM Plex Mono, monospace"
            fontWeight={600}
            letterSpacing="0.06em"
          >
            0–100 SYNCHRONOUS BCD UP/DOWN COUNTER · 5V CMOS · DISCRETE 74HC LOGIC
          </text>
          <text
            x={1088}
            y={46}
            textAnchor="end"
            fill="rgba(241,245,249,0.5)"
            fontSize={9.5}
            fontFamily="IBM Plex Mono, monospace"
          >
            180×125MM · FR-4 1.6MM · REV B
          </text>

          {/* Silkscreen Functional Stage Boxes */}
          {/* Stage 1: Power Supply */}
          <rect x={38} y={58} width={250} height={172} rx={4} fill="none" stroke="rgba(241,245,249,0.18)" strokeWidth={1} />
          <text x={48} y={73} fill="rgba(241,245,249,0.65)" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
            STAGE 1: 5V DC POWER SUPPLY
          </text>

          {/* Stage 2: Clock & Mode Control */}
          <rect x={38} y={244} width={416} height={420} rx={4} fill="none" stroke="rgba(241,245,249,0.18)" strokeWidth={1} />
          <text x={48} y={260} fill="rgba(241,245,249,0.65)" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
            STAGE 2: NE555 CLOCK · SCHMITT DEBOUNCE · 74HC157 MUX
          </text>

          {/* Stage 4: Display & Drivers */}
          <rect x={470} y={58} width={640} height={292} rx={4} fill="none" stroke="rgba(241,245,249,0.18)" strokeWidth={1} />
          <text x={482} y={73} fill="rgba(241,245,249,0.65)" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
            STAGE 4: 3× COMMON-CATHODE 7-SEG · 21× 330Ω · 74HC4511 DRIVERS
          </text>

          {/* Stage 3: Counter Core & 0-100 Boundary Logic */}
          <rect x={470} y={362} width={640} height={302} rx={4} fill="none" stroke="rgba(241,245,249,0.18)" strokeWidth={1} />
          <text x={482} y={377} fill="rgba(241,245,249,0.65)" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
            STAGE 3: 3× 74HC192 BCD COUNTERS · DIRECTION &amp; 0–100 BOUNDARY GATES
          </text>

          {/* ==================== COPPER TRACES LAYER ==================== */}
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            {traces.map((tr) => {
              const stroke = getTraceStroke(tr.signal, showTraces);
              const isClkActive = showTraces && tr.signal === 'CLK';
              const isHighActive = showTraces && tr.signal === 'HIGH';
              return (
                <g
                  key={tr.id}
                  className="cursor-crosshair"
                  onMouseEnter={() =>
                    setProbe({
                      net: tr.net,
                      signal: tr.signal,
                      detail: tr.detail,
                    })
                  }
                  onMouseLeave={() => setProbe(null)}
                >
                  {/* Wider invisible hit target for easy probing */}
                  <path d={tr.d} stroke="transparent" strokeWidth={10} />
                  {/* Visible copper / live logic trace */}
                  <path
                    d={tr.d}
                    stroke={stroke}
                    strokeWidth={tr.width ?? 2.3}
                    filter={isClkActive || isHighActive ? 'url(#traceGlow)' : undefined}
                    className={isClkActive ? 'trace-clk-pulse' : undefined}
                  />
                </g>
              );
            })}

            {/* BCD 4-bit buses from 74HC192 (U6, U5, U4) up to 74HC4511 (U12, U11, U10) */}
            {bcdGroups.map((grp) =>
              grp.bits.map((bitHigh, bitIdx) => {
                const bx = grp.xBase + bitIdx * 24;
                const sig: SignalState = !state.powerOn ? 'OFF' : bitHigh ? 'HIGH' : 'LOW';
                const stroke = getTraceStroke(sig, showTraces);
                return (
                  <g
                    key={`${grp.name}-q${bitIdx}`}
                    className="cursor-crosshair"
                    onMouseEnter={() =>
                      setProbe({
                        net: `${grp.name}_Q${bitIdx} (BCD Bit ${bitIdx})`,
                        signal: sig,
                        detail: `${grp.from} → ${grp.to} · Weight ${1 << bitIdx}`,
                      })
                    }
                    onMouseLeave={() => setProbe(null)}
                  >
                    <line x1={bx} y1={398} x2={bx} y2={336} stroke="transparent" strokeWidth={8} />
                    <line
                      x1={bx}
                      y1={398}
                      x2={bx}
                      y2={336}
                      stroke={stroke}
                      strokeWidth={2.2}
                      filter={showTraces && sig === 'HIGH' ? 'url(#traceGlow)' : undefined}
                    />
                  </g>
                );
              })
            )}

            {/* 21 Segment Traces from 74HC4511 through 330R resistor banks into DS1, DS2, DS3 */}
            {segGroups.map((grp) =>
              grp.segs.map((lit, segIdx) => {
                const sx = grp.xBase + segIdx * 14.5;
                const sig: SignalState = !state.powerOn ? 'OFF' : lit ? 'HIGH' : 'LOW';
                const stroke = getTraceStroke(sig, showTraces);
                const rNum = grp.rStart + segIdx;
                return (
                  <g
                    key={`${grp.name}-seg-${segIdx}`}
                    className="cursor-crosshair"
                    onMouseEnter={() =>
                      setProbe({
                        net: `${grp.name} Segment ${segLetters[segIdx].toUpperCase()} (R${rNum})`,
                        signal: sig,
                        detail: `${grp.driver} → R${rNum} (330Ω) → ${grp.name} seg '${segLetters[segIdx]}'`,
                      })
                    }
                    onMouseLeave={() => setProbe(null)}
                  >
                    <line x1={sx} y1={282} x2={sx} y2={220} stroke={stroke} strokeWidth={1.8} />
                  </g>
                );
              })
            )}
          </g>

          {/* ==================== STAGE 1: POWER SUPPLY COMPONENTS ==================== */}
          {/* J1: 5V DC Barrel Jack */}
          <g
            transform="translate(22, 86)"
            className="cursor-crosshair"
            onMouseEnter={() =>
              setProbe({
                net: 'J1 (+5V DC Barrel Input)',
                signal: 'HIGH',
                detail: '5.5mm × 2.1mm center-positive 5V DC regulated adapter',
              })
            }
            onMouseLeave={() => setProbe(null)}
          >
            <rect x={0} y={0} width={54} height={34} rx={3} fill="#14181F" stroke="#475569" strokeWidth={1.3} />
            <rect x={-10} y={7} width={12} height={20} rx={2} fill="#94A3B8" stroke="#475569" strokeWidth={1} />
            <circle cx={42} cy={17} r={4} fill="#C9A227" />
            <text x={27} y={20} textAnchor="middle" fill="#E2E8F0" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              5V DC
            </text>
            <text x={27} y={-5} textAnchor="middle" fill="#F8FAFC" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              J1
            </text>
          </g>

          {/* SW1: Main Power Slide Switch */}
          <PcbSlideSwitch
            x={108}
            y={90}
            designator="SW1 PWR"
            leftLabel="OFF"
            rightLabel="5V ON"
            isRight={state.powerOn}
            onClick={onTogglePower}
          />

          {/* C1: 100uF Electrolytic Cap */}
          <g transform="translate(200, 108)">
            <circle cx={0} cy={0} r={14} fill="#1D4ED8" stroke="#93C5FD" strokeWidth={1.2} />
            <path d="M 6 -12 A 14 14 0 0 1 6 12 Z" fill="#CBD5E1" opacity={0.85} />
            <circle cx={0} cy={0} r={8.5} fill="#0F172A" opacity={0.35} />
            <text x={-5} y={3} fill="#F8FAFC" fontSize={8} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              +
            </text>
            <text x={0} y={-18} textAnchor="middle" fill="#F8FAFC" fontSize={8.5} fontFamily="IBM Plex Mono, monospace">
              C1 100µF
            </text>
          </g>

          {/* C2: 100nF Ceramic Cap */}
          <g transform="translate(248, 108)">
            <ellipse cx={0} cy={0} rx={10} ry={6} fill="#D97706" stroke="#FDE68A" strokeWidth={0.9} />
            <text x={0} y={2.5} textAnchor="middle" fill="#1E1B18" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              104
            </text>
            <text x={0} y={-11} textAnchor="middle" fill="#F8FAFC" fontSize={8.5} fontFamily="IBM Plex Mono, monospace">
              C2 100nF
            </text>
          </g>

          {/* F1: 500mA PPTC Resettable Polyfuse + D3: 1N5819 Reverse Polarity Protection */}
          <g
            transform="translate(56, 174)"
            className="cursor-crosshair"
            onMouseEnter={() =>
              setProbe({
                net: 'F1 (500mA PPTC) + D3 (1N5819)',
                signal: signals.vcc,
                detail: '5V overcurrent polyfuse & reverse-polarity crowbar diode (0V drop)',
              })
            }
            onMouseLeave={() => setProbe(null)}
          >
            <rect x={-10} y={-6} width={20} height={12} rx={3} fill="#D97706" stroke="#FDE68A" strokeWidth={0.9} />
            <text x={0} y={2.5} textAnchor="middle" fill="#1E1B18" fontSize={6.5} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              500mA
            </text>
            <text x={0} y={-10} textAnchor="middle" fill="#F8FAFC" fontSize={8} fontFamily="IBM Plex Mono, monospace">
              F1 PPTC
            </text>
            <rect x={-10} y={22} width={20} height={7} rx={2} fill="#1E293B" stroke="#94A3B8" strokeWidth={0.8} />
            <rect x={-7} y={22} width={3.5} height={7} fill="#CBD5E1" />
            <text x={0} y={39} textAnchor="middle" fill="#E2E8F0" fontSize={7.5} fontFamily="IBM Plex Mono, monospace">
              D3 1N5819
            </text>
          </g>

          {/* R1 (330R) + LED1 (Power Green) */}
          <AxialResistor
            x={116}
            y={180}
            label="R1 330Ω"
            bands={['#F97316', '#F97316', '#92400E', '#D4AF37']}
            length={46}
          />
          <StatusLed x={212} y={180} designator="LED1" label="PWR" lit={signals.ledPwr} color="green" />

          {/* ==================== STAGE 2: CLOCK & MODE CONTROL ==================== */}
          {/* U1: NE555P (DIP-8) */}
          <DipIc
            x={64}
            y={294}
            pins={8}
            designator="U1"
            partNumber="NE555P"
            subtitle="ASTABLE"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Pin 3 OUT = ${state.freqHz.toFixed(1)} Hz · Pin 5 CONT bypassed via C4 (10nF)`}
          />

          {/* R2 (3.3k), R3 (3.3k), C3 (15uF), C4 (10nF) */}
          <AxialResistor x={156} y={288} label="R2 3.3k" bands={['#F97316', '#F97316', '#EF4444', '#D4AF37']} length={36} />
          <AxialResistor x={156} y={322} label="R3 3.3k" bands={['#F97316', '#F97316', '#EF4444', '#D4AF37']} length={36} />

          {/* C3: 15uF Timing Cap */}
          <g transform="translate(88, 376)">
            <circle cx={0} cy={0} r={11} fill="#1E40AF" stroke="#93C5FD" strokeWidth={1} />
            <path d="M 4 -10 A 11 11 0 0 1 4 10 Z" fill="#CBD5E1" opacity={0.85} />
            <text x={0} y={22} textAnchor="middle" fill="#E2E8F0" fontSize={8} fontFamily="IBM Plex Mono, monospace">
              C3 15µF
            </text>
          </g>

          {/* C4: 10nF Pin 5 CONT Cap */}
          <g transform="translate(136, 376)">
            <ellipse cx={0} cy={0} rx={9} ry={5.5} fill="#D97706" stroke="#FDE68A" strokeWidth={0.8} />
            <text x={0} y={2} textAnchor="middle" fill="#1E1B18" fontSize={6.2} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
              103
            </text>
            <text x={0} y={22} textAnchor="middle" fill="#E2E8F0" fontSize={8} fontFamily="IBM Plex Mono, monospace">
              C4 10nF
            </text>
          </g>

          {/* RV1: 100k Trimmer Potentiometer (clickable to step speed!) */}
          <g
            transform="translate(216, 286)"
            className="cursor-pointer"
            onClick={() => {
              const presets = [0.5, 1.0, 2.0, 5.0, 10.0];
              const next = presets.find((p) => p > state.freqHz + 0.15) ?? presets[0];
              onChangeFreq(next);
            }}
            onMouseEnter={() =>
              setProbe({
                net: `RV1 100kΩ Speed Trimmer (${signals.rv1Kohm} kΩ)`,
                signal: signals.clkAuto,
                detail: `Click to step frequency preset · Currently ${state.freqHz.toFixed(1)} Hz`,
              })
            }
            onMouseLeave={() => setProbe(null)}
          >
            <text x={24} y={-8} textAnchor="middle" fill="#F8FAFC" fontSize={9} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              RV1 100kΩ
            </text>
            <rect x={0} y={0} width={48} height={48} rx={4} fill="#1D4ED8" stroke="#60A5FA" strokeWidth={1.2} />
            {/* Rotatable brass wiper rotor */}
            <circle cx={24} cy={24} r={16} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.2} />
            <g transform={`translate(24, 24) rotate(${potAngle})`}>
              <rect x={-2.5} y={-13} width={5} height={26} rx={1} fill="#B45309" />
              <polygon points="0,-14 -3.5,-8 3.5,-8" fill="#78350F" />
            </g>
            <text x={24} y={62} textAnchor="middle" fill="#FCD34D" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {state.freqHz.toFixed(1)} Hz
            </text>
          </g>

          {/* U3: 74HC157N (DIP-16 Clock Multiplexer) */}
          <DipIc
            x={290}
            y={294}
            pins={16}
            designator="U3"
            partNumber="74HC157N"
            subtitle="2:1 CLK MUX"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Pin 1 S=${state.modeAuto ? 'H (AUTO)' : 'L (MAN)'} · Pin 4 1Y → CLK_MAIN`}
          />

          {/* R7 (330R) & LED3 (Clock Pulse Blue) */}
          <AxialResistor x={392} y={356} label="R7" bands={['#F97316', '#F97316', '#92400E', '#D4AF37']} length={30} />
          <StatusLed x={418} y={318} designator="LED3" label="CLK" lit={signals.ledClk} color="blue" />

          {/* BTN_CLK (Manual Step Push Button) + R4 (10k) + C5 (100nF) */}
          <PcbPushButton
            x={64}
            y={438}
            designator="BTN_CLK"
            label="STEP +1/-1"
            capColor="#334155"
            pressed={state.btnClkPressed}
            onPress={onManualStepPress}
            onRelease={onManualStepRelease}
          />
          <AxialResistor x={122} y={448} label="R4 10k" bands={['#92400E', '#111827', '#F97316', '#D4AF37']} length={36} />
          <g transform="translate(140, 480)">
            <ellipse cx={0} cy={0} rx={9} ry={5.5} fill="#D97706" stroke="#FDE68A" strokeWidth={0.8} />
            <text x={0} y={14} textAnchor="middle" fill="#E2E8F0" fontSize={7.8} fontFamily="IBM Plex Mono, monospace">
              C5 100nF
            </text>
          </g>

          {/* U2: 74HC14N (DIP-14 Hex Schmitt Trigger Inverter) */}
          <DipIc
            x={180}
            y={430}
            pins={14}
            designator="U2"
            partNumber="74HC14N"
            subtitle="SCHMITT TRIG"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail="U2A: BTN_CLK debounce · U2B: BTN_RST/POR · U2C-E: 1µs MR & /PL stretchers"
          />

          {/* BTN_RST (Reset Push Button) + R5 (10k) + C6 (100nF) */}
          <PcbPushButton
            x={64}
            y={562}
            designator="BTN_RST"
            label="RESET 000"
            capColor="#DC2626"
            pressed={state.btnRstPressed}
            onPress={onResetPress}
            onRelease={onResetRelease}
          />
          <AxialResistor x={122} y={568} label="R5 10k" bands={['#92400E', '#111827', '#F97316', '#D4AF37']} length={36} />
          <g transform="translate(140, 604)">
            <ellipse cx={0} cy={0} rx={9} ry={5.5} fill="#D97706" stroke="#FDE68A" strokeWidth={0.8} />
            <text x={0} y={14} textAnchor="middle" fill="#E2E8F0" fontSize={7.8} fontFamily="IBM Plex Mono, monospace">
              C6 100nF
            </text>
          </g>

          {/* SW2: Auto / Manual Mode Slide Switch + R6 + LED2 (Yellow) */}
          <PcbSlideSwitch
            x={196}
            y={564}
            designator="SW2 MODE"
            leftLabel="MAN"
            rightLabel="AUTO"
            isRight={state.modeAuto}
            onClick={onToggleMode}
          />
          <AxialResistor x={264} y={584} label="R6" bands={['#F97316', '#F97316', '#92400E', '#D4AF37']} length={32} />
          <StatusLed x={330} y={584} designator="LED2" label="MODE" lit={signals.ledMode} color="yellow" />

          {/* ==================== STAGE 4: 3× 7-SEG DISPLAYS + 21× 330R + 3× 74HC4511 ==================== */}
          <SevenSegmentModule
            x={506}
            y={94}
            designator="DS1"
            digitLabel="HUNDREDS"
            segments={signals.hSegs}
            powered={state.powerOn}
            color={state.displayColor}
          />
          <SevenSegmentModule
            x={696}
            y={94}
            designator="DS2"
            digitLabel="TENS"
            segments={signals.tSegs}
            powered={state.powerOn}
            color={state.displayColor}
          />
          <SevenSegmentModule
            x={886}
            y={94}
            designator="DS3"
            digitLabel="UNITS"
            segments={signals.uSegs}
            powered={state.powerOn}
            color={state.displayColor}
          />

          {/* 21x Individual 330-Ohm Segment Current-Limiting Resistors (R9-R15, R16-R22, R23-R29) */}
          {segGroups.map((grp) => (
            <g key={`rbank-${grp.name}`}>
              <text
                x={grp.xBase + 44}
                y={246}
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize={7.6}
                fontFamily="IBM Plex Mono, monospace"
              >
                R{grp.rStart}–R{grp.rStart + 6} (7× 330Ω)
              </text>
              {grp.segs.map((_, idx) => (
                <AxialResistor
                  key={`res-${grp.name}-${idx}`}
                  x={grp.xBase + idx * 14.5}
                  y={251}
                  vertical
                  bands={['#F97316', '#F97316', '#92400E', '#D4AF37']}
                  length={26}
                />
              ))}
            </g>
          ))}

          {/* 3x 74HC4511 BCD-to-7-Segment Drivers (U12 Hundreds, U11 Tens, U10 Units) */}
          <DipIc
            x={493}
            y={290}
            pins={16}
            designator="U12"
            partNumber="74HC4511N"
            subtitle="DEC · H"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Hundreds Decoder · Digit=${state.hundreds} · /LT=H /BI=H LE=L`}
          />
          <DipIc
            x={683}
            y={290}
            pins={16}
            designator="U11"
            partNumber="74HC4511N"
            subtitle="DEC · T"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Tens Decoder · Digit=${state.tens} · /LT=H /BI=H LE=L`}
          />
          <DipIc
            x={873}
            y={290}
            pins={16}
            designator="U10"
            partNumber="74HC4511N"
            subtitle="DEC · U"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Units Decoder · Digit=${state.units} · /LT=H /BI=H LE=L`}
          />

          {/* ==================== STAGE 3: 3× 74HC192 COUNTERS & BOUNDARY GATES ==================== */}
          <DipIc
            x={493}
            y={404}
            pins={16}
            designator="U6"
            partNumber="74HC192N"
            subtitle="CNT · H (D=1)"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Hundreds Counter · Q=${state.hundreds} (${signals.hBits.map((b) => (b ? '1' : '0')).reverse().join('')}) · Preset D0=VCC (loads 1)`}
          />
          <DipIc
            x={683}
            y={404}
            pins={16}
            designator="U5"
            partNumber="74HC192N"
            subtitle="CNT · T (D=0)"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Tens Counter · Q=${state.tens} (${signals.tBits.map((b) => (b ? '1' : '0')).reverse().join('')}) · Preset D=0000`}
          />
          <DipIc
            x={873}
            y={404}
            pins={16}
            designator="U4"
            partNumber="74HC192N"
            subtitle="CNT · U (D=0)"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail={`Units Counter · Q=${state.units} (${signals.uBits.map((b) => (b ? '1' : '0')).reverse().join('')}) · Preset D=0000`}
          />

          {/* SW3: Up / Down Direction Slide Switch + R8 + LED4 (Red) */}
          <PcbSlideSwitch
            x={414}
            y={564}
            designator="SW3 DIR"
            leftLabel="DOWN"
            rightLabel="UP"
            isRight={state.dirUp}
            onClick={onToggleDir}
          />
          <AxialResistor x={478} y={584} label="R8" bands={['#F97316', '#F97316', '#92400E', '#D4AF37']} length={26} />
          <StatusLed x={530} y={584} designator="LED4" label="DIR" lit={signals.ledDir} color="red" />

          {/* U8: 74HC04N (Hex Inverter) */}
          <DipIc
            x={572}
            y={548}
            pins={14}
            designator="U8"
            partNumber="74HC04N"
            subtitle="HEX INV"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail="U8A: /DIR · U8B/C: Idle-HIGH CPU_IN & CPD_IN · U8D: /H_Q3 (999 MR interlock)"
          />

          {/* U7: 74HC08N (Quad AND Gate) */}
          <DipIc
            x={730}
            y={548}
            pins={14}
            designator="U7"
            partNumber="74HC08N"
            subtitle="QUAD AND"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail="U7A/B: Dir clock gate · U7C: H_IS_1 (H0·/H3) · U7D: OVER_100 (H_IS_1·U0, 101-only)"
          />

          {/* U9: 74HC32N (Quad OR Gate) */}
          <DipIc
            x={888}
            y={548}
            pins={14}
            designator="U9"
            partNumber="74HC32N"
            subtitle="QUAD OR"
            powered={state.powerOn}
            onHover={setProbe}
            probeDetail="U9A: MR_ALL = MR_AUTO OR RST_PULSE → drives MR (Pin 14) on U4, U5, U6"
          />

          {/* Pulse stretcher diodes & passives (D1, D2, R30, R31, C7, C8) */}
          <g transform="translate(1030, 530)">
            <text x={28} y={-8} textAnchor="middle" fill="#94A3B8" fontSize={7.8} fontFamily="IBM Plex Mono, monospace">
              1µs WRAP RC
            </text>
            {/* D1 1N4148 */}
            <line x1={6} y1={10} x2={48} y2={10} stroke="#CBD5E1" strokeWidth={1.5} />
            <rect x={16} y={6.5} width={22} height={7} rx={2} fill="#EA580C" stroke="#7C2D12" strokeWidth={0.7} />
            <rect x={32} y={6.5} width={3.5} height={7} fill="#0F172A" />
            <text x={27} y={24} textAnchor="middle" fill="#E2E8F0" fontSize={7.2} fontFamily="IBM Plex Mono, monospace">
              D1 1N4148
            </text>
            {/* D2 1N4148 */}
            <line x1={6} y1={40} x2={48} y2={40} stroke="#CBD5E1" strokeWidth={1.5} />
            <rect x={16} y={36.5} width={22} height={7} rx={2} fill="#EA580C" stroke="#7C2D12" strokeWidth={0.7} />
            <rect x={32} y={36.5} width={3.5} height={7} fill="#0F172A" />
            <text x={27} y={54} textAnchor="middle" fill="#E2E8F0" fontSize={7.2} fontFamily="IBM Plex Mono, monospace">
              D2 1N4148
            </text>
            {/* C7 / C8 1nF + R30 / R31 1k */}
            <ellipse cx={16} cy={74} rx={8} ry={4.8} fill="#D97706" stroke="#FDE68A" strokeWidth={0.7} />
            <ellipse cx={40} cy={74} rx={8} ry={4.8} fill="#D97706" stroke="#FDE68A" strokeWidth={0.7} />
            <text x={28} y={88} textAnchor="middle" fill="#E2E8F0" fontSize={7.2} fontFamily="IBM Plex Mono, monospace">
              C7,C8 1nF · R30,31
            </text>
          </g>
        </svg>

        {/* Bottom Logic Probe Hover Readout Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#0D1119] border-t border-slate-800 text-xs font-mono">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-slate-500 shrink-0">PROBE</span>
            {probe ? (
              <span className="text-slate-200 truncate">
                <strong className="text-amber-400 font-semibold">{probe.net}</strong>
                <span className="mx-2 text-slate-600">·</span>
                <span
                  className={
                    probe.signal === 'HIGH'
                      ? 'text-red-400 font-semibold'
                      : probe.signal === 'LOW'
                        ? 'text-blue-400 font-semibold'
                        : probe.signal === 'CLK'
                          ? 'text-yellow-300 font-semibold'
                          : 'text-slate-500'
                  }
                >
                  {probe.signal === 'HIGH'
                    ? '5.0V HIGH'
                    : probe.signal === 'LOW'
                      ? '0.0V LOW'
                      : probe.signal === 'CLK'
                        ? 'ACTIVE CLK'
                        : '0V OFF'}
                </span>
                <span className="mx-2 text-slate-600">·</span>
                <span className="text-slate-400">{probe.detail}</span>
              </span>
            ) : (
              <span className="text-slate-400 truncate">
                Hover any copper trace or IC package to inspect live voltage · Click switches, buttons, or RV1 directly on PCB
              </span>
            )}
          </div>
          <div className="flex items-center gap-4 shrink-0 text-[11px] text-slate-400">
            <span>Last event: <span className="text-slate-200">{state.lastEvent}</span></span>
          </div>
        </div>
      </div>
    </div>
  );
};
