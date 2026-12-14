import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Box,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Minus,
  PanelBottom,
  PanelRight,
  Plus,
  Ruler,
  Scan,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { CircuitState, DerivedSignals } from '../engine/circuitEngine';
import {
  BOARD_H_MM,
  BOARD_W_MM,
  MOUNTING_HOLES,
  PlacedComponent,
  WireJumper,
  buildNetTable,
  buildPlacedComponents,
  collectWorldPads,
  getLocalCourtyard,
  getLocalPads,
  routePcbGeometry,
} from '../utils/pcbBoardData';
import {
  ProbeInfo,
  StageBackdrop,
  getComponentDetail,
  getNetDetail,
  getNetSignal,
  getResistorBands,
} from '../utils/pcbProbeHelpers';
import {
  TracedNetState,
  buildNetContinuityIndex,
  formatContinuityPinChain,
  pickNearestNetFeature,
} from '../utils/continuityHelpers';
import { playContinuityBeep } from '../utils/continuityAudio';
import type { UiLocale } from '../utils/i18n';
import type { ThemeMode } from '../utils/theme';

export type { ProbeInfo, StageBackdrop };

const PcbBoardInspector3D = lazy(() =>
  import('./PcbBoardInspector3D').then((m) => ({ default: m.PcbBoardInspector3D }))
);

const MIN_ZOOM = 0.85;
const MAX_ZOOM = 5.0;

export interface ExternalTraceRequest {
  netName: string;
  sourcePin?: string;
  seq: number;
}

interface PcbCanvasProps {
  state: CircuitState;
  signals: DerivedSignals;
  showTraces: boolean;
  onToggleTraces?: () => void;
  showLabels?: boolean;
  onToggleLabels?: () => void;
  locale?: UiLocale;
  theme?: ThemeMode;
  spotlightRefs?: string[];
  spotlightLabel?: string | null;
  onClearSpotlight?: () => void;
  externalTraceRequest?: ExternalTraceRequest | null;
  rackDockMode?: 'bottom' | 'right';
  rackVisible?: boolean;
  onToggleRackDock?: () => void;
  onToggleRackVisible?: () => void;
  expandedHeight?: boolean;
  onTogglePower: () => void;
  onToggleMode: () => void;
  onToggleDir: () => void;
  onManualStepPress: () => void;
  onManualStepRelease: () => void;
  onResetPress: () => void;
  onResetRelease: () => void;
  onChangeFreq: (hz: number) => void;
}



/** Photorealistic white-housing 5161AS 7-segment LED display matching top-down KiCad render */
const RealisticSeg7: React.FC<{
  comp: PlacedComponent;
  segments: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  powered: boolean;
  color: 'red' | 'green';
  showLabel: boolean;
  onHover: (info: ProbeInfo | null) => void;
  probeInfo: ProbeInfo;
}> = ({ comp, segments, powered, color, showLabel, onHover, probeInfo }) => {
  const [a, b, c, d, e, f, g] = segments;
  const onFill = color === 'red' ? '#FF2626' : '#16D15A';
  const onCore = color === 'red' ? '#FF7878' : '#86EFAC';
  const offFill = '#D7DBE2';
  const glowFilter = color === 'red' ? 'url(#segGlowRed)' : 'url(#segGlowGreen)';

  const segFill = (lit: boolean) => (powered && lit ? onFill : offFill);
  const segFilter = (lit: boolean) => (powered && lit ? glowFilter : undefined);

  // Pads span lx=0..10.16, ly=-7.62..+7.62 -> housing 12.8mm x 19.1mm centered at (5.08, 0)
  return (
    <g
      transform={`translate(${comp.x}, ${comp.y})`}
      className="cursor-crosshair"
      onMouseEnter={() => onHover(probeInfo)}
      onMouseLeave={() => onHover(null)}
    >
      {/* Grounded cast shadow onto green FR-4 */}
      <rect x={-0.7} y={-8.8} width={12.9} height={19.2} rx={0.45} fill="rgba(0,0,0,0.42)" />
      {/* Subtle 3D side/bottom resin bevel */}
      <rect x={-1.35} y={-9.55} width={12.86} height={19.1} rx={0.4} fill="#D1D5DB" stroke="#9CA3AF" strokeWidth={0.18} />
      {/* Crisp white top plastic face */}
      <rect x={-1.35} y={-9.55} width={12.45} height={18.65} rx={0.35} fill="#F5F6F8" stroke="#FFFFFF" strokeWidth={0.14} />

      {/* Slanted 7-segment diffuser cavity bars */}
      <g transform="translate(1.45, -7.25) skewX(-7.5) translate(1.0, 0)">
        {/* a: top */}
        <polygon points="1.2,0.2 6.8,0.2 6.0,1.65 2.0,1.65" fill={segFill(a)} filter={segFilter(a)} />
        {powered && a && <polygon points="1.8,0.65 6.2,0.65 5.8,1.25 2.2,1.25" fill={onCore} opacity={0.55} />}

        {/* b: upper right */}
        <polygon points="7.1,0.5 8.15,1.45 7.55,6.45 6.55,7.05 5.95,6.25 6.45,1.8" fill={segFill(b)} filter={segFilter(b)} />
        {powered && b && <polygon points="7.2,1.3 7.65,1.75 7.2,6.0 6.6,6.35 6.4,5.9 6.75,1.9" fill={onCore} opacity={0.5} />}

        {/* c: lower right */}
        <polygon points="6.5,7.65 7.45,8.3 6.85,13.4 5.9,14.2 5.3,13.15 5.8,8.55" fill={segFill(c)} filter={segFilter(c)} />
        {powered && c && <polygon points="6.55,8.3 7.0,8.7 6.5,12.9 5.95,13.3 5.75,12.8 6.1,8.75" fill={onCore} opacity={0.5} />}

        {/* d: bottom */}
        <polygon points="0.95,14.3 1.9,12.9 5.3,12.9 5.95,14.3" fill={segFill(d)} filter={segFilter(d)} />
        {powered && d && <polygon points="1.65,13.85 2.15,13.3 5.1,13.3 5.45,13.85" fill={onCore} opacity={0.55} />}

        {/* e: lower left */}
        <polygon points="1.4,7.65 2.25,8.55 1.75,12.8 0.75,13.95 0.15,13.1 0.7,8.35" fill={segFill(e)} filter={segFilter(e)} />
        {powered && e && <polygon points="1.35,8.35 1.85,8.8 1.4,12.55 0.85,13.1 0.65,12.65 1.0,8.7" fill={onCore} opacity={0.5} />}

        {/* f: upper left */}
        <polygon points="1.15,0.5 2.15,1.8 1.65,6.25 0.9,7.05 0.25,6.35 0.75,1.45" fill={segFill(f)} filter={segFilter(f)} />
        {powered && f && <polygon points="1.2,1.3 1.7,1.9 1.35,5.9 0.9,6.35 0.65,5.95 1.0,1.75" fill={onCore} opacity={0.5} />}

        {/* g: center */}
        <polygon points="1.55,7.35 2.45,6.65 5.75,6.65 6.45,7.35 5.6,8.05 2.3,8.05" fill={segFill(g)} filter={segFilter(g)} />
        {powered && g && <polygon points="2.15,7.35 2.65,7.0 5.5,7.0 5.9,7.35 5.45,7.7 2.55,7.7" fill={onCore} opacity={0.55} />}

        {/* Decimal point dot (unlit neutral gray on 0-100 counter) */}
        <circle cx={8.2} cy={13.6} r={0.68} fill={offFill} />
      </g>

      {showLabel && (
        <text
          x={5.08}
          y={-10.6}
          textAnchor="middle"
          fill="#F8FAFC"
          fontSize={2.1}
          fontFamily="IBM Plex Mono, monospace"
          fontWeight={600}
        >
          {comp.ref}
        </text>
      )}
    </g>
  );
};

/** Photorealistic top-down DIP IC package (DIP-8, DIP-14, DIP-16) */
const RealisticDipIc: React.FC<{
  comp: PlacedComponent;
  showLabel: boolean;
  onHover: (info: ProbeInfo | null) => void;
  probeInfo: ProbeInfo;
}> = ({ comp, showLabel, onHover, probeInfo }) => {
  const count = comp.kind === 'dip8' ? 8 : comp.kind === 'dip14' ? 14 : 16;
  const half = count / 2;
  const xMin = -1.25;
  const xMax = (half - 1) * 2.54 + 1.25;
  const width = xMax - xMin;
  const pins = Array.from({ length: half }, (_, i) => i);

  return (
    <g
      transform={`translate(${comp.x}, ${comp.y})`}
      className="cursor-crosshair"
      onMouseEnter={() => onHover(probeInfo)}
      onMouseLeave={() => onHover(null)}
    >
      {/* Metallic silver DIP legs top & bottom resting on gold pads */}
      {pins.map((i) => {
        const px = i * 2.54;
        return (
          <g key={i}>
            <rect x={px - 0.36} y={-4.05} width={0.72} height={1.05} rx={0.14} fill="url(#silverPinGrad)" stroke="#64748B" strokeWidth={0.08} />
            <rect x={px - 0.36} y={3.0} width={0.72} height={1.05} rx={0.14} fill="url(#silverPinGrad)" stroke="#64748B" strokeWidth={0.08} />
          </g>
        );
      })}
      {/* Cast shadow */}
      <rect x={xMin + 0.45} y={-2.85} width={width} height={6.35} rx={0.35} fill="rgba(0,0,0,0.45)" />
      {/* Outer beveled epoxy casing */}
      <rect x={xMin} y={-3.2} width={width} height={6.4} rx={0.35} fill="#25282E" stroke="#181A1F" strokeWidth={0.18} />
      {/* Raised matte charcoal top face */}
      <rect x={xMin + 0.35} y={-2.8} width={width - 0.7} height={5.55} rx={0.22} fill="url(#icBodyGrad)" />
      {/* Subtle top bevel glint */}
      <line x1={xMin + 0.5} y1={-2.75} x2={xMax - 0.5} y2={-2.75} stroke="rgba(255,255,255,0.14)" strokeWidth={0.18} />
      {/* Left semicircular Pin-1 notch */}
      <path d={`M ${xMin} -1.05 A 1.05 1.05 0 0 1 ${xMin} 1.05 Z`} fill="#191C21" stroke="#4B5563" strokeWidth={0.12} />
      {/* Subtle Pin-1 bottom-left dimple */}
      <circle cx={xMin + 1.5} cy={1.8} r={0.42} fill="#262930" stroke="rgba(255,255,255,0.08)" strokeWidth={0.08} />
      {/* Subtle laser-etched chip marking */}
      <text
        x={(xMin + xMax) / 2 + 0.3}
        y={0.62}
        textAnchor="middle"
        fill={showLabel ? '#E2E8F0' : 'rgba(226,232,240,0.34)'}
        fontSize={comp.kind === 'dip8' ? 1.55 : 1.85}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={600}
      >
        {comp.value}
      </text>
      {showLabel && (
        <text
          x={xMin}
          y={-5.1}
          fill="#F8FAFC"
          fontSize={1.9}
          fontFamily="IBM Plex Mono, monospace"
          fontWeight={600}
        >
          {comp.ref}
        </text>
      )}
    </g>
  );
};

/** Photorealistic peanut-shaped 1/4W carbon-film axial resistor */
const RealisticResistor: React.FC<{
  comp: PlacedComponent;
  showLabel: boolean;
  onHover: (info: ProbeInfo | null) => void;
  probeInfo: ProbeInfo;
}> = ({ comp, showLabel, onHover, probeInfo }) => {
  const vertical = comp.kind === 'res_v';
  const bands = getResistorBands(comp.value);

  // Peanut silhouette spanning x=1.9..8.26 (length 6.36mm), centered vertically at y=0
  const peanutPath =
    'M 2.0,-1.18 C 2.35,-1.28 2.95,-1.24 3.35,-1.02 L 6.81,-1.02 C 7.21,-1.24 7.81,-1.28 8.16,-1.18 C 8.42,-0.92 8.42,0.92 8.16,1.18 C 7.81,1.28 7.21,1.24 6.81,1.02 L 3.35,1.02 C 2.95,1.24 2.35,1.28 2.0,1.18 C 1.74,0.92 1.74,-0.92 2.0,-1.18 Z';

  return (
    <g
      transform={`translate(${comp.x}, ${comp.y})`}
      className="cursor-crosshair"
      onMouseEnter={() => onHover(probeInfo)}
      onMouseLeave={() => onHover(null)}
    >
      <g transform={vertical ? 'rotate(90)' : undefined}>
        {/* Tinned silver leads entering gold pads */}
        <line x1={0} y1={0} x2={10.16} y2={0} stroke="#D5DCE4" strokeWidth={0.55} strokeLinecap="round" />
        <line x1={0.2} y1={-0.12} x2={9.96} y2={-0.12} stroke="#F8FAFC" strokeWidth={0.18} />
        {/* Soft cast shadow */}
        <path d={peanutPath} transform="translate(0.35, 0.42)" fill="rgba(0,0,0,0.4)" />
        {/* Cylindrical beige/tan carbon-film body */}
        <path d={peanutPath} fill="url(#resBodyGrad)" stroke="#7F6339" strokeWidth={0.14} />
        {/* 4 EIA color bands */}
        <rect x={2.68} y={-1.08} width={0.62} height={2.16} rx={0.12} fill={bands[0]} opacity={0.92} />
        <rect x={3.85} y={-0.98} width={0.62} height={1.96} rx={0.1} fill={bands[1]} opacity={0.92} />
        <rect x={4.98} y={-0.98} width={0.62} height={1.96} rx={0.1} fill={bands[2]} opacity={0.92} />
        <rect x={6.82} y={-1.08} width={0.56} height={2.16} rx={0.12} fill={bands[3]} opacity={0.92} />
        {/* Cylindrical top gloss reflection across body & bands */}
        <rect x={2.1} y={-0.78} width={5.95} height={0.44} rx={0.2} fill="rgba(255,255,255,0.34)" />
      </g>
      {showLabel && !vertical && (
        <text x={5.08} y={-1.95} textAnchor="middle" fill="#E2E8F0" fontSize={1.55} fontFamily="IBM Plex Mono, monospace">
          {comp.ref}
        </text>
      )}
    </g>
  );
};

/** Photorealistic top-down 5mm diffused/glossy LED */
const RealisticLed: React.FC<{
  comp: PlacedComponent;
  lit: boolean;
  color: 'green' | 'yellow' | 'blue' | 'red';
  showLabel: boolean;
  onHover: (info: ProbeInfo | null) => void;
  probeInfo: ProbeInfo;
}> = ({ comp, lit, color, showLabel, onHover, probeInfo }) => {
  const gradId = {
    green: lit ? 'url(#ledGreenOn)' : 'url(#ledGreenOff)',
    yellow: lit ? 'url(#ledYellowOn)' : 'url(#ledYellowOff)',
    blue: lit ? 'url(#ledBlueOn)' : 'url(#ledBlueOff)',
    red: lit ? 'url(#ledRedOn)' : 'url(#ledRedOff)',
  }[color];

  const haloColor = {
    green: '#22C55E',
    yellow: '#FACC15',
    blue: '#3B82F6',
    red: '#EF4444',
  }[color];

  const rimStroke = {
    green: lit ? '#4ADE80' : '#14532D',
    yellow: lit ? '#FEF08A' : '#713F12',
    blue: lit ? '#93C5FD' : '#1E3A8A',
    red: lit ? '#FCA5A5' : '#7F1D1D',
  }[color];

  return (
    <g
      transform={`translate(${comp.x + 1.27}, ${comp.y})`}
      className="cursor-crosshair"
      onMouseEnter={() => onHover(probeInfo)}
      onMouseLeave={() => onHover(null)}
    >
      {/* Cast light bloom on green PCB when illuminated */}
      {lit && <circle cx={0} cy={0} r={5.6} fill={haloColor} opacity={0.34} filter="url(#ledGlow)" />}
      {/* Grounded body shadow */}
      <circle cx={0.45} cy={0.55} r={2.85} fill="rgba(0,0,0,0.45)" />
      {/* Base rim flange with flat cathode edge on left */}
      <circle cx={0} cy={0} r={2.75} fill={rimStroke} opacity={0.85} />
      {/* 5mm domed epoxy lens */}
      <circle cx={0} cy={0} r={2.45} fill={gradId} />
      {/* Bright inner die hotspot when lit */}
      {lit && <circle cx={0} cy={0} r={1.05} fill="#FFFFFF" opacity={0.52} filter="url(#ledGlow)" />}
      {/* Crisp curved specular crescent highlight */}
      <ellipse cx={-0.75} cy={-0.85} rx={0.95} ry={0.52} transform="rotate(-32 -0.75 -0.85)" fill="rgba(255,255,255,0.52)" />
      {showLabel && (
        <text x={0} y={-3.7} textAnchor="middle" fill="#F8FAFC" fontSize={1.75} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
          {comp.ref}
        </text>
      )}
    </g>
  );
};

/** Interactive SPDT Slide Switch matching exact KiCad white-metal + black-actuator style */
const RealisticSlideSwitch: React.FC<{
  comp: PlacedComponent;
  isRight: boolean;
  onClick: () => void;
  showLabel: boolean;
  onHover: (info: ProbeInfo | null) => void;
  probeInfo: ProbeInfo;
}> = ({ comp, isRight, onClick, showLabel, onHover, probeInfo }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <g
      data-pcb-interactive="true"
      transform={`translate(${comp.x}, ${comp.y})`}
      className="cursor-pointer"
      role="switch"
      aria-checked={isRight}
      aria-label={probeInfo.net}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onMouseEnter={() => {
        setHovered(true);
        onHover(probeInfo);
      }}
      onMouseLeave={() => {
        setHovered(false);
        onHover(null);
      }}
    >
      {/* Expanded invisible hit target for effortless 1.0x clicking */}
      <rect x={-3.0} y={-3.6} width={11.1} height={7.2} rx={0.9} fill="transparent" />
      {/* Subtle interactive focus ring on hover */}
      {hovered && (
        <rect x={-2.5} y={-3.2} width={10.1} height={6.4} rx={0.9} fill="none" stroke="#F59E0B" strokeWidth={0.42} />
      )}
      {/* Cast shadow */}
      <rect x={-1.15} y={-1.85} width={8.3} height={4.6} rx={0.35} fill="rgba(0,0,0,0.45)" />
      {/* Silver-white metallic switch housing */}
      <rect x={-1.6} y={-2.3} width={8.28} height={4.6} rx={0.3} fill="url(#metalHousingGrad)" stroke="#94A3B8" strokeWidth={0.2} />
      {/* Recessed dark inner track slot */}
      <rect x={0.1} y={-1.1} width={4.88} height={2.2} rx={0.2} fill="#0F131A" stroke="#475569" strokeWidth={0.14} />
      {/* Animated black sliding actuator nub */}
      <g
        style={{
          transform: `translateX(${isRight ? 2.45 : 0}px)`,
          transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <rect x={0.28} y={-1.25} width={2.08} height={2.5} rx={0.22} fill="#1F242C" stroke="#0B0E14" strokeWidth={0.14} />
        <rect x={0.45} y={-1.08} width={1.74} height={0.5} rx={0.1} fill="rgba(255,255,255,0.22)" />
        {/* Tiny grip grooves */}
        <line x1={0.95} y1={-0.75} x2={0.95} y2={0.9} stroke="rgba(255,255,255,0.16)" strokeWidth={0.16} />
        <line x1={1.32} y1={-0.75} x2={1.32} y2={0.9} stroke="rgba(255,255,255,0.16)" strokeWidth={0.16} />
        <line x1={1.69} y1={-0.75} x2={1.69} y2={0.9} stroke="rgba(255,255,255,0.16)" strokeWidth={0.16} />
      </g>
      {showLabel && (
        <text x={2.54} y={-3.15} textAnchor="middle" fill="#FDE68A" fontSize={1.85} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
          {comp.ref}
        </text>
      )}
    </g>
  );
};

/** Interactive 6x6mm Omron-style Tactile Push Button matching exact KiCad white-plate + black-plunger look */
const RealisticPushButton: React.FC<{
  comp: PlacedComponent;
  pressed: boolean;
  onPress: () => void;
  onRelease: () => void;
  showLabel: boolean;
  onHover: (info: ProbeInfo | null) => void;
  probeInfo: ProbeInfo;
}> = ({ comp, pressed, onPress, onRelease, showLabel, onHover, probeInfo }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <g
      data-pcb-interactive="true"
      transform={`translate(${comp.x + 3.175}, ${comp.y + 2.54})`}
      className="cursor-pointer select-none"
      role="button"
      aria-label={probeInfo.net}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onPress();
      }}
      onPointerUp={onRelease}
      onPointerLeave={() => {
        setHovered(false);
        onHover(null);
        if (pressed) onRelease();
      }}
      onMouseEnter={() => {
        setHovered(true);
        onHover(probeInfo);
      }}
    >
      {/* Expanded invisible hit target for effortless 1.0x clicking */}
      <rect x={-4.6} y={-4.6} width={9.2} height={9.2} rx={1.0} fill="transparent" />
      {hovered && (
        <rect x={-4.0} y={-4.0} width={8.0} height={8.0} rx={0.85} fill="none" stroke="#F59E0B" strokeWidth={0.42} />
      )}
      {/* Cast shadow */}
      <rect x={-2.75} y={-2.7} width={6.3} height={6.3} rx={0.45} fill="rgba(0,0,0,0.45)" />
      {/* Square brushed white-silver top metal cover */}
      <rect x={-3.15} y={-3.15} width={6.3} height={6.3} rx={0.4} fill="url(#metalHousingGrad)" stroke="#94A3B8" strokeWidth={0.22} />
      {/* 4 dark corner melt rivets */}
      <circle cx={-2.25} cy={-2.25} r={0.48} fill="#1E242D" />
      <circle cx={2.25} cy={-2.25} r={0.48} fill="#1E242D" />
      <circle cx={-2.25} cy={2.25} r={0.48} fill="#1E242D" />
      <circle cx={2.25} cy={2.25} r={0.48} fill="#1E242D" />
      {/* Inner collar ring */}
      <circle cx={0} cy={0} r={2.15} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.18} />
      {/* Round tactile black plunger cap */}
      <circle
        cx={0}
        cy={0}
        r={pressed ? 1.62 : 1.86}
        fill={pressed ? '#0F131A' : 'url(#plungerGrad)'}
        stroke="#0B0E14"
        strokeWidth={0.2}
      />
      {!pressed && <ellipse cx={-0.5} cy={-0.55} rx={0.62} ry={0.35} transform="rotate(-30 -0.5 -0.55)" fill="rgba(255,255,255,0.22)" />}
      {showLabel && (
        <text x={0} y={-4.1} textAnchor="middle" fill="#FDE68A" fontSize={1.8} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
          {comp.ref}
        </text>
      )}
    </g>
  );
};

/** Memoized static FR-4 substrate, silkscreen title & M3 mounting holes (never repaints on clock ticks) */
const StaticBoardBaseLayer = React.memo<{
  backdrop: StageBackdrop;
  boardHeaderSilk: string;
}>(({ backdrop, boardHeaderSilk }) => (
  <>
    <g filter="url(#boardShadow)">
      <rect
        x={0}
        y={0}
        width={BOARD_W_MM}
        height={BOARD_H_MM}
        rx={0.5}
        fill="url(#fr4MaskGrad)"
      />
      {/* Crisp FR-4 milled edge lighting */}
      <path
        d={`M 0.25 ${BOARD_H_MM - 0.25} L 0.25 0.25 L ${BOARD_W_MM - 0.25} 0.25`}
        fill="none"
        stroke="rgba(134, 189, 141, 0.28)"
        strokeWidth={0.35}
      />
      <path
        d={`M ${BOARD_W_MM - 0.25} 0.25 L ${BOARD_W_MM - 0.25} ${BOARD_H_MM - 0.25} L 0.25 ${BOARD_H_MM - 0.25}`}
        fill="none"
        stroke="rgba(7, 15, 9, 0.55)"
        strokeWidth={0.45}
      />
    </g>

    {/* Top-Center White Silkscreen Inscription (matches KiCad render verbatim) */}
    <text
      x={BOARD_W_MM / 2}
      y={5.1}
      textAnchor="middle"
      fill="#F1F5F9"
      fontSize={2.15}
      fontFamily="IBM Plex Mono, monospace"
      fontWeight={600}
      letterSpacing="0.06em"
      opacity={0.94}
    >
      {boardHeaderSilk}
    </text>

    {/* 4 Corner M3 Gold ENIG Mounting Holes */}
    {MOUNTING_HOLES.map(([hx, hy], idx) => (
      <g key={idx}>
        <circle cx={hx} cy={hy} r={3.05} fill="url(#goldPadGrad)" stroke="#854D0E" strokeWidth={0.18} />
        <circle
          cx={hx}
          cy={hy}
          r={1.62}
          fill={
            backdrop === 'slate'
              ? '#999FB8'
              : backdrop === 'blueprint'
                ? '#E5E7EB'
                : backdrop === 'esd'
                  ? '#111922'
                  : '#0D1119'
          }
          stroke="#713F12"
          strokeWidth={0.16}
        />
      </g>
    ))}
  </>
));
StaticBoardBaseLayer.displayName = 'StaticBoardBaseLayer';

/** Memoized static non-PTH B.Cu pads & jumper drill holes (0 plated vias, never repaints on clock ticks) */
const StaticNonPthPadsLayer = React.memo<{
  jumpers: WireJumper[];
  components: PlacedComponent[];
}>(({ jumpers, components }) => (
  <>
    {/* Jumper Through-Hole Bore Drills & Underside B.Cu X-Ray Rings */}
    <g>
      {jumpers.map((j) => (
        <g key={`jpad-${j.id}`}>
          <circle cx={j.x1} cy={j.y1} r={j.padSize / 2} fill="url(#goldPadGrad)" opacity={0.55} stroke="#854D0E" strokeWidth={0.08} />
          <circle cx={j.x1} cy={j.y1} r={j.drill / 2} fill="#101812" />
          <circle cx={j.x2} cy={j.y2} r={j.padSize / 2} fill="url(#goldPadGrad)" opacity={0.55} stroke="#854D0E" strokeWidth={0.08} />
          <circle cx={j.x2} cy={j.y2} r={j.drill / 2} fill="#101812" />
        </g>
      ))}
    </g>

    {/* NON-PTH B.Cu SOLDER PADS (X-RAY RING) & PIN-1 SILKSCREEN */}
    <g>
      {components.map((comp) => {
        const pads = getLocalPads(comp.kind);
        return (
          <g key={`pads-${comp.ref}`} transform={`translate(${comp.x}, ${comp.y})`}>
            {pads.map((lp) => (
              <g key={lp.pin}>
                {lp.shape === 'rect' ? (
                  <>
                    <path
                      d={`M ${lp.lx - lp.size * 0.65} ${lp.ly - lp.size * 0.3} L ${lp.lx - lp.size * 0.65} ${lp.ly - lp.size * 0.65} L ${lp.lx - lp.size * 0.3} ${lp.ly - lp.size * 0.65}`}
                      fill="none"
                      stroke="rgba(241,245,249,0.75)"
                      strokeWidth={0.16}
                    />
                    <rect
                      x={lp.lx - lp.size / 2}
                      y={lp.ly - lp.size / 2}
                      width={lp.size}
                      height={lp.size}
                      rx={0.14}
                      fill="url(#goldPadGrad)"
                      opacity={0.78}
                      stroke="#854D0E"
                      strokeWidth={0.1}
                    />
                  </>
                ) : (
                  <circle
                    cx={lp.lx}
                    cy={lp.ly}
                    r={lp.size / 2}
                    fill="url(#goldPadGrad)"
                    opacity={0.78}
                    stroke="#854D0E"
                    strokeWidth={0.1}
                  />
                )}
                <circle cx={lp.lx} cy={lp.ly} r={lp.drill / 2} fill="#121A14" />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  </>
));
StaticNonPthPadsLayer.displayName = 'StaticNonPthPadsLayer';

export const PcbCanvas: React.FC<PcbCanvasProps> = React.memo(({
  state,
  signals,
  showTraces,
  onToggleTraces,
  showLabels: controlledShowLabels,
  onToggleLabels,
  locale = 'en',
  theme = 'dark',
  spotlightRefs,
  spotlightLabel,
  onClearSpotlight,
  externalTraceRequest,
  rackDockMode = 'bottom',
  rackVisible = true,
  onToggleRackDock,
  onToggleRackVisible,
  expandedHeight = false,
  onTogglePower,
  onToggleMode,
  onToggleDir,
  onManualStepPress,
  onManualStepRelease,
  onResetPress,
  onResetRelease,
  onChangeFreq,
}) => {
  const isAr = locale === 'ar';
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [probe, setProbe] = useState<ProbeInfo | null>(null);
  const [hoveredNet, setHoveredNet] = useState<string | null>(null);
  const [hoveredPadKey, setHoveredPadKey] = useState<string | null>(null);
  const [continuityMode, setContinuityMode] = useState<boolean>(false);
  const [continuityBeep, setContinuityBeep] = useState<boolean>(true);
  const [tracedNet, setTracedNet] = useState<TracedNetState | null>(null);
  const [ncNotice, setNcNotice] = useState<string | null>(null);
  const ncTimerRef = useRef<number | null>(null);
  const lastExternalTraceSeqRef = useRef<number>(0);
  const [rv1Hovered, setRv1Hovered] = useState<boolean>(false);
  const [internalShowLabels, setInternalShowLabels] = useState<boolean>(false);
  const [backdrop, setBackdrop] = useState<StageBackdrop>(() => (theme === 'light' ? 'blueprint' : 'slate'));
  const prevThemeRef = useRef<ThemeMode>(theme);
  const [showRulers, setShowRulers] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [cursorMm, setCursorMm] = useState<{ x: number; y: number } | null>(null);
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [isMultiTouch, setIsMultiTouch] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 960, h: 520 });

  const zoomRef = useRef<number>(zoom);
  const panRef = useRef<{ x: number; y: number }>(pan);
  const animRafRef = useRef<number | null>(null);
  const tapStartRef = useRef<{ pointerId: number; x: number; y: number; hadInteractive: boolean } | null>(null);

  zoomRef.current = zoom;
  panRef.current = pan;

  useEffect(() => {
    if (prevThemeRef.current !== theme) {
      prevThemeRef.current = theme;
      setBackdrop(theme === 'light' ? 'blueprint' : 'slate');
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (animRafRef.current !== null) {
        window.cancelAnimationFrame(animRafRef.current);
      }
      if (ncTimerRef.current !== null) {
        window.clearTimeout(ncTimerRef.current);
      }
    };
  }, []);

  const stageOuterRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const panDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    startDist: number;
    startZoom: number;
    midMmX: number;
    midMmY: number;
  } | null>(null);

  const showLabels = controlledShowLabels ?? internalShowLabels;
  const handleToggleLabels = useCallback(() => {
    if (onToggleLabels) {
      onToggleLabels();
    } else {
      setInternalShowLabels((v) => !v);
    }
  }, [onToggleLabels]);

  const spotlightSet = useMemo(() => new Set(spotlightRefs ?? []), [spotlightRefs]);

  // Exact 180x125mm component placement & 1-layer B.Cu (>=0.60mm) + Top Wire Jumpers routing (cached once)
  const components = useMemo(() => buildPlacedComponents(), []);
  const routeGeom = useMemo(() => routePcbGeometry(), []);
  const allPads = useMemo(() => {
    const nets = buildNetTable(components);
    return collectWorldPads(components, nets).filter((p) => !p.ref.startsWith('H'));
  }, [components]);

  const netContinuityIndex = useMemo(
    () => buildNetContinuityIndex(allPads, routeGeom.segments, routeGeom.vias, routeGeom.jumpers),
    [allPads, routeGeom]
  );

  const handleSelectContinuityNet = useCallback(
    (netName: string | null, sourcePin?: string) => {
      if (ncTimerRef.current !== null) {
        window.clearTimeout(ncTimerRef.current);
        ncTimerRef.current = null;
      }

      if (!netName) {
        setTracedNet(null);
        setNcNotice(null);
        return;
      }

      if (netName === '__NC__') {
        setTracedNet(null);
        setNcNotice(sourcePin ? `${sourcePin} · NC (Open Circuit)` : 'NC (Open Circuit)');
        if (continuityBeep) playContinuityBeep('open');
        ncTimerRef.current = window.setTimeout(() => {
          setNcNotice(null);
          ncTimerRef.current = null;
        }, 2400);
        return;
      }

      setNcNotice(null);
      setTracedNet((prev) => {
        // Clicking the exact same probed pin toggles the highlight off; clicking another pin on the same net confirms continuity with a beep
        if (prev && prev.netName === netName && (!sourcePin || prev.sourcePin === sourcePin)) {
          return null;
        }
        if (continuityBeep) {
          playContinuityBeep(netName === 'VCC' || netName === 'GND' ? 'rail' : 'signal');
        }
        return { netName, sourcePin };
      });
    },
    [continuityBeep]
  );

  const tracedNetInfo = useMemo(() => {
    if (!tracedNet) return null;
    return netContinuityIndex.get(tracedNet.netName) ?? null;
  }, [tracedNet, netContinuityIndex]);

  // Honor external "Trace Net" links triggered from the Engineering Manual (works in both 2D & 3D)
  useEffect(() => {
    if (!externalTraceRequest || externalTraceRequest.seq === lastExternalTraceSeqRef.current) {
      return;
    }
    lastExternalTraceSeqRef.current = externalTraceRequest.seq;
    if (ncTimerRef.current !== null) {
      window.clearTimeout(ncTimerRef.current);
      ncTimerRef.current = null;
    }
    setNcNotice(null);
    setContinuityMode(true);
    setTracedNet({
      netName: externalTraceRequest.netName,
      sourcePin: externalTraceRequest.sourcePin,
    });
    if (continuityBeep) {
      playContinuityBeep(
        externalTraceRequest.netName === 'VCC' || externalTraceRequest.netName === 'GND'
          ? 'rail'
          : 'signal'
      );
    }
  }, [externalTraceRequest, continuityBeep]);

  // Group routed bottom copper segments by netName for silky-smooth SVG rendering & instant net probing
  const groupedTracks = useMemo(() => {
    const bcu = new Map<string, { d: string; width: number }>();
    for (const seg of routeGeom.segments) {
      const existing = bcu.get(seg.netName);
      const part = `M${seg.x1} ${seg.y1}L${seg.x2} ${seg.y2}`;
      if (existing) {
        existing.d += part;
      } else {
        bcu.set(seg.netName, { d: part, width: seg.width });
      }
    }
    return {
      bcu: Array.from(bcu.entries()).map(([netName, data]) => ({ netName, ...data })),
      bcuMap: bcu,
    };
  }, [routeGeom]);

  // Track exact pixel geometry of the stage viewport so SVG viewBox & millimeter rulers align sub-pixel
  useEffect(() => {
    if (viewMode !== '2d') return;
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode, showRulers, isFullscreen, expandedHeight, rackDockMode, rackVisible]);

  // Track Fullscreen API state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement && document.fullscreenElement === stageOuterRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Compute mathematically calibrated viewBox (~88% default board fill with zero clipped pads or dimension ticks)
  const viewBoxGeom = useMemo(() => {
    const padX = 11.5;
    const padY = 8.5;
    const targetW = BOARD_W_MM + padX * 2; // 203mm (~88.7% horizontal fill)
    const targetH = BOARD_H_MM + padY * 2; // 142mm (~88.0% vertical fill)
    const containerAspect = Math.max(0.5, stageSize.w / Math.max(1, stageSize.h));
    const targetAspect = targetW / targetH;

    let baseW = targetW;
    let baseH = targetH;
    if (containerAspect > targetAspect) {
      baseH = targetH;
      baseW = targetH * containerAspect;
    } else {
      baseW = targetW;
      baseH = targetW / containerAspect;
    }

    const vbW = baseW / zoom;
    const vbH = baseH / zoom;
    const centerX = BOARD_W_MM / 2 + pan.x;
    const centerY = BOARD_H_MM / 2 + pan.y;
    const vbX = centerX - vbW / 2;
    const vbY = centerY - vbH / 2;

    return { baseW, baseH, vbX, vbY, vbW, vbH };
  }, [stageSize.w, stageSize.h, zoom, pan.x, pan.y]);

  const clampPan = useCallback(
    (nextPan: { x: number; y: number }, targetZoom: number) => {
      const zoomMargin = Math.max(0.22, 1 - 1 / Math.max(MIN_ZOOM, targetZoom));
      const maxPanX = (BOARD_W_MM / 2) * zoomMargin + 16;
      const maxPanY = (BOARD_H_MM / 2) * zoomMargin + 12;
      return {
        x: Math.max(-maxPanX, Math.min(maxPanX, nextPan.x)),
        y: Math.max(-maxPanY, Math.min(maxPanY, nextPan.y)),
      };
    },
    []
  );

  const cancelAnimation = useCallback(() => {
    if (animRafRef.current !== null) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  const animateViewTo = useCallback(
    (targetZoom: number, targetPan: { x: number; y: number }, durationMs = 210) => {
      cancelAnimation();
      const startZoom = zoomRef.current;
      const startPan = panRef.current;
      const clampedTargetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
      const clampedTargetPan = clampPan(targetPan, clampedTargetZoom);
      const t0 = performance.now();

      const step = (now: number) => {
        const raw = Math.min(1, (now - t0) / durationMs);
        const eased = 1 - Math.pow(1 - raw, 3);
        const nextZoom = startZoom + (clampedTargetZoom - startZoom) * eased;
        const nextPan = {
          x: startPan.x + (clampedTargetPan.x - startPan.x) * eased,
          y: startPan.y + (clampedTargetPan.y - startPan.y) * eased,
        };
        setZoom(nextZoom);
        setPan(nextPan);
        if (raw < 1) {
          animRafRef.current = window.requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
          setZoom(clampedTargetZoom);
          setPan(clampedTargetPan);
        }
      };

      animRafRef.current = window.requestAnimationFrame(step);
    },
    [cancelAnimation, clampPan]
  );

  const handleFitBoard = useCallback(() => {
    animateViewTo(1, { x: 0, y: 0 }, 220);
  }, [animateViewTo]);

  const handleStepZoom = useCallback(
    (delta: number) => {
      const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round((zoomRef.current + delta) * 20) / 20));
      animateViewTo(next, panRef.current, 160);
    },
    [animateViewTo]
  );

  const handleToggleFullscreen = useCallback(() => {
    const el = stageOuterRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts: '0' Fit Board, 'C' Continuity Mode, 'Escape' Clear Traced Net
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '0' && viewMode === '2d') {
        handleFitBoard();
      } else if ((e.key === 'c' || e.key === 'C') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        setContinuityMode((v) => !v);
      } else if (e.key === 'Escape') {
        if (tracedNet) {
          setTracedNet(null);
          setNcNotice(null);
        } else if (continuityMode) {
          setContinuityMode(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleFitBoard, viewMode, tracedNet, continuityMode]);

  // Smooth wheel-zoom centered on cursor (0.85x to 5.0x)
  useEffect(() => {
    if (viewMode !== '2d') return;
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimation();
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const fx = (e.clientX - rect.left) / rect.width;
      const fy = (e.clientY - rect.top) / rect.height;

      const zoomFactor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(zoom * zoomFactor * 100) / 100));
      if (nextZoom === zoom) return;

      // Millimeter coordinate currently under cursor
      const mmX = viewBoxGeom.vbX + fx * viewBoxGeom.vbW;
      const mmY = viewBoxGeom.vbY + fy * viewBoxGeom.vbH;

      const nextVbW = viewBoxGeom.baseW / nextZoom;
      const nextVbH = viewBoxGeom.baseH / nextZoom;

      // Solve next center so mmX, mmY remains directly beneath the cursor
      const nextCenterX = mmX - (fx - 0.5) * nextVbW;
      const nextCenterY = mmY - (fy - 0.5) * nextVbH;

      const nextPan = clampPan(
        { x: nextCenterX - BOARD_W_MM / 2, y: nextCenterY - BOARD_H_MM / 2 },
        nextZoom
      );

      setZoom(nextZoom);
      setPan(nextPan);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [viewMode, zoom, viewBoxGeom, clampPan, cancelAnimation]);

  const handleStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element | null)?.closest('[data-pcb-interactive="true"]')) return;
    const el = viewportRef.current;
    if (!el) return;

    if (zoomRef.current >= 2.2) {
      handleFitBoard();
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    const targetZoom = 2.4;
    const mmX = viewBoxGeom.vbX + fx * viewBoxGeom.vbW;
    const mmY = viewBoxGeom.vbY + fy * viewBoxGeom.vbH;
    const nextVbW = viewBoxGeom.baseW / targetZoom;
    const nextVbH = viewBoxGeom.baseH / targetZoom;
    const nextCenterX = mmX - (fx - 0.5) * nextVbW;
    const nextCenterY = mmY - (fy - 0.5) * nextVbH;

    animateViewTo(
      targetZoom,
      { x: nextCenterX - BOARD_W_MM / 2, y: nextCenterY - BOARD_H_MM / 2 },
      230
    );
  };

  // Prevent native browser pinch-zoom on mobile when two fingers pinch the 2D PCB stage
  useEffect(() => {
    if (viewMode !== '2d') return;
    const el = viewportRef.current;
    if (!el) return;
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length >= 2 || zoomRef.current > 1.02) {
        e.preventDefault();
      }
    };
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => el.removeEventListener('touchmove', onTouchMove);
  }, [viewMode]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const hadInteractive = Boolean((e.target as Element | null)?.closest('[data-pcb-interactive="true"]'));

    // Handle multi-touch pinch-to-zoom and zoom-aware one-finger pan without blocking page scroll at 1x
    if (e.pointerType === 'touch') {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activeTouchesRef.current.size === 2) {
        cancelAnimation();
        panDragRef.current = null;
        tapStartRef.current = null;
        setIsPanning(false);
        setIsMultiTouch(true);
        const pts = Array.from(activeTouchesRef.current.values());
        const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const el = viewportRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          const fx = (midX - rect.left) / Math.max(1, rect.width);
          const fy = (midY - rect.top) / Math.max(1, rect.height);
          pinchRef.current = {
            startDist: dist,
            startZoom: zoomRef.current,
            midMmX: viewBoxGeom.vbX + fx * viewBoxGeom.vbW,
            midMmY: viewBoxGeom.vbY + fy * viewBoxGeom.vbH,
          };
        }
        return;
      }

      if (activeTouchesRef.current.size === 1) {
        tapStartRef.current = {
          pointerId: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          hadInteractive,
        };
        if (!continuityMode && hadInteractive) return;
        // At 1x fit zoom, allow native vertical page scroll instead of trapping single-finger swipe
        if (zoomRef.current <= 1.02) return;
        cancelAnimation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failures
        }
        panDragRef.current = {
          pointerId: e.pointerId,
          startClientX: e.clientX,
          startClientY: e.clientY,
          startPanX: pan.x,
          startPanY: pan.y,
          moved: false,
        };
      }
      return;
    }

    const isMiddle = e.button === 1;
    const isLeft = e.button === 0;
    if (!isMiddle && !isLeft) return;
    if (isLeft) {
      tapStartRef.current = {
        pointerId: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        hadInteractive,
      };
    }
    // Never steal clicks from interactive PCB switches, pushbuttons, or trimmer RV1 (unless Continuity Mode is active)
    if (isLeft && !continuityMode && hadInteractive) return;
    if (isMiddle) e.preventDefault();
    cancelAnimation();
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      moved: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      if (activeTouchesRef.current.has(e.pointerId)) {
        activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activeTouchesRef.current.size === 2 && pinchRef.current) {
        const el = viewportRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const pts = Array.from(activeTouchesRef.current.values());
        const dist = Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const fx = (midX - rect.left) / Math.max(1, rect.width);
        const fy = (midY - rect.top) / Math.max(1, rect.height);

        const nextZoom = Math.max(
          MIN_ZOOM,
          Math.min(MAX_ZOOM, Math.round(pinchRef.current.startZoom * (dist / pinchRef.current.startDist) * 100) / 100)
        );
        const nextVbW = viewBoxGeom.baseW / nextZoom;
        const nextVbH = viewBoxGeom.baseH / nextZoom;
        const nextCenterX = pinchRef.current.midMmX - (fx - 0.5) * nextVbW;
        const nextCenterY = pinchRef.current.midMmY - (fy - 0.5) * nextVbH;
        const nextPan = clampPan(
          { x: nextCenterX - BOARD_W_MM / 2, y: nextCenterY - BOARD_H_MM / 2 },
          nextZoom
        );
        setZoom(nextZoom);
        setPan(nextPan);
        return;
      }
    } else if (showRulers) {
      const el = viewportRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const fx = (e.clientX - rect.left) / rect.width;
          const fy = (e.clientY - rect.top) / rect.height;
          const mmX = viewBoxGeom.vbX + fx * viewBoxGeom.vbW;
          const mmY = viewBoxGeom.vbY + fy * viewBoxGeom.vbH;
          setCursorMm({ x: mmX, y: mmY });
        }
      }
    }

    const drag = panDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dxPx = e.clientX - drag.startClientX;
    const dyPx = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dxPx, dyPx) < 3) return;
    drag.moved = true;
    if (!isPanning) setIsPanning(true);

    const mmPerPxX = viewBoxGeom.vbW / Math.max(1, stageSize.w);
    const mmPerPxY = viewBoxGeom.vbH / Math.max(1, stageSize.h);
    const nextPan = clampPan(
      {
        x: drag.startPanX - dxPx * mmPerPxX,
        y: drag.startPanY - dyPx * mmPerPxY,
      },
      zoom
    );
    setPan(nextPan);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const tapStart = tapStartRef.current;
    const isSameTap = Boolean(tapStart && tapStart.pointerId === e.pointerId);
    const tapMoved = isSameTap && tapStart ? Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) : 999;

    if (e.pointerType === 'touch') {
      activeTouchesRef.current.delete(e.pointerId);
      if (activeTouchesRef.current.size < 2) {
        pinchRef.current = null;
        setIsMultiTouch(false);
      }
    }
    if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      panDragRef.current = null;
      setIsPanning(false);
    }
    if (isSameTap) {
      tapStartRef.current = null;
      // Non-drag click/tap on 2D PCB stage -> Click-to-Trace net continuity!
      if (tapMoved <= 6 && (continuityMode || !tapStart?.hadInteractive)) {
        const el = viewportRef.current;
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const fx = (e.clientX - rect.left) / rect.width;
            const fy = (e.clientY - rect.top) / rect.height;
            const mmX = viewBoxGeom.vbX + fx * viewBoxGeom.vbW;
            const mmY = viewBoxGeom.vbY + fy * viewBoxGeom.vbH;
            const feat = pickNearestNetFeature(
              mmX,
              mmY,
              allPads,
              routeGeom.vias,
              routeGeom.segments,
              'B.Cu',
              routeGeom.jumpers
            );
            if (feat) {
              if (feat.netName) {
                handleSelectContinuityNet(feat.netName, feat.sourcePin);
              } else if (feat.kind === 'pad' && continuityMode) {
                handleSelectContinuityNet('__NC__', feat.sourcePin);
              }
            } else if (tracedNet) {
              handleSelectContinuityNet(null);
            }
          }
        }
      }
    }
  };

  // Potentiometer rotation angle (-135 deg at 0.5Hz to +135 deg at 10Hz)
  const potAngle = -135 + ((state.freqHz - 0.5) / 9.5) * 270;

  const boardHeaderSilk = '0/100 BCD UP/DOWN COUNTER · MUHAMMAD MAHRAN (TH-3/4260005)';

  const getTrackColor = (netName: string, isJumper = false): string => {
    if (!showTraces) {
      return isJumper ? '#CBD5E1' : '#26532D';
    }
    const sig = getNetSignal(netName, state, signals);
    switch (sig) {
      case 'HIGH':
        return isJumper ? '#F87171' : '#EF4444';
      case 'LOW':
        return isJumper ? '#60A5FA' : '#3B82F6';
      case 'CLK':
        return '#FACC15';
      case 'OFF':
      default:
        return isJumper ? '#64748B' : '#334155';
    }
  };

  // Dynamic calibrated millimeter tick arrays for Top (0..180mm) and Left (0..125mm) CAD rulers
  const rulerTicks = useMemo(() => {
    const stepMm = zoom >= 2.2 ? 1 : zoom >= 1.35 ? 2 : 5;
    const majorStep = zoom >= 2.8 ? 5 : zoom >= 1.6 ? 10 : 20;

    const minX = Math.floor(viewBoxGeom.vbX / stepMm) * stepMm;
    const maxX = Math.ceil((viewBoxGeom.vbX + viewBoxGeom.vbW) / stepMm) * stepMm;
    const topTicks: Array<{ mm: number; px: number; major: boolean; mid: boolean; inBoard: boolean; label: boolean }> = [];
    for (let mm = minX; mm <= maxX; mm += stepMm) {
      const px = ((mm - viewBoxGeom.vbX) / viewBoxGeom.vbW) * stageSize.w;
      if (px < -2 || px > stageSize.w + 2) continue;
      const inBoard = mm >= 0 && mm <= BOARD_W_MM;
      const major = mm % majorStep === 0 || mm === 0 || mm === BOARD_W_MM;
      const mid = !major && mm % 5 === 0;
      const label = inBoard && (mm % majorStep === 0 || mm === BOARD_W_MM);
      topTicks.push({ mm, px, major, mid, inBoard, label });
    }

    const minY = Math.floor(viewBoxGeom.vbY / stepMm) * stepMm;
    const maxY = Math.ceil((viewBoxGeom.vbY + viewBoxGeom.vbH) / stepMm) * stepMm;
    const leftTicks: Array<{ mm: number; px: number; major: boolean; mid: boolean; inBoard: boolean; label: boolean }> = [];
    for (let mm = minY; mm <= maxY; mm += stepMm) {
      const px = ((mm - viewBoxGeom.vbY) / viewBoxGeom.vbH) * stageSize.h;
      if (px < -2 || px > stageSize.h + 2) continue;
      const inBoard = mm >= 0 && mm <= BOARD_H_MM;
      const major = mm % majorStep === 0 || mm === 0 || mm === BOARD_H_MM;
      const mid = !major && mm % 5 === 0;
      const label = inBoard && (mm % majorStep === 0 || mm === BOARD_H_MM);
      leftTicks.push({ mm, px, major, mid, inBoard, label });
    }

    return { topTicks, leftTicks };
  }, [viewBoxGeom, stageSize.w, stageSize.h, zoom]);

  const cursorPx = useMemo(() => {
    if (!cursorMm) return null;
    return {
      x: ((cursorMm.x - viewBoxGeom.vbX) / viewBoxGeom.vbW) * stageSize.w,
      y: ((cursorMm.y - viewBoxGeom.vbY) / viewBoxGeom.vbH) * stageSize.h,
    };
  }, [cursorMm, viewBoxGeom, stageSize.w, stageSize.h]);

  const isLightStage = backdrop === 'blueprint';

  const backdropOptions: Array<{ id: StageBackdrop; labelEn: string; labelAr: string; swatch: string }> = [
    { id: 'slate', labelEn: 'Studio Slate', labelAr: 'استوديو', swatch: 'bg-[#9CA3BF]' },
    { id: 'esd', labelEn: 'ESD Mat', labelAr: 'بساط ESD', swatch: 'bg-[#172633]' },
    { id: 'obsidian', labelEn: 'Obsidian', labelAr: 'أوبسيديان', swatch: 'bg-[#0A0D13]' },
    { id: 'blueprint', labelEn: 'Blueprint', labelAr: 'مخطط', swatch: 'bg-[#E5E7EB]' },
  ];

  return (
    <div ref={stageOuterRef} className={`relative w-full flex flex-col ${isFullscreen ? 'h-screen bg-[#F6F7F9] dark:bg-[#0B0E14]' : ''}`}>
      <div
        className={`relative w-full overflow-hidden border border-slate-200 dark:border-white/[0.09] bg-white dark:bg-[#0D1119] shadow-xs dark:shadow-none flex flex-col transition-colors duration-200 ${
          isFullscreen ? 'flex-1 rounded-none border-0' : 'rounded-[4px]'
        }`}
      >
        {/* Ultra-Slim 36px Hardware Photography Stage Header Bar (mobile-clean, desktop unchanged) */}
        <div className="h-10 sm:h-9 min-h-[40px] sm:min-h-[36px] flex items-center justify-between gap-2 px-2.5 sm:px-3 bg-slate-50 dark:bg-[#11151E] border-b border-slate-200 dark:border-white/[0.08] overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 shrink-0 whitespace-nowrap">
            <span className="font-display text-[12px] text-slate-900 dark:text-slate-100 font-semibold whitespace-nowrap">
              {isAr ? 'لوحة PCB' : 'PCB Stage'}
            </span>
            <span className="hairline-sep hidden sm:inline-block" aria-hidden="true" />
            <span className="tech-ltr text-[11px] font-mono text-slate-700 dark:text-slate-300 hidden sm:inline">180 × 125 mm</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="tech-ltr text-[11px] font-mono hidden lg:inline">{components.length} THT</span>

            {/* Real-time CAD cursor coordinate readout (2D mode) */}
            {viewMode === '2d' && showRulers && (
              <>
                <span className="hairline-sep hidden md:inline-block" aria-hidden="true" />
                <span
                  dir="ltr"
                  className="hidden md:inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300"
                >
                  <span className="text-slate-500">X:</span>
                  <span className="w-[46px] text-right text-amber-700 dark:text-amber-300 font-medium">
                    {cursorMm ? `${cursorMm.x.toFixed(1)}` : '—'}
                  </span>
                  <span className="text-slate-400 dark:text-slate-600">·</span>
                  <span className="text-slate-500">Y:</span>
                  <span className="w-[44px] text-right text-amber-700 dark:text-amber-300 font-medium">
                    {cursorMm ? `${cursorMm.y.toFixed(1)}` : '—'}
                  </span>
                  <span className="text-slate-500">mm</span>
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
            {spotlightSet.size > 0 && (
              <div className="flex items-center gap-1.5 type-micro text-amber-700 dark:text-amber-300 border-e border-slate-200 dark:border-white/[0.08] pe-2">
                <span className="truncate max-w-[110px] sm:max-w-[140px] tech-ltr">
                  {spotlightLabel || Array.from(spotlightSet).slice(0, 3).join(', ')}
                </span>
                {onClearSpotlight && (
                  <button
                    type="button"
                    onClick={onClearSpotlight}
                    className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'مسح' : 'Clear'}
                  </button>
                )}
              </div>
            )}

            {/* 2D Photo / 3D Board Inspector View Switcher */}
            <div
              role="group"
              aria-label={isAr ? 'وضع العرض 2D أو 3D' : '2D or 3D Board View'}
              className="inline-flex items-center h-7 sm:h-6 rounded-[2px] bg-slate-200/80 dark:bg-[#080B10] border border-slate-300 dark:border-white/[0.08] p-[2px]"
            >
              <button
                type="button"
                onClick={() => {
                  setProbe(null);
                  setViewMode('2d');
                }}
                aria-pressed={viewMode === '2d'}
                title={isAr ? 'العرض ثنائي الأبعاد عالي الدقة' : '2D Photography-Grade View'}
                className={`inline-flex items-center gap-1 h-full px-2 rounded-[1px] font-mono text-[10.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === '2d'
                    ? 'bg-white dark:bg-[#252B37] text-slate-900 dark:text-slate-100 font-semibold shadow-2xs dark:shadow-none'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="sm:hidden">2D</span>
                <span className="hidden sm:inline">{isAr ? '2D صورة' : '2D Photo'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProbe(null);
                  setViewMode('3d');
                }}
                aria-pressed={viewMode === '3d'}
                title={isAr ? 'فحص اللوحة ثلاثية الأبعاد والجانب الخلفي' : 'Interactive 3D PCB & Back Solder Inspector'}
                className={`inline-flex items-center gap-1 h-full px-2 rounded-[1px] font-mono text-[10.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Box className="w-3 h-3 shrink-0" />
                <span className="sm:hidden">3D</span>
                <span className="hidden sm:inline">{isAr ? '3D فحص' : '3D Inspect'}</span>
              </button>
            </div>

            {/* Live Copper Traces Toggle [T] */}
            {onToggleTraces && (
              <button
                type="button"
                onClick={onToggleTraces}
                aria-pressed={showTraces}
                title={isAr ? 'تبديل المسارات النحاسية الحية [T]' : 'Toggle Live Copper Traces [T]'}
                className={`inline-flex items-center gap-1 h-7 sm:h-6 px-2 rounded-[2px] border font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showTraces
                    ? 'bg-amber-50 dark:bg-[#1D2432] text-amber-800 dark:text-amber-300 border-amber-500/50 dark:border-amber-500/40 font-semibold'
                    : 'bg-white dark:bg-[#0A0D14] text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/[0.08] hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Activity className="w-3 h-3 shrink-0" />
                <span>{isAr ? 'المسارات' : 'Traces'}</span>
              </button>
            )}

            {/* Click-to-Trace Net Continuity Mode Toggle [C] */}
            <button
              type="button"
              onClick={() => setContinuityMode((v) => !v)}
              aria-pressed={continuityMode}
              title={
                isAr
                  ? 'وضع فحص الاستمرارية [C] — انقر أي طرف أو وصلة سلك أو مسار B.Cu لإضاءة الشبكة الكاملة'
                  : 'Net Continuity Probe [C] — Click any pin, pad, wire jumper, or B.Cu trace to illuminate full net'
              }
              className={`inline-flex items-center gap-1 h-7 sm:h-6 px-2 rounded-[2px] border font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                continuityMode || tracedNet
                  ? 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/60 dark:border-cyan-400/50 font-semibold'
                  : 'bg-white dark:bg-[#0A0D14] text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/[0.08] hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Zap className="w-3 h-3 shrink-0" />
              <span className="sm:hidden">{isAr ? 'فحص' : 'Trace'}</span>
              <span className="hidden sm:inline">{isAr ? 'توصيل' : 'Continuity'}</span>
            </button>

            {/* Reference Designator Labels toggle [L] */}
            <button
              type="button"
              onClick={handleToggleLabels}
              aria-pressed={showLabels}
              title={isAr ? 'تبديل تسميات القطع [L]' : 'Toggle Silkscreen Labels [L]'}
              className={`inline-flex items-center h-7 sm:h-6 px-2 rounded-[2px] border font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showLabels
                  ? 'bg-amber-50 dark:bg-[#1D2432] text-amber-800 dark:text-amber-300 border-amber-500/50 dark:border-amber-500/40 font-semibold'
                  : 'bg-white dark:bg-[#0A0D14] text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/[0.08] hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {isAr ? 'الرموز' : 'Labels'}
            </button>

            {/* Mobile-only quick Fullscreen button right in stage toolbar */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen stage'}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Stage'}
              className="sm:hidden inline-flex items-center justify-center h-7 w-7 rounded-[2px] border border-slate-300 dark:border-white/[0.08] bg-white dark:bg-[#0A0D14] text-slate-600 dark:text-slate-300 shrink-0 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            {/* Toggleable CAD Millimeter Rulers button (2D mode only) */}
            {viewMode === '2d' && (
              <button
                type="button"
                onClick={() => setShowRulers((v) => !v)}
                aria-pressed={showRulers}
                title={isAr ? 'إظهار أو إخفاء مساطر المليمتر' : 'Toggle Calibrated mm Rulers'}
                className={`hidden sm:inline-flex items-center gap-1 h-6 px-2 rounded-[2px] border font-mono text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showRulers
                    ? 'bg-amber-50 dark:bg-[#1D2432] text-amber-800 dark:text-amber-300 border-amber-500/50 dark:border-amber-500/40 font-semibold'
                    : 'bg-white dark:bg-[#0A0D14] text-slate-600 dark:text-slate-400 border-slate-300 dark:border-white/[0.08] hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Ruler className="w-3 h-3 shrink-0" />
                <span>{isAr ? 'المساطر' : 'Rulers'}</span>
              </button>
            )}

            <span className="hairline-sep h-3.5 hidden sm:inline-block" aria-hidden="true" />

            {/* 4 Curated Studio Surface Backdrop Switcher */}
            <div
              role="group"
              aria-label={isAr ? 'خلفيات الاستوديو' : 'Studio surface backdrops'}
              className="hidden sm:inline-flex items-center h-6 rounded-[2px] bg-slate-200/80 dark:bg-[#080B10] border border-slate-300 dark:border-white/[0.08] p-[2px]"
            >
              {backdropOptions.map((opt) => {
                const active = backdrop === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBackdrop(opt.id)}
                    className={`inline-flex items-center gap-1 h-full px-1.5 rounded-[1px] font-mono text-[10.5px] transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#252B37] text-slate-900 dark:text-slate-100 font-semibold shadow-2xs dark:shadow-none'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-[1px] border border-slate-400/50 dark:border-white/20 shrink-0 ${opt.swatch}`}
                    />
                    <span className="hidden sm:inline">{isAr ? opt.labelAr : opt.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {(onToggleRackDock || onToggleRackVisible) && (
              <>
                <span className="hairline-sep h-3.5 hidden sm:inline-block" aria-hidden="true" />
                {onToggleRackDock && rackVisible && (
                  <button
                    type="button"
                    onClick={onToggleRackDock}
                    title={
                      rackDockMode === 'right'
                        ? isAr
                          ? 'تثبيت لوحة التحكم بالأسفل'
                          : 'Dock Control Rack at Bottom'
                        : isAr
                          ? 'تثبيت لوحة التحكم على اليمين'
                          : 'Dock Control Rack on Right'
                    }
                    className="hidden xl:inline-flex items-center gap-1 h-6 px-2 rounded-[2px] border border-slate-300 dark:border-white/[0.08] bg-white dark:bg-[#0A0D14] text-slate-600 dark:text-slate-300 hover:border-amber-500/50 hover:text-slate-900 dark:hover:text-slate-100 font-mono text-[10.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {rackDockMode === 'right' ? (
                      <PanelBottom className="w-3 h-3 shrink-0" />
                    ) : (
                      <PanelRight className="w-3 h-3 shrink-0" />
                    )}
                    <span>{rackDockMode === 'right' ? 'Bottom' : 'Side Rail'}</span>
                  </button>
                )}

                {onToggleRackVisible && (
                  <button
                    type="button"
                    onClick={onToggleRackVisible}
                    aria-pressed={!rackVisible}
                    title={
                      rackVisible
                        ? isAr
                          ? 'إخفاء لوحة التحكم [H]'
                          : 'Hide Instrument Rack [H]'
                        : isAr
                          ? 'إظهار لوحة التحكم [H]'
                          : 'Show Instrument Rack [H]'
                    }
                    className={`hidden sm:inline-flex items-center gap-1 h-6 px-2 rounded-[2px] border font-mono text-[10.5px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      !rackVisible
                        ? 'bg-amber-50 dark:bg-[#1D2432] text-amber-800 dark:text-amber-300 border-amber-500/50 dark:border-amber-500/40 font-semibold'
                        : 'bg-white dark:bg-[#0A0D14] text-slate-600 dark:text-slate-300 border-slate-300 dark:border-white/[0.08] hover:border-amber-500/50 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {rackVisible ? <EyeOff className="w-3 h-3 shrink-0" /> : <Eye className="w-3 h-3 shrink-0" />}
                    <span>
                      {isAr
                        ? rackVisible
                          ? 'إخفاء اللوحة [H]'
                          : 'إظهار اللوحة [H]'
                        : rackVisible
                          ? 'Hide Rack [H]'
                          : 'Show Rack [H]'}
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Precision CAD Stage Body: 3D FR-4 Inspector OR 2D Calibrated Rulers + Interactive SVG Viewport */}
        {viewMode === '3d' ? (
          <div
            className={`relative w-full ${
              isFullscreen
                ? 'flex-1 min-h-0'
                : expandedHeight
                  ? 'h-[46dvh] min-h-[290px] max-h-[420px] sm:max-h-none sm:h-[clamp(500px,calc(100vh-132px),920px)]'
                  : 'h-[46dvh] min-h-[290px] max-h-[420px] sm:max-h-none sm:h-[clamp(460px,68vh,840px)]'
            }`}
          >
            <Suspense
              fallback={
                <div
                  className={`w-full h-full flex flex-col items-center justify-center gap-2 font-mono text-xs ${
                    isLightStage ? 'bg-[#E6E9EF] text-slate-700' : 'bg-[#111922] text-slate-300'
                  }`}
                >
                  <Box className="w-5 h-5 text-amber-500" />
                  <span>{isAr ? 'جارٍ تهيئة عارض PCB ثلاثي الأبعاد…' : 'Initializing 3D FR-4 PCB Inspector…'}</span>
                </div>
              }
            >
              <PcbBoardInspector3D
                state={state}
                signals={signals}
                showTraces={showTraces}
                showLabels={showLabels}
                backdrop={backdrop}
                locale={locale}
                spotlightRefs={spotlightRefs}
                continuityMode={continuityMode}
                tracedNet={tracedNet}
                onSelectContinuityNet={handleSelectContinuityNet}
                isFullscreen={isFullscreen}
                onToggleFullscreen={handleToggleFullscreen}
                onProbeChange={setProbe}
                onTogglePower={onTogglePower}
                onToggleMode={onToggleMode}
                onToggleDir={onToggleDir}
                onManualStepPress={onManualStepPress}
                onManualStepRelease={onManualStepRelease}
                onResetPress={onResetPress}
                onResetRelease={onResetRelease}
                onChangeFreq={onChangeFreq}
              />
            </Suspense>

            {/* Shared Floating Net Continuity HUD Overlay for 3D Inspector (solid surface, zero backdrop-blur over WebGL) */}
            {(tracedNet || continuityMode || ncNotice) && (
              <div
                dir="ltr"
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute top-2.5 sm:top-3 left-2.5 sm:left-3 z-20 max-w-[calc(100%-20px)] sm:max-w-[540px] rounded-[3px] border px-2.5 py-1.5 font-mono text-[11px] select-none ${
                  isLightStage
                    ? 'bg-white/95 border-cyan-600/50 text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.14)]'
                    : 'bg-[#0C121C]/95 border-cyan-400/45 text-slate-100 shadow-[0_4px_16px_rgba(0,0,0,0.6)]'
                }`}
              >
                {tracedNet && tracedNetInfo ? (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-600 dark:text-cyan-300 shrink-0">
                      <Zap className="w-3 h-3 shrink-0" />
                      <span>{tracedNet.netName}</span>
                    </span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-amber-700 dark:text-amber-300 font-medium truncate max-w-[220px] sm:max-w-[290px]">
                      {formatContinuityPinChain(tracedNetInfo, tracedNet.sourcePin, 5)}
                    </span>
                    <span className="hidden sm:inline text-slate-500 dark:text-slate-400 text-[10px]">
                      ({tracedNetInfo.pads.length}p{tracedNetInfo.jumpers.length > 0 ? ` · ${tracedNetInfo.jumpers.length}j` : ''} · {tracedNetInfo.layerSummary})
                    </span>
                    <div className="flex items-center gap-1 ms-auto">
                      <button
                        type="button"
                        onClick={() => setContinuityBeep((b) => !b)}
                        title={continuityBeep ? 'Mute continuity beep' : 'Enable continuity beep'}
                        className={`h-6 w-6 inline-flex items-center justify-center rounded-[2px] border transition-colors cursor-pointer ${
                          continuityBeep
                            ? 'border-cyan-500/40 text-cyan-600 dark:text-cyan-300 bg-cyan-500/10'
                            : 'border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        {continuityBeep ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectContinuityNet(null)}
                        title="Clear traced net [Esc]"
                        className="h-6 w-6 inline-flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : ncNotice ? (
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
                    <Zap className="w-3 h-3 shrink-0" />
                    <span>{ncNotice}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-300 font-semibold shrink-0">
                      <Zap className="w-3 h-3" />
                      <span>{isAr ? 'فحص التوصيل' : 'Continuity'}</span>
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 truncate">
                      {isAr ? 'انقر أي طرف أو وصلة سلك أو مسار B.Cu (الأمام أو الخلف)' : 'Click any IC pin, solder pad, wire jumper, or B.Cu trace (Front/Back)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setContinuityBeep((b) => !b)}
                      title={continuityBeep ? 'Mute continuity beep' : 'Enable continuity beep'}
                      className={`h-6 w-6 inline-flex items-center justify-center rounded-[2px] border shrink-0 cursor-pointer ${
                        continuityBeep
                          ? 'border-cyan-500/40 text-cyan-600 dark:text-cyan-300 bg-cyan-500/10'
                          : 'border-slate-300 dark:border-slate-700 text-slate-400'
                      }`}
                    >
                      {continuityBeep ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setContinuityMode(false)}
                      title="Exit continuity mode [Esc]"
                      className="h-6 w-6 inline-flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
        <div
          dir="ltr"
          className={`relative grid w-full ${
            showRulers ? 'grid-cols-[26px_1fr] grid-rows-[22px_1fr]' : 'grid-cols-1 grid-rows-1'
          } ${
            isFullscreen
              ? 'flex-1 min-h-0'
              : expandedHeight
                ? 'h-[46dvh] min-h-[290px] max-h-[420px] sm:max-h-none sm:h-[clamp(500px,calc(100vh-132px),920px)]'
                : 'h-[46dvh] min-h-[290px] max-h-[420px] sm:max-h-none sm:h-[clamp(460px,68vh,840px)]'
          }`}
        >
          {/* Corner Origin Plate (mm) */}
          {showRulers && (
            <div
              className={`flex items-center justify-center font-mono text-[8.5px] tracking-wider border-b border-r select-none ${
                isLightStage
                  ? 'bg-[#E5E7EB] text-slate-600 border-slate-300'
                  : 'bg-[#0C1017] text-slate-500 border-white/[0.08]'
              }`}
            >
              mm
            </div>
          )}

          {/* Top Horizontal Calibrated Millimeter Ruler (0 mm -> 180 mm) */}
          {showRulers && (
            <div
              className={`relative overflow-hidden border-b select-none ${
                isLightStage
                  ? 'bg-[#ECEEF2] border-slate-300'
                  : 'bg-[#0E121B] border-white/[0.08]'
              }`}
            >
              <svg width={stageSize.w} height={22} className="block w-full h-full">
                {rulerTicks.topTicks.map((t) => (
                  <g key={`tx-${t.mm}`}>
                    <line
                      x1={t.px}
                      y1={t.major ? 10 : t.mid ? 14 : 17}
                      x2={t.px}
                      y2={22}
                      stroke={
                        t.inBoard
                          ? isLightStage
                            ? t.major
                              ? '#334155'
                              : '#94A3B8'
                            : t.major
                              ? '#94A3B8'
                              : '#475569'
                          : isLightStage
                            ? '#CBD5E1'
                            : '#1E293B'
                      }
                      strokeWidth={t.major ? 0.9 : 0.65}
                    />
                    {t.label && (
                      <text
                        x={t.px + 2.5}
                        y={9}
                        fill={isLightStage ? '#334155' : '#94A3B8'}
                        fontSize={8.5}
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {t.mm}
                      </text>
                    )}
                  </g>
                ))}

                {/* Dynamic amber cursor tracking needle */}
                {cursorPx && cursorPx.x >= 0 && cursorPx.x <= stageSize.w && (
                  <g>
                    <line x1={cursorPx.x} y1={0} x2={cursorPx.x} y2={22} stroke="#F59E0B" strokeWidth={1.1} />
                    <polygon
                      points={`${cursorPx.x - 3},0 ${cursorPx.x + 3},0 ${cursorPx.x},4`}
                      fill="#F59E0B"
                    />
                  </g>
                )}
              </svg>
            </div>
          )}

          {/* Left Vertical Calibrated Millimeter Ruler (0 mm -> 125 mm) */}
          {showRulers && (
            <div
              className={`relative overflow-hidden border-r select-none ${
                isLightStage
                  ? 'bg-[#ECEEF2] border-slate-300'
                  : 'bg-[#0E121B] border-white/[0.08]'
              }`}
            >
              <svg width={26} height={stageSize.h} className="block w-full h-full">
                {rulerTicks.leftTicks.map((t) => (
                  <g key={`ty-${t.mm}`}>
                    <line
                      x1={t.major ? 14 : t.mid ? 18 : 21}
                      y1={t.px}
                      x2={26}
                      y2={t.px}
                      stroke={
                        t.inBoard
                          ? isLightStage
                            ? t.major
                              ? '#334155'
                              : '#94A3B8'
                            : t.major
                              ? '#94A3B8'
                              : '#475569'
                          : isLightStage
                            ? '#CBD5E1'
                            : '#1E293B'
                      }
                      strokeWidth={t.major ? 0.9 : 0.65}
                    />
                    {t.label && (
                      <text
                        x={11.5}
                        y={t.px + 2.5}
                        textAnchor="end"
                        fill={isLightStage ? '#334155' : '#94A3B8'}
                        fontSize={8}
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {t.mm}
                      </text>
                    )}
                  </g>
                ))}

                {/* Dynamic amber cursor tracking needle */}
                {cursorPx && cursorPx.y >= 0 && cursorPx.y <= stageSize.h && (
                  <g>
                    <line x1={0} y1={cursorPx.y} x2={26} y2={cursorPx.y} stroke="#F59E0B" strokeWidth={1.1} />
                    <polygon
                      points={`0,${cursorPx.y - 3} 0,${cursorPx.y + 3} 4,${cursorPx.y}`}
                      fill="#F59E0B"
                    />
                  </g>
                )}
              </svg>
            </div>
          )}

          {/* Main Interactive 180x125mm Photorealistic PCB Viewport */}
          <div
            ref={viewportRef}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            onDoubleClick={handleStageDoubleClick}
            onAuxClick={(e) => {
              if (e.button === 1) e.preventDefault();
            }}
            onPointerLeave={() => {
              setCursorMm(null);
              setIsPanning(false);
            }}
            className={`relative w-full h-full overflow-hidden select-none ${
              zoom > 1.02 || isMultiTouch ? 'touch-none' : 'touch-pan-y'
            } ${
              isPanning ? 'cursor-grabbing' : 'cursor-crosshair'
            }`}
          >
            <svg
              direction="ltr"
              viewBox={`${viewBoxGeom.vbX} ${viewBoxGeom.vbY} ${viewBoxGeom.vbW} ${viewBoxGeom.vbH}`}
              preserveAspectRatio="none"
              className="w-full h-full block select-none"
              role="img"
              aria-label="Photorealistic 2D Top-Down 0 to 100 Up/Down Counter PCB Simulator"
            >
              <defs>
                {/* 1. KiCad Studio Slate (Default): Cool slate-lavender #C4C9DF -> #7A8099 */}
                <linearGradient id="studioSlateGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#C4C9DF" />
                  <stop offset="52%" stopColor="#9FA5BE" />
                  <stop offset="100%" stopColor="#7A8099" />
                </linearGradient>

                {/* 2. ESD Anti-Static Lab Mat: Matte slate-teal #111922 + 10mm grid + soft vignette */}
                <pattern id="esdGrid10mm" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path
                    d="M 10 0 L 0 0 0 10"
                    fill="none"
                    stroke="#A5C4D4"
                    strokeWidth="0.16"
                    strokeOpacity="0.08"
                  />
                </pattern>
                <pattern id="esdGrid50mm" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path
                    d="M 50 0 L 0 0 0 50"
                    fill="none"
                    stroke="#A5C4D4"
                    strokeWidth="0.24"
                    strokeOpacity="0.13"
                  />
                  {/* Major 50mm crosshair marker */}
                  <line x1="-1.4" y1="0" x2="1.4" y2="0" stroke="#CBD5E1" strokeWidth="0.26" strokeOpacity="0.22" />
                  <line x1="0" y1="-1.4" x2="0" y2="1.4" stroke="#CBD5E1" strokeWidth="0.26" strokeOpacity="0.22" />
                </pattern>
                <radialGradient id="esdOverheadVignette" cx="50%" cy="48%" r="65%">
                  <stop offset="0%" stopColor="rgba(34, 52, 68, 0.28)" />
                  <stop offset="68%" stopColor="rgba(17, 25, 34, 0.05)" />
                  <stop offset="100%" stopColor="rgba(4, 7, 11, 0.62)" />
                </radialGradient>

                {/* 3. Anodized Obsidian Showcase: #0A0D13 + radial overhead softbox highlight behind PCB */}
                <radialGradient id="obsidianSoftbox" cx="50%" cy="50%" r="54%">
                  <stop offset="0%" stopColor="#212838" />
                  <stop offset="46%" stopColor="#121620" />
                  <stop offset="100%" stopColor="#0A0D13" />
                </radialGradient>

                {/* 4. Architectural Blueprint Sheet: Off-white technical vellum #F3F4F6 + fine mm grid */}
                <pattern id="bpGrid2mm" width="2" height="2" patternUnits="userSpaceOnUse">
                  <path
                    d="M 2 0 L 0 0 0 2"
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="0.07"
                    strokeOpacity="0.24"
                  />
                </pattern>
                <pattern id="bpGrid10mm" width="10" height="10" patternUnits="userSpaceOnUse">
                  <rect width="10" height="10" fill="url(#bpGrid2mm)" />
                  <path
                    d="M 10 0 L 0 0 0 10"
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="0.16"
                    strokeOpacity="0.32"
                  />
                </pattern>

                {/* Authentic matte dark forest-green KiCad FR-4 solder mask */}
                <linearGradient id="fr4MaskGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#234328" />
                  <stop offset="55%" stopColor="#1D3821" />
                  <stop offset="100%" stopColor="#162D1A" />
                </linearGradient>

                {/* Metallic ENIG gold pad gradient */}
                <radialGradient id="goldPadGrad" cx="38%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#FDE047" />
                  <stop offset="55%" stopColor="#EAB308" />
                  <stop offset="100%" stopColor="#A16207" />
                </radialGradient>

                {/* DIP IC matte charcoal epoxy body */}
                <linearGradient id="icBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#4A4E57" />
                  <stop offset="45%" stopColor="#3C4048" />
                  <stop offset="100%" stopColor="#2D3036" />
                </linearGradient>

                {/* Metallic tinned IC pin gradient */}
                <linearGradient id="silverPinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#94A3B8" />
                  <stop offset="45%" stopColor="#F1F5F9" />
                  <stop offset="100%" stopColor="#94A3B8" />
                </linearGradient>

                {/* Cylindrical 1/4W beige/tan carbon-film resistor shading */}
                <linearGradient id="resBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#F2E0B6" />
                  <stop offset="32%" stopColor="#E1C78E" />
                  <stop offset="72%" stopColor="#C19E62" />
                  <stop offset="100%" stopColor="#8E6E3B" />
                </linearGradient>

                {/* Ceramic disc capacitor & polyfuse terracotta dome */}
                <radialGradient id="cerCapGrad" cx="35%" cy="30%" r="68%">
                  <stop offset="0%" stopColor="#DF8649" />
                  <stop offset="48%" stopColor="#A8501F" />
                  <stop offset="100%" stopColor="#66290B" />
                </radialGradient>

                {/* Electrolytic aluminum top disc */}
                <radialGradient id="elecTopGrad" cx="35%" cy="32%" r="70%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="55%" stopColor="#CBD5E1" />
                  <stop offset="100%" stopColor="#94A3B8" />
                </radialGradient>

                {/* Brushed white-silver switch / tactile button housing */}
                <linearGradient id="metalHousingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F8FAFC" />
                  <stop offset="55%" stopColor="#E2E8F0" />
                  <stop offset="100%" stopColor="#CBD5E1" />
                </linearGradient>

                {/* Tactile plunger gradient */}
                <radialGradient id="plungerGrad" cx="35%" cy="30%" r="68%">
                  <stop offset="0%" stopColor="#475569" />
                  <stop offset="55%" stopColor="#1E242C" />
                  <stop offset="100%" stopColor="#0D1015" />
                </radialGradient>

                {/* DO-41 black epoxy diode cylinder */}
                <linearGradient id="diodeBlackGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#525A66" />
                  <stop offset="32%" stopColor="#262A33" />
                  <stop offset="100%" stopColor="#0E1015" />
                </linearGradient>

                {/* DO-35 translucent glass signal diode */}
                <linearGradient id="diodeGlassGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0EA5E9" />
                  <stop offset="40%" stopColor="#7DD3FC" />
                  <stop offset="72%" stopColor="#0284C7" />
                  <stop offset="100%" stopColor="#0369A1" />
                </linearGradient>

                {/* 5mm Domed LED gradients (ON & OFF) */}
                <radialGradient id="ledGreenOn" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#86EFAC" />
                  <stop offset="45%" stopColor="#22C55E" />
                  <stop offset="100%" stopColor="#15803D" />
                </radialGradient>
                <radialGradient id="ledGreenOff" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#2E6B42" />
                  <stop offset="60%" stopColor="#1A4528" />
                  <stop offset="100%" stopColor="#0E2917" />
                </radialGradient>

                <radialGradient id="ledYellowOn" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#FEF9C3" />
                  <stop offset="45%" stopColor="#FACC15" />
                  <stop offset="100%" stopColor="#CA8A04" />
                </radialGradient>
                <radialGradient id="ledYellowOff" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#8A7624" />
                  <stop offset="60%" stopColor="#5C4D15" />
                  <stop offset="100%" stopColor="#3B310B" />
                </radialGradient>

                <radialGradient id="ledBlueOn" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#93C5FD" />
                  <stop offset="45%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#1D4ED8" />
                </radialGradient>
                <radialGradient id="ledBlueOff" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#2B468A" />
                  <stop offset="60%" stopColor="#1B2E63" />
                  <stop offset="100%" stopColor="#0F1C3F" />
                </radialGradient>

                <radialGradient id="ledRedOn" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#FCA5A5" />
                  <stop offset="45%" stopColor="#EF4444" />
                  <stop offset="100%" stopColor="#B91C1C" />
                </radialGradient>
                <radialGradient id="ledRedOff" cx="35%" cy="32%" r="65%">
                  <stop offset="0%" stopColor="#852929" />
                  <stop offset="60%" stopColor="#5C1818" />
                  <stop offset="100%" stopColor="#3A0D0D" />
                </radialGradient>

                {/* Filters for optical realism */}
                <filter id="boardShadow" x="-12%" y="-12%" width="124%" height="128%">
                  <feDropShadow
                    dx="0"
                    dy={backdrop === 'blueprint' ? '1.2' : '2.2'}
                    stdDeviation={backdrop === 'blueprint' ? '1.6' : '3.0'}
                    floodColor="#05080F"
                    floodOpacity={backdrop === 'blueprint' ? '0.24' : backdrop === 'obsidian' ? '0.68' : '0.42'}
                  />
                </filter>
                <filter id="segGlowRed" x="-45%" y="-45%" width="190%" height="190%">
                  <feGaussianBlur stdDeviation="0.45" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="segGlowGreen" x="-45%" y="-45%" width="190%" height="190%">
                  <feGaussianBlur stdDeviation="0.45" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="ledGlow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="1.35" />
                </filter>
                <filter id="traceGlow" x="-15%" y="-15%" width="130%" height="130%">
                  <feGaussianBlur stdDeviation="0.4" result="g" />
                  <feMerge>
                    <feMergeNode in="g" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* ==================== 4 CURATED STUDIO SURFACE BACKDROPS ==================== */}
              {backdrop === 'slate' && (
                <rect
                  x={viewBoxGeom.vbX - 40}
                  y={viewBoxGeom.vbY - 40}
                  width={viewBoxGeom.vbW + 80}
                  height={viewBoxGeom.vbH + 80}
                  fill="url(#studioSlateGrad)"
                />
              )}

              {backdrop === 'esd' && (
                <g>
                  <rect
                    x={viewBoxGeom.vbX - 40}
                    y={viewBoxGeom.vbY - 40}
                    width={viewBoxGeom.vbW + 80}
                    height={viewBoxGeom.vbH + 80}
                    fill="#111922"
                  />
                  <rect
                    x={viewBoxGeom.vbX - 40}
                    y={viewBoxGeom.vbY - 40}
                    width={viewBoxGeom.vbW + 80}
                    height={viewBoxGeom.vbH + 80}
                    fill="url(#esdGrid10mm)"
                  />
                  <rect
                    x={viewBoxGeom.vbX - 40}
                    y={viewBoxGeom.vbY - 40}
                    width={viewBoxGeom.vbW + 80}
                    height={viewBoxGeom.vbH + 80}
                    fill="url(#esdGrid50mm)"
                  />
                  <rect
                    x={viewBoxGeom.vbX - 40}
                    y={viewBoxGeom.vbY - 40}
                    width={viewBoxGeom.vbW + 80}
                    height={viewBoxGeom.vbH + 80}
                    fill="url(#esdOverheadVignette)"
                  />
                </g>
              )}

              {backdrop === 'obsidian' && (
                <g>
                  <rect
                    x={viewBoxGeom.vbX - 40}
                    y={viewBoxGeom.vbY - 40}
                    width={viewBoxGeom.vbW + 80}
                    height={viewBoxGeom.vbH + 80}
                    fill="#0A0D13"
                  />
                  <ellipse cx={BOARD_W_MM / 2} cy={BOARD_H_MM / 2} rx={126} ry={90} fill="url(#obsidianSoftbox)" />
                </g>
              )}

              {backdrop === 'blueprint' && (
                <g>
                  <rect
                    x={viewBoxGeom.vbX - 40}
                    y={viewBoxGeom.vbY - 40}
                    width={viewBoxGeom.vbW + 80}
                    height={viewBoxGeom.vbH + 80}
                    fill="#F3F4F6"
                  />
                  <rect
                    x={viewBoxGeom.vbX - 40}
                    y={viewBoxGeom.vbY - 40}
                    width={viewBoxGeom.vbW + 80}
                    height={viewBoxGeom.vbH + 80}
                    fill="url(#bpGrid10mm)"
                  />
                  {/* Architectural dimension callouts around 180 x 125 mm PCB perimeter */}
                  <g stroke="#334155" strokeWidth={0.22} fill="#334155">
                    {/* Horizontal 180.0 mm dimension line above board */}
                    <line x1={0} y1={-1.5} x2={0} y2={-6.2} strokeDasharray="0.8 0.6" />
                    <line x1={BOARD_W_MM} y1={-1.5} x2={BOARD_W_MM} y2={-6.2} strokeDasharray="0.8 0.6" />
                    <line x1={0} y1={-4.6} x2={75} y2={-4.6} />
                    <line x1={105} y1={-4.6} x2={BOARD_W_MM} y2={-4.6} />
                    <line x1={-0.7} y1={-3.9} x2={0.7} y2={-5.3} strokeWidth={0.32} />
                    <line x1={BOARD_W_MM - 0.7} y1={-3.9} x2={BOARD_W_MM + 0.7} y2={-5.3} strokeWidth={0.32} />
                    <text
                      x={BOARD_W_MM / 2}
                      y={-3.85}
                      textAnchor="middle"
                      stroke="none"
                      fontSize={2.45}
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={600}
                    >
                      180.0 mm
                    </text>

                    {/* Vertical 125.0 mm dimension line to the right of board */}
                    <line x1={BOARD_W_MM + 1.5} y1={0} x2={BOARD_W_MM + 6.8} y2={0} strokeDasharray="0.8 0.6" />
                    <line
                      x1={BOARD_W_MM + 1.5}
                      y1={BOARD_H_MM}
                      x2={BOARD_W_MM + 6.8}
                      y2={BOARD_H_MM}
                      strokeDasharray="0.8 0.6"
                    />
                    <line x1={BOARD_W_MM + 5.2} y1={0} x2={BOARD_W_MM + 5.2} y2={50} />
                    <line x1={BOARD_W_MM + 5.2} y1={75} x2={BOARD_W_MM + 5.2} y2={BOARD_H_MM} />
                    <line x1={BOARD_W_MM + 4.5} y1={0.7} x2={BOARD_W_MM + 5.9} y2={-0.7} strokeWidth={0.32} />
                    <line
                      x1={BOARD_W_MM + 4.5}
                      y1={BOARD_H_MM + 0.7}
                      x2={BOARD_W_MM + 5.9}
                      y2={BOARD_H_MM - 0.7}
                      strokeWidth={0.32}
                    />
                    <text
                      x={BOARD_W_MM + 6.0}
                      y={BOARD_H_MM / 2}
                      textAnchor="middle"
                      stroke="none"
                      fontSize={2.45}
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={600}
                      transform={`rotate(90 ${BOARD_W_MM + 6.0} ${BOARD_H_MM / 2})`}
                    >
                      125.0 mm
                    </text>

                    {/* Bottom technical title block note */}
                    <text
                      x={0}
                      y={BOARD_H_MM + 5.6}
                      stroke="none"
                      fill="#475569"
                      fontSize={2.1}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      DWG: 0-100 BCD UP/DOWN COUNTER · REV C-1L · 1.6mm FR-4 1-LAYER B.Cu + WIRE JUMPERS · NON-PTH
                    </text>
                  </g>
                </g>
              )}

              {/* ==================== 180x125mm FR-4 PCB SUBSTRATE (MEMOIZED) ==================== */}
              <StaticBoardBaseLayer backdrop={backdrop} boardHeaderSilk={boardHeaderSilk} />

          {/* ==================== 1-LAYER BOTTOM-ONLY (B.Cu >=0.60mm) ROUTED COPPER TRACES ==================== */}
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            {groupedTracks.bcu.map((tr) => {
              const stroke = getTrackColor(tr.netName, false);
              const sig = getNetSignal(tr.netName, state, signals);
              const isHovered = hoveredNet === tr.netName;
              const isTraced = tracedNet?.netName === tr.netName;
              const isDimmed = Boolean(tracedNet && !isTraced);
              const isClk = showTraces && sig === 'CLK' && !isDimmed;
              const isHigh = showTraces && sig === 'HIGH' && !isDimmed;
              return (
                <g
                  key={`bcu-${tr.netName}`}
                  className="cursor-crosshair"
                  onMouseEnter={() => {
                    setHoveredNet(tr.netName);
                    setProbe({
                      net: `${tr.netName} (B.Cu)`,
                      signal: sig,
                      detail: getNetDetail(tr.netName, state),
                    });
                  }}
                  onMouseLeave={() => {
                    setHoveredNet(null);
                    setProbe(null);
                  }}
                >
                  <path d={tr.d} stroke="transparent" strokeWidth={1.4} />
                  <path
                    d={tr.d}
                    stroke={isTraced ? '#22D3EE' : isHovered ? '#F59E0B' : stroke}
                    strokeWidth={isTraced ? tr.width + 0.34 : isHovered ? tr.width + 0.22 : tr.width}
                    opacity={isDimmed ? 0.16 : isTraced ? 0.98 : showTraces ? 0.92 : 0.66}
                    filter={isTraced || isHovered || isHigh || isClk ? 'url(#traceGlow)' : undefined}
                    className={isClk ? 'trace-clk-pulse' : undefined}
                  />
                </g>
              );
            })}
          </g>

          {/* ==================== NON-PTH B.Cu PADS & JUMPER BORES (MEMOIZED) ==================== */}
          <StaticNonPthPadsLayer jumpers={routeGeom.jumpers} components={components} />

          {/* ==================== TOP WIRE JUMPERS (JMP1..JMPN) ==================== */}
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            {routeGeom.jumpers.map((j) => {
              const sig = getNetSignal(j.netName, state, signals);
              const wireColor = getTrackColor(j.netName, true);
              const isHovered = hoveredNet === j.netName;
              const isTraced = tracedNet?.netName === j.netName;
              const isDimmed = Boolean(tracedNet && !isTraced);
              return (
                <g
                  key={j.id}
                  className="cursor-crosshair"
                  opacity={isDimmed ? 0.22 : 1}
                  onMouseEnter={() => {
                    setHoveredNet(j.netName);
                    setProbe({
                      net: `${j.id} · ${j.netName} (Top Wire Jumper)`,
                      signal: sig,
                      detail: getNetDetail(j.netName, state),
                    });
                  }}
                  onMouseLeave={() => {
                    setHoveredNet(null);
                    setProbe(null);
                  }}
                >
                  <line x1={j.x1} y1={j.y1} x2={j.x2} y2={j.y2} stroke="transparent" strokeWidth={1.5} />
                  {/* Subtle wire drop shadow on green mask */}
                  <line x1={j.x1 + 0.22} y1={j.y1 + 0.28} x2={j.x2 + 0.22} y2={j.y2 + 0.28} stroke="rgba(0,0,0,0.42)" strokeWidth={0.55} />
                  {/* Insulated/tinned solid-core jumper wire */}
                  <line
                    x1={j.x1}
                    y1={j.y1}
                    x2={j.x2}
                    y2={j.y2}
                    stroke={isTraced ? '#22D3EE' : isHovered ? '#F59E0B' : wireColor}
                    strokeWidth={isTraced || isHovered ? 0.62 : 0.44}
                  />
                  {/* Metallic highlight strip */}
                  <line
                    x1={j.x1}
                    y1={j.y1}
                    x2={j.x2}
                    y2={j.y2}
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth={0.14}
                  />
                  {/* End solder lead dots */}
                  <circle cx={j.x1} cy={j.y1} r={0.28} fill="#E2E8F0" stroke="#475569" strokeWidth={0.08} />
                  <circle cx={j.x2} cy={j.y2} r={0.28} fill="#E2E8F0" stroke="#475569" strokeWidth={0.08} />
                  {showLabels && (
                    <text
                      x={(j.x1 + j.x2) / 2}
                      y={(j.y1 + j.y2) / 2 - 0.7}
                      textAnchor="middle"
                      fill="#A5F3FC"
                      fontSize={1.15}
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={600}
                    >
                      {j.id}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* ==================== 85 PHOTOREALISTIC THT COMPONENTS ==================== */}
          <g
            opacity={tracedNet ? 0.62 : 1}
            pointerEvents={continuityMode ? 'none' : undefined}
            style={{ transition: 'opacity 140ms ease' }}
          >
            {components.map((comp) => {
              const probeInfo = getComponentDetail(comp, state, signals);

              // 7-Segment Displays (DS1, DS2, DS3)
              if (comp.kind === 'seg7') {
                const segs =
                  comp.ref === 'DS1' ? signals.hSegs : comp.ref === 'DS2' ? signals.tSegs : signals.uSegs;
                return (
                  <RealisticSeg7
                    key={comp.ref}
                    comp={comp}
                    segments={segs}
                    powered={state.powerOn}
                    color={state.displayColor}
                    showLabel={showLabels}
                    onHover={setProbe}
                    probeInfo={probeInfo}
                  />
                );
              }

              // DIP ICs (U1..U12)
              if (comp.kind === 'dip8' || comp.kind === 'dip14' || comp.kind === 'dip16') {
                return (
                  <RealisticDipIc
                    key={comp.ref}
                    comp={comp}
                    showLabel={showLabels}
                    onHover={setProbe}
                    probeInfo={probeInfo}
                  />
                );
              }

              // Axial 1/4W Resistors (35 parts)
              if (comp.kind === 'res_h' || comp.kind === 'res_v') {
                return (
                  <RealisticResistor
                    key={comp.ref}
                    comp={comp}
                    showLabel={showLabels}
                    onHover={setProbe}
                    probeInfo={probeInfo}
                  />
                );
              }

              // 5mm Status LEDs (LED1..LED4)
              if (comp.kind === 'led') {
                const ledConfig =
                  comp.ref === 'LED1'
                    ? { lit: signals.ledPwr, color: 'green' as const }
                    : comp.ref === 'LED2'
                      ? { lit: signals.ledMode, color: 'yellow' as const }
                      : comp.ref === 'LED3'
                        ? { lit: signals.ledClk, color: 'blue' as const }
                        : { lit: signals.ledDir, color: 'red' as const };
                return (
                  <RealisticLed
                    key={comp.ref}
                    comp={comp}
                    lit={ledConfig.lit}
                    color={ledConfig.color}
                    showLabel={showLabels}
                    onHover={setProbe}
                    probeInfo={probeInfo}
                  />
                );
              }

              // Interactive SPDT Slide Switches (SW1, SW2, SW3)
              if (comp.kind === 'sw3') {
                const isRight =
                  comp.ref === 'SW1' ? state.powerOn : comp.ref === 'SW2' ? state.modeAuto : state.dirUp;
                const handleClick =
                  comp.ref === 'SW1' ? onTogglePower : comp.ref === 'SW2' ? onToggleMode : onToggleDir;
                return (
                  <RealisticSlideSwitch
                    key={comp.ref}
                    comp={comp}
                    isRight={isRight}
                    onClick={handleClick}
                    showLabel={showLabels}
                    onHover={setProbe}
                    probeInfo={probeInfo}
                  />
                );
              }

              // Interactive Tactile Push Buttons (BTN_CLK, BTN_RST)
              if (comp.kind === 'btn4') {
                const isClk = comp.ref === 'BTN_CLK';
                return (
                  <RealisticPushButton
                    key={comp.ref}
                    comp={comp}
                    pressed={isClk ? state.btnClkPressed : state.btnRstPressed}
                    onPress={isClk ? onManualStepPress : onResetPress}
                    onRelease={isClk ? onManualStepRelease : onResetRelease}
                    showLabel={showLabels}
                    onHover={setProbe}
                    probeInfo={probeInfo}
                  />
                );
              }

              // Interactive Bourns 3362P Blue Trimmer Potentiometer (RV1)
              if (comp.kind === 'pot3') {
                return (
                  <g
                    key={comp.ref}
                    data-pcb-interactive="true"
                    transform={`translate(${comp.x}, ${comp.y})`}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      const presets = [0.5, 1.0, 2.0, 5.0, 10.0];
                      const next = presets.find((p) => p > state.freqHz + 0.15) ?? presets[0];
                      onChangeFreq(next);
                    }}
                    onMouseEnter={() => {
                      setRv1Hovered(true);
                      setProbe(probeInfo);
                    }}
                    onMouseLeave={() => {
                      setRv1Hovered(false);
                      setProbe(null);
                    }}
                  >
                    {/* Generous transparent hit target */}
                    <rect x={-2.8} y={-4.5} width={10.8} height={8.8} rx={0.9} fill="transparent" />
                    {rv1Hovered && (
                      <rect x={-2.2} y={-4.0} width={9.5} height={7.6} rx={0.7} fill="none" stroke="#F59E0B" strokeWidth={0.42} />
                    )}
                    {/* Cast shadow */}
                    <rect x={-1.15} y={-2.9} width={8.3} height={6.3} rx={0.4} fill="rgba(0,0,0,0.45)" />
                    {/* Bourns blue housing with 3D bevel */}
                    <rect x={-1.55} y={-3.35} width={8.2} height={6.3} rx={0.35} fill="#1D4ED8" stroke="#1E3A8A" strokeWidth={0.18} />
                    <rect x={-1.55} y={-3.35} width={7.85} height={5.9} rx={0.3} fill="#3B82F6" />
                    <line x1={-1.35} y1={-3.2} x2={6.1} y2={-3.2} stroke="#93C5FD" strokeWidth={0.22} />
                    {/* Rotatable slotted trimmer rotor */}
                    <circle cx={2.45} cy={-0.35} r={1.85} fill="#E2E8F0" stroke="#1E40AF" strokeWidth={0.2} />
                    <g transform={`translate(2.45, -0.35) rotate(${potAngle})`}>
                      <rect x={-0.32} y={-1.35} width={0.64} height={2.7} rx={0.12} fill="#64748B" />
                      <rect x={-1.15} y={-0.28} width={2.3} height={0.56} rx={0.12} fill="#64748B" />
                      <polygon points="0,-1.55 -0.45,-0.8 0.45,-0.8" fill="#1E293B" />
                    </g>
                    {showLabels && (
                      <text x={2.54} y={-4.1} textAnchor="middle" fill="#FDE68A" fontSize={1.75} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
                        RV1 ({state.freqHz.toFixed(1)}Hz)
                      </text>
                    )}
                  </g>
                );
              }

              // PJ-002A Horizontal 5V DC Barrel Jack (J1)
              if (comp.kind === 'barrel') {
                return (
                  <g
                    key={comp.ref}
                    transform={`translate(${comp.x}, ${comp.y})`}
                    className="cursor-crosshair"
                    onMouseEnter={() => setProbe(probeInfo)}
                    onMouseLeave={() => setProbe(null)}
                  >
                    {/* Cast shadow */}
                    <rect x={-17.2} y={-4.2} width={17.8} height={9.4} rx={0.5} fill="rgba(0,0,0,0.45)" />
                    {/* Front barrel entry flange collar on far left */}
                    <rect x={-17.8} y={-4.65} width={2.9} height={9.3} rx={0.35} fill="#373B42" stroke="#181B20" strokeWidth={0.22} />
                    {/* Main matte charcoal rectangular housing */}
                    <rect x={-14.9} y={-4.65} width={14.5} height={9.3} rx={0.35} fill="#25282E" stroke="#14161A" strokeWidth={0.22} />
                    {/* Recessed cylindrical top barrel contour (iconic PJ-002A top silhouette) */}
                    <path
                      d="M -14.8 -3.7 L -4.5 -3.7 A 3.7 3.7 0 0 1 -4.5 3.7 L -14.8 3.7 Z"
                      fill="#31353D"
                      stroke="#1B1E23"
                      strokeWidth={0.18}
                    />
                    {/* Top specular cylinder highlight */}
                    <line x1={-14.5} y1={-2.1} x2={-4.2} y2={-2.1} stroke="rgba(255,255,255,0.14)" strokeWidth={0.75} strokeLinecap="round" />
                    {/* Rear center-pin metallic lug */}
                    <rect x={-0.55} y={-1.15} width={1.3} height={2.3} rx={0.2} fill="#CBD5E1" stroke="#64748B" strokeWidth={0.14} />
                    {showLabels && (
                      <text x={-8.5} y={-5.6} textAnchor="middle" fill="#F8FAFC" fontSize={1.85} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
                        J1 5V DC
                      </text>
                    )}
                  </g>
                );
              }

              // 500mA PPTC Resettable Polyfuse (F1)
              if (comp.kind === 'fuse') {
                return (
                  <g
                    key={comp.ref}
                    transform={`translate(${comp.x + 2.54}, ${comp.y})`}
                    className="cursor-crosshair"
                    onMouseEnter={() => setProbe(probeInfo)}
                    onMouseLeave={() => setProbe(null)}
                  >
                    <ellipse cx={0.45} cy={0.55} rx={3.5} ry={2.0} fill="rgba(0,0,0,0.42)" />
                    <ellipse cx={0} cy={0} rx={3.45} ry={1.95} fill="url(#cerCapGrad)" stroke="#5C2409" strokeWidth={0.16} />
                    <ellipse cx={-0.8} cy={-0.65} rx={1.35} ry={0.55} fill="rgba(255,255,255,0.28)" />
                    {showLabels && (
                      <text x={0} y={-2.8} textAnchor="middle" fill="#F8FAFC" fontSize={1.7} fontFamily="IBM Plex Mono, monospace">
                        F1
                      </text>
                    )}
                  </g>
                );
              }

              // Radial Electrolytic Capacitors (C1 100uF, C3 15uF)
              if (comp.kind === 'cap_elec') {
                return (
                  <g
                    key={comp.ref}
                    transform={`translate(${comp.x + 1.27}, ${comp.y})`}
                    className="cursor-crosshair"
                    onMouseEnter={() => setProbe(probeInfo)}
                    onMouseLeave={() => setProbe(null)}
                  >
                    <circle cx={0.45} cy={0.55} r={2.65} fill="rgba(0,0,0,0.45)" />
                    {/* Deep royal-blue PVC sleeve */}
                    <circle cx={0} cy={0} r={2.65} fill="#1D4ED8" stroke="#1E3A8A" strokeWidth={0.18} />
                    {/* White polarity stripe arc on cathode side */}
                    <path d="M 1.4 -2.2 A 2.65 2.65 0 0 1 1.4 2.2 L 0.9 1.6 A 1.9 1.9 0 0 0 0.9 -1.6 Z" fill="#E2E8F0" opacity={0.85} />
                    {/* Brushed silver aluminum top vent disc */}
                    <circle cx={0} cy={0} r={1.95} fill="url(#elecTopGrad)" stroke="#64748B" strokeWidth={0.14} />
                    {/* Iconic stamped '+' pressure relief vent score */}
                    <line x1={-1.35} y1={0} x2={1.35} y2={0} stroke="#64748B" strokeWidth={0.22} />
                    <line x1={0} y1={-1.35} x2={0} y2={1.35} stroke="#64748B" strokeWidth={0.22} />
                    {showLabels && (
                      <text x={0} y={-3.5} textAnchor="middle" fill="#F8FAFC" fontSize={1.65} fontFamily="IBM Plex Mono, monospace">
                        {comp.ref}
                      </text>
                    )}
                  </g>
                );
              }

              // Ceramic Disc Capacitors (C2, C4..C20)
              if (comp.kind === 'cap_cer') {
                return (
                  <g
                    key={comp.ref}
                    transform={`translate(${comp.x + 1.27}, ${comp.y})`}
                    className="cursor-crosshair"
                    onMouseEnter={() => setProbe(probeInfo)}
                    onMouseLeave={() => setProbe(null)}
                  >
                    <ellipse cx={0.35} cy={0.42} rx={2.25} ry={1.25} fill="rgba(0,0,0,0.4)" />
                    <ellipse cx={0} cy={0} rx={2.2} ry={1.22} fill="url(#cerCapGrad)" stroke="#5A2308" strokeWidth={0.14} />
                    <ellipse cx={-0.55} cy={-0.4} rx={0.9} ry={0.34} fill="rgba(255,255,255,0.28)" />
                    {showLabels && (
                      <text x={0} y={-1.85} textAnchor="middle" fill="#CBD5E1" fontSize={1.45} fontFamily="IBM Plex Mono, monospace">
                        {comp.ref}
                      </text>
                    )}
                  </g>
                );
              }

              // Horizontal DO-41 Schottky Diode (D3 1N5819)
              if (comp.kind === 'diode_h') {
                return (
                  <g
                    key={comp.ref}
                    transform={`translate(${comp.x}, ${comp.y})`}
                    className="cursor-crosshair"
                    onMouseEnter={() => setProbe(probeInfo)}
                    onMouseLeave={() => setProbe(null)}
                  >
                    <line x1={0} y1={0} x2={7.62} y2={0} stroke="#D5DCE4" strokeWidth={0.55} />
                    <rect x={1.8} y={-0.9} width={4.5} height={2.35} rx={0.4} fill="rgba(0,0,0,0.42)" />
                    <rect x={1.55} y={-1.15} width={4.52} height={2.3} rx={0.38} fill="url(#diodeBlackGrad)" stroke="#0F172A" strokeWidth={0.14} />
                    {/* Silver cathode band on Pin 1 (left) */}
                    <rect x={2.05} y={-1.12} width={0.85} height={2.24} fill="#E2E8F0" />
                    <line x1={1.8} y1={-0.65} x2={5.8} y2={-0.65} stroke="rgba(255,255,255,0.25)" strokeWidth={0.28} />
                    {showLabels && (
                      <text x={3.81} y={-1.95} textAnchor="middle" fill="#E2E8F0" fontSize={1.55} fontFamily="IBM Plex Mono, monospace">
                        {comp.ref}
                      </text>
                    )}
                  </g>
                );
              }

              // Vertical DO-35 Glass Signal Diodes (D1, D2 1N4148)
              if (comp.kind === 'diode_v') {
                return (
                  <g
                    key={comp.ref}
                    transform={`translate(${comp.x}, ${comp.y})`}
                    className="cursor-crosshair"
                    onMouseEnter={() => setProbe(probeInfo)}
                    onMouseLeave={() => setProbe(null)}
                  >
                    <line x1={0} y1={0} x2={0} y2={7.62} stroke="#D5DCE4" strokeWidth={0.5} />
                    <rect x={-0.65} y={1.9} width={1.95} height={4.1} rx={0.55} fill="rgba(0,0,0,0.4)" />
                    {/* Translucent cyan-blue glass DO-35 tube + orange internal junction */}
                    <rect x={-0.95} y={1.75} width={1.9} height={4.12} rx={0.55} fill="url(#diodeGlassGrad)" stroke="#0C4A6E" strokeWidth={0.14} />
                    <rect x={-0.55} y={3.25} width={1.1} height={1.25} rx={0.18} fill="#DC2626" opacity={0.85} />
                    {/* Dark cathode stripe at top (Pin 1) */}
                    <rect x={-0.92} y={2.15} width={1.84} height={0.55} fill="#0F172A" />
                    <line x1={-0.42} y1={2.0} x2={-0.42} y2={5.55} stroke="rgba(255,255,255,0.45)" strokeWidth={0.25} />
                    {showLabels && (
                      <text x={-1.9} y={4.2} textAnchor="end" fill="#E2E8F0" fontSize={1.55} fontFamily="IBM Plex Mono, monospace">
                        {comp.ref}
                      </text>
                    )}
                  </g>
                );
              }

              return null;
            })}
          </g>

          {/* ==================== MANUAL SPOTLIGHT CAD RETICLE LAYER ==================== */}
          {spotlightSet.size > 0 && (
            <g pointerEvents="none">
              {components
                .filter((c) => spotlightSet.has(c.ref))
                .map((comp) => {
                  const [minX, minY, maxX, maxY] = getLocalCourtyard(comp.kind);
                  const pad = 1.1;
                  const bx = comp.x + minX - pad;
                  const by = comp.y + minY - pad;
                  const bw = maxX - minX + pad * 2;
                  const bh = maxY - minY + pad * 2;
                  const corner = Math.min(2.2, bw * 0.28, bh * 0.28);
                  const labelY = by > 9 ? by - 1.3 : by + bh + 2.8;
                  return (
                    <g key={`spot-${comp.ref}`}>
                      <rect
                        x={bx}
                        y={by}
                        width={bw}
                        height={bh}
                        rx={0.5}
                        fill="rgba(245, 158, 11, 0.14)"
                        stroke="#F59E0B"
                        strokeWidth={0.35}
                        strokeDasharray="1.4 0.9"
                        className="pcb-spotlight-ring"
                      />
                      {/* Crisp gold CAD corner brackets */}
                      <path
                        d={`M ${bx} ${by + corner} L ${bx} ${by} L ${bx + corner} ${by}
                            M ${bx + bw - corner} ${by} L ${bx + bw} ${by} L ${bx + bw} ${by + corner}
                            M ${bx} ${by + bh - corner} L ${bx} ${by + bh} L ${bx + corner} ${by + bh}
                            M ${bx + bw - corner} ${by + bh} L ${bx + bw} ${by + bh} L ${bx + bw} ${by + bh - corner}`}
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth={0.55}
                        strokeLinecap="square"
                      />
                      {/* Reference callout tag */}
                      <g transform={`translate(${bx + bw / 2}, ${labelY})`}>
                        <rect
                          x={-Math.max(3.6, comp.ref.length * 1.05 + 1.4)}
                          y={-1.85}
                          width={Math.max(7.2, comp.ref.length * 2.1 + 2.8)}
                          height={2.8}
                          rx={0.45}
                          fill="#090D16"
                          stroke="#F59E0B"
                          strokeWidth={0.25}
                        />
                        <text
                          x={0}
                          y={0.15}
                          textAnchor="middle"
                          fill="#FDE68A"
                          fontSize={1.75}
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight={700}
                        >
                          {comp.ref}
                        </text>
                      </g>
                    </g>
                  );
                })}
            </g>
          )}

          {/* ==================== 2D NET CONTINUITY X-RAY HIGHLIGHT LAYER (B.Cu + TOP JUMPERS + PADS) ==================== */}
          {tracedNet && tracedNetInfo && (
            <g pointerEvents="none" strokeLinecap="round" strokeLinejoin="round" fill="none">
              {/* Continuous B.Cu GND plane perimeter glow when tracing GND */}
              {tracedNet.netName === 'GND' && (
                <rect
                  x={1.5}
                  y={1.5}
                  width={BOARD_W_MM - 3}
                  height={BOARD_H_MM - 3}
                  rx={0.5}
                  fill="rgba(56, 189, 248, 0.08)"
                  stroke="#38BDF8"
                  strokeWidth={0.45}
                  strokeDasharray="2.4 1.2"
                />
              )}

              {/* Bottom Layer (B.Cu) illuminated X-ray path */}
              {(() => {
                const bcuTrack = groupedTracks.bcuMap.get(tracedNet.netName);
                if (!bcuTrack) return null;
                return (
                  <g>
                    <path
                      d={bcuTrack.d}
                      stroke="#06B6D4"
                      strokeWidth={bcuTrack.width + 0.95}
                      opacity={0.48}
                      filter="url(#traceGlow)"
                    />
                    <path
                      d={bcuTrack.d}
                      stroke="#22D3EE"
                      strokeWidth={bcuTrack.width + 0.32}
                      opacity={0.98}
                    />
                    <path
                      d={bcuTrack.d}
                      stroke="#ECFEFF"
                      strokeWidth={Math.max(0.18, bcuTrack.width * 0.4)}
                      opacity={0.9}
                    />
                  </g>
                );
              })()}

              {/* Highlighted Top Wire Jumpers bridging B.Cu islands */}
              {tracedNetInfo.jumpers.map((j) => (
                <g key={`c-jmp-${j.id}`}>
                  <line
                    x1={j.x1}
                    y1={j.y1}
                    x2={j.x2}
                    y2={j.y2}
                    stroke="#06B6D4"
                    strokeWidth={1.1}
                    opacity={0.55}
                    filter="url(#traceGlow)"
                  />
                  <line
                    x1={j.x1}
                    y1={j.y1}
                    x2={j.x2}
                    y2={j.y2}
                    stroke="#ECFEFF"
                    strokeWidth={0.48}
                    strokeDasharray="1.4 0.7"
                    opacity={0.98}
                  />
                  <circle cx={j.x1} cy={j.y1} r={0.85} fill="rgba(34, 211, 238, 0.3)" stroke="#67E8F9" strokeWidth={0.26} />
                  <circle cx={j.x2} cy={j.y2} r={0.85} fill="rgba(34, 211, 238, 0.3)" stroke="#67E8F9" strokeWidth={0.26} />
                </g>
              ))}

              {/* Connected THT Pin Pads & Pin Endpoint Callout Badges */}
              {tracedNetInfo.pads.map((pad, idx) => {
                const pinKey = `${pad.ref}:${pad.pin}`;
                const isSource = tracedNet.sourcePin === pinKey;
                const ringR = Math.max(1.15, pad.size * 0.68);
                const showCallout =
                  isSource ||
                  tracedNetInfo.pads.length <= 10 ||
                  idx < 4;
                const tagW = Math.max(6.8, pinKey.length * 1.45 + 2.0);
                const tagY = pad.y > 10 ? pad.y - ringR - 2.3 : pad.y + ringR + 2.6;
                return (
                  <g key={`c-pad-${pinKey}`}>
                    <circle
                      cx={pad.x}
                      cy={pad.y}
                      r={ringR + 0.55}
                      fill={isSource ? 'rgba(251, 191, 36, 0.24)' : 'rgba(34, 211, 238, 0.22)'}
                      stroke={isSource ? '#FBBF24' : '#22D3EE'}
                      strokeWidth={isSource ? 0.38 : 0.3}
                      filter="url(#traceGlow)"
                    />
                    <circle
                      cx={pad.x}
                      cy={pad.y}
                      r={Math.max(0.65, pad.size * 0.42)}
                      fill={isSource ? '#FEF08A' : '#ECFEFF'}
                      stroke={isSource ? '#D97706' : '#0891B2'}
                      strokeWidth={0.18}
                    />
                    {showCallout && (
                      <g transform={`translate(${pad.x}, ${tagY})`}>
                        <rect
                          x={-tagW / 2}
                          y={-1.45}
                          width={tagW}
                          height={2.35}
                          rx={0.4}
                          fill="#090D16"
                          stroke={isSource ? '#FBBF24' : '#22D3EE'}
                          strokeWidth={0.24}
                        />
                        <text
                          x={0}
                          y={0.22}
                          textAnchor="middle"
                          fill={isSource ? '#FDE68A' : '#CFFAFE'}
                          fontSize={1.45}
                          fontFamily="IBM Plex Mono, monospace"
                          fontWeight={700}
                        >
                          {pinKey}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* ==================== 2D CONTINUITY PROBE PAD HIT LAYER (ACTIVE IN CONTINUITY MODE) ==================== */}
          {continuityMode && (
            <g>
              {allPads.map((pad) => {
                const pinKey = `${pad.ref}:${pad.pin}`;
                const isHov = hoveredPadKey === pinKey;
                const isTracedPad = Boolean(tracedNet && pad.net === tracedNet.netName);
                const r = Math.max(0.95, pad.size * 0.56);
                return (
                  <g
                    key={`probe-pad-${pinKey}`}
                    className="cursor-crosshair"
                    onMouseEnter={() => {
                      setHoveredPadKey(pinKey);
                      const sig = pad.net ? getNetSignal(pad.net, state, signals) : 'OFF';
                      setProbe({
                        net: `${pinKey} (${pad.net || 'NC'})`,
                        signal: sig,
                        detail: pad.net
                          ? `Click to trace net · ${getNetDetail(pad.net, state)}`
                          : 'Unconnected (NC) pin · Click to verify open circuit',
                      });
                    }}
                    onMouseLeave={() => {
                      setHoveredPadKey(null);
                      setProbe(null);
                    }}
                  >
                    <circle cx={pad.x} cy={pad.y} r={Math.min(1.24, Math.max(1.05, r))} fill="transparent" />
                    <circle
                      cx={pad.x}
                      cy={pad.y}
                      r={isHov ? r + 0.35 : r * 0.85}
                      fill={isHov ? 'rgba(251, 191, 36, 0.25)' : 'rgba(34, 211, 238, 0.08)'}
                      stroke={isHov ? '#FBBF24' : isTracedPad ? '#22D3EE' : 'rgba(103, 232, 249, 0.42)'}
                      strokeWidth={isHov ? 0.34 : 0.16}
                    />
                  </g>
                );
              })}
            </g>
          )}
            </svg>

            {/* Floating Top-Left Net Continuity HUD (2D Mode) */}
            {(tracedNet || continuityMode || ncNotice) && (
              <div
                dir="ltr"
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute top-2 sm:top-3 left-2 sm:left-3 z-20 max-w-[calc(100%-16px)] sm:max-w-[540px] rounded-[3px] border px-2.5 py-1.5 font-mono text-[11px] backdrop-blur-sm select-none ${
                  isLightStage
                    ? 'bg-white/94 border-cyan-600/50 text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.14)]'
                    : 'bg-[#0C121C]/94 border-cyan-400/45 text-slate-100 shadow-[0_4px_16px_rgba(0,0,0,0.55)]'
                }`}
              >
                {tracedNet && tracedNetInfo ? (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-600 dark:text-cyan-300 shrink-0">
                      <Zap className="w-3 h-3 shrink-0" />
                      <span>{tracedNet.netName}</span>
                    </span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-amber-700 dark:text-amber-300 font-medium truncate max-w-[210px] sm:max-w-[290px]">
                      {formatContinuityPinChain(tracedNetInfo, tracedNet.sourcePin, 5)}
                    </span>
                    <span className="hidden sm:inline text-slate-500 dark:text-slate-400 text-[10px]">
                      ({tracedNetInfo.pads.length}p{tracedNetInfo.jumpers.length > 0 ? ` · ${tracedNetInfo.jumpers.length}j` : ''} · {tracedNetInfo.layerSummary})
                    </span>
                    <div className="flex items-center gap-1 ms-auto">
                      <button
                        type="button"
                        onClick={() => setContinuityBeep((b) => !b)}
                        title={continuityBeep ? 'Mute continuity beep' : 'Enable continuity beep'}
                        className={`h-6 w-6 inline-flex items-center justify-center rounded-[2px] border transition-colors cursor-pointer ${
                          continuityBeep
                            ? 'border-cyan-500/40 text-cyan-600 dark:text-cyan-300 bg-cyan-500/10'
                            : 'border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        {continuityBeep ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectContinuityNet(null)}
                        title="Clear traced net [Esc]"
                        className="h-6 w-6 inline-flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : ncNotice ? (
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300">
                    <Zap className="w-3 h-3 shrink-0" />
                    <span>{ncNotice}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-300 font-semibold shrink-0">
                      <Zap className="w-3 h-3" />
                      <span>{isAr ? 'فحص التوصيل' : 'Continuity'}</span>
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 truncate">
                      {isAr ? 'انقر أي طرف شريحة أو وصلة سلك أو مسار B.Cu لإضاءة الشبكة' : 'Click any IC pin, pad, wire jumper, or B.Cu trace to illuminate its net'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setContinuityBeep((b) => !b)}
                      title={continuityBeep ? 'Mute continuity beep' : 'Enable continuity beep'}
                      className={`h-6 w-6 inline-flex items-center justify-center rounded-[2px] border shrink-0 cursor-pointer ${
                        continuityBeep
                          ? 'border-cyan-500/40 text-cyan-600 dark:text-cyan-300 bg-cyan-500/10'
                          : 'border-slate-300 dark:border-slate-700 text-slate-400'
                      }`}
                    >
                      {continuityBeep ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setContinuityMode(false)}
                      title="Exit continuity mode [Esc]"
                      className="h-6 w-6 inline-flex items-center justify-center rounded-[2px] border border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Floating Bottom-Right Machined CAD Micro-Toolbar (-, 100%, +, Fit [0], Fullscreen) */}
            <div
              dir="ltr"
              onPointerDown={(e) => e.stopPropagation()}
              className={`absolute bottom-2 sm:bottom-3 right-2 sm:right-3 z-20 inline-flex items-center rounded-[3px] border backdrop-blur-sm select-none ${
                isLightStage
                  ? 'bg-white/90 border-slate-300 text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.12)]'
                  : 'bg-[#0E121B]/92 border-white/[0.12] text-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.5)]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleStepZoom(-0.25)}
                disabled={zoom <= MIN_ZOOM + 0.001}
                aria-label="Zoom out"
                title="Zoom Out"
                className={`h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  isLightStage ? 'hover:bg-slate-200/80' : 'hover:bg-white/[0.08]'
                }`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <span
                className={`h-4 w-[1px] ${isLightStage ? 'bg-slate-300' : 'bg-white/[0.10]'}`}
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={handleFitBoard}
                title="Reset to 100% Fit (0)"
                className={`h-8 sm:h-7 px-2 font-mono text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                  isLightStage ? 'hover:bg-slate-200/80 text-slate-800' : 'hover:bg-white/[0.08] text-slate-100'
                }`}
              >
                {Math.round(zoom * 100)}%
              </button>

              <span
                className={`h-4 w-[1px] ${isLightStage ? 'bg-slate-300' : 'bg-white/[0.10]'}`}
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={() => handleStepZoom(0.25)}
                disabled={zoom >= MAX_ZOOM - 0.001}
                aria-label="Zoom in"
                title="Zoom In"
                className={`h-8 w-8 sm:h-7 sm:w-7 inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                  isLightStage ? 'hover:bg-slate-200/80' : 'hover:bg-white/[0.08]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>

              <span
                className={`h-4 w-[1px] ${isLightStage ? 'bg-slate-300' : 'bg-white/[0.10]'}`}
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={handleFitBoard}
                title="Fit Board to Stage [0]"
                className={`h-8 sm:h-7 px-2 inline-flex items-center gap-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                  zoom > 1.02 || Math.abs(pan.x) > 1 || Math.abs(pan.y) > 1
                    ? isLightStage
                      ? 'bg-amber-500/15 text-amber-800 font-semibold'
                      : 'bg-amber-500/20 text-amber-300 font-semibold'
                    : isLightStage
                      ? 'hover:bg-slate-200/80 text-slate-700'
                      : 'hover:bg-white/[0.08] text-slate-300'
                }`}
              >
                <Scan className="w-3 h-3" />
                <span className="sm:hidden">{isAr ? 'ضبط' : 'Reset'}</span>
                <span className="hidden sm:inline">Fit</span>
                <span className={`hidden sm:inline ${isLightStage ? 'text-slate-400' : 'text-slate-500'}`}>[0]</span>
              </button>

              <span
                className={`hidden sm:inline-block h-4 w-[1px] ${isLightStage ? 'bg-slate-300' : 'bg-white/[0.10]'}`}
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen workbench'}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Workbench'}
                className={`hidden sm:inline-flex h-7 w-7 items-center justify-center transition-colors cursor-pointer ${
                  isLightStage ? 'hover:bg-slate-200/80' : 'hover:bg-white/[0.08]'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>
        )}

        {/* Bottom Logic Probe Hover Readout Bar (Compact on < 640px, unchanged on sm+) */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:gap-4 px-2.5 sm:px-4 py-1.5 bg-slate-50 dark:bg-[#11151E] border-t border-slate-200 dark:border-white/[0.08] text-[11px] sm:text-xs">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <span className="type-micro text-slate-500 shrink-0">{isAr ? 'المجس' : 'PROBE'}</span>
            <span className="hairline-sep" aria-hidden="true" />
            {probe ? (
              <span className="text-slate-800 dark:text-slate-200 line-clamp-2 sm:line-clamp-none sm:truncate font-mono tabular-nums" dir="ltr">
                <strong className="text-amber-700 dark:text-amber-400 font-semibold">{probe.net}</strong>
                <span className="mx-1.5 sm:mx-2 text-slate-400 dark:text-slate-600">·</span>
                <span
                  className={
                    probe.signal === 'HIGH'
                      ? 'text-red-600 dark:text-red-400 font-semibold'
                      : probe.signal === 'LOW'
                        ? 'text-blue-700 dark:text-blue-400 font-semibold'
                        : probe.signal === 'CLK'
                          ? 'text-amber-700 dark:text-yellow-300 font-semibold'
                          : 'text-slate-500'
                  }
                >
                  {probe.signal === 'HIGH'
                    ? '5.00V HIGH'
                    : probe.signal === 'LOW'
                      ? '0.00V LOW'
                      : probe.signal === 'CLK'
                        ? 'ACTIVE CLK'
                        : '0.00V OFF'}
                </span>
                <span className="mx-1.5 sm:mx-2 text-slate-400 dark:text-slate-600">·</span>
                <span className="text-slate-600 dark:text-slate-400">{probe.detail}</span>
              </span>
            ) : (
              <span className="text-slate-600 dark:text-slate-400 line-clamp-2 sm:line-clamp-none sm:truncate">
                <span className="sm:hidden">
                  {viewMode === '3d'
                    ? isAr
                      ? 'اسحب للتدوير 360° · اضغط الخلف لفحص اللحام'
                      : 'Drag to orbit 360° · Tap Back for solder side'
                    : isAr
                      ? 'قرّب بإصبعين للتكبير · اضغط المفاتيح SW1–SW3'
                      : 'Pinch to zoom · Tap SW1–SW3, STEP, RST, RV1'}
                </span>
                <span className="hidden sm:inline">
                  {viewMode === '3d' ? (
                    isAr ? (
                      'اسحب للتدوير 360° وفحص اللحام بالخلف ووصلات السلك العلوية · مرّر المؤشر للفحص · انقر SW1–SW3 أو RV1'
                    ) : (
                      'Drag to orbit 360° & inspect back B.Cu solder fillets & top wire jumpers · Hover part/pad to probe · Click SW1–SW3, BTN_CLK, BTN_RST, RV1'
                    )
                  ) : isAr ? (
                    <>
                      مرّر المؤشر للفحص · عجلة الفأرة للتكبير (<span className="tech-ltr">0.85x–5x</span>) · اسحب للتحريك · اضغط مرتين للتقريب ·{' '}
                      <span className="tech-ltr text-slate-800 dark:text-slate-300">SW1–SW3 / RV1</span>
                    </>
                  ) : (
                    'Hover trace/part to probe · Wheel zoom (0.85x–5x) · Drag to pan · Double-click quadrant · Click SW1–SW3, BTN_CLK, BTN_RST, RV1'
                  )}
                </span>
              </span>
            )}
          </div>
          <div className="hidden sm:flex items-center gap-3 shrink-0 text-[11px] font-mono text-slate-600 dark:text-slate-400" dir="ltr">
            <span className="text-slate-500 uppercase tracking-wider">Event</span>
            <span className="hairline-sep" aria-hidden="true" />
            <span className="text-slate-800 dark:text-slate-200 truncate max-w-[340px]">{state.lastEvent}</span>
          </div>
        </div>
      </div>
    </div>
  );
});
PcbCanvas.displayName = 'PcbCanvas';
