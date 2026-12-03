import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FlipHorizontal2,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  Volume2,
  VolumeX,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CircuitState, DerivedSignals } from '../engine/circuitEngine';
import type { UiLocale } from '../utils/i18n';
import type { ThemeMode } from '../utils/theme';
import { playContinuityBeep } from '../utils/continuityAudio';
import { triggerFileDownload } from '../utils/kicadExporter';
import {
  PROTO_BOARD_H,
  PROTO_BOARD_W,
  PROTO_COLS,
  PROTO_MOUNTING_HOLES,
  PROTO_ORIGIN_X,
  PROTO_ORIGIN_Y,
  PROTO_PITCH_MM,
  PROTO_ROWS,
  buildProtoBoardLayout,
  formatHoleCoord,
  generateProtoWiringCsv,
  getProtoLocalPads,
  holeToMmX,
  holeToMmY,
  rowToLabel,
  type ProtoComponent,
  type ProtoPad,
  type ProtoStageId,
  type ProtoWireEntry,
} from '../utils/protoBoardData';

type ProtoSideView = 'top' | 'bottom' | 'xray';
type StageFilter = 'all' | ProtoStageId;

interface ProtoBoardViewProps {
  state: CircuitState;
  signals: DerivedSignals;
  locale?: UiLocale;
  theme?: ThemeMode;
  onTogglePower: () => void;
  onToggleMode: () => void;
  onToggleDir: () => void;
  onManualStepPress: () => void;
  onManualStepRelease: () => void;
  onResetPress: () => void;
  onResetRelease: () => void;
  onChangeFreq: (hz: number) => void;
}

const SOLDER_CHECKLIST_KEY = 'bcd_proto_solder_checklist_v1';
const MIN_ZOOM = 0.85;
const MAX_ZOOM = 5.0;

function isNetActiveLive(netName: string, state: CircuitState, signals: DerivedSignals): boolean {
  if (!state.powerOn || !netName) return false;
  if (netName === 'VCC' || netName === '+5V_IN' || netName === '+5V_FUSED' || netName === 'LED1_A') return true;
  if (netName === 'GND') return false;
  if (netName === 'CLK_AUTO') return state.clkAutoLevel;
  if (netName === 'CLK_MANUAL') return state.clkManualLevel;
  if (netName === 'CLK_MAIN' || netName === 'LED3_A') return state.clkMainLevel;
  if (netName === 'MODE_SEL' || netName === 'LED2_A') return state.modeAuto;
  if (netName === 'DIR_SEL' || netName === 'LED4_A') return state.dirUp;
  if (netName === '/DIR_SEL') return !state.dirUp;
  if (netName === 'CPU_IN') return signals.cpuIn === 'HIGH';
  if (netName === 'CPD_IN') return signals.cpdIn === 'HIGH';
  if (netName === 'BTN_CLK_RAW' || netName === 'BTN_CLK_FILT') return !state.btnClkPressed;
  if (netName === 'BTN_RST_RAW' || netName === 'BTN_RST_FILT') return !state.btnRstPressed;
  if (netName === 'RST_PULSE') return state.btnRstPressed;
  if (netName === 'MR_ALL' || netName === 'MR_AUTO' || netName === 'STR_MR_RC') {
    return state.mrPulseActive || state.btnRstPressed;
  }
  if (netName === '/MR_AUTO') return !(state.mrPulseActive || state.btnRstPressed);
  if (netName === '/PL_ALL') return !state.plPulseActive;
  if (netName === 'STR_PL_RC') return state.plPulseActive;
  if (netName === 'OVER_100') return signals.over100 === 'HIGH';
  if (netName === 'H_IS_1') return (state.hundreds & 1) === 1 && ((state.hundreds >> 3) & 1) === 0;
  if (netName === '/H_Q3') return ((state.hundreds >> 3) & 1) === 0;
  if (netName === 'U4_TCU') return signals.u4Tcu === 'HIGH';
  if (netName === 'U5_TCU') return signals.u5Tcu === 'HIGH';
  if (netName === 'U4_TCD') return signals.u4Tcd === 'HIGH';
  if (netName === 'U5_TCD') return signals.u5Tcd === 'HIGH';
  if (netName.startsWith('U_Q')) return ((state.units >> Number(netName.slice(3))) & 1) === 1;
  if (netName.startsWith('T_Q')) return ((state.tens >> Number(netName.slice(3))) & 1) === 1;
  if (netName.startsWith('H_Q')) return ((state.hundreds >> Number(netName.slice(3))) & 1) === 1;

  const segMatch = netName.match(/^(DS[123])_(?:DRV_)?([A-G])$/);
  if (segMatch) {
    const segIdx = segMatch[2].charCodeAt(0) - 65;
    if (segMatch[1] === 'DS1') return signals.hSegs[segIdx];
    if (segMatch[1] === 'DS2') return signals.tSegs[segIdx];
    return signals.uSegs[segIdx];
  }
  return false;
}

/** Realistic 5161AS 7-segment display positioned on integer 2.54 mm perfboard holes */
const ProtoSeg7: React.FC<{
  x: number;
  y: number;
  refName: string;
  segments: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  powered: boolean;
  color: 'red' | 'green';
  showLabel: boolean;
  dimmed: boolean;
}> = React.memo(({ x, y, refName, segments, powered, color, showLabel, dimmed }) => {
  const [a, b, c, d, e, f, g] = segments;
  const onFill = color === 'red' ? '#FF2626' : '#16D15A';
  const offFill = '#D4D8DF';
  const segFill = (lit: boolean) => (powered && lit ? onFill : offFill);

  // Pins span x..x+10.16 (5 holes), y..y+15.24 (7 holes), body centered at (+5.08, +7.62)
  return (
    <g transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.25 : 1}>
      <rect x={-0.7} y={-1.1} width={12.8} height={18.8} rx={0.4} fill="rgba(0,0,0,0.42)" />
      <rect x={-1.3} y={-1.8} width={12.76} height={18.84} rx={0.38} fill="#D1D5DB" stroke="#9CA3AF" strokeWidth={0.18} />
      <rect x={-1.15} y={-1.65} width={12.46} height={18.54} rx={0.28} fill="#ECEFF3" />
      <rect x={-0.45} y={-0.65} width={11.06} height={16.54} rx={0.22} fill="#14181F" />

      <g transform="translate(0.15, 0.25)">
        <polygon points="2.5,1.2 7.5,1.2 6.8,2.2 3.1,2.2" fill={segFill(a)} />
        <polygon points="7.9,1.6 8.6,2.3 8.0,6.6 7.1,6.0 7.5,2.4" fill={segFill(b)} />
        <polygon points="7.3,8.1 8.1,8.7 7.5,13.1 6.7,12.4 7.1,8.8" fill={segFill(c)} />
        <polygon points="1.8,13.4 6.6,13.4 5.9,12.4 2.4,12.4" fill={segFill(d)} />
        <polygon points="1.7,8.2 2.5,8.8 2.1,12.2 1.2,12.9 1.6,8.7" fill={segFill(e)} />
        <polygon points="2.2,1.7 3.0,2.4 2.6,6.0 1.8,6.6 2.1,2.3" fill={segFill(f)} />
        <polygon points="2.4,7.3 3.2,6.8 6.9,6.8 7.6,7.3 6.8,7.9 3.1,7.9" fill={segFill(g)} />
        <circle cx={9.1} cy={13.0} r={0.55} fill={offFill} opacity={0.45} />
      </g>

      {showLabel && (
        <text
          x={5.08}
          y={-2.5}
          textAnchor="middle"
          fill="#FEF3C7"
          fontSize={1.7}
          fontFamily="IBM Plex Mono, monospace"
          fontWeight={700}
        >
          {refName}
        </text>
      )}
    </g>
  );
});
ProtoSeg7.displayName = 'ProtoSeg7';

/** Memoized static Double-Sided FR-4 Perfboard substrate + 66x44 plated hole matrix + edge coordinates */
const StaticPerfboardBase = React.memo<{
  side: ProtoSideView;
  boardTitle: string;
}>(({ side, boardTitle }) => {
  const isBottom = side === 'bottom';
  const colIndices = useMemo(() => Array.from({ length: PROTO_COLS }, (_, i) => i), []);
  const rowIndices = useMemo(() => Array.from({ length: PROTO_ROWS }, (_, i) => i), []);

  return (
    <g>
      {/* Cast shadow */}
      <rect x={1.2} y={1.4} width={PROTO_BOARD_W} height={PROTO_BOARD_H} rx={2.2} fill="rgba(0,0,0,0.42)" />

      {/* Double-Sided FR-4 Fiberglass Perfboard Body */}
      <rect
        x={0}
        y={0}
        width={PROTO_BOARD_W}
        height={PROTO_BOARD_H}
        rx={2.0}
        fill={isBottom ? 'url(#protoFr4Bottom)' : 'url(#protoFr4Top)'}
        stroke="#0A2817"
        strokeWidth={0.5}
      />

      {/* Subtle fiberglass weave sheen */}
      <rect
        x={0.4}
        y={0.4}
        width={PROTO_BOARD_W - 0.8}
        height={PROTO_BOARD_H - 0.8}
        rx={1.7}
        fill="none"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth={0.3}
      />

      {/* Crisp White Silkscreen Perimeter Frame */}
      <rect
        x={5.6}
        y={5.6}
        width={PROTO_BOARD_W - 11.2}
        height={PROTO_BOARD_H - 11.2}
        rx={0.5}
        fill="none"
        stroke="rgba(241,245,249,0.52)"
        strokeWidth={0.18}
      />

      {/* 66x44 Plated-Through-Hole Donut Matrix via Single Pattern Rect (Zero DOM Bloat!) */}
      <rect
        x={PROTO_ORIGIN_X - PROTO_PITCH_MM / 2}
        y={PROTO_ORIGIN_Y - PROTO_PITCH_MM / 2}
        width={PROTO_COLS * PROTO_PITCH_MM}
        height={PROTO_ROWS * PROTO_PITCH_MM}
        fill={isBottom ? 'url(#perfHoleBottomPattern)' : 'url(#perfHoleTopPattern)'}
      />

      {/* Corner M3 Mounting Holes (Tin-Plated Ring + 3.2mm Drill) */}
      {PROTO_MOUNTING_HOLES.map(([hx, hy], idx) => (
        <g key={`mh-${idx}`}>
          <circle cx={hx} cy={hy} r={2.5} fill="url(#tinRingGrad)" stroke="#475569" strokeWidth={0.16} />
          <circle cx={hx} cy={hy} r={1.5} fill="#0A1016" stroke="#334155" strokeWidth={0.14} />
        </g>
      ))}

      {/* Top & Bottom Silkscreen Column Coordinates (1..66; mirrored on bottom side so coordinates match real perfboard!) */}
      <g fontFamily="IBM Plex Mono, monospace" fontSize={1.08} fill="rgba(241,245,249,0.82)">
        {colIndices.map((c) => {
          const cx = isBottom ? PROTO_BOARD_W - holeToMmX(c) : holeToMmX(c);
          const isMajor = (c + 1) % 5 === 0 || c === 0 || c === PROTO_COLS - 1;
          return (
            <React.Fragment key={`col-${c}`}>
              <text
                x={cx}
                y={4.85}
                textAnchor="middle"
                fontWeight={isMajor ? 700 : 400}
                opacity={isMajor ? 0.96 : 0.62}
              >
                {c + 1}
              </text>
              <text
                x={cx}
                y={PROTO_BOARD_H - 3.6}
                textAnchor="middle"
                fontWeight={isMajor ? 700 : 400}
                opacity={isMajor ? 0.96 : 0.62}
              >
                {c + 1}
              </text>
            </React.Fragment>
          );
        })}
      </g>

      {/* Left & Right Silkscreen Row Coordinates (A..AR) */}
      <g fontFamily="IBM Plex Mono, monospace" fontSize={1.12} fill="rgba(241,245,249,0.84)">
        {rowIndices.map((r) => {
          const ry = holeToMmY(r) + 0.36;
          const lbl = rowToLabel(r);
          const isRailRow = r === 0 || r === 23 || r === 24 || r === 43;
          return (
            <React.Fragment key={`row-${r}`}>
              <text
                x={4.9}
                y={ry}
                textAnchor="end"
                fontWeight={isRailRow ? 700 : 500}
                fill={r === 0 || r === 23 ? '#FCA5A5' : r === 24 || r === 43 ? '#CBD5E1' : 'rgba(241,245,249,0.82)'}
              >
                {lbl}
              </text>
              <text
                x={PROTO_BOARD_W - 4.9}
                y={ry}
                textAnchor="start"
                fontWeight={isRailRow ? 700 : 500}
                fill={r === 0 || r === 23 ? '#FCA5A5' : r === 24 || r === 43 ? '#CBD5E1' : 'rgba(241,245,249,0.82)'}
              >
                {lbl}
              </text>
            </React.Fragment>
          );
        })}
      </g>

      {/* Board Edge Silkscreen Spec Line */}
      <text
        x={PROTO_BOARD_W / 2}
        y={2.55}
        textAnchor="middle"
        fill="rgba(241,245,249,0.9)"
        fontSize={1.45}
        fontFamily="IBM Plex Mono, monospace"
        fontWeight={600}
        letterSpacing="0.06em"
      >
        {boardTitle}
      </text>
    </g>
  );
});
StaticPerfboardBase.displayName = 'StaticPerfboardBase';

export const ProtoBoardView: React.FC<ProtoBoardViewProps> = ({
  state,
  signals,
  locale = 'en',
  theme = 'dark',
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
  const layout = useMemo(() => buildProtoBoardLayout(), []);

  const [sideView, setSideView] = useState<ProtoSideView>('top');
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
  const [showTopJumpers, setShowTopJumpers] = useState<boolean>(true);
  const [showBottomSolder, setShowBottomSolder] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [continuityBeep, setContinuityBeep] = useState<boolean>(true);
  const [selectedNet, setSelectedNet] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [hoveredHole, setHoveredHole] = useState<{
    col: number;
    row: number;
    pad?: ProtoPad;
  } | null>(null);
  const [wireQuery, setWireQuery] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Zoom / Pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const stageOuterRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
    moved: boolean;
  } | null>(null);

  // Persistent solder checklist
  const [solderedWires, setSolderedWires] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(SOLDER_CHECKLIST_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const toggleWireSoldered = useCallback((wireId: string) => {
    setSolderedWires((prev) => {
      const next = { ...prev, [wireId]: !prev[wireId] };
      try {
        window.localStorage.setItem(SOLDER_CHECKLIST_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  // Fast hole lookup map (col,row) -> ProtoPad
  const padByHole = useMemo(() => {
    const map = new Map<string, ProtoPad>();
    for (const p of layout.pads) {
      map.set(`${p.col},${p.row}`, p);
    }
    return map;
  }, [layout.pads]);

  // Pads per net for continuity readout
  const padsByNet = useMemo(() => {
    const map = new Map<string, ProtoPad[]>();
    for (const p of layout.pads) {
      if (!p.net) continue;
      let list = map.get(p.net);
      if (!list) {
        list = [];
        map.set(p.net, list);
      }
      list.push(p);
    }
    return map;
  }, [layout.pads]);

  const handleSelectNet = useCallback(
    (netName: string | null, wireId?: string | null) => {
      if (!netName) {
        setSelectedNet(null);
        setSelectedWireId(null);
        return;
      }
      setSelectedNet((prev) => {
        if (prev === netName && !wireId) {
          setSelectedWireId(null);
          return null;
        }
        if (continuityBeep) {
          playContinuityBeep(netName === 'VCC' || netName === 'GND' ? 'rail' : 'signal');
        }
        setSelectedWireId(wireId ?? null);
        return netName;
      });
    },
    [continuityBeep]
  );

  const handleSelectWireRow = useCallback(
    (wire: ProtoWireEntry) => {
      if (selectedWireId === wire.id) {
        setSelectedWireId(null);
        setSelectedNet(null);
        return;
      }
      setSelectedWireId(wire.id);
      setSelectedNet(wire.netName);
      if (continuityBeep) {
        playContinuityBeep(wire.netName === 'VCC' || wire.netName === 'GND' ? 'rail' : 'signal');
      }
    },
    [selectedWireId, continuityBeep]
  );

  const handleDownloadCsv = useCallback(() => {
    const csv = generateProtoWiringCsv(layout);
    triggerFileDownload('bcd_0_100_perfboard_wiring_guide.csv', csv, 'text/csv;charset=utf-8');
  }, [layout]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === stageOuterRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!stageOuterRef.current) return;
    if (document.fullscreenElement === stageOuterRef.current) {
      void document.exitFullscreen?.();
    } else {
      void stageOuterRef.current.requestFullscreen?.();
    }
  }, []);

  // SVG screen-to-board coordinate helper
  const clientToBoardMm = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const vbW = (PROTO_BOARD_W + 6) / zoom;
      const vbH = (PROTO_BOARD_H + 6) / zoom;
      const vbX = -3 + (PROTO_BOARD_W + 6 - vbW) / 2 - pan.x;
      const vbY = -3 + (PROTO_BOARD_H + 6 - vbH) / 2 - pan.y;

      // Account for preserveAspectRatio="xMidYMid meet"
      const scale = Math.min(rect.width / vbW, rect.height / vbH);
      const renderedW = vbW * scale;
      const renderedH = vbH * scale;
      const offsetX = rect.left + (rect.width - renderedW) / 2;
      const offsetY = rect.top + (rect.height - renderedH) / 2;

      const x = vbX + (clientX - offsetX) / scale;
      const y = vbY + (clientY - offsetY) / scale;
      return { x, y };
    },
    [zoom, pan]
  );

  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const target = e.target as HTMLElement | SVGElement | null;
      if (target?.closest('[data-proto-interactive="true"]')) return;
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        moved: false,
      };
      setIsPanning(true);
    },
    [pan]
  );

  const handleStagePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const drag = dragRef.current;
      if (drag && drag.pointerId === e.pointerId) {
        const dxPx = e.clientX - drag.startClientX;
        const dyPx = e.clientY - drag.startClientY;
        if (Math.hypot(dxPx, dyPx) > 4) {
          drag.moved = true;
        }
        if (drag.moved && svgRef.current) {
          const rect = svgRef.current.getBoundingClientRect();
          const mmPerPx = ((PROTO_BOARD_W + 6) / zoom) / Math.max(1, rect.width);
          setPan({
            x: Math.max(-75, Math.min(75, drag.startPanX + dxPx * mmPerPx)),
            y: Math.max(-55, Math.min(55, drag.startPanY + dyPx * mmPerPx)),
          });
        }
      }

      const mm = clientToBoardMm(e.clientX, e.clientY);
      if (!mm) return;
      const logicalX = sideView === 'bottom' ? PROTO_BOARD_W - mm.x : mm.x;
      const col = Math.round((logicalX - PROTO_ORIGIN_X) / PROTO_PITCH_MM);
      const row = Math.round((mm.y - PROTO_ORIGIN_Y) / PROTO_PITCH_MM);
      if (col >= 0 && col < PROTO_COLS && row >= 0 && row < PROTO_ROWS) {
        const pad = padByHole.get(`${col},${row}`);
        setHoveredHole({ col, row, pad });
      } else {
        setHoveredHole(null);
      }
    },
    [clientToBoardMm, padByHole, sideView, zoom]
  );

  const handleStagePointerUp = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const drag = dragRef.current;
      if (drag && drag.pointerId === e.pointerId) {
        const wasClick = !drag.moved;
        dragRef.current = null;
        setIsPanning(false);
        if (wasClick) {
          const mm = clientToBoardMm(e.clientX, e.clientY);
          if (mm) {
            const logicalX = sideView === 'bottom' ? PROTO_BOARD_W - mm.x : mm.x;
            const col = Math.round((logicalX - PROTO_ORIGIN_X) / PROTO_PITCH_MM);
            const row = Math.round((mm.y - PROTO_ORIGIN_Y) / PROTO_PITCH_MM);
            const pad = padByHole.get(`${col},${row}`);
            if (pad && pad.net) {
              handleSelectNet(pad.net, null);
            }
          }
        }
      }
    },
    [clientToBoardMm, handleSelectNet, padByHole, sideView]
  );

  const handleWheelZoom = useCallback((e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    setZoom((z) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z * factor * 100) / 100)));
  }, []);

  const resetViewport = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const filteredWires = useMemo(() => {
    const q = wireQuery.trim().toLowerCase();
    return layout.wires.filter((w) => {
      if (stageFilter !== 'all' && w.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        w.id.toLowerCase().includes(q) ||
        w.netName.toLowerCase().includes(q) ||
        w.fromRefPin.toLowerCase().includes(q) ||
        w.toRefPin.toLowerCase().includes(q) ||
        w.fromCoord.toLowerCase().includes(q) ||
        w.toCoord.toLowerCase().includes(q) ||
        w.colorNameEn.toLowerCase().includes(q)
      );
    });
  }, [layout.wires, stageFilter, wireQuery]);

  const solderedCount = useMemo(
    () => layout.wires.reduce((acc, w) => acc + (solderedWires[w.id] ? 1 : 0), 0),
    [layout.wires, solderedWires]
  );

  const selectedWireObj = useMemo(
    () => (selectedWireId ? layout.wires.find((w) => w.id === selectedWireId) ?? null : null),
    [layout.wires, selectedWireId]
  );

  const selectedNetPads = useMemo(
    () => (selectedNet ? padsByNet.get(selectedNet) ?? [] : []),
    [selectedNet, padsByNet]
  );

  const vbW = (PROTO_BOARD_W + 6) / zoom;
  const vbH = (PROTO_BOARD_H + 6) / zoom;
  const vbX = -3 + (PROTO_BOARD_W + 6 - vbW) / 2 - pan.x;
  const vbY = -3 + (PROTO_BOARD_H + 6 - vbH) / 2 - pan.y;

  const isBottom = sideView === 'bottom';
  const showTopLayerWires = sideView === 'top' ? showTopJumpers : sideView === 'xray' ? showTopJumpers : false;
  const showBotLayerSolder = sideView === 'bottom' ? showBottomSolder : sideView === 'xray' ? showBottomSolder : false;

  const stageTabs: Array<{ id: StageFilter; en: string; ar: string }> = [
    { id: 'all', en: 'All Stages', ar: 'كل المراحل' },
    { id: 'power', en: '1. Power Rails', ar: '1. خطوط الطاقة' },
    { id: 'clock', en: '2. Clock & Step', ar: '2. الساعة والخطوة' },
    { id: 'counters', en: '3. 74HC192 Cascade', ar: '3. عدّادات 74HC192' },
    { id: 'interlock', en: '4. 0–100 Interlock', ar: '4. قفل 0–100' },
    { id: 'display', en: '5. Displays & 4511', ar: '5. الشاشات و4511' },
  ];

  // Render an individual THT component on the perfboard (Component Side or Ghosted on Solder Side)
  const renderProtoComponent = (comp: ProtoComponent) => {
    const x = holeToMmX(comp.baseCol);
    const y = holeToMmY(comp.baseRow);
    const dimmed = stageFilter !== 'all' && comp.stage !== stageFilter;

    // On Solder Side (bottom view), show clean ghosted footprint outline + un-mirrored ref so user never solders wrong pin
    if (isBottom) {
      const lpads = getProtoLocalPads(comp.kind);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const p of lpads) {
        const px = p.dc * PROTO_PITCH_MM;
        const py = p.dr * PROTO_PITCH_MM;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const padM = 1.15;
      const bw = Math.max(2.5, maxX - minX + padM * 2);
      const bh = Math.max(2.5, maxY - minY + padM * 2);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      return (
        <g key={`ghost-${comp.ref}`} transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.14 : 0.45}>
          <rect
            x={minX - padM}
            y={minY - padM}
            width={bw}
            height={bh}
            rx={0.5}
            fill="rgba(15,23,42,0.16)"
            stroke="rgba(226,232,240,0.42)"
            strokeWidth={0.18}
            strokeDasharray="0.9 0.7"
          />
          {showLabels && (
            <g transform={`translate(${cx}, ${cy}) scale(-1, 1)`}>
              <text
                x={0}
                y={0.55}
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize={comp.kind.startsWith('dip') || comp.kind === 'seg7' ? 2.1 : 1.35}
                fontFamily="IBM Plex Mono, monospace"
                fontWeight={600}
              >
                {comp.ref}
              </text>
            </g>
          )}
        </g>
      );
    }

    // Component Side (Top)
    if (comp.kind === 'seg7') {
      const segs =
        comp.ref === 'DS1'
          ? signals.hSegs
          : comp.ref === 'DS2'
            ? signals.tSegs
            : signals.uSegs;
      return (
        <ProtoSeg7
          key={comp.ref}
          x={x}
          y={y}
          refName={comp.ref}
          segments={segs}
          powered={state.powerOn}
          color={state.displayColor}
          showLabel={showLabels}
          dimmed={dimmed}
        />
      );
    }

    if (comp.kind === 'dip8' || comp.kind === 'dip14' || comp.kind === 'dip16') {
      const half = comp.kind === 'dip8' ? 4 : comp.kind === 'dip14' ? 7 : 8;
      const spanX = (half - 1) * PROTO_PITCH_MM;
      const spanY = 3 * PROTO_PITCH_MM; // 7.62 mm
      return (
        <g key={comp.ref} transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.24 : 1}>
          {/* DIP IC Socket + Molded Black Epoxy Body */}
          <rect x={-1.05} y={-0.35} width={spanX + 2.1} height={spanY + 0.7} rx={0.45} fill="#0F172A" stroke="#334155" strokeWidth={0.22} />
          <rect x={-0.75} y={0.55} width={spanX + 1.5} height={spanY - 1.1} rx={0.3} fill="#1E2530" stroke="#475569" strokeWidth={0.16} />
          {/* Pin 1 Orientation Notch (Left Edge) */}
          <path
            d={`M -0.75 ${spanY / 2 - 1.05} A 1.05 1.05 0 0 1 -0.75 ${spanY / 2 + 1.05}`}
            fill="#0B0F17"
            stroke="#64748B"
            strokeWidth={0.16}
          />
          {/* Pin 1 white index dot near bottom-left */}
          <circle cx={0.45} cy={spanY - 1.25} r={0.36} fill="#CBD5E1" />
          {/* Laser-etched IC Part Number & Reference */}
          <text
            x={spanX / 2 + 0.3}
            y={spanY / 2 - 0.15}
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize={1.7}
            fontFamily="IBM Plex Mono, monospace"
            fontWeight={700}
          >
            {comp.ref}
          </text>
          <text
            x={spanX / 2 + 0.3}
            y={spanY / 2 + 1.65}
            textAnchor="middle"
            fill="#94A3B8"
            fontSize={1.25}
            fontFamily="IBM Plex Mono, monospace"
          >
            {comp.value}
          </text>
        </g>
      );
    }

    if (comp.kind === 'res_h' || comp.kind === 'res_v') {
      const isV = comp.kind === 'res_v';
      const is330 = comp.value === '330R';
      const is10k = comp.value === '10k';
      const is3k3 = comp.value === '3.3k';
      const is2k2 = comp.value === '2.2k';
      const bands = is330
        ? ['#F97316', '#F97316', '#92400E', '#D97706']
        : is10k
          ? ['#92400E', '#111827', '#F97316', '#D97706']
          : is3k3
            ? ['#F97316', '#F97316', '#EF4444', '#D97706']
            : is2k2
              ? ['#EF4444', '#EF4444', '#EF4444', '#D97706']
              : ['#92400E', '#111827', '#EF4444', '#D97706']; // 1k

      return (
        <g
          key={comp.ref}
          transform={isV ? `translate(${x}, ${y}) rotate(90)` : `translate(${x}, ${y})`}
          opacity={dimmed ? 0.24 : 1}
        >
          {/* Bent tinned axial wire leads */}
          <line x1={0} y1={0} x2={10.16} y2={0} stroke="#CBD5E1" strokeWidth={0.48} />
          {/* Metal-film / Carbon resistor ceramic body */}
          <rect x={2.1} y={-0.95} width={5.96} height={1.9} rx={0.62} fill={is330 ? '#60A5FA' : '#E7C89C'} stroke="rgba(15,23,42,0.45)" strokeWidth={0.14} />
          <rect x={3.0} y={-0.95} width={0.52} height={1.9} fill={bands[0]} />
          <rect x={4.05} y={-0.95} width={0.52} height={1.9} fill={bands[1]} />
          <rect x={5.1} y={-0.95} width={0.52} height={1.9} fill={bands[2]} />
          <rect x={6.65} y={-0.95} width={0.45} height={1.9} fill={bands[3]} />
          {showLabelIfCompact(showLabels, comp.ref, isV)}
        </g>
      );
    }

    if (comp.kind === 'diode_h' || comp.kind === 'diode_v') {
      const isV = comp.kind === 'diode_v';
      const isSchottky = comp.value === '1N5819';
      return (
        <g
          key={comp.ref}
          transform={isV ? `translate(${x}, ${y}) rotate(90)` : `translate(${x}, ${y})`}
          opacity={dimmed ? 0.24 : 1}
        >
          <line x1={0} y1={0} x2={7.62} y2={0} stroke="#CBD5E1" strokeWidth={0.48} />
          <rect
            x={1.7}
            y={-0.95}
            width={4.22}
            height={1.9}
            rx={0.4}
            fill={isSchottky ? '#1F2937' : '#EA580C'}
            stroke="rgba(15,23,42,0.5)"
            strokeWidth={0.14}
          />
          {/* Cathode stripe near Pin 1 */}
          <rect x={2.1} y={-0.95} width={0.75} height={1.9} fill={isSchottky ? '#E2E8F0' : '#111827'} />
          {showLabels && (
            <text
              x={3.81}
              y={-1.45}
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize={1.25}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              {comp.ref}
            </text>
          )}
        </g>
      );
    }

    if (comp.kind === 'cap_elec') {
      return (
        <g key={comp.ref} transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.24 : 1}>
          <circle cx={1.27} cy={0} r={2.35} fill="#1E3A8A" stroke="#0F172A" strokeWidth={0.22} />
          <path d="M 1.8 -2.15 A 2.35 2.35 0 0 1 1.8 2.15 L 1.2 1.8 L 1.2 -1.8 Z" fill="#93C5FD" opacity={0.85} />
          <circle cx={1.27} cy={0} r={1.2} fill="#CBD5E1" opacity={0.3} />
          <text x={0.2} y={0.45} fill="#FEF08A" fontSize={1.35} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
            +
          </text>
          {showLabels && (
            <text x={1.27} y={-2.85} textAnchor="middle" fill="#F8FAFC" fontSize={1.3} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {comp.ref}
            </text>
          )}
        </g>
      );
    }

    if (comp.kind === 'cap_cer') {
      return (
        <g key={comp.ref} transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.24 : 1}>
          <ellipse cx={1.27} cy={0} rx={1.75} ry={0.95} fill="#D97706" stroke="#78350F" strokeWidth={0.16} />
          <ellipse cx={1.15} cy={-0.25} rx={0.95} ry={0.35} fill="#FCD34D" opacity={0.45} />
          {showLabels && (
            <text x={1.27} y={-1.45} textAnchor="middle" fill="#FDE68A" fontSize={1.1} fontFamily="IBM Plex Mono, monospace">
              {comp.ref}
            </text>
          )}
        </g>
      );
    }

    if (comp.kind === 'fuse') {
      return (
        <g key={comp.ref} transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.24 : 1}>
          <rect x={0.5} y={-1.25} width={4.08} height={2.5} rx={0.7} fill="#F59E0B" stroke="#78350F" strokeWidth={0.18} />
          <text x={2.54} y={0.42} textAnchor="middle" fill="#451A03" fontSize={1.15} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
            F1
          </text>
        </g>
      );
    }

    if (comp.kind === 'led') {
      const lit =
        state.powerOn &&
        (comp.ref === 'LED1'
          ? true
          : comp.ref === 'LED2'
            ? state.modeAuto
            : comp.ref === 'LED3'
              ? state.clkMainLevel
              : state.dirUp);
      const fillOn =
        comp.ref === 'LED1'
          ? '#22C55E'
          : comp.ref === 'LED2'
            ? '#FACC15'
            : comp.ref === 'LED3'
              ? '#38BDF8'
              : '#F87171';
      const fillOff =
        comp.ref === 'LED1'
          ? '#14532D'
          : comp.ref === 'LED2'
            ? '#713F12'
            : comp.ref === 'LED3'
              ? '#0C4A6E'
              : '#7F1D1D';

      return (
        <g key={comp.ref} transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.24 : 1}>
          {lit && <circle cx={1.27} cy={0} r={3.6} fill={fillOn} opacity={0.28} />}
          <circle cx={1.27} cy={0} r={2.25} fill={lit ? fillOn : fillOff} stroke="#0F172A" strokeWidth={0.24} />
          <circle cx={0.65} cy={-0.65} r={0.65} fill="#FFFFFF" opacity={lit ? 0.72 : 0.25} />
          {showLabels && (
            <text x={1.27} y={-2.85} textAnchor="middle" fill="#F8FAFC" fontSize={1.25} fontFamily="IBM Plex Mono, monospace" fontWeight={600}>
              {comp.ref}
            </text>
          )}
        </g>
      );
    }

    if (comp.kind === 'sw3') {
      const active =
        comp.ref === 'SW1' ? state.powerOn : comp.ref === 'SW2' ? state.modeAuto : state.dirUp;
      const onClick =
        comp.ref === 'SW1' ? onTogglePower : comp.ref === 'SW2' ? onToggleMode : onToggleDir;
      const knobX = active ? 0.55 : 2.95;
      const badge =
        comp.ref === 'SW1'
          ? state.powerOn
            ? 'ON'
            : 'OFF'
          : comp.ref === 'SW2'
            ? state.modeAuto
              ? 'AUTO'
              : 'MAN'
            : state.dirUp
              ? 'UP'
              : 'DN';

      return (
        <g
          key={comp.ref}
          transform={`translate(${x}, ${y})`}
          opacity={dimmed ? 0.24 : 1}
          data-proto-interactive="true"
          className="cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
        >
          <rect x={-1.1} y={-2.0} width={7.28} height={4.0} rx={0.45} fill="#CBD5E1" stroke="#475569" strokeWidth={0.22} />
          <rect x={-0.3} y={-1.2} width={5.68} height={2.4} rx={0.3} fill="#0F172A" />
          <rect x={knobX} y={-1.05} width={1.85} height={2.1} rx={0.25} fill="#F59E0B" stroke="#78350F" strokeWidth={0.15} />
          <text x={2.54} y={-2.6} textAnchor="middle" fill="#FEF3C7" fontSize={1.35} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
            {comp.ref} · {badge}
          </text>
        </g>
      );
    }

    if (comp.kind === 'btn4') {
      const isClk = comp.ref === 'BTN_CLK';
      const pressed = isClk ? state.btnClkPressed : state.btnRstPressed;
      return (
        <g
          key={comp.ref}
          transform={`translate(${x}, ${y})`}
          opacity={dimmed ? 0.24 : 1}
          data-proto-interactive="true"
          className="cursor-pointer"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (isClk) onManualStepPress();
            else onResetPress();
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            if (isClk) onManualStepRelease();
            else onResetRelease();
          }}
          onPointerLeave={() => {
            if (pressed) {
              if (isClk) onManualStepRelease();
              else onResetRelease();
            }
          }}
        >
          <rect x={-0.55} y={-0.55} width={6.18} height={6.18} rx={0.55} fill="#CBD5E1" stroke="#475569" strokeWidth={0.24} />
          <circle
            cx={2.54}
            cy={2.54}
            r={1.85}
            fill={isClk ? (pressed ? '#2563EB' : '#1E293B') : pressed ? '#DC2626' : '#991B1B'}
            stroke="#0F172A"
            strokeWidth={0.22}
          />
          <text x={2.54} y={-1.2} textAnchor="middle" fill="#FEF3C7" fontSize={1.3} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
            {isClk ? 'STEP' : 'RESET'}
          </text>
        </g>
      );
    }

    if (comp.kind === 'pot3') {
      const norm = Math.max(0, Math.min(1, (state.freqHz - 0.5) / 9.5));
      const angle = -130 + norm * 260;
      return (
        <g
          key={comp.ref}
          transform={`translate(${x}, ${y})`}
          opacity={dimmed ? 0.24 : 1}
          data-proto-interactive="true"
          className="cursor-pointer"
          onClick={(e) => {
            e.stopPropagation();
            const presets = [0.5, 1.0, 2.0, 4.0, 7.0, 10.0];
            const next = presets.find((p) => p > state.freqHz + 0.1) ?? presets[0];
            onChangeFreq(next);
          }}
        >
          <rect x={-0.9} y={-2.5} width={6.88} height={5.0} rx={0.4} fill="#1D4ED8" stroke="#1E3A8A" strokeWidth={0.24} />
          <circle cx={2.54} cy={0} r={1.85} fill="#E2E8F0" stroke="#64748B" strokeWidth={0.18} />
          <g transform={`translate(2.54, 0) rotate(${angle})`}>
            <rect x={-1.35} y={-0.32} width={2.7} height={0.64} rx={0.15} fill="#B45309" />
          </g>
          <text x={2.54} y={-3.1} textAnchor="middle" fill="#BFDBFE" fontSize={1.25} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
            RV1 · {state.freqHz.toFixed(1)}Hz
          </text>
        </g>
      );
    }

    // Barrel Jack / 5V Terminal Block J1
    return (
      <g key={comp.ref} transform={`translate(${x}, ${y})`} opacity={dimmed ? 0.24 : 1}>
        <rect x={-1.3} y={-1.6} width={7.8} height={7.6} rx={0.5} fill="#18181B" stroke="#52525B" strokeWidth={0.25} />
        <rect x={-1.3} y={0.5} width={1.4} height={3.4} fill="#94A3B8" />
        <text x={2.6} y={2.5} textAnchor="middle" fill="#F8FAFC" fontSize={1.45} fontFamily="IBM Plex Mono, monospace" fontWeight={700}>
          J1 5V
        </text>
      </g>
    );
  };

  return (
    <div className="w-full max-w-[1920px] mx-auto px-2 sm:px-3 py-2 flex flex-col gap-3">
      {/* Compact Workbench Spec Header (Zero-Pill Discipline) */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h1 className="font-display text-sm sm:text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {isAr
              ? 'لوحة التجارب ثنائية الوجه (Double-Sided Perfboard)'
              : 'Double-Sided Prototyping Board (Perfboard)'}
          </h1>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            180 × 125 mm · 66 × 44 Holes (2.54 mm) · {layout.stats.totalComponents} THT Parts · {layout.stats.totalWires} Point-to-Point Wires
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-[3px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E131D] text-slate-700 dark:text-slate-200 hover:border-amber-500/70 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isAr ? 'تحميل جدول اللحام CSV' : 'Export Wiring CSV'}</span>
        </button>
      </div>

      {/* Primary Perfboard Stage Container */}
      <div
        ref={stageOuterRef}
        className={`flex flex-col border border-slate-200 dark:border-slate-800/90 rounded-[4px] overflow-hidden bg-slate-100 dark:bg-[#0A0E16] ${
          isFullscreen ? 'h-screen rounded-none' : ''
        }`}
      >
        {/* Stage Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-3 py-2 bg-white dark:bg-[#0E131D] border-b border-slate-200 dark:border-slate-800/90">
          {/* Board Side Switcher (Top Parts / Bottom Solder Mirrored / Dual X-Ray) */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <div
              role="group"
              aria-label="Board side view"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-[#090C12] border border-slate-200 dark:border-slate-800 rounded-[3px]"
            >
              {(
                [
                  ['top', 'Top (Parts)', 'الوجه العلوي'],
                  ['bottom', 'Bottom (Solder)', 'وجه اللحام (معكوس)'],
                  ['xray', 'Dual X-Ray', 'أشعة الطبقتين'],
                ] as Array<[ProtoSideView, string, string]>
              ).map(([id, en, ar]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSideView(id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-[2px] transition-colors whitespace-nowrap cursor-pointer ${
                    sideView === id
                      ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {id === 'bottom' && <FlipHorizontal2 className="w-3 h-3 shrink-0" />}
                  {id === 'xray' && <Eye className="w-3 h-3 shrink-0" />}
                  {id === 'top' && <Layers className="w-3 h-3 shrink-0" />}
                  <span>{isAr ? ar : en}</span>
                </button>
              ))}
            </div>

            {/* Layer Visibility Toggles */}
            <button
              type="button"
              onClick={() => setShowTopJumpers((v) => !v)}
              className={`px-2 py-1 text-xs font-mono rounded-[3px] border transition-colors whitespace-nowrap cursor-pointer ${
                showTopJumpers
                  ? 'border-sky-300 dark:border-sky-500/50 bg-sky-50 dark:bg-sky-500/10 text-sky-800 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {isAr ? 'أسلاك علوي' : 'Top Wires'}
            </button>
            <button
              type="button"
              onClick={() => setShowBottomSolder((v) => !v)}
              className={`px-2 py-1 text-xs font-mono rounded-[3px] border transition-colors whitespace-nowrap cursor-pointer ${
                showBottomSolder
                  ? 'border-emerald-300 dark:border-emerald-500/50 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {isAr ? 'لحام سفلي' : 'Solder Tracks'}
            </button>
            <button
              type="button"
              onClick={() => setShowLabels((v) => !v)}
              className={`px-2 py-1 text-xs font-mono rounded-[3px] border transition-colors whitespace-nowrap cursor-pointer ${
                showLabels
                  ? 'border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {isAr ? 'الأسماء' : 'Labels'}
            </button>
          </div>

          {/* Right Utilities: Continuity Beep, Zoom Controls, Fullscreen */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setContinuityBeep((v) => !v)}
              title={isAr ? 'صوت فحص الاستمرارية' : 'Toggle multimeter continuity beep'}
              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-mono rounded-[3px] border transition-colors cursor-pointer ${
                continuityBeep
                  ? 'border-cyan-300 dark:border-cyan-500/40 bg-cyan-50 dark:bg-cyan-500/10 text-cyan-800 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {continuityBeep ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isAr ? 'صافرة' : 'Beep'}</span>
            </button>

            <div className="inline-flex items-center border border-slate-200 dark:border-slate-800 rounded-[3px] overflow-hidden bg-slate-50 dark:bg-[#090C12]">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Math.round((z / 1.2) * 100) / 100))}
                aria-label="Zoom out"
                className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Math.round(z * 1.2 * 100) / 100))}
                aria-label="Zoom in"
                className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
                <button
                  type="button"
                  onClick={resetViewport}
                  aria-label="Reset zoom"
                  className="p-1.5 border-s border-slate-200 dark:border-slate-800 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              className="p-1.5 rounded-[3px] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Subsystem Stage Isolation Ribbon */}
        <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-slate-50/90 dark:bg-[#0C1018] border-b border-slate-200 dark:border-slate-800/80 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap me-1">
            {isAr ? 'المرحلة:' : 'Build Stage:'}
          </span>
          {stageTabs.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStageFilter(st.id)}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-[2px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                stageFilter === st.id
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-900 dark:border-slate-100 font-semibold'
                  : 'bg-white dark:bg-[#0E131D] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {isAr ? st.ar : st.en}
            </button>
          ))}
        </div>

        {/* Interactive SVG Double-Sided Perfboard Canvas */}
        <div
          className={`relative w-full select-none overflow-hidden ${
            isFullscreen
              ? 'flex-1'
              : 'h-[48dvh] min-h-[300px] max-h-[440px] sm:h-[clamp(460px,64vh,780px)] sm:max-h-none'
          } ${theme === 'light' ? 'bg-[#E5E9F0]' : 'bg-[#0B1018]'}`}
        >
          <svg
            ref={svgRef}
            viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
            preserveAspectRatio="xMidYMid meet"
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerUp}
            onPointerLeave={() => {
              setHoveredHole(null);
              dragRef.current = null;
              setIsPanning(false);
            }}
            onWheel={handleWheelZoom}
            className={`w-full h-full touch-none ${isPanning ? 'cursor-grabbing' : 'cursor-crosshair'}`}
          >
            <defs>
              {/* Realistic Double-Sided Green FR-4 Perfboard Gradients */}
              <linearGradient id="protoFr4Top" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1B663C" />
                <stop offset="50%" stopColor="#145330" />
                <stop offset="100%" stopColor="#0E3E23" />
              </linearGradient>
              <linearGradient id="protoFr4Bottom" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#134C2D" />
                <stop offset="100%" stopColor="#0B331D" />
              </linearGradient>
              <radialGradient id="tinRingGrad" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="55%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#64748B" />
              </radialGradient>
              <radialGradient id="solderBlobGrad" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#64748B" />
              </radialGradient>

              {/* Repeating 2.54 mm Plated Perfboard Donut Pad Pattern (Top & Bottom) */}
              <pattern
                id="perfHoleTopPattern"
                x={PROTO_ORIGIN_X - PROTO_PITCH_MM / 2}
                y={PROTO_ORIGIN_Y - PROTO_PITCH_MM / 2}
                width={PROTO_PITCH_MM}
                height={PROTO_PITCH_MM}
                patternUnits="userSpaceOnUse"
              >
                <circle
                  cx={PROTO_PITCH_MM / 2}
                  cy={PROTO_PITCH_MM / 2}
                  r={0.84}
                  fill="url(#tinRingGrad)"
                  stroke="#0A2817"
                  strokeWidth={0.1}
                />
                <circle cx={PROTO_PITCH_MM / 2} cy={PROTO_PITCH_MM / 2} r={0.44} fill="#08140D" />
              </pattern>

              <pattern
                id="perfHoleBottomPattern"
                x={PROTO_ORIGIN_X - PROTO_PITCH_MM / 2}
                y={PROTO_ORIGIN_Y - PROTO_PITCH_MM / 2}
                width={PROTO_PITCH_MM}
                height={PROTO_PITCH_MM}
                patternUnits="userSpaceOnUse"
              >
                <circle
                  cx={PROTO_PITCH_MM / 2}
                  cy={PROTO_PITCH_MM / 2}
                  r={0.9}
                  fill="url(#tinRingGrad)"
                  stroke="#092415"
                  strokeWidth={0.1}
                />
                <circle cx={PROTO_PITCH_MM / 2} cy={PROTO_PITCH_MM / 2} r={0.44} fill="#07120C" />
              </pattern>
            </defs>

            {/* Static FR-4 Board + 66x44 Hole Matrix + Edge Coordinates */}
            <StaticPerfboardBase
              side={sideView}
              boardTitle={
                isBottom
                  ? 'SOLDER SIDE (MIRRORED) · 0/100 BCD COUNTER · MUHAMMAD MAHRAN (TH-3) · 2.54MM FR-4'
                  : 'COMPONENT SIDE · 0/100 BCD UP/DOWN COUNTER · MUHAMMAD MAHRAN (TH-3) · 66×44 PERFBOARD'
              }
            />

            {/* Board Logical Coordinate Layer (Horizontally Mirrored when viewing Bottom Solder Side!) */}
            <g transform={isBottom ? `translate(${PROTO_BOARD_W}, 0) scale(-1, 1)` : undefined}>
              {/* 1. Dedicated +5V & GND Tinned Copper Bus Rails (Solder Side) */}
              {showBotLayerSolder && (
                <g opacity={sideView === 'xray' ? 0.72 : 0.96}>
                  {layout.busRails.map((rail, idx) => {
                    const isVcc = rail.netName === 'VCC';
                    const isHighlighted = selectedNet === rail.netName;
                    const liveHigh = isVcc && state.powerOn;
                    const dimmed =
                      (stageFilter !== 'all' && stageFilter !== 'power') ||
                      (selectedNet !== null && !isHighlighted);
                    return (
                      <g key={`bus-${idx}`} opacity={dimmed ? 0.22 : 1}>
                        {/* Outer solder/tinned bus bar */}
                        <line
                          x1={rail.x1}
                          y1={rail.y1}
                          x2={rail.x2}
                          y2={rail.y2}
                          stroke={isHighlighted ? '#38BDF8' : isVcc ? '#DC2626' : '#94A3B8'}
                          strokeWidth={isHighlighted ? 1.55 : 1.18}
                          strokeLinecap="round"
                        />
                        {/* Glossy tinned center highlight */}
                        <line
                          x1={rail.x1}
                          y1={rail.y1}
                          x2={rail.x2}
                          y2={rail.y2}
                          stroke={liveHigh ? '#FCA5A5' : '#F1F5F9'}
                          strokeWidth={0.34}
                          strokeLinecap="round"
                          opacity={0.75}
                        />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* 2. Bottom Solder-Side Tin Bridges & Bare Tinned Copper Tracks */}
              {showBotLayerSolder && (
                <g opacity={sideView === 'xray' ? 0.68 : 0.96}>
                  {layout.segments.map((seg, idx) => {
                    if (seg.layer !== 'bottom') return null;
                    const isNetHit = selectedNet === seg.netName;
                    const isWireHit = selectedWireId === seg.wireId;
                    const liveOn = isNetActiveLive(seg.netName, state, signals);
                    const dimmed =
                      (stageFilter !== 'all' && seg.stage !== stageFilter && !isNetHit) ||
                      (selectedNet !== null && !isNetHit);
                    const strokeColor = isWireHit
                      ? '#FACC15'
                      : isNetHit
                        ? '#38BDF8'
                        : isBottom
                          ? liveOn
                            ? '#38BDF8'
                            : '#CBD5E1'
                          : seg.color;
                    return (
                      <g
                        key={`bs-${idx}`}
                        opacity={dimmed ? 0.14 : 1}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectNet(seg.netName, seg.wireId);
                        }}
                      >
                        <line
                          x1={seg.x1}
                          y1={seg.y1}
                          x2={seg.x2}
                          y2={seg.y2}
                          stroke={strokeColor}
                          strokeWidth={isWireHit ? 1.35 : isNetHit ? 1.15 : 0.86}
                          strokeLinecap="round"
                        />
                        {isBottom && !dimmed && (
                          <line
                            x1={seg.x1}
                            y1={seg.y1}
                            x2={seg.x2}
                            y2={seg.y2}
                            stroke="#FFFFFF"
                            strokeWidth={0.22}
                            strokeLinecap="round"
                            opacity={0.55}
                          />
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* 3. Top Component-Side Color-Coded Insulated Hookup Jumper Wires (Under/Around Components) */}
              {showTopLayerWires && (
                <g opacity={sideView === 'xray' ? 0.95 : 0.92}>
                  {layout.segments.map((seg, idx) => {
                    if (seg.layer !== 'top') return null;
                    const isNetHit = selectedNet === seg.netName;
                    const isWireHit = selectedWireId === seg.wireId;
                    const dimmed =
                      (stageFilter !== 'all' && seg.stage !== stageFilter && !isNetHit) ||
                      (selectedNet !== null && !isNetHit);
                    return (
                      <g
                        key={`ts-${idx}`}
                        opacity={dimmed ? 0.14 : 1}
                        className="cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectNet(seg.netName, seg.wireId);
                        }}
                      >
                        {/* Dark insulated wire drop shadow */}
                        <line
                          x1={seg.x1 + 0.18}
                          y1={seg.y1 + 0.22}
                          x2={seg.x2 + 0.18}
                          y2={seg.y2 + 0.22}
                          stroke="rgba(0,0,0,0.42)"
                          strokeWidth={isWireHit ? 1.3 : 0.88}
                          strokeLinecap="round"
                        />
                        {/* Colored PVC/Kynar wire insulation */}
                        <line
                          x1={seg.x1}
                          y1={seg.y1}
                          x2={seg.x2}
                          y2={seg.y2}
                          stroke={isWireHit ? '#FACC15' : isNetHit ? '#38BDF8' : seg.color}
                          strokeWidth={isWireHit ? 1.25 : isNetHit ? 1.05 : 0.78}
                          strokeLinecap="round"
                        />
                        {/* Subtle specular highlight on round wire jacket */}
                        <line
                          x1={seg.x1}
                          y1={seg.y1}
                          x2={seg.x2}
                          y2={seg.y2}
                          stroke="#FFFFFF"
                          strokeWidth={0.18}
                          strokeLinecap="round"
                          opacity={0.45}
                        />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* 4. Plated Feedthrough Holes (Where Top Jumper Drops to Bottom Solder Side) */}
              {(showTopLayerWires || showBotLayerSolder) && (
                <g>
                  {layout.feedthroughs.map((ft, idx) => {
                    const isHit = selectedNet === ft.netName;
                    if (selectedNet && !isHit) return null;
                    return (
                      <circle
                        key={`ft-${idx}`}
                        cx={ft.x}
                        cy={ft.y}
                        r={isHit ? 1.05 : 0.72}
                        fill={isHit ? '#38BDF8' : 'url(#solderBlobGrad)'}
                        stroke="#0F172A"
                        strokeWidth={0.14}
                      />
                    );
                  })}
                </g>
              )}

              {/* 5. Soldered Component Pads & Live Solder Fillets (Especially Vivid on Solder Side!) */}
              <g>
                {layout.pads.map((pad) => {
                  const isNetHit = selectedNet === pad.net;
                  const liveHigh = isNetActiveLive(pad.net, state, signals);
                  const isEndpoint =
                    selectedWireObj !== null &&
                    ((selectedWireObj.fromCol === pad.col && selectedWireObj.fromRow === pad.row) ||
                      (selectedWireObj.toCol === pad.col && selectedWireObj.toRow === pad.row));

                  return (
                    <g key={`pad-${pad.ref}-${pad.pin}`}>
                      {isBottom ? (
                        <>
                          {pad.shape === 'rect' ? (
                            <rect
                              x={pad.x - 0.95}
                              y={pad.y - 0.95}
                              width={1.9}
                              height={1.9}
                              rx={0.2}
                              fill={isEndpoint ? '#FACC15' : isNetHit ? '#38BDF8' : liveHigh ? '#60A5FA' : 'url(#solderBlobGrad)'}
                              stroke="#0F172A"
                              strokeWidth={0.14}
                            />
                          ) : (
                            <circle
                              cx={pad.x}
                              cy={pad.y}
                              r={isEndpoint ? 1.15 : isNetHit ? 1.05 : 0.9}
                              fill={isEndpoint ? '#FACC15' : isNetHit ? '#38BDF8' : liveHigh ? '#60A5FA' : 'url(#solderBlobGrad)'}
                              stroke="#0F172A"
                              strokeWidth={0.14}
                            />
                          )}
                          {/* Clipped THT component pin tip protruding through solder fillet */}
                          <circle cx={pad.x} cy={pad.y} r={0.34} fill="#F8FAFC" opacity={0.85} />
                        </>
                      ) : (
                        (isNetHit || isEndpoint) && (
                          <circle
                            cx={pad.x}
                            cy={pad.y}
                            r={isEndpoint ? 1.35 : 1.08}
                            fill="none"
                            stroke={isEndpoint ? '#FACC15' : '#38BDF8'}
                            strokeWidth={0.38}
                          />
                        )
                      )}
                    </g>
                  );
                })}
              </g>

              {/* 6. All 85 Physical THT Components (or Ghosted Outlines on Bottom Solder Side) */}
              <g>{layout.components.map(renderProtoComponent)}</g>

              {/* 7. Selected Wire Endpoint Target Rings */}
              {selectedWireObj && (
                <g pointerEvents="none">
                  <circle
                    cx={holeToMmX(selectedWireObj.fromCol)}
                    cy={holeToMmY(selectedWireObj.fromRow)}
                    r={2.1}
                    fill="none"
                    stroke="#FACC15"
                    strokeWidth={0.48}
                  />
                  <circle
                    cx={holeToMmX(selectedWireObj.toCol)}
                    cy={holeToMmY(selectedWireObj.toRow)}
                    r={2.1}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth={0.48}
                  />
                </g>
              )}

              {/* 8. Live Crosshair Cursor on Hovered Perfboard Hole */}
              {hoveredHole && (
                <g pointerEvents="none">
                  <circle
                    cx={holeToMmX(hoveredHole.col)}
                    cy={holeToMmY(hoveredHole.row)}
                    r={1.45}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth={0.32}
                  />
                </g>
              )}
            </g>
          </svg>

          {/* Compact Side Orientation Notice on Mirrored Solder View */}
          {isBottom && (
            <div className="pointer-events-none absolute top-2.5 start-2.5 px-2 py-1 rounded-[2px] bg-slate-900/85 text-amber-300 border border-amber-500/40 text-[11px] font-mono">
              {isAr ? 'وجه اللحام السفلي (معكوس أفقياً كما في الواقع)' : 'SOLDER SIDE · Mirrored Horizontally (Real Flip)'}
            </div>
          )}
        </div>

        {/* Bottom Live Probe & Net Continuity Readout Strip */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-3 py-2 bg-white dark:bg-[#0E131D] border-t border-slate-200 dark:border-slate-800/90 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 font-mono tabular-nums">
            <span className="text-slate-500 dark:text-slate-400">
              {isAr ? 'المجس:' : 'PROBE:'}
            </span>
            {hoveredHole ? (
              <span className="text-slate-900 dark:text-slate-100">
                Hole <span className="text-amber-700 dark:text-amber-400 font-semibold">{formatHoleCoord(hoveredHole.col, hoveredHole.row)}</span>
                {hoveredHole.pad ? (
                  <>
                    {' · '}
                    <span className="font-semibold">{hoveredHole.pad.ref}:{hoveredHole.pad.pin}</span>
                    {hoveredHole.pad.net ? (
                      <>
                        {' · '}
                        <span className="text-sky-700 dark:text-cyan-400">{hoveredHole.pad.net}</span>
                        {' · '}
                        <span
                          className={
                            isNetActiveLive(hoveredHole.pad.net, state, signals)
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {isNetActiveLive(hoveredHole.pad.net, state, signals) ? '+5.0V (1)' : '0.0V (0)'}
                        </span>
                      </>
                    ) : (
                      ' · NC'
                    )}
                  </>
                ) : (
                  <span className="text-slate-500 dark:text-slate-400"> · Empty Plated Hole</span>
                )}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'مرّر فوق أي ثقب أو انقر على طرف لتتبّع الشبكة'
                  : 'Hover any 2.54 mm hole or click a pin/wire to trace continuity'}
              </span>
            )}
          </div>

          {selectedNet && (
            <div className="flex items-center gap-2 font-mono text-[11px] min-w-0">
              <Zap className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0" />
              <span className="text-sky-800 dark:text-cyan-300 font-semibold">{selectedNet}</span>
              <span className="text-slate-500 dark:text-slate-400 truncate max-w-[340px]">
                {selectedNetPads
                  .slice(0, 6)
                  .map((p) => `${p.ref}:${p.pin}(${formatHoleCoord(p.col, p.row)})`)
                  .join(' → ')}
                {selectedNetPads.length > 6 ? ` +${selectedNetPads.length - 6}` : ''}
              </span>
              <button
                type="button"
                onClick={() => handleSelectNet(null, null)}
                aria-label="Clear net trace"
                className="p-0.5 text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Point-to-Point Perfboard Wiring & Solder Checklist Panel */}
      <section className="flex flex-col gap-3 border border-slate-200 dark:border-slate-800/90 rounded-[4px] bg-white dark:bg-[#0E131D] p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isAr
                ? 'دليل التوصيل واللحام نقطة بنقطة (إحداثيات ثقوب 2.54 mm)'
                : 'Point-to-Point Perfboard Wiring & Soldering Guide'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isAr
                ? 'انقر على أي سلك لإضاءة مساره وثقبي بدايته ونهايته على لوحة التجارب، وضع علامة صح بعد لحامه.'
                : 'Click any wire to illuminate its route and exact perfboard hole coordinates on the board; check off each wire as you solder it.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
              <span>
                {solderedCount} / {layout.wires.length} {isAr ? 'ملحوم' : 'soldered'}
              </span>
              <div className="w-20 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-150"
                  style={{ width: `${layout.wires.length > 0 ? (solderedCount / layout.wires.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div className="relative min-w-[200px] sm:w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={wireQuery}
                onChange={(e) => setWireQuery(e.target.value)}
                placeholder={isAr ? 'بحث: U4, MR_ALL, 54AC...' : 'Filter net, pin, hole (e.g. U4, MR_ALL)...'}
                className="w-full ps-8 pe-3 py-1.5 text-xs bg-slate-50 dark:bg-[#090C12] border border-slate-200 dark:border-slate-800 rounded-[3px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Wire Color Key (Unboxed Clean Metadata) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-600 dark:text-slate-400 border-y border-slate-200/80 dark:border-slate-800/80 py-1.5">
          {[
            ['#EF4444', 'Red: +5V'],
            ['#475569', 'Black/Tin: GND'],
            ['#3B82F6', 'Blue: Clock'],
            ['#F59E0B', 'Amber: Carry/Dir'],
            ['#A855F7', 'Violet: 0–100/Reset'],
            ['#10B981', 'Green: BCD'],
            ['#06B6D4', 'Cyan: 7-Seg'],
          ].map(([hex, label]) => (
            <span key={label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="w-2.5 h-1.5 rounded-[1px] shrink-0" style={{ backgroundColor: hex }} />
              <span>{label}</span>
            </span>
          ))}
        </div>

        {/* Scrollable Wiring Table */}
        <div className="overflow-x-auto max-h-[340px] border-b border-slate-200 dark:border-slate-800/90">
          <table className="w-full text-left border-collapse text-xs" dir="ltr">
            <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 z-10">
              <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                <th className="py-2 px-2 w-8 text-center font-medium">✓</th>
                <th className="py-2 px-2 font-medium whitespace-nowrap">Wire</th>
                <th className="py-2 px-2 font-medium whitespace-nowrap">Net</th>
                <th className="py-2 px-2 font-medium whitespace-nowrap">From Pin (Hole)</th>
                <th className="py-2 px-2 font-medium whitespace-nowrap">To Pin (Hole)</th>
                <th className="py-2 px-2 font-medium whitespace-nowrap">Color</th>
                <th className="py-2 px-2 font-medium whitespace-nowrap">Layer</th>
                <th className="py-2 px-2 font-medium text-right whitespace-nowrap">Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/60">
              {filteredWires.map((w) => {
                const isSelected = selectedWireId === w.id;
                const isDone = Boolean(solderedWires[w.id]);
                return (
                  <tr
                    key={w.id}
                    onClick={() => handleSelectWireRow(w)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-amber-50 dark:bg-amber-500/12'
                        : isDone
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 opacity-70 hover:opacity-100'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/35'
                    }`}
                  >
                    <td
                      className="py-1.5 px-2 text-center"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWireSoldered(w.id);
                      }}
                    >
                      <button
                        type="button"
                        aria-label={`Mark ${w.id} soldered`}
                        className={`w-4 h-4 rounded-[2px] border inline-flex items-center justify-center cursor-pointer ${
                          isDone
                            ? 'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500 text-white dark:text-slate-950'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>
                    </td>
                    <td className="py-1.5 px-2 font-mono font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                      {w.id}
                    </td>
                    <td className="py-1.5 px-2 font-mono font-semibold text-sky-800 dark:text-cyan-300 whitespace-nowrap">
                      {w.netName}
                    </td>
                    <td className="py-1.5 px-2 font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      <span>{w.fromRefPin}</span>{' '}
                      <span className="text-amber-700 dark:text-amber-400 font-semibold">({w.fromCoord})</span>
                    </td>
                    <td className="py-1.5 px-2 font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      <span>{w.toRefPin}</span>{' '}
                      <span className="text-sky-700 dark:text-sky-400 font-semibold">({w.toCoord})</span>
                    </td>
                    <td className="py-1.5 px-2 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2 rounded-[1px]" style={{ backgroundColor: w.color }} />
                        <span>{isAr ? w.colorNameAr : w.colorNameEn}</span>
                      </span>
                    </td>
                    <td className="py-1.5 px-2 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {w.layerSummary}
                    </td>
                    <td className="py-1.5 px-2 font-mono tabular-nums text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {w.lengthMm.toFixed(1)} mm
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

function showLabelIfCompact(showLabels: boolean, refName: string, isV: boolean) {
  if (!showLabels) return null;
  return (
    <text
      x={5.08}
      y={isV ? -1.45 : -1.5}
      textAnchor="middle"
      fill="#F8FAFC"
      fontSize={1.15}
      fontFamily="IBM Plex Mono, monospace"
      fontWeight={600}
    >
      {refName}
    </text>
  );
}
