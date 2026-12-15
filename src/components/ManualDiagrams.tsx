import React, { useMemo, useState } from 'react';
import { ArrowRight, Crosshair } from 'lucide-react';
import { type CircuitState, toBcdBits } from '../engine/circuitEngine';
import {
  BOARD_H_MM,
  BOARD_W_MM,
  MOUNTING_HOLES,
  buildPlacedComponents,
  getLocalPads,
  routePcbGeometry,
} from '../utils/pcbBoardData';

interface EmblemSlotProps {
  isPureAr: boolean;
}

/**
 * Locked Modern Academy (Maadi) Institutional Emblem
 * Permanent vector seal matching the 3D launch emblem (non-editable).
 */
export const ModernAcademyEmblemSlot: React.FC<EmblemSlotProps> = ({ isPureAr }) => {
  return (
    <div
      className="print-seal w-[84px] h-[84px] border border-slate-300 dark:border-slate-700/90 bg-white dark:bg-[#0D1320] rounded-[3px] flex items-center justify-center p-1.5 shrink-0 print-surface select-none"
      aria-label={
        isPureAr
          ? 'شعار الأكاديمية الحديثة للهندسة والتكنولوجيا — المعادي'
          : 'Modern Academy for Engineering & Technology — Maadi Seal'
      }
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full text-slate-900 dark:text-amber-400 print-ink"
        role="img"
        aria-hidden="true"
      >
        <defs>
          <path id="maTopArc" d="M 18,60 A 42,42 0 1,1 102,60" />
          <path id="maBotArc" d="M 22,64 A 38,38 0 0,0 98,64" />
        </defs>

        {/* Concentric double seal rings */}
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        <circle
          cx="60"
          cy="60"
          r="49"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.65"
        />
        <circle
          cx="60"
          cy="60"
          r="33"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />

        {/* Curved Seal Lettering */}
        <text
          fill="currentColor"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="8.8"
          fontWeight="700"
          letterSpacing="0.8"
        >
          <textPath href="#maTopArc" startOffset="50%" textAnchor="middle">
            MODERN ACADEMY
          </textPath>
        </text>
        <text
          fill="currentColor"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="8.5"
          fontWeight="700"
          letterSpacing="1.8"
        >
          <textPath href="#maBotArc" startOffset="50%" textAnchor="middle">
            MAADI
          </textPath>
        </text>

        {/* Left & Right Separator Dots */}
        <circle cx="19" cy="69" r="2.1" fill="currentColor" />
        <circle cx="101" cy="69" r="2.1" fill="currentColor" />

        {/* Central Geometric Emblem: Stylized Hand Gripping Vertical Stylus */}
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinejoin="miter"
          strokeLinecap="square"
        >
          {/* Upper stylus shaft */}
          <polygon points="54,37 64,37 64,48 54,57" />
          {/* Lower stylus nib */}
          <polygon points="54,70 64,70 64,75 59,84 54,75" />
          {/* Left curved grip */}
          <polyline points="54,50 47,57 47,67 54,74" />
          {/* Right stylized hand fingers & palm */}
          <polyline points="50,63 66,47 78,47 78,63 69,63 69,70 54,70" />
          <line x1="64" y1="58" x2="70" y2="58" />
          <line x1="64" y1="63" x2="69" y2="63" />
        </g>
      </svg>
    </div>
  );
};

interface StageSignalFlowDiagramProps {
  onSpotlightRefs: (refs: string[], label: string) => void;
  isPureAr: boolean;
}

/**
 * Fig. 1.1 — Master 4-Stage Signal-Flow Architecture Block Diagram
 */
export const StageSignalFlowDiagram: React.FC<StageSignalFlowDiagramProps> = ({
  onSpotlightRefs,
  isPureAr,
}) => {
  const blocks = [
    {
      x: 16,
      stage: 'STAGE 01',
      title: 'Clock & Schmitt Debounce',
      lines: ['U1 NE555P (0.46–9.7 Hz)', 'BTN_CLK + R4/R32/C5', 'U2A 74HC14N -> U3 Mux'],
      outNet: 'CLK_MAIN',
      refs: ['U1', 'RV1', 'C3', 'BTN_CLK', 'U2', 'U3', 'SW2'],
      label: 'Stage 1 — Clock & Schmitt Debounce',
    },
    {
      x: 220,
      stage: 'STAGE 02',
      title: 'Synchronous 74HC192',
      lines: ['U4 Units -> U5 Tens', '-> U6 Hundreds (/TCU, /TCD)', 'SW3 Dir -> U8A/B/C'],
      outNet: 'Q0..Q3 (×3)',
      refs: ['U4', 'U5', 'U6', 'SW3', 'U8'],
      label: 'Stage 2 — Cascaded 74HC192 Counters',
    },
    {
      x: 424,
      stage: 'STAGE 03',
      title: 'Limit & Wrap Logic',
      lines: ['OVER_100 = H0·/H3·U0', 'UNDER_000 = H_Q3 (999)', 'D1/D2 1µs -> MR_ALL, /PL'],
      outNet: 'MR / /PL',
      refs: ['U7', 'U8', 'U9', 'D1', 'D2', 'R30', 'R31', 'C7', 'C8'],
      label: 'Stage 3 — 0–100 Limit & Wrap Logic',
    },
    {
      x: 628,
      stage: 'STAGE 04',
      title: '74HC4511 & Displays',
      lines: ['U10–U12 74HC4511N', '21× 330Ω Array (R9–R29)', 'DS1–DS3 5161AS (CC)'],
      outNet: '000 – 100',
      refs: ['U10', 'U11', 'U12', 'DS1', 'DS2', 'DS3', 'R9', 'R16', 'R23'],
      label: 'Stage 4 — Decoders & 7-Segment Displays',
    },
  ];

  return (
    <figure className="print-avoid-break flex flex-col gap-2">
      <div
        dir="ltr"
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 overflow-x-auto print:overflow-visible"
      >
        <svg viewBox="0 0 820 198" className="w-full min-w-[660px] print:min-w-0 h-auto block select-none">
          <defs>
            <marker
              id="arrowMono"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" className="fill-slate-600 dark:fill-slate-400" />
            </marker>
            <marker
              id="arrowAmber"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" className="fill-amber-600 dark:fill-amber-400" />
            </marker>
          </defs>

          {/* Top Power & POR Rail Reference */}
          <line
            x1="16"
            y1="18"
            x2="804"
            y2="18"
            className="diagram-muted-line stroke-slate-300 dark:stroke-slate-700"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <text
            x="18"
            y="13"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="8.5"
            className="diagram-muted fill-slate-500 dark:fill-slate-400"
          >
            +5.00V RAIL (J1 → F1 500mA PPTC → SW1 → D3 1N5819 → C1 100µF + 12× 100nF) · R5/C6 POWER-ON RESET
          </text>

          {/* Forward Inter-Stage Connections */}
          {[0, 1, 2].map((idx) => {
            const x1 = blocks[idx].x + 176;
            const x2 = blocks[idx + 1].x - 2;
            return (
              <g key={`conn-${idx}`}>
                <line
                  x1={x1}
                  y1="78"
                  x2={x2}
                  y2="78"
                  className="diagram-line stroke-slate-600 dark:stroke-slate-400"
                  strokeWidth="1.25"
                  markerEnd="url(#arrowMono)"
                />
                <text
                  x={(x1 + x2) / 2}
                  y="70"
                  textAnchor="middle"
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize="7.5"
                  className="diagram-muted fill-slate-500 dark:fill-slate-400"
                >
                  {blocks[idx].outNet}
                </text>
              </g>
            );
          })}

          {/* Stage Blocks (Interactive click-to-spotlight on PCB) */}
          {blocks.map((b) => (
            <g
              key={b.stage}
              onClick={() => onSpotlightRefs(b.refs, b.label)}
              className="cursor-pointer group"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSpotlightRefs(b.refs, b.label);
                }
              }}
            >
              <rect
                x={b.x}
                y="34"
                width="176"
                height="94"
                rx="2"
                className="fill-white dark:fill-[#111620] stroke-slate-300 dark:stroke-slate-700 group-hover:stroke-amber-600 dark:group-hover:stroke-amber-400 transition-colors"
                strokeWidth="1.15"
              />
              <line
                x1={b.x}
                y1="56"
                x2={b.x + 176}
                y2="56"
                className="diagram-line stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
              />
              <text
                x={b.x + 10}
                y="48"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="8.5"
                fontWeight="600"
                className="fill-amber-700 dark:fill-amber-400"
              >
                {b.stage}
              </text>
              <text
                x={b.x + 166}
                y="48"
                textAnchor="end"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="7.5"
                className="no-print diagram-muted fill-slate-400 dark:fill-slate-500 group-hover:fill-amber-600"
              >
                PCB →
              </text>
              <text
                x={b.x + 10}
                y="72"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="11"
                fontWeight="600"
                className="fill-slate-900 dark:fill-slate-100"
              >
                {b.title}
              </text>
              {b.lines.map((ln, i) => (
                <text
                  key={ln}
                  x={b.x + 10}
                  y={89 + i * 14}
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize="8.5"
                  className="diagram-muted fill-slate-600 dark:fill-slate-400"
                >
                  {ln}
                </text>
              ))}
            </g>
          ))}

          {/* Deterministic Hardware Feedback Loop: Stage 3 -> Stage 2 */}
          <path
            d="M 512 128 L 512 162 L 308 162 L 308 131"
            fill="none"
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeWidth="1.3"
            markerEnd="url(#arrowAmber)"
          />
          <rect
            x="336"
            y="152"
            width="150"
            height="18"
            rx="1"
            className="diagram-label-mask fill-slate-50 dark:fill-[#0A0D14]"
          />
          <text
            x="411"
            y="164"
            textAnchor="middle"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="8.5"
            fontWeight="600"
            className="fill-amber-700 dark:fill-amber-400"
          >
            MR_ALL (1µs) · /PL_ALL (1µs)
          </text>
          <text
            x="411"
            y="186"
            textAnchor="middle"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="8"
            className="diagram-muted fill-slate-500 dark:fill-slate-400"
          >
            101 → MR_ALL resets U4–U6 to 000   |   999 → /PL_ALL loads hardwired 100
          </text>
        </svg>
      </div>
      <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="font-mono">
          Fig. 1.1 — Four-stage discrete hardware signal flow (click any stage block to highlight parts on PCB).
        </span>
        {isPureAr && (
          <span dir="rtl" className="font-arabic">
            شكل 1.1 — مخطط تدفق الإشارات للمراحل الأربع (اضغط على أي مرحلة لتحديد قطعها على اللوحة).
          </span>
        )}
      </figcaption>
    </figure>
  );
};

interface TimingAndDebounceDiagramProps {
  freqHz: number;
  periodMs: number;
  isPureAr: boolean;
}

/**
 * Fig. 3.1 — NE555P RC Oscillator & 74HC14N Schmitt Debounce Waveform Blueprint
 */
export const TimingAndDebounceDiagram: React.FC<TimingAndDebounceDiagramProps> = ({
  freqHz,
  periodMs,
  isPureAr,
}) => {
  return (
    <figure className="print-avoid-break flex flex-col gap-2">
      <div
        dir="ltr"
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 overflow-x-auto print:overflow-visible"
      >
        <svg viewBox="0 0 820 218" className="w-full min-w-[660px] print:min-w-0 h-auto block select-none">
          {/* Center Split Divider */}
          <line
            x1="410"
            y1="10"
            x2="410"
            y2="208"
            className="diagram-line stroke-slate-200 dark:stroke-slate-800"
            strokeWidth="1"
          />

          {/* ==================== PANEL (a): NE555P ASTABLE ==================== */}
          <text
            x="16"
            y="22"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="9.5"
            fontWeight="600"
            className="fill-slate-900 dark:fill-slate-100"
          >
            (a) NE555P Astable Timing (Live: {freqHz.toFixed(1)} Hz · T = {periodMs} ms)
          </text>

          {/* Threshold reference lines: 2/3 VCC and 1/3 VCC */}
          <line x1="48" y1="50" x2="386" y2="50" className="diagram-muted-line stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" strokeWidth="0.9" />
          <line x1="48" y1="92" x2="386" y2="92" className="diagram-muted-line stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" strokeWidth="0.9" />
          <line x1="48" y1="112" x2="386" y2="112" className="diagram-line stroke-slate-300 dark:stroke-slate-700" strokeWidth="0.8" />
          <line x1="48" y1="36" x2="48" y2="112" className="diagram-line stroke-slate-400 dark:stroke-slate-600" strokeWidth="0.9" />

          <text x="44" y="53" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            3.33V
          </text>
          <text x="44" y="95" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            1.67V
          </text>
          <text x="44" y="114" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            V_C3
          </text>

          {/* Exponential RC sawtooth */}
          <path
            d="M 48 92 Q 95 55 152 50 Q 178 85 212 92 Q 259 55 316 50 Q 342 85 376 92"
            fill="none"
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeWidth="1.6"
          />

          {/* Vertical transition guides */}
          {[152, 212, 316, 376].map((vx) => (
            <line
              key={`v555-${vx}`}
              x1={vx}
              y1="50"
              x2={vx}
              y2="184"
              className="diagram-muted-line stroke-slate-200 dark:stroke-slate-800"
              strokeDasharray="2 2"
              strokeWidth="0.8"
            />
          ))}

          {/* Pin 3 Square output */}
          <text x="44" y="150" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            Pin 3
          </text>
          <text x="44" y="160" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-400">
            CLK
          </text>
          <path
            d="M 48 140 L 152 140 L 152 174 L 212 174 L 212 140 L 316 140 L 316 174 L 376 174"
            fill="none"
            className="stroke-slate-800 dark:stroke-slate-200"
            strokeWidth="1.6"
          />

          {/* t_H & t_L interval labels */}
          <text x="100" y="196" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            t_H = 0.693(R2+R3+RV1)C3
          </text>
          <text x="268" y="196" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            t_L = 0.693(R3+RV1)C3
          </text>

          {/* ==================== PANEL (b): SCHMITT DEBOUNCER ==================== */}
          <text
            x="430"
            y="22"
            fontFamily="IBM Plex Mono, monospace"
            fontSize="9.5"
            fontWeight="600"
            className="fill-slate-900 dark:fill-slate-100"
          >
            (b) BTN_CLK Bounce vs 74HC14N Hysteresis Window
          </text>

          {/* Hysteresis deadband shading */}
          <rect
            x="466"
            y="54"
            width="334"
            height="34"
            className="diagram-band fill-amber-500/10 dark:fill-amber-400/10"
          />
          <line x1="466" y1="54" x2="800" y2="54" className="diagram-muted-line stroke-amber-600/70 dark:stroke-amber-400/70" strokeDasharray="3 3" strokeWidth="0.9" />
          <line x1="466" y1="88" x2="800" y2="88" className="diagram-muted-line stroke-amber-600/70 dark:stroke-amber-400/70" strokeDasharray="3 3" strokeWidth="0.9" />
          <line x1="466" y1="112" x2="800" y2="112" className="diagram-line stroke-slate-300 dark:stroke-slate-700" strokeWidth="0.8" />
          <line x1="466" y1="36" x2="466" y2="112" className="diagram-line stroke-slate-400 dark:stroke-slate-600" strokeWidth="0.9" />

          <text x="462" y="57" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-amber-700 dark:fill-amber-400">
            V_T+ 3.1V
          </text>
          <text x="462" y="91" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-amber-700 dark:fill-amber-400">
            V_T- 1.6V
          </text>
          <text x="462" y="114" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            V_C5
          </text>

          {/* Raw mechanical chatter (gray) */}
          <path
            d="M 466 42 L 510 42 L 513 108 L 519 46 L 524 108 L 530 58 L 536 108 L 650 108 L 654 44 L 660 104 L 666 42 L 796 42"
            fill="none"
            className="diagram-muted-line stroke-slate-400 dark:stroke-slate-500"
            strokeWidth="0.9"
            strokeDasharray="2 1.5"
          />

          {/* Integrated RC node at U2A input (amber) */}
          <path
            d="M 466 42 L 510 42 Q 526 98 548 106 L 650 106 Q 685 52 722 44 L 796 44"
            fill="none"
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeWidth="1.65"
          />

          {/* Clean Schmitt-triggered output CLK_MANUAL (inverted active-HIGH pulse) */}
          <line x1="533" y1="88" x2="533" y2="178" className="diagram-muted-line stroke-slate-200 dark:stroke-slate-800" strokeDasharray="2 2" strokeWidth="0.8" />
          <line x1="704" y1="54" x2="704" y2="178" className="diagram-muted-line stroke-slate-200 dark:stroke-slate-800" strokeDasharray="2 2" strokeWidth="0.8" />

          <text x="462" y="150" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            U2A Out
          </text>
          <text x="462" y="160" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-400">
            CLK_MAN
          </text>
          <path
            d="M 466 174 L 533 174 L 533 140 L 704 140 L 704 174 L 796 174"
            fill="none"
            className="stroke-slate-800 dark:stroke-slate-200"
            strokeWidth="1.6"
          />

          <text x="618" y="196" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
            5–15ms bounce trapped inside 1.5V deadband → 1 clean clock edge
          </text>
        </svg>
      </div>
      <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="font-mono">
          Fig. 3.1 — (a) NE555P RC charge/discharge waveform on C3; (b) R4/R32/C5 bounce integration across 74HC14N hysteresis.
        </span>
        {isPureAr && (
          <span dir="rtl" className="font-arabic">
            شكل 3.1 — (أ) موجة شحن وتفريغ مؤقت NE555P؛ (ب) قمع ارتداد الزر داخل نافذة هسترة 74HC14N.
          </span>
        )}
      </figcaption>
    </figure>
  );
};

interface DipPinDef {
  pin: number;
  name: string;
  role?: 'pwr' | 'gnd' | 'clk' | 'ctrl' | 'data' | 'unused';
}

interface DipSpec {
  id: string;
  part: string;
  designators: string;
  pkg: string;
  titleEn: string;
  titleAr: string;
  kind?: 'dip' | 'seg7_5161as';
  leftPins: DipPinDef[];
  rightPins: DipPinDef[]; // top-to-bottom visually on right side (16 down to 9, 14 down to 8, or 8 down to 5)
  notesEn: Array<{ label: string; value: string }>;
  notesAr: Array<{ label: string; value: string }>;
  printSummary: string;
}

const DIP_SPECS: DipSpec[] = [
  {
    id: '74hc192',
    part: '74HC192N',
    designators: 'U4, U5, U6',
    pkg: 'DIP-16',
    titleEn: 'Presettable Synchronous BCD Up/Down Counter',
    titleAr: 'عدّاد عشري متزامن تصاعدي/تنازلي قابل للتحميل',
    leftPins: [
      { pin: 1, name: 'P1 (GND)', role: 'data' },
      { pin: 2, name: 'Q1', role: 'data' },
      { pin: 3, name: 'Q0', role: 'data' },
      { pin: 4, name: 'CPD ↓', role: 'clk' },
      { pin: 5, name: 'CPU ↑', role: 'clk' },
      { pin: 6, name: 'Q2', role: 'data' },
      { pin: 7, name: 'Q3', role: 'data' },
      { pin: 8, name: 'GND', role: 'gnd' },
    ],
    rightPins: [
      { pin: 16, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 15, name: 'P0 (U6=5V)', role: 'data' },
      { pin: 14, name: 'MR (RST)', role: 'ctrl' },
      { pin: 13, name: '/TCD', role: 'clk' },
      { pin: 12, name: '/TCU', role: 'clk' },
      { pin: 11, name: '/PL (LOAD)', role: 'ctrl' },
      { pin: 10, name: 'P2 (GND)', role: 'data' },
      { pin: 9, name: 'P3 (GND)', role: 'data' },
    ],
    notesEn: [
      { label: 'Clock Rule', value: 'Idle unused clock HIGH (+5V)' },
      { label: 'Preset 100', value: 'U6.P0 = 5V; all other P = GND' },
      { label: 'Cascade', value: 'Pin 12 /TCU → Pin 5 CPU; Pin 13 /TCD → Pin 4 CPD' },
    ],
    notesAr: [
      { label: 'قاعدة الساعة', value: 'إبقاء مدخل الساعة غير النشط مرتفعاً (+5V)' },
      { label: 'تحميل 100', value: 'U6.P0 = 5V وباقي مداخل P موصلة بالأرضي' },
      { label: 'التسلسل', value: 'طرف 12 (/TCU) → طرف 5 وطرف 13 (/TCD) → طرف 4' },
    ],
    printSummary: 'Idle clock HIGH · U6.P0=5V',
  },
  {
    id: '74hc4511',
    part: '74HC4511N',
    designators: 'U10, U11, U12',
    pkg: 'DIP-16',
    titleEn: 'BCD-to-7-Segment Latch/Decoder/Driver',
    titleAr: 'مفكك شيفرة BCD إلى شاشة 7 مقاطع',
    leftPins: [
      { pin: 1, name: 'B (Q1)', role: 'data' },
      { pin: 2, name: 'C (Q2)', role: 'data' },
      { pin: 3, name: '/LT (5V)', role: 'ctrl' },
      { pin: 4, name: '/BI (5V)', role: 'ctrl' },
      { pin: 5, name: 'LE (GND)', role: 'ctrl' },
      { pin: 6, name: 'D (Q3)', role: 'data' },
      { pin: 7, name: 'A (Q0)', role: 'data' },
      { pin: 8, name: 'GND', role: 'gnd' },
    ],
    rightPins: [
      { pin: 16, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 15, name: 'Seg f', role: 'data' },
      { pin: 14, name: 'Seg g', role: 'data' },
      { pin: 13, name: 'Seg a', role: 'data' },
      { pin: 12, name: 'Seg b', role: 'data' },
      { pin: 11, name: 'Seg c', role: 'data' },
      { pin: 10, name: 'Seg d', role: 'data' },
      { pin: 9, name: 'Seg e', role: 'data' },
    ],
    notesEn: [
      { label: 'Latch Control', value: 'LE = GND (Transparent), /LT = /BI = +5V' },
      { label: 'Output Drive', value: '330 Ω series resistors (R9–R29) → 5161AS CC' },
      { label: 'Current Limit', value: '~8.8 mA/seg (well within ±25 mA/pin rating)' },
    ],
    notesAr: [
      { label: 'وضع التشغيل', value: 'LE = GND (شفاف مباشر)، /LT = /BI = +5V' },
      { label: 'قيادة المقاطع', value: 'مقاومات 330 Ω (R9–R29) نحو شاشات 5161AS' },
      { label: 'تيار المقطع', value: '~8.8 mA لكل مقطع (ضمن حدود ±25 mA)' },
    ],
    printSummary: 'LE=GND · /LT=/BI=5V · 330Ω',
  },
  {
    id: '5161as',
    part: '5161AS',
    designators: 'DS1, DS2, DS3',
    pkg: '10-Pin CC',
    kind: 'seg7_5161as',
    titleEn: '0.56" Common-Cathode 7-Segment LED Display',
    titleAr: 'شاشة 7 مقاطع ذات كاثود مشترك (10 أطراف علوية وسفلية)',
    leftPins: [],
    rightPins: [],
    notesEn: [
      { label: 'Pin Layout', value: 'Top row L→R: 10(g), 9(f), 8(GND), 7(a), 6(b) · Bottom L→R: 1(e), 2(d), 3(GND), 4(c), 5(DP NC)' },
      { label: 'Common Cathode', value: 'Both Pin 3 & Pin 8 tie directly to GND plane (do NOT use 5161BS common-anode!)' },
      { label: 'Decimal Point', value: 'Pin 5 (DP) left open (NC) for integer 000–100 display' },
    ],
    notesAr: [
      { label: 'توزيع الأطراف', value: 'الصف العلوي (يسار→يمين): 10(g)، 9(f)، 8(GND)، 7(a)، 6(b) · السفلي: 1(e)، 2(d)، 3(GND)، 4(c)، 5(DP)' },
      { label: 'كاثود مشترك', value: 'الطرفان 3 و8 موصلان بالأرضي GND (يُمنع استبدالها بـ 5161BS أنود مشترك)' },
      { label: 'النقطة العشرية', value: 'الطرف 5 (DP) غير موصل (NC) لعرض الأعداد الصحيحة 000–100' },
    ],
    printSummary: 'Pins 3 & 8 = GND (CC) · Pin 5 DP = NC',
  },
  {
    id: 'ne555',
    part: 'NE555P',
    designators: 'U1',
    pkg: 'DIP-8',
    titleEn: 'Astable Precision RC Clock Oscillator',
    titleAr: 'مؤقت NE555P في وضع التذبذب المستمر (Astable)',
    leftPins: [
      { pin: 1, name: 'GND', role: 'gnd' },
      { pin: 2, name: 'TRIG (C3)', role: 'clk' },
      { pin: 3, name: 'OUT (CLK)', role: 'clk' },
      { pin: 4, name: 'RST (+5V)', role: 'ctrl' },
    ],
    rightPins: [
      { pin: 8, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 7, name: 'DISCH', role: 'ctrl' },
      { pin: 6, name: 'THRES (C3)', role: 'clk' },
      { pin: 5, name: 'CV (C4)', role: 'data' },
    ],
    notesEn: [
      { label: 'Sweep Network', value: 'R2 = R3 = 3.3 kΩ, RV1 = 0–100 kΩ, C3 = 15 µF' },
      { label: 'Control Voltage', value: 'C4 = 10 nF ceramic on Pin 5 CV (~3.33 V)' },
      { label: 'Output Bus', value: 'Pin 3 drives CLK_AUTO → U3 Pin 3 (1B)' },
    ],
    notesAr: [
      { label: 'شبكة التردد', value: 'R2 = R3 = 3.3 kΩ وRV1 = 0–100 kΩ وC3 = 15 µF' },
      { label: 'عزل جهد التحكم', value: 'C4 = 10 nF على الطرف 5 لمنع تشويش التغذية' },
      { label: 'خرج الساعة', value: 'الطرف 3 يُغذّي خط CLK_AUTO نحو U3 طرف 3' },
    ],
    printSummary: 'C3=15µF · C4=10nF · 0.46–9.7Hz',
  },
  {
    id: '74hc14',
    part: '74HC14N',
    designators: 'U2',
    pkg: 'DIP-14',
    titleEn: 'Hex Inverting Schmitt Trigger (Debounce, POR & Pulse Stretch)',
    titleAr: 'سداسي عواكس شميت لإزالة الارتداد وتصفير التشغيل وتمديد النبضات',
    leftPins: [
      { pin: 1, name: '1A (CLK_F)', role: 'clk' },
      { pin: 2, name: '1Y (CLK_M)', role: 'clk' },
      { pin: 3, name: '2A (RST_F)', role: 'ctrl' },
      { pin: 4, name: '2Y (RST_P)', role: 'ctrl' },
      { pin: 5, name: '3A (STR_MR)', role: 'ctrl' },
      { pin: 6, name: '3Y (/MR_A)', role: 'ctrl' },
      { pin: 7, name: 'GND', role: 'gnd' },
    ],
    rightPins: [
      { pin: 14, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 13, name: '6A (GND)*', role: 'unused' },
      { pin: 12, name: '6Y (NC)*', role: 'unused' },
      { pin: 11, name: '5A (STR_PL)', role: 'ctrl' },
      { pin: 10, name: '5Y (/PL)', role: 'ctrl' },
      { pin: 9, name: '4A (/MR_A)', role: 'ctrl' },
      { pin: 8, name: '4Y (MR_A)', role: 'ctrl' },
    ],
    notesEn: [
      { label: 'Active Gates (5/6)', value: 'U2A debounces BTN_CLK; U2B shapes POR/BTN_RST; U2C–D double-invert STR_MR_RC; U2E generates /PL_ALL' },
      { label: 'Hysteresis', value: 'V_T+ ≈ 3.15 V, V_T- ≈ 1.60 V (ΔV ≈ 1.55 V deadband)' },
      { label: 'Unused Tie-Off*', value: 'Pin 13 (6A) tied to GND; Pin 12 (6Y) left open (NC)' },
    ],
    notesAr: [
      { label: 'البوابات النشطة (5/6)', value: 'U2A للزر اليدوي، U2B لتصفير POR، U2C–D لمُطيل MR، U2E لمُطيل /PL_ALL' },
      { label: 'فجوة الهسترة', value: 'V_T+ ≈ 3.15 V وV_T- ≈ 1.60 V (فجوة 1.55 V)' },
      { label: 'ربط الطرف غير المستخدم*', value: 'الطرف 13 (6A) موصل بـ GND والطرف 12 (6Y) مفتوح NC' },
    ],
    printSummary: '5/6 used · Pin 13→GND, Pin 12=NC',
  },
  {
    id: '74hc157',
    part: '74HC157N',
    designators: 'U3',
    pkg: 'DIP-16',
    titleEn: 'Quad 2-to-1 Line Clock Mode Multiplexer',
    titleAr: 'موزّع رقمي رباعي 2 إلى 1 لاختيار وضع الساعة (آلي/يدوي)',
    leftPins: [
      { pin: 1, name: 'SEL (SW2)', role: 'ctrl' },
      { pin: 2, name: '1A (MAN)', role: 'clk' },
      { pin: 3, name: '1B (AUTO)', role: 'clk' },
      { pin: 4, name: '1Y (CLK)', role: 'clk' },
      { pin: 5, name: '2A (GND)*', role: 'unused' },
      { pin: 6, name: '2B (GND)*', role: 'unused' },
      { pin: 7, name: '2Y (NC)*', role: 'unused' },
      { pin: 8, name: 'GND', role: 'gnd' },
    ],
    rightPins: [
      { pin: 16, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 15, name: '/G (GND)', role: 'ctrl' },
      { pin: 14, name: '4A (GND)*', role: 'unused' },
      { pin: 13, name: '4B (GND)*', role: 'unused' },
      { pin: 12, name: '4Y (NC)*', role: 'unused' },
      { pin: 11, name: '3A (GND)*', role: 'unused' },
      { pin: 10, name: '3B (GND)*', role: 'unused' },
      { pin: 9, name: '3Y (NC)*', role: 'unused' },
    ],
    notesEn: [
      { label: 'Active Channel (1/4)', value: 'SEL=HIGH selects 1B (NE555P CLK_AUTO); SEL=LOW selects 1A (U2A CLK_MANUAL) → 1Y (CLK_MAIN)' },
      { label: 'Output Enable', value: 'Pin 15 (/G Strobe) hardwired to GND (always enabled)' },
      { label: 'Unused Tie-Off*', value: 'Pins 5, 6, 10, 11, 13, 14 tied to GND; outputs 7, 9, 12 left NC' },
    ],
    notesAr: [
      { label: 'القناة النشطة (1/4)', value: 'SEL=1 يختار 1B (آلي) وSEL=0 يختار 1A (يدوي) نحو المخرج 1Y (CLK_MAIN)' },
      { label: 'تمكين المخرج', value: 'الطرف 15 (/G) موصل دائماً بالأرضي GND' },
      { label: 'ربط غير المستخدم*', value: 'الأطراف 5، 6، 10، 11، 13، 14 إلى GND والمخارج 7، 9، 12 مفتوحة NC' },
    ],
    printSummary: 'Ch.1 active · Pins 5,6,10,11,13,14→GND',
  },
  {
    id: '74hc08',
    part: '74HC08N',
    designators: 'U7',
    pkg: 'DIP-14',
    titleEn: 'Quad 2-Input AND Gate (Direction Gating & 101 Detector)',
    titleAr: 'رباعي بوابات AND (توجيه الساعة وكشف الحالة اللحظية 101)',
    leftPins: [
      { pin: 1, name: '1A (CLK)', role: 'clk' },
      { pin: 2, name: '1B (DIR)', role: 'ctrl' },
      { pin: 3, name: '1Y (UP_R)', role: 'clk' },
      { pin: 4, name: '2A (CLK)', role: 'clk' },
      { pin: 5, name: '2B (/DIR)', role: 'ctrl' },
      { pin: 6, name: '2Y (DN_R)', role: 'clk' },
      { pin: 7, name: 'GND', role: 'gnd' },
    ],
    rightPins: [
      { pin: 14, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 13, name: '4B (U_Q0)', role: 'data' },
      { pin: 12, name: '4A (H_IS_1)', role: 'data' },
      { pin: 11, name: '4Y (OVER)', role: 'ctrl' },
      { pin: 10, name: '3B (/H_Q3)', role: 'ctrl' },
      { pin: 9, name: '3A (H_Q0)', role: 'data' },
      { pin: 8, name: '3Y (H_IS_1)', role: 'data' },
    ],
    notesEn: [
      { label: 'Utilization (4/4)', value: '100% utilized — zero unused gates on U7' },
      { label: 'Clock Gating', value: 'U7A (1Y = CLK·DIR) and U7B (2Y = CLK·/DIR) feed U8B/C to form idle-HIGH NAND gates' },
      { label: '101 Rollover', value: 'U7C computes H_IS_1 = H_Q0·/H_Q3; U7D outputs OVER_100 = H_IS_1·U_Q0' },
    ],
    notesAr: [
      { label: 'الاستغلال (4/4)', value: 'جميع البوابات الأربع مستخدمة بالكامل دون أطراف فارغة' },
      { label: 'توجيه الساعة', value: 'U7A وU7B مع عواكس U8B/C تشكّل بوابات NAND لخطوط CPU_IN وCPD_IN' },
      { label: 'كشف 101', value: 'U7C تحسب H_Q0·/H_Q3 ثم U7D تُخرج OVER_100 = H_IS_1·U_Q0' },
    ],
    printSummary: '4/4 used (100%) · Dir + OVER_100',
  },
  {
    id: '74hc04',
    part: '74HC04N',
    designators: 'U8',
    pkg: 'DIP-14',
    titleEn: 'Hex Inverter (Idle-HIGH Clocks & /H_Q3 Interlock)',
    titleAr: 'سداسي عواكس منطقية (خطوط الساعة الخاملة HIGH وقفل /H_Q3)',
    leftPins: [
      { pin: 1, name: '1A (DIR)', role: 'ctrl' },
      { pin: 2, name: '1Y (/DIR)', role: 'ctrl' },
      { pin: 3, name: '2A (UP_R)', role: 'clk' },
      { pin: 4, name: '2Y (CPU)', role: 'clk' },
      { pin: 5, name: '3A (DN_R)', role: 'clk' },
      { pin: 6, name: '3Y (CPD)', role: 'clk' },
      { pin: 7, name: 'GND', role: 'gnd' },
    ],
    rightPins: [
      { pin: 14, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 13, name: '6A (GND)*', role: 'unused' },
      { pin: 12, name: '6Y (NC)*', role: 'unused' },
      { pin: 11, name: '5A (GND)*', role: 'unused' },
      { pin: 10, name: '5Y (NC)*', role: 'unused' },
      { pin: 9, name: '4A (H_Q3)', role: 'data' },
      { pin: 8, name: '4Y (/H_Q3)', role: 'ctrl' },
    ],
    notesEn: [
      { label: 'Active Gates (4/6)', value: 'U8A inverts SW3 DIR_SEL; U8B/C produce idle-HIGH CPU_IN/CPD_IN; U8D generates /H_Q3 lockout' },
      { label: 'Mandatory Lockout', value: 'U8D blocks OVER_100 during transient 999 (H_Q3=1) so /PL_ALL wins cleanly' },
      { label: 'Unused Tie-Off*', value: 'Pins 11 (5A) & 13 (6A) tied to GND; Pins 10 (5Y) & 12 (6Y) left NC' },
    ],
    notesAr: [
      { label: 'البوابات النشطة (4/6)', value: 'U8A لعكس الاتجاه، U8B/C لخطوط CPU_IN وCPD_IN، وU8D لقفل /H_Q3' },
      { label: 'قفل 999 الحتمي', value: 'تمنع U8D التصفير الخاطئ عند 999 ليُحمّل /PL_ALL القيمة 100 بأمان' },
      { label: 'ربط غير المستخدم*', value: 'الطرفان 11 و13 موصلان بـ GND والمخرجان 10 و12 مفتوحان NC' },
    ],
    printSummary: '4/6 used · Pins 11,13→GND, 10,12=NC',
  },
  {
    id: '74hc32',
    part: '74HC32N',
    designators: 'U9',
    pkg: 'DIP-14',
    titleEn: 'Quad 2-Input OR Gate (Master Reset Bus Merger)',
    titleAr: 'رباعي بوابات OR (دمج التصفير التلقائي 101 مع تصفير POR والزر اليدوي)',
    leftPins: [
      { pin: 1, name: '1A (MR_A)', role: 'ctrl' },
      { pin: 2, name: '1B (RST_P)', role: 'ctrl' },
      { pin: 3, name: '1Y (MR_ALL)', role: 'ctrl' },
      { pin: 4, name: '2A (GND)*', role: 'unused' },
      { pin: 5, name: '2B (GND)*', role: 'unused' },
      { pin: 6, name: '2Y (NC)*', role: 'unused' },
      { pin: 7, name: 'GND', role: 'gnd' },
    ],
    rightPins: [
      { pin: 14, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 13, name: '4B (GND)*', role: 'unused' },
      { pin: 12, name: '4A (GND)*', role: 'unused' },
      { pin: 11, name: '4Y (NC)*', role: 'unused' },
      { pin: 10, name: '3B (GND)*', role: 'unused' },
      { pin: 9, name: '3A (GND)*', role: 'unused' },
      { pin: 8, name: '3Y (NC)*', role: 'unused' },
    ],
    notesEn: [
      { label: 'Active Gate (1/4)', value: 'U9A merges stretched 1.0 µs MR_AUTO (Pin 1) + POR/BTN_RST RST_PULSE (Pin 2) → MR_ALL (Pin 3)' },
      { label: 'Fan-Out', value: 'Pin 3 drives Pin 14 (MR) on all three counters (U4, U5, U6) simultaneously' },
      { label: 'Unused Tie-Off*', value: 'Pins 4, 5, 9, 10, 12, 13 tied to GND; outputs 6, 8, 11 left NC' },
    ],
    notesAr: [
      { label: 'البوابة النشطة (1/4)', value: 'تدمج U9A نبضة التصفير التلقائي MR_AUTO مع RST_PULSE لتكوين MR_ALL' },
      { label: 'التوزيع', value: 'الطرف 3 يقود الطرف 14 (MR) في العدّادات الثلاثة U4 وU5 وU6 معاً' },
      { label: 'ربط غير المستخدم*', value: 'الأطراف 4، 5، 9، 10، 12، 13 إلى GND والمخارج 6، 8، 11 مفتوحة NC' },
    ],
    printSummary: '1/4 used · Pins 4,5,9,10,12,13→GND',
  },
];

interface SegPin5161 {
  pin: number;
  label: string;
  segKey: 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'dp' | 'com';
  hc4511Pin: string;
  resistors: string;
  row: 'top' | 'bottom';
  colIdx: number; // 0..4 left to right
}

const PINS_5161AS: SegPin5161[] = [
  // Top Row left-to-right: 10, 9, 8, 7, 6
  { pin: 10, label: 'g', segKey: 'g', hc4511Pin: 'Pin 14', resistors: 'R15 / R22 / R29 (330 Ω)', row: 'top', colIdx: 0 },
  { pin: 9, label: 'f', segKey: 'f', hc4511Pin: 'Pin 15', resistors: 'R14 / R21 / R28 (330 Ω)', row: 'top', colIdx: 1 },
  { pin: 8, label: 'COM', segKey: 'com', hc4511Pin: 'GND Plane', resistors: 'Direct to B.Cu GND', row: 'top', colIdx: 2 },
  { pin: 7, label: 'a', segKey: 'a', hc4511Pin: 'Pin 13', resistors: 'R9 / R16 / R23 (330 Ω)', row: 'top', colIdx: 3 },
  { pin: 6, label: 'b', segKey: 'b', hc4511Pin: 'Pin 12', resistors: 'R10 / R17 / R24 (330 Ω)', row: 'top', colIdx: 4 },
  // Bottom Row left-to-right: 1, 2, 3, 4, 5
  { pin: 1, label: 'e', segKey: 'e', hc4511Pin: 'Pin 9', resistors: 'R13 / R20 / R27 (330 Ω)', row: 'bottom', colIdx: 0 },
  { pin: 2, label: 'd', segKey: 'd', hc4511Pin: 'Pin 10', resistors: 'R12 / R19 / R26 (330 Ω)', row: 'bottom', colIdx: 1 },
  { pin: 3, label: 'COM', segKey: 'com', hc4511Pin: 'GND Plane', resistors: 'Direct to B.Cu GND', row: 'bottom', colIdx: 2 },
  { pin: 4, label: 'c', segKey: 'c', hc4511Pin: 'Pin 11', resistors: 'R11 / R18 / R25 (330 Ω)', row: 'bottom', colIdx: 3 },
  { pin: 5, label: 'DP', segKey: 'dp', hc4511Pin: 'Unused (NC)', resistors: 'Left Open (NC)', row: 'bottom', colIdx: 4 },
];

const Display5161asPinoutSvg: React.FC<{
  interactive?: boolean;
  activePin?: number | null;
  onSelectPin?: (pin: number | null) => void;
}> = ({ interactive = true, activePin = null, onSelectPin }) => {
  const activeMeta = PINS_5161AS.find((p) => p.pin === activePin) ?? null;
  const activeSeg = activeMeta?.segKey ?? null;

  const pinX = (colIdx: number) => 84 + colIdx * 38;
  const segFill = (key: SegPin5161['segKey']) => {
    if (activeSeg === 'com') return 'fill-amber-500/80 stroke-amber-700 dark:stroke-amber-300';
    if (activeSeg === key) return 'fill-rose-500 stroke-rose-700 dark:stroke-rose-300';
    return 'fill-slate-200 dark:fill-slate-800 stroke-slate-500 dark:stroke-slate-500';
  };

  return (
    <svg viewBox="0 0 320 236" className="w-full h-auto block select-none">
      {/* Top & Bottom Row Titles */}
      <text x="160" y="13" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-slate-500 dark:fill-slate-400">
        TOP ROW (PINS 10 → 6) · FRONT VIEW
      </text>
      <text x="160" y="230" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-slate-500 dark:fill-slate-400">
        BOTTOM ROW (PINS 1 → 5) · PIN 1 BOTTOM-LEFT
      </text>

      {/* Main 5161AS Package Housing */}
      <rect
        x="62"
        y="46"
        width="196"
        height="144"
        rx="4"
        className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300"
        strokeWidth="1.35"
      />
      {/* Inner Display Bezel */}
      <rect
        x="96"
        y="58"
        width="128"
        height="120"
        rx="2"
        className="fill-slate-50 dark:fill-[#080B12] stroke-slate-300 dark:stroke-slate-700"
        strokeWidth="1"
      />

      {/* Interactive 7-Segment Geometry (a..g + DP) */}
      {/* Segment a */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 7 ? null : 7)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <polygon points="130,68 184,68 178,76 136,76" className={segFill('a')} strokeWidth="0.9" />
        <text x="157" y="74.5" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="700" className={activeSeg === 'a' ? 'fill-white' : 'fill-slate-700 dark:fill-slate-300'}>
          a
        </text>
      </g>
      {/* Segment b */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 6 ? null : 6)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <polygon points="186,71 191,77 186,112 180,108 184,78" className={segFill('b')} strokeWidth="0.9" />
        <text x="197" y="96" textAnchor="start" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className={activeSeg === 'b' ? 'fill-rose-600 dark:fill-rose-400' : 'fill-slate-600 dark:fill-slate-400'}>
          b
        </text>
      </g>
      {/* Segment c */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 4 ? null : 4)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <polygon points="182,121 187,126 182,162 175,157 179,127" className={segFill('c')} strokeWidth="0.9" />
        <text x="193" y="146" textAnchor="start" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className={activeSeg === 'c' ? 'fill-rose-600 dark:fill-rose-400' : 'fill-slate-600 dark:fill-slate-400'}>
          c
        </text>
      </g>
      {/* Segment d */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 2 ? null : 2)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <polygon points="122,164 176,164 170,156 128,156" className={segFill('d')} strokeWidth="0.9" />
        <text x="149" y="162.5" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="700" className={activeSeg === 'd' ? 'fill-white' : 'fill-slate-700 dark:fill-slate-300'}>
          d
        </text>
      </g>
      {/* Segment e */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 1 ? null : 1)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <polygon points="122,121 128,127 124,157 118,162 121,126" className={segFill('e')} strokeWidth="0.9" />
        <text x="113" y="146" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className={activeSeg === 'e' ? 'fill-rose-600 dark:fill-rose-400' : 'fill-slate-600 dark:fill-slate-400'}>
          e
        </text>
      </g>
      {/* Segment f */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 9 ? null : 9)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <polygon points="128,71 134,78 130,108 124,112 126,77" className={segFill('f')} strokeWidth="0.9" />
        <text x="118" y="96" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className={activeSeg === 'f' ? 'fill-rose-600 dark:fill-rose-400' : 'fill-slate-600 dark:fill-slate-400'}>
          f
        </text>
      </g>
      {/* Segment g */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 10 ? null : 10)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <polygon points="127,116 134,112 176,112 182,116 176,120 134,120" className={segFill('g')} strokeWidth="0.9" />
        <text x="155" y="118.5" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="700" className={activeSeg === 'g' ? 'fill-white' : 'fill-slate-700 dark:fill-slate-300'}>
          g
        </text>
      </g>
      {/* Decimal Point DP (NC) */}
      <g
        onClick={() => interactive && onSelectPin?.(activePin === 5 ? null : 5)}
        className={interactive ? 'cursor-pointer' : undefined}
      >
        <circle cx="198" cy="161" r="5" className={segFill('dp')} strokeWidth="0.9" />
        <text x="208" y="164" textAnchor="start" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="fill-slate-500 dark:fill-slate-400">
          DP
        </text>
      </g>

      {/* Top Row Pins (10, 9, 8, 7, 6) & Bottom Row Pins (1, 2, 3, 4, 5) */}
      {PINS_5161AS.map((p) => {
        const cx = pinX(p.colIdx);
        const isTop = p.row === 'top';
        const isSelected = activePin === p.pin;
        const isCom = p.segKey === 'com';
        const isDp = p.segKey === 'dp';
        return (
          <g
            key={`5161-${p.pin}`}
            onClick={() => interactive && onSelectPin?.(isSelected ? null : p.pin)}
            className={interactive ? 'cursor-pointer' : undefined}
          >
            {/* Pin metal leg */}
            <rect
              x={cx - 4}
              y={isTop ? 36 : 190}
              width="8"
              height="10"
              className={
                isSelected
                  ? 'fill-amber-500 stroke-amber-700 dark:stroke-amber-300'
                  : isCom
                    ? 'fill-slate-700 dark:fill-slate-300 stroke-slate-800 dark:stroke-slate-200'
                    : 'fill-slate-200 dark:fill-slate-700 stroke-slate-600 dark:stroke-slate-400'
              }
              strokeWidth="0.9"
            />
            {/* Pin number inside body edge */}
            <text
              x={cx}
              y={isTop ? 55 : 187}
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="7.5"
              fontWeight="600"
              className={isSelected ? 'fill-amber-700 dark:fill-amber-400' : 'fill-slate-500 dark:fill-slate-400'}
            >
              {p.pin}
            </text>
            {/* Function label outside package */}
            <text
              x={cx}
              y={isTop ? 31 : 211}
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8.5"
              fontWeight={isCom || isSelected ? '700' : '600'}
              className={
                isSelected
                  ? 'fill-rose-600 dark:fill-rose-400'
                  : isCom
                    ? 'fill-amber-700 dark:fill-amber-400'
                    : isDp
                      ? 'fill-slate-400 dark:fill-slate-500 italic'
                      : 'fill-slate-800 dark:fill-slate-200'
              }
            >
              {isCom ? 'GND' : isDp ? 'DP*' : `Seg ${p.label}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const DipPackageSvg: React.FC<{ spec: DipSpec }> = ({ spec }) => {
  const rows = spec.leftPins.length;
  const bodyH = rows * 20 + 18;
  const svgH = bodyH + 26;
  const bodyX = 112;
  const bodyW = 96;

  const pinRoleClass = (role?: DipPinDef['role']) => {
    switch (role) {
      case 'pwr':
      case 'gnd':
        return 'fill-slate-900 dark:fill-slate-100 font-semibold';
      case 'ctrl':
      case 'clk':
        return 'fill-amber-700 dark:fill-amber-400 font-medium';
      case 'unused':
        return 'fill-slate-400 dark:fill-slate-500 italic';
      default:
        return 'fill-slate-700 dark:fill-slate-300';
    }
  };

  return (
    <svg viewBox={`0 0 320 ${svgH}`} className="w-full h-auto block select-none">
      {/* IC Body Outline */}
      <rect
        x={bodyX}
        y="12"
        width={bodyW}
        height={bodyH}
        rx="2"
        className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300"
        strokeWidth="1.25"
      />
      {/* Top Pin-1 Orientation Notch */}
      <path
        d={`M ${bodyX + bodyW / 2 - 9} 12 A 9 9 0 0 0 ${bodyX + bodyW / 2 + 9} 12`}
        fill="none"
        className="stroke-slate-700 dark:stroke-slate-300"
        strokeWidth="1.15"
      />
      {/* Pin-1 Fiducial Dot */}
      <circle
        cx={bodyX + 10}
        cy="24"
        r="2.4"
        className="diagram-dot fill-slate-700 dark:fill-slate-300"
      />

      {/* Package Center Label */}
      <text
        x={bodyX + bodyW / 2}
        y={12 + bodyH / 2 - 4}
        textAnchor="middle"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="10"
        fontWeight="700"
        className="fill-slate-900 dark:fill-slate-100"
      >
        {spec.part}
      </text>
      <text
        x={bodyX + bodyW / 2}
        y={12 + bodyH / 2 + 10}
        textAnchor="middle"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="8"
        className="diagram-muted fill-slate-500 dark:fill-slate-400"
      >
        {spec.designators}
      </text>

      {/* Left Column Pins (1..N) */}
      {spec.leftPins.map((p, i) => {
        const y = 26 + i * 20;
        const isUnused = p.role === 'unused';
        return (
          <g key={`lp-${p.pin}`}>
            <rect
              x={bodyX - 10}
              y={y - 3.5}
              width="10"
              height="7"
              className={
                isUnused
                  ? 'diagram-pin fill-slate-100 dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600'
                  : 'diagram-pin fill-slate-200 dark:fill-slate-700 stroke-slate-600 dark:stroke-slate-400'
              }
              strokeWidth="0.9"
            />
            <text
              x={bodyX + 6}
              y={y + 3}
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8"
              className="diagram-muted fill-slate-500 dark:fill-slate-400"
            >
              {p.pin}
            </text>
            <text
              x={bodyX - 15}
              y={y + 3}
              textAnchor="end"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8.5"
              className={pinRoleClass(p.role)}
            >
              {p.name}
            </text>
          </g>
        );
      })}

      {/* Right Column Pins (Max..Mid+1) */}
      {spec.rightPins.map((p, i) => {
        const y = 26 + i * 20;
        const isUnused = p.role === 'unused';
        return (
          <g key={`rp-${p.pin}`}>
            <rect
              x={bodyX + bodyW}
              y={y - 3.5}
              width="10"
              height="7"
              className={
                isUnused
                  ? 'diagram-pin fill-slate-100 dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600'
                  : 'diagram-pin fill-slate-200 dark:fill-slate-700 stroke-slate-600 dark:stroke-slate-400'
              }
              strokeWidth="0.9"
            />
            <text
              x={bodyX + bodyW - 6}
              y={y + 3}
              textAnchor="end"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8"
              className="diagram-muted fill-slate-500 dark:fill-slate-400"
            >
              {p.pin}
            </text>
            <text
              x={bodyX + bodyW + 15}
              y={y + 3}
              textAnchor="start"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="8.5"
              className={pinRoleClass(p.role)}
            >
              {p.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

interface DipPinoutGalleryProps {
  compact?: boolean;
  onSpotlightRefs: (refs: string[], label: string) => void;
  isPureAr: boolean;
  activeId?: string;
  onChangeActiveId?: (id: string) => void;
}

/**
 * Fig. 4.1 — Complete Active DIP IC & 5161AS 7-Segment Pinout Reference (All 9 Board Packages)
 */
export const DipPinoutGallery: React.FC<DipPinoutGalleryProps> = ({
  compact = false,
  onSpotlightRefs,
  isPureAr,
  activeId,
  onChangeActiveId,
}) => {
  const [internalId, setInternalId] = useState<string>('74hc192');
  const [active5161Pin, setActive5161Pin] = useState<number | null>(7);
  const selectedId = activeId ?? internalId;
  const setSelectedId = (next: string) => {
    setInternalId(next);
    onChangeActiveId?.(next);
  };
  const selected = DIP_SPECS.find((d) => d.id === selectedId) ?? DIP_SPECS[0];
  const selected5161Meta = PINS_5161AS.find((p) => p.pin === active5161Pin) ?? null;

  const handleSpotlight = (spec: DipSpec) => {
    const refs = spec.designators.split(',').map((s) => s.trim()).filter(Boolean);
    onSpotlightRefs(refs, `${spec.designators} (${spec.part})`);
  };

  return (
    <figure id="manual-pinout-gallery" className="scroll-mt-24 print-avoid-break flex flex-col gap-2">
      <div
        dir="ltr"
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 flex flex-col gap-3"
      >
        {/* Interactive Complete 9-Package Screen Inspector */}
        <div className="print:hidden flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 p-0.5 rounded-[2px] overflow-x-auto no-scrollbar max-w-full">
              {DIP_SPECS.map((spec) => {
                const active = spec.id === selected.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setSelectedId(spec.id)}
                    className={`px-2 py-1 text-[11px] font-mono rounded-[1px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {spec.part}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleSpotlight(selected)}
              className="text-[11px] font-mono text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Highlight {selected.designators} on PCB →
            </button>
          </div>

          <div className={`grid gap-4 items-center ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[1.2fr_1fr]'}`}>
            <div className="max-w-[340px] w-full mx-auto">
              {selected.kind === 'seg7_5161as' ? (
                <Display5161asPinoutSvg
                  interactive
                  activePin={active5161Pin}
                  onSelectPin={setActive5161Pin}
                />
              ) : (
                <DipPackageSvg spec={selected} />
              )}
            </div>

            <div className="flex flex-col gap-2 text-xs font-mono border-t md:border-t-0 md:border-s border-slate-200 dark:border-slate-800 pt-3 md:pt-0 md:ps-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-slate-900 dark:text-slate-100 font-semibold">
                  {selected.part} · {selected.pkg}
                </span>
                <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                  {selected.designators}
                </span>
              </div>
              <div className={`font-sans text-slate-600 dark:text-slate-400 leading-relaxed ${isPureAr ? 'font-arabic text-right' : ''}`} dir={isPureAr ? 'rtl' : 'ltr'}>
                {isPureAr ? selected.titleAr : selected.titleEn}
              </div>

              {/* Interactive 5161AS Selected Pin Readout */}
              {selected.kind === 'seg7_5161as' && (
                <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-[2px] px-2.5 py-2 flex flex-col gap-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">
                      {selected5161Meta
                        ? `Selected Pin ${selected5161Meta.pin} (${selected5161Meta.row === 'top' ? 'Top' : 'Bottom'} Row)`
                        : 'Click any segment or pin to inspect'}
                    </span>
                    {selected5161Meta && (
                      <span className="font-semibold text-rose-700 dark:text-rose-400">
                        {selected5161Meta.segKey === 'com'
                          ? 'Common Cathode (GND)'
                          : selected5161Meta.segKey === 'dp'
                            ? 'Decimal Point (NC)'
                            : `Segment ${selected5161Meta.label}`}
                      </span>
                    )}
                  </div>
                  {selected5161Meta && (
                    <div className="text-slate-700 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-0.5">
                      <span>
                        <strong className="text-amber-700 dark:text-amber-400">74HC4511N:</strong> {selected5161Meta.hc4511Pin}
                      </span>
                      <span>
                        <strong className="text-slate-900 dark:text-slate-200">Path:</strong> {selected5161Meta.resistors}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div
                dir={isPureAr ? 'rtl' : 'ltr'}
                className={`pt-1.5 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed ${isPureAr ? 'font-arabic' : ''}`}
              >
                {(isPureAr ? selected.notesAr : selected.notesEn).map((note) => (
                  <span key={note.label}>
                    <strong className="text-amber-700 dark:text-amber-400">{note.label}:</strong> {note.value}
                  </span>
                ))}
              </div>

              {selected.kind !== 'seg7_5161as' && (
                <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500 dark:text-slate-400">
                  <span><strong className="text-slate-900 dark:text-slate-100">Bold</strong> = VCC/GND</span>
                  <span><strong className="text-amber-700 dark:text-amber-400">Amber</strong> = Clock/Ctrl</span>
                  <span className="italic">Italic* = Unused Tie-Off (Table 4.3)</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Print-Only Complete 3x3 Archival Package Blueprint Grid (All 9 Board Packages) */}
        <div className="hidden print:grid print:grid-cols-3 print:gap-2.5 print:items-start">
          {DIP_SPECS.map((spec) => (
            <div
              key={`print-${spec.id}`}
              className="border border-slate-300 rounded-[2px] p-2 flex flex-col gap-1 bg-white print-avoid-break"
            >
              <div className="border-b border-slate-300 pb-1 flex items-baseline justify-between gap-1 font-mono text-[9px] font-bold text-slate-900">
                <span>{spec.part}</span>
                <span className="text-slate-600 font-normal">{spec.pkg}</span>
              </div>
              {spec.kind === 'seg7_5161as' ? (
                <Display5161asPinoutSvg interactive={false} activePin={null} />
              ) : (
                <DipPackageSvg spec={spec} />
              )}
              <div className="border-t border-slate-200 pt-1 text-[8px] font-mono text-slate-700 leading-snug">
                <div>Ref: {spec.designators}</div>
                <div>{spec.printSummary}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="font-mono">
          Fig. 4.1 — Complete package pinout reference (all 8 DIP ICs + 5161AS common-cathode display, top/front view). Asterisk (*) marks unused CMOS tie-offs.
        </span>
        {isPureAr && (
          <span dir="rtl" className="font-arabic">
            شكل 4.1 — المرجع الكامل لأطراف جميع الشرائح الـ 8 وشاشة 5161AS ذات الكاثود المشترك (علامة * تشير لربط الأطراف غير المستخدمة).
          </span>
        )}
      </figcaption>
    </figure>
  );
};

/* ============================================================================
 * INTERACTIVE IEEE / ANSI LOGIC GATE SCHEMATIC EXPLORER (CHAPTERS 03 & 04)
 * ============================================================================ */

type LogicLevel = 'H' | 'L' | 'CLK';
type SignalTone = 'high' | 'critical' | 'clk' | 'low';
type VectorId = '000_idle' | '042_up' | '100_stable' | '101_rollover' | '999_underflow' | 'live';

interface WireVisual {
  level: LogicLevel;
  tone: SignalTone;
  badge: '1' | '0' | 'CLK';
  voltage: string;
}

interface GateDocSpec {
  id: string;
  refLabel: string;
  part: string;
  pinMap: string;
  netOut: string;
  equation: string;
  pcbRefs: string[];
  spotlightLabel: string;
  titleEn: string;
  titleAr: string;
  evalGate: (sigs: Record<string, WireVisual>) => {
    inputSummary: string;
    outputVisual: WireVisual;
    explainEn: string;
    explainAr: string;
  };
}

export interface LogicGateSchematicExplorerProps {
  diagram: 'clock_mux' | 'interlock';
  liveState?: CircuitState;
  compact?: boolean;
  onSpotlightRefs: (refs: string[], label: string) => void;
  isPureAr: boolean;
  showEn?: boolean;
  showAr?: boolean;
}

// Persist selected vector & gate across full <-> docked mode remounts
const schematicSelectionCache: Record<string, { vector?: VectorId; gateId?: string }> = {};

function makeWire(level: LogicLevel, critical = false): WireVisual {
  if (level === 'CLK') {
    return { level: 'CLK', tone: 'clk', badge: 'CLK', voltage: '0↔5V' };
  }
  if (level === 'H') {
    return { level: 'H', tone: critical ? 'critical' : 'high', badge: '1', voltage: '5.0V' };
  }
  return { level: 'L', tone: critical ? 'critical' : 'low', badge: '0', voltage: '0.0V' };
}

function wireStrokeClass(tone: SignalTone): string {
  switch (tone) {
    case 'critical':
      return 'diagram-line stroke-rose-600 dark:stroke-rose-400';
    case 'high':
      return 'diagram-line stroke-amber-600 dark:stroke-amber-400';
    case 'clk':
      return 'diagram-line stroke-amber-600 dark:stroke-amber-400 trace-clk-pulse';
    case 'low':
    default:
      return 'diagram-line stroke-slate-500 dark:stroke-sky-500/75';
  }
}

function badgeRectClass(tone: SignalTone): string {
  switch (tone) {
    case 'critical':
      return 'fill-rose-50 dark:fill-rose-950/90 stroke-rose-600 dark:stroke-rose-400';
    case 'high':
    case 'clk':
      return 'fill-amber-50 dark:fill-amber-950/90 stroke-amber-600 dark:stroke-amber-400';
    case 'low':
    default:
      return 'fill-slate-100 dark:fill-slate-900 stroke-slate-400 dark:stroke-sky-500/70';
  }
}

function badgeTextClass(tone: SignalTone): string {
  switch (tone) {
    case 'critical':
      return 'fill-rose-700 dark:fill-rose-300';
    case 'high':
    case 'clk':
      return 'fill-amber-800 dark:fill-amber-300';
    case 'low':
    default:
      return 'fill-slate-700 dark:fill-sky-300';
  }
}

function wireTextClass(tone: SignalTone): string {
  switch (tone) {
    case 'critical':
      return 'fill-rose-700 dark:fill-rose-300';
    case 'high':
    case 'clk':
      return 'fill-amber-700 dark:fill-amber-300';
    case 'low':
    default:
      return 'diagram-muted fill-slate-600 dark:fill-sky-300/90';
  }
}

const PinLogicTag: React.FC<{ x: number; y: number; wire: WireVisual }> = ({ x, y, wire }) => {
  const w = wire.badge === 'CLK' ? 24 : 14;
  return (
    <g pointerEvents="none">
      <rect
        x={x - w / 2}
        y={y - 6.5}
        width={w}
        height="13"
        rx="1.5"
        className={`diagram-tag-rect ${badgeRectClass(wire.tone)}`}
        strokeWidth="0.9"
      />
      <text
        x={x}
        y={y + 3}
        textAnchor="middle"
        fontFamily="IBM Plex Mono, monospace"
        fontSize="8"
        fontWeight="700"
        className={badgeTextClass(wire.tone)}
      >
        {wire.badge}
      </text>
    </g>
  );
};

const GateSelectionFrame: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  selected: boolean;
}> = ({ x, y, w, h, selected }) => {
  if (!selected) return null;
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx="2"
      fill="none"
      className="stroke-amber-600 dark:stroke-amber-400"
      strokeWidth="1.4"
      strokeDasharray="3 2"
      pointerEvents="none"
    />
  );
};

function computeVectorSignals(vector: VectorId, liveState?: CircuitState): Record<string, WireVisual> {
  if (vector === 'live' && liveState) {
    if (!liveState.powerOn) {
      const off = makeWire('L');
      return {
        btnFilt: off,
        clkManual: off,
        clkAuto: off,
        modeSel: off,
        clkMain: off,
        dirSel: off,
        dirSelInv: off,
        clkUpRaw: off,
        clkDnRaw: off,
        cpuIn: off,
        cpdIn: off,
        hQ0: off,
        hQ3: off,
        uQ0: off,
        notHq3: off,
        hIs1: off,
        over100: off,
        strMrRc: off,
        mrAuto: off,
        rstPulse: off,
        mrAll: off,
        strPlRc: off,
        plAll: off,
      };
    }

    const hBits = toBcdBits(liveState.hundreds);
    const uBits = toBcdBits(liveState.units);
    const hQ0Bool = hBits[0];
    const hQ3Bool = hBits[3];
    const uQ0Bool = uBits[0];
    const notHq3Bool = !hQ3Bool;
    const hIs1Bool = hQ0Bool && notHq3Bool;
    const mrAutoBool = liveState.mrPulseActive && !liveState.btnRstPressed;
    const over100Bool = (hIs1Bool && uQ0Bool) || mrAutoBool;
    const under0Bool = hQ3Bool || liveState.plPulseActive;
    const plActiveLow = under0Bool;

    const btnFiltLevel: LogicLevel = liveState.btnClkPressed ? 'L' : 'H';
    const clkManLevel: LogicLevel = liveState.clkManualLevel ? 'CLK' : 'L';
    const clkAutoLevel: LogicLevel = 'CLK';
    const clkMainLevel: LogicLevel = liveState.modeAuto
      ? 'CLK'
      : liveState.clkManualLevel
        ? 'CLK'
        : 'L';
    const cpuLevel: LogicLevel = clkMainLevel === 'CLK' && liveState.dirUp ? 'CLK' : 'H';
    const cpdLevel: LogicLevel = clkMainLevel === 'CLK' && !liveState.dirUp ? 'CLK' : 'H';

    return {
      btnFilt: makeWire(btnFiltLevel),
      clkManual: makeWire(clkManLevel),
      clkAuto: makeWire(clkAutoLevel),
      modeSel: makeWire(liveState.modeAuto ? 'H' : 'L'),
      clkMain: makeWire(clkMainLevel),
      dirSel: makeWire(liveState.dirUp ? 'H' : 'L'),
      dirSelInv: makeWire(liveState.dirUp ? 'L' : 'H'),
      clkUpRaw: makeWire(clkMainLevel === 'CLK' && liveState.dirUp ? 'CLK' : 'L'),
      clkDnRaw: makeWire(clkMainLevel === 'CLK' && !liveState.dirUp ? 'CLK' : 'L'),
      cpuIn: makeWire(cpuLevel),
      cpdIn: makeWire(cpdLevel),
      hQ0: makeWire(hQ0Bool ? 'H' : 'L'),
      hQ3: makeWire(hQ3Bool ? 'H' : 'L', hQ3Bool),
      uQ0: makeWire(uQ0Bool ? 'H' : 'L'),
      notHq3: makeWire(notHq3Bool ? 'H' : 'L'),
      hIs1: makeWire(hIs1Bool ? 'H' : 'L'),
      over100: makeWire(over100Bool ? 'H' : 'L', over100Bool),
      strMrRc: makeWire(mrAutoBool || over100Bool ? 'H' : 'L', mrAutoBool || over100Bool),
      mrAuto: makeWire(mrAutoBool ? 'H' : 'L', mrAutoBool),
      rstPulse: makeWire(liveState.btnRstPressed ? 'H' : 'L', liveState.btnRstPressed),
      mrAll: makeWire(liveState.mrPulseActive || liveState.btnRstPressed ? 'H' : 'L', liveState.mrPulseActive || liveState.btnRstPressed),
      strPlRc: makeWire(under0Bool ? 'H' : 'L', under0Bool),
      plAll: makeWire(plActiveLow ? 'L' : 'H', plActiveLow),
    };
  }

  switch (vector) {
    case '042_up':
      return {
        btnFilt: makeWire('H'),
        clkManual: makeWire('L'),
        clkAuto: makeWire('CLK'),
        modeSel: makeWire('H'),
        clkMain: makeWire('CLK'),
        dirSel: makeWire('H'),
        dirSelInv: makeWire('L'),
        clkUpRaw: makeWire('CLK'),
        clkDnRaw: makeWire('L'),
        cpuIn: makeWire('CLK'),
        cpdIn: makeWire('H'),
        hQ0: makeWire('L'),
        hQ3: makeWire('L'),
        uQ0: makeWire('L'),
        notHq3: makeWire('H'),
        hIs1: makeWire('L'),
        over100: makeWire('L'),
        strMrRc: makeWire('L'),
        mrAuto: makeWire('L'),
        rstPulse: makeWire('L'),
        mrAll: makeWire('L'),
        strPlRc: makeWire('L'),
        plAll: makeWire('H'),
      };

    case '100_stable':
      return {
        btnFilt: makeWire('H'),
        clkManual: makeWire('L'),
        clkAuto: makeWire('CLK'),
        modeSel: makeWire('H'),
        clkMain: makeWire('L'),
        dirSel: makeWire('H'),
        dirSelInv: makeWire('L'),
        clkUpRaw: makeWire('L'),
        clkDnRaw: makeWire('L'),
        cpuIn: makeWire('H'),
        cpdIn: makeWire('H'),
        hQ0: makeWire('H'),
        hQ3: makeWire('L'),
        uQ0: makeWire('L'),
        notHq3: makeWire('H'),
        hIs1: makeWire('H'),
        over100: makeWire('L'),
        strMrRc: makeWire('L'),
        mrAuto: makeWire('L'),
        rstPulse: makeWire('L'),
        mrAll: makeWire('L'),
        strPlRc: makeWire('L'),
        plAll: makeWire('H'),
      };

    case '101_rollover':
      return {
        btnFilt: makeWire('H'),
        clkManual: makeWire('L'),
        clkAuto: makeWire('CLK'),
        modeSel: makeWire('H'),
        clkMain: makeWire('CLK'),
        dirSel: makeWire('H'),
        dirSelInv: makeWire('L'),
        clkUpRaw: makeWire('CLK'),
        clkDnRaw: makeWire('L'),
        cpuIn: makeWire('CLK'),
        cpdIn: makeWire('H'),
        hQ0: makeWire('H'),
        hQ3: makeWire('L'),
        uQ0: makeWire('H'),
        notHq3: makeWire('H'),
        hIs1: makeWire('H'),
        over100: makeWire('H', true),
        strMrRc: makeWire('H', true),
        mrAuto: makeWire('H', true),
        rstPulse: makeWire('L'),
        mrAll: makeWire('H', true),
        strPlRc: makeWire('L'),
        plAll: makeWire('H'),
      };

    case '999_underflow':
      return {
        btnFilt: makeWire('H'),
        clkManual: makeWire('L'),
        clkAuto: makeWire('CLK'),
        modeSel: makeWire('H'),
        clkMain: makeWire('CLK'),
        dirSel: makeWire('L'),
        dirSelInv: makeWire('H'),
        clkUpRaw: makeWire('L'),
        clkDnRaw: makeWire('CLK'),
        cpuIn: makeWire('H'),
        cpdIn: makeWire('CLK'),
        hQ0: makeWire('H'),
        hQ3: makeWire('H', true),
        uQ0: makeWire('H'),
        notHq3: makeWire('L'),
        hIs1: makeWire('L'),
        over100: makeWire('L'),
        strMrRc: makeWire('L'),
        mrAuto: makeWire('L'),
        rstPulse: makeWire('L'),
        mrAll: makeWire('L'),
        strPlRc: makeWire('H', true),
        plAll: makeWire('L', true),
      };

    case '000_idle':
    default:
      return {
        btnFilt: makeWire('H'),
        clkManual: makeWire('L'),
        clkAuto: makeWire('CLK'),
        modeSel: makeWire('L'),
        clkMain: makeWire('L'),
        dirSel: makeWire('H'),
        dirSelInv: makeWire('L'),
        clkUpRaw: makeWire('L'),
        clkDnRaw: makeWire('L'),
        cpuIn: makeWire('H'),
        cpdIn: makeWire('H'),
        hQ0: makeWire('L'),
        hQ3: makeWire('L'),
        uQ0: makeWire('L'),
        notHq3: makeWire('H'),
        hIs1: makeWire('L'),
        over100: makeWire('L'),
        strMrRc: makeWire('L'),
        mrAuto: makeWire('L'),
        rstPulse: makeWire('L'),
        mrAll: makeWire('L'),
        strPlRc: makeWire('L'),
        plAll: makeWire('H'),
      };
  }
}

const CLOCK_MUX_GATES: GateDocSpec[] = [
  {
    id: 'U2A',
    refLabel: 'U2A (74HC14N)',
    part: 'Schmitt Inverter',
    pinMap: 'Pin 1 (1A: BTN_CLK_FILT) → Pin 2 (1Y: CLK_MANUAL)',
    netOut: 'CLK_MANUAL → U3 Pin 2 (1A)',
    equation: 'CLK_MANUAL = NOT(BTN_CLK_FILT), V_T+ ≈ 3.15V, V_T- ≈ 1.60V',
    pcbRefs: ['U2', 'BTN_CLK', 'R4', 'R32', 'C5'],
    spotlightLabel: 'U2A 74HC14N & R4/R32/C5 Debouncer',
    titleEn: 'RC Schmitt Debouncer (1.55 V Hysteresis)',
    titleAr: 'مكبح ارتداد الزر ببوابة شميت U2A',
    evalGate: (s) => ({
      inputSummary: `Pin 1 (1A) = ${s.btnFilt.voltage} [${s.btnFilt.badge}]`,
      outputVisual: s.clkManual,
      explainEn:
        s.btnFilt.level === 'H'
          ? 'BTN_CLK is released: R4 pulls C5 to 5.0V (> V_T+), holding inverted output Pin 2 LOW (0.0V).'
          : 'BTN_CLK is depressed: C5 discharges smoothly through R32 (2.2 kΩ); crossing V_T- (1.60V) snaps Pin 2 HIGH cleanly.',
      explainAr:
        s.btnFilt.level === 'H'
          ? 'الزر غير مضغوط: يشحن R4 المكثف C5 إلى 5.0V فتُخرج البوابة العاكسة U2A جهداً منخفضاً (0.0V).'
          : 'عند الضغط يفرّغ C5 عبر R32 وعند عبوره 1.60V ينقلب الخرج U2:2 نظيفاً بدون ارتداد.',
    }),
  },
  {
    id: 'U3',
    refLabel: 'U3 (74HC157N)',
    part: 'Quad 2:1 Line Mux',
    pinMap: 'Pin 2 (1A) / Pin 3 (1B), Pin 1 (S: MODE_SEL), Pin 15 (/E=GND) → Pin 4 (1Y: CLK_MAIN)',
    netOut: 'CLK_MAIN → U7 Pin 1, U7 Pin 4, LED3',
    equation: 'CLK_MAIN = (MODE_SEL · CLK_AUTO) + (/MODE_SEL · CLK_MANUAL)',
    pcbRefs: ['U3', 'SW2', 'R34', 'LED2', 'U1'],
    spotlightLabel: 'U3 74HC157N Clock Mode Multiplexer',
    titleEn: 'Glitch-Clean Auto / Manual Clock Multiplexer',
    titleAr: 'موزع اختيار الساعة U3 (تلقائي / يدوي)',
    evalGate: (s) => ({
      inputSummary: `S(1)=${s.modeSel.badge} · 1A(2)=${s.clkManual.badge} · 1B(3)=${s.clkAuto.badge}`,
      outputVisual: s.clkMain,
      explainEn:
        s.modeSel.level === 'H'
          ? 'SW2 sets Pin 1 SELECT HIGH (AUTO): U3 routes U1 NE555P Pin 3 (CLK_AUTO) onto CLK_MAIN while isolating BTN_CLK.'
          : 'SW2 sets Pin 1 SELECT LOW (MANUAL): U3 routes U2A Pin 2 (CLK_MANUAL) onto CLK_MAIN; free-running NE555P is gated out.',
      explainAr:
        s.modeSel.level === 'H'
          ? 'المفتاح SW2 مرتفع (AUTO): يمرر الموزع U3 إشارة المذبذب U1 (طرف 3) إلى خط الساعة الرئيسي CLK_MAIN.'
          : 'المفتاح SW2 منخفض (MANUAL): يعزل المذبذب ويمرر فقط نبضات U2A اليدوية إلى CLK_MAIN.',
    }),
  },
  {
    id: 'U8A',
    refLabel: 'U8A (74HC04N)',
    part: 'Hex Inverter',
    pinMap: 'Pin 1 (1A: DIR_SEL) → Pin 2 (1Y: /DIR_SEL)',
    netOut: '/DIR_SEL → U7 Pin 5 (2B)',
    equation: '/DIR_SEL = NOT(DIR_SEL)',
    pcbRefs: ['U8', 'SW3', 'R35', 'LED4'],
    spotlightLabel: 'U8A Direction Inverter & SW3',
    titleEn: 'Complementary Direction Enable Inverter',
    titleAr: 'عاكس إشارة الاتجاه التكميلي U8A',
    evalGate: (s) => ({
      inputSummary: `Pin 1 (1A) = ${s.dirSel.voltage} [${s.dirSel.badge}]`,
      outputVisual: s.dirSelInv,
      explainEn:
        s.dirSel.level === 'H'
          ? 'SW3 is UP (5.0V): U8A outputs 0.0V on /DIR_SEL, strictly disabling the DOWN AND gate U7B.'
          : 'SW3 is DOWN (0.0V): U8A outputs 5.0V on /DIR_SEL, enabling U7B while U7A is disabled.',
      explainAr:
        s.dirSel.level === 'H'
          ? 'المفتاح SW3 في وضع الصعود (5.0V): يُخرج U8A صفراً (0.0V) لتعطيل مسار العد التنازلي تماماً.'
          : 'المفتاح SW3 في وضع النزول (0.0V): يُخرج U8A جهداً مرتفعاً (5.0V) لتفعيل بوابة العد التنازلي U7B.',
    }),
  },
  {
    id: 'U7A',
    refLabel: 'U7A & U8B (74HC08N + 74HC04N)',
    part: 'AND Gate + Inverter',
    pinMap: 'U7:1,2 → U7:3 (CLK_UP_RAW) → U8:3 → U8:4 (CPU_IN)',
    netOut: 'CPU_IN → U4 Pin 5 (Units CPU)',
    equation: 'CPU_IN = NAND(CLK_MAIN, DIR_SEL) — Idles HIGH (5.0V)',
    pcbRefs: ['U7', 'U8', 'U4'],
    spotlightLabel: 'U7A / U8B Up-Clock Gate → U4.CPU',
    titleEn: 'Idle-HIGH Count-Up Clock Channel (CPU_IN)',
    titleAr: 'بوابة ساعة العد التصاعدي U7A + U8B',
    evalGate: (s) => ({
      inputSummary: `CLK_MAIN=${s.clkMain.badge} · DIR_SEL=${s.dirSel.badge}`,
      outputVisual: s.cpuIn,
      explainEn:
        s.cpuIn.level === 'CLK'
          ? 'UP mode active with clock pulsing: U7A passes CLK_MAIN and U8B inverts it so U4 Pin 5 (CPU) idles HIGH and increments on rising trailing edges.'
          : 'CPU_IN holds steady HIGH (5.0V), satisfying the 74HC192 datasheet rule that the unused clock input must remain HIGH.',
      explainAr:
        s.cpuIn.level === 'CLK'
          ? 'يمر النبض عبر U7A ويُعكس عبر U8B بحيث يبقى طرف U4:5 مرتفعاً في الخمول ويعدّ تصاعدياً على الحافة الصاعدة.'
          : 'يبقى خط CPU_IN ثابتاً عند 5.0V التزاماً بقاعدة 74HC192 بإبقاء مدخل الساعة غير النشط مرتفعاً.',
    }),
  },
  {
    id: 'U7B',
    refLabel: 'U7B & U8C (74HC08N + 74HC04N)',
    part: 'AND Gate + Inverter',
    pinMap: 'U7:4,5 → U7:6 (CLK_DN_RAW) → U8:5 → U8:6 (CPD_IN)',
    netOut: 'CPD_IN → U4 Pin 4 (Units CPD)',
    equation: 'CPD_IN = NAND(CLK_MAIN, /DIR_SEL) — Idles HIGH (5.0V)',
    pcbRefs: ['U7', 'U8', 'U4'],
    spotlightLabel: 'U7B / U8C Down-Clock Gate → U4.CPD',
    titleEn: 'Idle-HIGH Count-Down Clock Channel (CPD_IN)',
    titleAr: 'بوابة ساعة العد التنازلي U7B + U8C',
    evalGate: (s) => ({
      inputSummary: `CLK_MAIN=${s.clkMain.badge} · /DIR_SEL=${s.dirSelInv.badge}`,
      outputVisual: s.cpdIn,
      explainEn:
        s.cpdIn.level === 'CLK'
          ? 'DOWN mode active with clock pulsing: U7B gates CLK_MAIN via /DIR_SEL and U8C drives idle-HIGH active pulses into U4 Pin 4 (CPD).'
          : 'CPD_IN remains clamped HIGH (5.0V), preventing spurious count-down edges whenever direction is UP or idle.',
      explainAr:
        s.cpdIn.level === 'CLK'
          ? 'في وضع النزول تمر النبضات عبر U7B ثم تُعكس عبر U8C نحو طرف الاستلاف U4:4 (CPD).'
          : 'يبقى CPD_IN ثابتاً عند 5.0V لمنع أي نبضة نزول خاطئة أثناء الصعود أو التوقف.',
    }),
  },
];

const INTERLOCK_GATES: GateDocSpec[] = [
  {
    id: 'U8D',
    refLabel: 'U8D (74HC04N)',
    part: 'Hex Inverter',
    pinMap: 'Pin 9 (4A: H_Q3 from U6:7) → Pin 8 (4Y: /H_Q3)',
    netOut: '/H_Q3 → U7 Pin 10 (3B)',
    equation: '/H_Q3 = NOT(H_Q3)',
    pcbRefs: ['U8', 'U6', 'U7'],
    spotlightLabel: 'U8D /H_Q3 Underflow Lockout Inverter',
    titleEn: '999 Underflow Lockout Inverter (/H_Q3)',
    titleAr: 'عاكس القفل المتبادل ضد خطأ 999 (U8D)',
    evalGate: (s) => ({
      inputSummary: `Pin 9 (4A: H_Q3) = ${s.hQ3.voltage} [${s.hQ3.badge}]`,
      outputVisual: s.notHq3,
      explainEn:
        s.hQ3.level === 'H'
          ? 'CRITICAL INTERLOCK ACTIVE: During transient 999 (1001₂), H_Q3=5.0V drives U8D Pin 8 LOW (0.0V), starving U7C so OVER_100 cannot falsely reset to 000!'
          : 'Normal count (000–101): H_Q3 is 0.0V so /H_Q3 = 5.0V, arming U7C to pass H_Q0 cleanly.',
      explainAr:
        s.hQ3.level === 'H'
          ? 'حماية فعالة عند 999: جهد H_Q3=5.0V يجعل خرج U8D يساوي 0.0V، فيمنع U7C من تصفير العداد بالخطأ إلى 000!'
          : 'في النطاق الطبيعي (000–101) تكون H_Q3=0 فيعطي U8D قيمة 5.0V لتسليح كاشف 101.',
    }),
  },
  {
    id: 'U7C',
    refLabel: 'U7C (74HC08N)',
    part: 'Quad AND Gate',
    pinMap: 'Pin 9 (3A: H_Q0), Pin 10 (3B: /H_Q3) → Pin 8 (3Y: H_IS_1)',
    netOut: 'H_IS_1 → U7 Pin 12 (4A)',
    equation: 'H_IS_1 = H_Q0 · /H_Q3  (True only when Hundreds = 0001₂)',
    pcbRefs: ['U7', 'U6', 'U8'],
    spotlightLabel: 'U7C H_IS_1 Qualifier Gate',
    titleEn: 'True Hundreds == 1 Qualifier Gate',
    titleAr: 'بوابة التحقق الصارم لخانة المئات = 1 (U7C)',
    evalGate: (s) => ({
      inputSummary: `Pin 9 (H_Q0)=${s.hQ0.badge} · Pin 10 (/H_Q3)=${s.notHq3.badge}`,
      outputVisual: s.hIs1,
      explainEn:
        s.hIs1.level === 'H'
          ? 'Hundreds register equals 1 (0001₂) and is NOT 9 (1001₂): H_IS_1 = 5.0V arms the final detector U7D.'
          : s.hQ3.level === 'H'
            ? 'Blocked by /H_Q3 = 0.0V even though H_Q0 = 1 (distinguishing 9 from 1).'
            : 'Hundreds is 0: H_Q0 = 0.0V keeps H_IS_1 LOW (0.0V).',
      explainAr:
        s.hIs1.level === 'H'
          ? 'المئات تساوي 1 بالضبط (0001₂) وليست 9، لذلك يرتفع H_IS_1 إلى 5.0V استعداداً لاكتشاف 101.'
          : 'المئات لا تساوي 1 أو محظورة بسبب /H_Q3=0 عند 999، فيبقى H_IS_1 منخفضاً (0.0V).',
    }),
  },
  {
    id: 'U7D',
    refLabel: 'U7D (74HC08N)',
    part: 'Quad AND Gate',
    pinMap: 'Pin 12 (4A: H_IS_1), Pin 13 (4B: U_Q0) → Pin 11 (4Y: OVER_100)',
    netOut: 'OVER_100 → D1 Anode (1N4148)',
    equation: 'OVER_100 = H_IS_1 · U_Q0 = H_Q0 · /H_Q3 · U_Q0',
    pcbRefs: ['U7', 'U4', 'U6'],
    spotlightLabel: 'U7D 101-Only Rollover Detector',
    titleEn: '101 Transient Rollover Detector (OVER_100)',
    titleAr: 'كاشف تجاوز الحد 101 فقط (U7D)',
    evalGate: (s) => ({
      inputSummary: `Pin 12 (H_IS_1)=${s.hIs1.badge} · Pin 13 (U_Q0)=${s.uQ0.badge}`,
      outputVisual: s.over100,
      explainEn:
        s.over100.level === 'H'
          ? 'OVER_100 FIRES (5.0V)! Entering 101 sets U_Q0=1 alongside H_IS_1=1, forward-biasing D1 to dump charge into C7.'
          : 'OVER_100 stays LOW (0.0V): 100 remains completely stable until the next UP clock increments Units to 101.',
      explainAr:
        s.over100.level === 'H'
          ? 'تُطلق OVER_100 (5.0V)! عند الوصول اللحظي إلى 101 تجتمع H_IS_1 وU_Q0 لشحن C7 فوراً عبر D1.'
          : 'يبقى خط OVER_100 منخفضاً (0.0V)، فتظل القيمة 100 مستقرة تماماً على الشاشة.',
    }),
  },
  {
    id: 'D1_C7',
    refLabel: 'D1 + R30/C7 + U2C/D',
    part: '1N4148 + 1kΩ/1nF + 74HC14',
    pinMap: 'OVER_100 → D1(A→K) → STR_MR_RC (U2:5→6→9→8) → MR_AUTO',
    netOut: 'MR_AUTO → U9A Pin 1 (1A)',
    equation: 'τ_stretch = R30 · C7 = 1 kΩ × 1 nF = 1.0 µs (> 50× t_pd)',
    pcbRefs: ['D1', 'R30', 'C7', 'U2'],
    spotlightLabel: 'D1 / R30 / C7 & U2C/D 1.0 µs Stretcher',
    titleEn: '1.0 µs Diode-RC Reset Pulse Stretcher',
    titleAr: 'دائرة تمديد نبضة التصفير 1.0 ميكروثانية (D1/C7)',
    evalGate: (s) => ({
      inputSummary: `OVER_100=${s.over100.badge} → STR_MR_RC=${s.strMrRc.badge}`,
      outputVisual: s.mrAuto,
      explainEn:
        s.mrAuto.level === 'H'
          ? 'D1 charges C7 (1 nF) in < 5 ns. Even after U4 clears within 18 ns and turns D1 off, C7 bleeds slowly via R30 so U2C/U2D hold MR_AUTO HIGH for 1.0 µs.'
          : 'C7 is discharged to GND through R30 (1 kΩ); Schmitt buffer U2C/U2D holds MR_AUTO LOW (0.0V).',
      explainAr:
        s.mrAuto.level === 'H'
          ? 'يشحن D1 المكثف C7 في أقل من 5ns، وبعد تصفير U4 يحفظ R30·C7 النبضة 1.0µs عبر U2C/D لتصفير U4–U6 معاً.'
          : 'المكثف C7 مفرّغ للأرضي عبر R30، لذا يثبت خرج MR_AUTO عند الصفر (0.0V).',
    }),
  },
  {
    id: 'U9A',
    refLabel: 'U9A (74HC32N)',
    part: 'Quad OR Gate',
    pinMap: 'Pin 1 (1A: MR_AUTO), Pin 2 (1B: RST_PULSE) → Pin 3 (1Y: MR_ALL)',
    netOut: 'MR_ALL → U4:14, U5:14, U6:14 (All MR Pins)',
    equation: 'MR_ALL = MR_AUTO + RST_PULSE (Active HIGH Reset)',
    pcbRefs: ['U9', 'U4', 'U5', 'U6', 'BTN_RST'],
    spotlightLabel: 'U9A 74HC32N Master Reset OR Bus',
    titleEn: 'Master Reset OR Combiner (MR_ALL → 000)',
    titleAr: 'بوابة تجميع التصفير العام U9A (MR_ALL)',
    evalGate: (s) => ({
      inputSummary: `Pin 1 (MR_AUTO)=${s.mrAuto.badge} · Pin 2 (RST_PULSE)=${s.rstPulse.badge}`,
      outputVisual: s.mrAll,
      explainEn:
        s.mrAll.level === 'H'
          ? 'MR_ALL = 5.0V (ACTIVE RESET): Asynchronously clears all three 74HC192 ICs (U4, U5, U6 Pin 14) simultaneously to 000.'
          : 'MR_ALL = 0.0V (Inactive): U4–U6 remain free to count synchronously on CPU/CPD edges.',
      explainAr:
        s.mrAll.level === 'H'
          ? 'خط MR_ALL مرتفع (5.0V): يصفّر شرائح U4 وU5 وU6 (طرف 14) فورياً إلى 000.'
          : 'خط MR_ALL منخفض (0.0V): الشرائح حرة للعدّ المتزامن الطبيعي.',
    }),
  },
  {
    id: 'D2_U2E',
    refLabel: 'D2 + R31/C8 + U2E',
    part: '1N4148 + 1kΩ/1nF + 74HC14',
    pinMap: 'H_Q3 (U6:7) → D2(A→K) → STR_PL_RC (U2:11) → U2:10 (/PL_ALL)',
    netOut: '/PL_ALL → U4:11, U5:11, U6:11 (Loads 100)',
    equation: '/PL_ALL = NOT(STR_PL_RC) — Active LOW 1.0 µs Preset Strobe',
    pcbRefs: ['D2', 'R31', 'C8', 'U2', 'U6'],
    spotlightLabel: 'D2 / R31 / C8 & U2E Underflow /PL_ALL Preset',
    titleEn: 'Underflow 1.0 µs Parallel-Load Stretcher (/PL_ALL → 100)',
    titleAr: 'مُطيل التحميل المتوازي 1.0 ميكروثانية (D2 / U2E)',
    evalGate: (s) => ({
      inputSummary: `H_Q3=${s.hQ3.badge} → Pin 11 (5A)=${s.strPlRc.badge}`,
      outputVisual: s.plAll,
      explainEn:
        s.plAll.level === 'L'
          ? '/PL_ALL = 0.0V (ACTIVE LOW): Stretched for 1.0 µs across U4–U6 Pin 11, loading hardwired P inputs (U6.P0=5V, U5/U4=0) = 100.'
          : '/PL_ALL = 5.0V (Inactive): Parallel load pins remain HIGH during normal counting and 100→000 rollover.',
      explainAr:
        s.plAll.level === 'L'
          ? 'خط /PL_ALL منخفض (0.0V فعال): يحمل المداخل الصلبة (U6.P0=5V، الباقي 0) لتظهر 100 فوراً على الشاشات.'
          : 'خط /PL_ALL مرتفع (5.0V غير فعال): الشرائح تعمل في وضع العد دون تحميل متوازي.',
    }),
  },
];

export const LogicGateSchematicExplorer: React.FC<LogicGateSchematicExplorerProps> = ({
  diagram,
  liveState,
  compact = false,
  onSpotlightRefs,
  isPureAr,
  showEn = true,
  showAr = false,
}) => {
  const defaultGateId = diagram === 'clock_mux' ? 'U3' : 'U8D';
  const defaultVector: VectorId = diagram === 'clock_mux' ? '042_up' : '999_underflow';

  const [vector, setVector] = useState<VectorId>(
    () => schematicSelectionCache[diagram]?.vector ?? defaultVector
  );
  const [selectedGateId, setSelectedGateId] = useState<string>(
    () => schematicSelectionCache[diagram]?.gateId ?? defaultGateId
  );

  const handleSelectVector = (next: VectorId) => {
    setVector(next);
    schematicSelectionCache[diagram] = {
      ...schematicSelectionCache[diagram],
      vector: next,
    };
  };

  const gates = diagram === 'clock_mux' ? CLOCK_MUX_GATES : INTERLOCK_GATES;
  const sigs = useMemo(() => computeVectorSignals(vector, liveState), [vector, liveState]);

  const activeGate = useMemo(
    () => gates.find((g) => g.id === selectedGateId) ?? gates[0],
    [gates, selectedGateId]
  );
  const activeEval = activeGate.evalGate(sigs);

  const handleGateSymbolClick = (gate: GateDocSpec) => {
    setSelectedGateId(gate.id);
    schematicSelectionCache[diagram] = {
      vector,
      gateId: gate.id,
    };
    onSpotlightRefs(gate.pcbRefs, gate.spotlightLabel);
  };

  const handleSelectGateOnly = (gate: GateDocSpec) => {
    setSelectedGateId(gate.id);
    schematicSelectionCache[diagram] = {
      vector,
      gateId: gate.id,
    };
  };

  const liveCountLabel = liveState
    ? String(liveState.hundreds * 100 + liveState.tens * 10 + liveState.units).padStart(3, '0')
    : null;

  const presets: Array<{ id: VectorId; label: string }> = [
    { id: '000_idle', label: '000 Idle' },
    { id: '042_up', label: '042 Counting UP' },
    { id: '100_stable', label: '100 Stable' },
    { id: '101_rollover', label: '101 Transient Rollover' },
    { id: '999_underflow', label: '999 Transient Underflow' },
    ...(liveState ? [{ id: 'live' as VectorId, label: `Sync Live PCB (${liveCountLabel})` }] : []),
  ];

  const isClockMux = diagram === 'clock_mux';

  return (
    <figure className="print-avoid-break flex flex-col gap-3">
      <div
        dir="ltr"
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 sm:p-3.5 flex flex-col gap-3"
      >
        {/* Top Interactive Test-Vector Stepper Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <div className="flex flex-col gap-0.5">
            <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100 print-ink">
              {isClockMux
                ? 'Schematic A — Clock Mux, Schmitt Debounce & Direction Gating'
                : 'Schematic B — 0–100 Combinational Interlock & 1.0 µs Pulse Stretchers'}
            </span>
            <span className="font-mono text-[10.5px] text-slate-500 dark:text-slate-400 print-muted">
              Vector: {presets.find((p) => p.id === vector)?.label}
              <span className="no-print"> · Click any IEEE gate symbol to inspect pinout &amp; spotlight PCB</span>
            </span>
          </div>

          {/* Signal Voltage Key (Explicit Text + Color) */}
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10.5px] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-[2px] bg-amber-600 dark:bg-amber-400 inline-block" />
              <span className="text-amber-700 dark:text-amber-300 font-semibold">1 = 5.0V</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-[2px] bg-rose-600 dark:bg-rose-400 inline-block" />
              <span className="text-rose-700 dark:text-rose-300 font-semibold">Strobe</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-[2px] bg-slate-500 dark:bg-sky-400 inline-block" />
              <span className="text-slate-700 dark:text-sky-300 font-semibold">0 = 0.0V</span>
            </span>
          </div>
        </div>

        {/* Clickable State Vector Presets */}
        <div
          role="group"
          aria-label="Schematic test vector presets"
          className="no-print flex flex-wrap items-center gap-1.5"
        >
          {presets.map((p) => {
            const active = vector === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectVector(p.id)}
                className={`px-2.5 py-1 text-[11px] font-mono tabular-nums rounded-[2px] border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-amber-600 dark:border-amber-500 font-semibold'
                    : 'bg-white dark:bg-[#111620] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* ==================== VECTOR IEEE/ANSI SCHEMATIC CANVAS ==================== */}
        <div className="print-diagram-canvas overflow-x-auto print:overflow-visible bg-white dark:bg-[#080B11] border border-slate-200/90 dark:border-slate-800/80 rounded-[2px] p-2">
          {isClockMux ? (
            <svg viewBox="0 0 860 300" className="w-full min-w-[700px] print:min-w-0 h-auto block select-none">
              <defs>
                <marker id="clkArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1 L 7 4 L 0 7 z" className="fill-slate-600 dark:fill-slate-300" />
                </marker>
              </defs>

              {/* ---- Wires: BTN_CLK RC Filter -> U2A ---- */}
              <line x1="126" y1="64" x2="180" y2="64" className={wireStrokeClass(sigs.btnFilt.tone)} strokeWidth="1.7" />
              <PinLogicTag x={152} y={53} wire={sigs.btnFilt} />
              <text x="152" y="77" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.btnFilt.tone)}>
                BTN_FILT
              </text>

              {/* Wire: U2A Pin 2 -> U3 Pin 2 (1A) */}
              <polyline points="216,64 274,64 274,88 308,88" fill="none" className={wireStrokeClass(sigs.clkManual.tone)} strokeWidth="1.7" />
              <PinLogicTag x={244} y={53} wire={sigs.clkManual} />
              <text x="244" y="77" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.clkManual.tone)}>
                CLK_MANUAL
              </text>

              {/* Wire: U1 NE555 Pin 3 -> U3 Pin 3 (1B) */}
              <polyline points="126,158 274,158 274,116 308,116" fill="none" className={wireStrokeClass(sigs.clkAuto.tone)} strokeWidth="1.7" />
              <PinLogicTag x={200} y={147} wire={sigs.clkAuto} />
              <text x="200" y="170" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.clkAuto.tone)}>
                CLK_AUTO (0.46–9.7 Hz)
              </text>

              {/* Wire: SW2 MODE_SEL -> U3 Pin 1 (S) */}
              <polyline points="126,236 335,236 335,127" fill="none" className={wireStrokeClass(sigs.modeSel.tone)} strokeWidth="1.7" />
              <PinLogicTag x={225} y={225} wire={sigs.modeSel} />
              <text x="225" y="249" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.modeSel.tone)}>
                MODE_SEL (SW2:2 · R34 10kΩ)
              </text>

              {/* Wire: U3 Pin 4 (1Y CLK_MAIN) -> Split to U7A:1 & U7B:4 */}
              <line x1="364" y1="102" x2="486" y2="102" className={wireStrokeClass(sigs.clkMain.tone)} strokeWidth="1.9" />
              <circle cx="486" cy="102" r="2.6" className="diagram-dot fill-amber-600 dark:fill-amber-400" />
              <polyline points="486,102 486,74 522,74" fill="none" className={wireStrokeClass(sigs.clkMain.tone)} strokeWidth="1.7" />
              <polyline points="486,102 486,174 522,174" fill="none" className={wireStrokeClass(sigs.clkMain.tone)} strokeWidth="1.7" />
              <PinLogicTag x={426} y={90} wire={sigs.clkMain} />
              <text x="426" y="116" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="600" className={wireTextClass(sigs.clkMain.tone)}>
                CLK_MAIN (→LED3)
              </text>

              {/* Wire: SW3 DIR_SEL -> U7A:2 and tap to U8A:1 */}
              <polyline points="418,236 456,236 456,104 522,104" fill="none" className={wireStrokeClass(sigs.dirSel.tone)} strokeWidth="1.7" />
              <circle cx="456" cy="236" r="2.6" className="diagram-dot fill-slate-600 dark:fill-slate-300" />
              <line x1="456" y1="236" x2="478" y2="236" className={wireStrokeClass(sigs.dirSel.tone)} strokeWidth="1.7" />
              <PinLogicTag x={488} y={118} wire={sigs.dirSel} />
              <text x="412" y="266" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.dirSel.tone)}>
                DIR_SEL (SW3:2 · R35)
              </text>

              {/* Wire: U8A:2 (/DIR_SEL) -> U7B:5 */}
              <polyline points="514,236 522,236 522,202" fill="none" className={wireStrokeClass(sigs.dirSelInv.tone)} strokeWidth="1.7" />
              <PinLogicTag x={534} y={222} wire={sigs.dirSelInv} />
              <text x="568" y="239" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.dirSelInv.tone)}>
                /DIR_SEL
              </text>

              {/* Wire: U7A:3 (CLK_UP_RAW) -> U8B:3 */}
              <line x1="564" y1="89" x2="634" y2="89" className={wireStrokeClass(sigs.clkUpRaw.tone)} strokeWidth="1.7" />
              <PinLogicTag x={598} y={78} wire={sigs.clkUpRaw} />

              {/* Wire: U8B:4 (CPU_IN) -> U4 Pin 5 */}
              <line x1="670" y1="89" x2="758" y2="89" className={wireStrokeClass(sigs.cpuIn.tone)} strokeWidth="1.9" markerEnd="url(#clkArrow)" />
              <PinLogicTag x={712} y={78} wire={sigs.cpuIn} />
              <text x="712" y="103" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="600" className={wireTextClass(sigs.cpuIn.tone)}>
                CPU_IN (Idle HIGH)
              </text>

              {/* Wire: U7B:6 (CLK_DN_RAW) -> U8C:5 */}
              <line x1="564" y1="188" x2="634" y2="188" className={wireStrokeClass(sigs.clkDnRaw.tone)} strokeWidth="1.7" />
              <PinLogicTag x={598} y={177} wire={sigs.clkDnRaw} />

              {/* Wire: U8C:6 (CPD_IN) -> U4 Pin 4 */}
              <line x1="670" y1="188" x2="758" y2="188" className={wireStrokeClass(sigs.cpdIn.tone)} strokeWidth="1.9" markerEnd="url(#clkArrow)" />
              <PinLogicTag x={712} y={177} wire={sigs.cpdIn} />
              <text x="712" y="202" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="600" className={wireTextClass(sigs.cpdIn.tone)}>
                CPD_IN (Idle HIGH)
              </text>

              {/* ---- Input Block: BTN_CLK + R4 / R32 / C5 ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[0])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={14} y={24} w={114} h={74} selected={activeGate.id === 'U2A'} />
                <rect x="18" y="30" width="108" height="58" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-400 dark:stroke-slate-600 group-hover:stroke-amber-500" strokeWidth="1.2" />
                <text x="72" y="46" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                  BTN_CLK · RC
                </text>
                <text x="72" y="60" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-600 dark:fill-slate-400">
                  R4 10kΩ · R32 2.2kΩ
                </text>
                <text x="72" y="73" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-amber-700 dark:fill-amber-400">
                  C5 100nF (Pin 2→GND)
                </text>
              </g>

              {/* ---- Gate U2A: 74HC14N Schmitt Inverter ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[0])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={174} y={40} w={50} h={48} selected={activeGate.id === 'U2A'} />
                <path d="M 180 48 L 208 64 L 180 80 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <circle cx="212" cy="64" r="3.6" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                {/* IEEE Hysteresis Glyph */}
                <path d="M 184 68 L 190 68 L 190 60 L 195 60 M 188 60 L 192 60 L 192 68" fill="none" className="stroke-amber-700 dark:stroke-amber-400" strokeWidth="1" />
                <text x="176" y="59" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">1</text>
                <text x="219" y="59" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">2</text>
                <text x="196" y="92" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U2A · 74HC14
                </text>
              </g>

              {/* ---- Block U1: NE555P ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[1])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <rect x="18" y="130" width="108" height="56" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-400 dark:stroke-slate-600 group-hover:stroke-amber-500" strokeWidth="1.2" />
                <text x="72" y="147" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                  U1 NE555P
                </text>
                <text x="72" y="161" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-600 dark:fill-slate-400">
                  R2/R3/RV1 · C3 15µF
                </text>
                <text x="72" y="174" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-amber-700 dark:fill-amber-400">
                  Pin 3 OUT (Astable)
                </text>
              </g>

              {/* ---- Block SW2: MODE_SEL ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[1])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <rect x="18" y="214" width="108" height="44" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-400 dark:stroke-slate-600 group-hover:stroke-amber-500" strokeWidth="1.2" />
                <text x="72" y="232" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                  SW2 (Mode)
                </text>
                <text x="72" y="246" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-600 dark:fill-slate-400">
                  1=AUTO / 0=MAN
                </text>
              </g>

              {/* ---- Gate U3: 74HC157N 2:1 Mux ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[1])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={302} y={64} w={68} h={76} selected={activeGate.id === 'U3'} />
                <path d="M 308 70 L 364 81 L 364 123 L 308 134 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="313" y="90" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">1A(2)</text>
                <text x="313" y="119" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">1B(3)</text>
                <text x="336" y="104" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">MUX</text>
                <text x="359" y="105" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">4</text>
                <text x="336" y="128" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="fill-amber-700 dark:fill-amber-400">S(1)</text>
                <text x="336" y="58" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U3 · 74HC157 (/E=GND)
                </text>
              </g>

              {/* ---- Block SW3: DIR_SEL ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[2])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <rect x="330" y="216" width="88" height="40" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-400 dark:stroke-slate-600 group-hover:stroke-amber-500" strokeWidth="1.2" />
                <text x="374" y="233" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                  SW3 (Dir)
                </text>
                <text x="374" y="246" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-600 dark:fill-slate-400">
                  1=UP / 0=DN
                </text>
              </g>

              {/* ---- Gate U8A: /DIR Inverter ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[2])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={472} y={214} w={48} h={44} selected={activeGate.id === 'U8A'} />
                <path d="M 478 222 L 506 236 L 478 250 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <circle cx="510" cy="236" r="3.5" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="492" y="264" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U8A · 74HC04 (1→2)
                </text>
              </g>

              {/* ---- Gate U7A: UP AND ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[3])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={516} y={62} w={54} h={54} selected={activeGate.id === 'U7A'} />
                <path d="M 522 69 L 544 69 A 20 20 0 0 1 544 109 L 522 109 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="539" y="92" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">&amp;</text>
                <text x="518" y="77" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">1</text>
                <text x="518" y="106" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">2</text>
                <text x="568" y="84" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">3</text>
                <text x="542" y="57" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U7A · 74HC08
                </text>
              </g>

              {/* ---- Gate U8B: CPU_IN Inverter ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[3])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={628} y={66} w={48} h={46} selected={activeGate.id === 'U7A'} />
                <path d="M 634 74 L 662 89 L 634 104 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <circle cx="666" cy="89" r="3.5" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="630" y="85" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">3</text>
                <text x="673" y="84" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">4</text>
                <text x="650" y="57" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U8B · 74HC04
                </text>
              </g>

              {/* ---- Gate U7B: DOWN AND ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[4])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={516} y={162} w={54} h={54} selected={activeGate.id === 'U7B'} />
                <path d="M 522 168 L 544 168 A 20 20 0 0 1 544 208 L 522 208 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="539" y="191" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">&amp;</text>
                <text x="518" y="177" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">4</text>
                <text x="518" y="205" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">5</text>
                <text x="568" y="183" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">6</text>
                <text x="542" y="157" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U7B · 74HC08
                </text>
              </g>

              {/* ---- Gate U8C: CPD_IN Inverter ---- */}
              <g
                onClick={() => handleGateSymbolClick(CLOCK_MUX_GATES[4])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={628} y={165} w={48} h={46} selected={activeGate.id === 'U7B'} />
                <path d="M 634 173 L 662 188 L 634 203 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <circle cx="666" cy="188" r="3.5" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="630" y="184" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">5</text>
                <text x="673" y="183" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">6</text>
                <text x="650" y="157" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U8C · 74HC04
                </text>
              </g>

              {/* ---- Target Counter U4 Terminal Block ---- */}
              <rect x="760" y="66" width="88" height="148" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-500 dark:stroke-slate-500" strokeWidth="1.3" />
              <text x="804" y="132" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                U4
              </text>
              <text x="804" y="145" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-500">
                74HC192N
              </text>
              <text x="804" y="157" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">
                Units
              </text>
              <text x="766" y="92" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-amber-700 dark:fill-amber-400">Pin 5 CPU↑</text>
              <text x="766" y="191" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-amber-700 dark:fill-amber-400">Pin 4 CPD↓</text>
            </svg>
          ) : (
            <svg viewBox="0 0 860 324" className="w-full min-w-[700px] print:min-w-0 h-auto block select-none">
              <defs>
                <marker id="lockArrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1 L 7 4 L 0 7 z" className="fill-slate-600 dark:fill-slate-300" />
                </marker>
              </defs>

              {/* ---- Wires: H_Q0 -> U7C:9 ---- */}
              <line x1="112" y1="62" x2="294" y2="62" className={wireStrokeClass(sigs.hQ0.tone)} strokeWidth="1.75" />
              <PinLogicTag x={156} y={51} wire={sigs.hQ0} />
              <text x="225" y="54" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className={wireTextClass(sigs.hQ0.tone)}>
                H_Q0 (U6:3)
              </text>

              {/* ---- Wires: H_Q3 -> Split to U8D:9 & D2(A) ---- */}
              <line x1="112" y1="106" x2="152" y2="106" className={wireStrokeClass(sigs.hQ3.tone)} strokeWidth="1.8" />
              <circle cx="152" cy="106" r="2.7" className="diagram-dot fill-slate-700 dark:fill-slate-200" />
              {/* Branch 1: H_Q3 -> U8D:9 */}
              <line x1="152" y1="106" x2="188" y2="106" className={wireStrokeClass(sigs.hQ3.tone)} strokeWidth="1.8" />
              <PinLogicTag x={134} y={95} wire={sigs.hQ3} />
              <text x="148" y="124" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.hQ3.tone)}>
                H_Q3 (U6:7)
              </text>
              {/* Branch 2: H_Q3 down -> D2 Anode */}
              <polyline points="152,106 152,256 410,256" fill="none" className={wireStrokeClass(sigs.hQ3.tone)} strokeWidth="1.8" />
              <text x="280" y="249" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className={wireTextClass(sigs.hQ3.tone)}>
                UNDER_000 = H_Q3 (1 ONLY @ 999 Underflow)
              </text>

              {/* ---- Wire: U8D:8 (/H_Q3) -> U7C:10 ---- */}
              <polyline points="224,106 270,106 270,84 294,84" fill="none" className={wireStrokeClass(sigs.notHq3.tone)} strokeWidth="1.75" />
              <PinLogicTag x={252} y={96} wire={sigs.notHq3} />
              <text x="252" y="121" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.notHq3.tone)}>
                /H_Q3
              </text>

              {/* ---- Wire: U7C:8 (H_IS_1) -> U7D:12 ---- */}
              <polyline points="336,73 374,73 374,104 396,104" fill="none" className={wireStrokeClass(sigs.hIs1.tone)} strokeWidth="1.75" />
              <PinLogicTag x={358} y={62} wire={sigs.hIs1} />
              <text x="358" y="88" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.hIs1.tone)}>
                H_IS_1
              </text>

              {/* ---- Wire: U_Q0 (U4:3) -> U7D:13 ---- */}
              <polyline points="112,172 374,172 374,126 396,126" fill="none" className={wireStrokeClass(sigs.uQ0.tone)} strokeWidth="1.75" />
              <PinLogicTag x={156} y={161} wire={sigs.uQ0} />
              <text x="245" y="164" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className={wireTextClass(sigs.uQ0.tone)}>
                U_Q0 (U4:3 — Units Bit 0)
              </text>

              {/* ---- Wire: U7D:11 (OVER_100) -> D1(A) ---- */}
              <line x1="438" y1="115" x2="482" y2="115" className={wireStrokeClass(sigs.over100.tone)} strokeWidth="1.9" />
              <PinLogicTag x={459} y={102} wire={sigs.over100} />
              <text x="459" y="130" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="600" className={wireTextClass(sigs.over100.tone)}>
                OVER_100
              </text>

              {/* ---- Wire: D1(K) STR_MR_RC -> U2C:5 ---- */}
              <line x1="510" y1="115" x2="578" y2="115" className={wireStrokeClass(sigs.strMrRc.tone)} strokeWidth="1.8" />
              <PinLogicTag x={544} y={102} wire={sigs.strMrRc} />

              {/* ---- Wire: U2C:6 -> U2D:9 -> U9A:1 ---- */}
              <line x1="612" y1="115" x2="646" y2="115" className={wireStrokeClass(sigs.strMrRc.tone)} strokeWidth="1.6" />
              <polyline points="680,115 708,115 708,128 730,128" fill="none" className={wireStrokeClass(sigs.mrAuto.tone)} strokeWidth="1.85" />
              <PinLogicTag x={706} y={103} wire={sigs.mrAuto} />
              <text x="708" y="148" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.mrAuto.tone)}>
                MR_AUTO
              </text>

              {/* ---- Wire: BTN_RST/POR -> U2B -> U9A:2 ---- */}
              <line x1="582" y1="176" x2="708" y2="176" className={wireStrokeClass(sigs.rstPulse.tone)} strokeWidth="1.6" />
              <polyline points="708,176 708,150 730,150" fill="none" className={wireStrokeClass(sigs.rstPulse.tone)} strokeWidth="1.6" />
              <PinLogicTag x={662} y={165} wire={sigs.rstPulse} />

              {/* ---- Wire: U9A:3 (MR_ALL) -> Counters Pin 14 ---- */}
              <line x1="772" y1="139" x2="844" y2="139" className={wireStrokeClass(sigs.mrAll.tone)} strokeWidth="2" markerEnd="url(#lockArrow)" />
              <PinLogicTag x={806} y={126} wire={sigs.mrAll} />
              <text x="808" y="154" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className={wireTextClass(sigs.mrAll.tone)}>
                MR_ALL→000
              </text>

              {/* ---- Wire: D2(K) STR_PL_RC -> U2E:11 -> U2E:10 (/PL_ALL) ---- */}
              <line x1="438" y1="256" x2="578" y2="256" className={wireStrokeClass(sigs.strPlRc.tone)} strokeWidth="1.8" />
              <PinLogicTag x={516} y={244} wire={sigs.strPlRc} />
              <text x="516" y="270" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className={wireTextClass(sigs.strPlRc.tone)}>
                STR_PL_RC (1.0µs)
              </text>
              <line x1="614" y1="256" x2="844" y2="256" className={wireStrokeClass(sigs.plAll.tone)} strokeWidth="2" markerEnd="url(#lockArrow)" />
              <PinLogicTag x={706} y={244} wire={sigs.plAll} />
              <text x="772" y="271" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className={wireTextClass(sigs.plAll.tone)}>
                /PL_ALL=0 → Load 100
              </text>

              {/* ---- Counter Tap Blocks: U6 & U4 ---- */}
              <rect x="16" y="42" width="96" height="82" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-500 dark:stroke-slate-500" strokeWidth="1.25" />
              <text x="64" y="60" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                U6 Hundreds
              </text>
              <text x="64" y="72" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">
                74HC192N (P0=5V)
              </text>
              <text x="106" y="65" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-amber-700 dark:fill-amber-400">Pin 3 Q0</text>
              <text x="106" y="109" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-rose-700 dark:fill-rose-400">Pin 7 Q3</text>

              <rect x="16" y="148" width="96" height="46" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-500 dark:stroke-slate-500" strokeWidth="1.25" />
              <text x="64" y="167" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                U4 Units
              </text>
              <text x="106" y="180" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-amber-700 dark:fill-amber-400">Pin 3 Q0</text>

              {/* ---- Gate U8D: 74HC04 /H_Q3 Lockout ---- */}
              <g
                onClick={() => handleGateSymbolClick(INTERLOCK_GATES[0])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={182} y={84} w={48} h={46} selected={activeGate.id === 'U8D'} />
                <path d="M 188 92 L 216 106 L 188 120 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <circle cx="220" cy="106" r="3.5" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="184" y="101" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">9</text>
                <text x="226" y="101" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">8</text>
                <text x="202" y="136" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U8D
                </text>
              </g>

              {/* ---- Gate U7C: 74HC08 AND ---- */}
              <g
                onClick={() => handleGateSymbolClick(INTERLOCK_GATES[1])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={288} y={46} w={54} h={54} selected={activeGate.id === 'U7C'} />
                <path d="M 294 53 L 316 53 A 20 20 0 0 1 316 93 L 294 93 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="311" y="76" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">&amp;</text>
                <text x="290" y="61" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">9</text>
                <text x="290" y="88" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">10</text>
                <text x="340" y="69" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">8</text>
                <text x="315" y="41" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U7C · 74HC08
                </text>
              </g>

              {/* ---- Gate U7D: 74HC08 AND ---- */}
              <g
                onClick={() => handleGateSymbolClick(INTERLOCK_GATES[2])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={390} y={88} w={54} h={54} selected={activeGate.id === 'U7D'} />
                <path d="M 396 95 L 418 95 A 20 20 0 0 1 418 135 L 396 135 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <text x="413" y="118" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">&amp;</text>
                <text x="392" y="103" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">12</text>
                <text x="392" y="130" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">13</text>
                <text x="442" y="111" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">11</text>
                <text x="417" y="83" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U7D · 74HC08
                </text>
              </g>

              {/* ---- D1 + R30/C7 + U2C/U2D Reset Pulse Stretcher ---- */}
              <g
                onClick={() => handleGateSymbolClick(INTERLOCK_GATES[3])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={478} y={64} w={206} h={92} selected={activeGate.id === 'D1_C7'} />
                {/* 1N4148 Diode Symbol D1 */}
                <polygon points="484,106 504,115 484,124" className="fill-white dark:fill-[#111620] stroke-amber-600 dark:stroke-amber-400" strokeWidth="1.3" />
                <line x1="505" y1="105" x2="505" y2="125" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="1.8" />
                <text x="494" y="96" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  D1
                </text>

                {/* Shunt C7 & R30 to GND */}
                <circle cx="542" cy="115" r="2.3" className="diagram-dot fill-slate-600 dark:fill-slate-300" />
                <line x1="542" y1="115" x2="542" y2="132" className="diagram-line stroke-slate-500" strokeWidth="1.2" />
                <line x1="533" y1="132" x2="551" y2="132" className="diagram-line stroke-slate-500" strokeWidth="1.5" />
                <line x1="533" y1="136" x2="551" y2="136" className="diagram-line stroke-slate-500" strokeWidth="1.5" />
                <line x1="542" y1="136" x2="542" y2="148" className="diagram-line stroke-slate-500" strokeWidth="1.2" />
                {/* GND */}
                <line x1="535" y1="148" x2="549" y2="148" className="diagram-line stroke-slate-500" strokeWidth="1.2" />
                <line x1="538" y1="151" x2="546" y2="151" className="diagram-line stroke-slate-500" strokeWidth="1.1" />
                <text x="514" y="142" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">R30 1k</text>
                <text x="554" y="142" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">C7 1nF</text>

                {/* U2C Schmitt */}
                <path d="M 578 101 L 604 115 L 578 129 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.3" />
                <circle cx="608" cy="115" r="3.2" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.3" />
                <path d="M 582 118 L 587 118 L 587 112 L 591 112" fill="none" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="0.95" />
                <text x="592" y="92" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U2C (5→6)
                </text>

                {/* U2D Schmitt */}
                <path d="M 646 101 L 672 115 L 646 129 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.3" />
                <circle cx="676" cy="115" r="3.2" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.3" />
                <path d="M 650 118 L 655 118 L 655 112 L 659 112" fill="none" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="0.95" />
                <text x="660" y="92" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U2D (9→8)
                </text>
              </g>

              {/* ---- Block BTN_RST / POR -> U2B ---- */}
              <rect x="466" y="160" width="116" height="32" rx="2" className="fill-slate-50 dark:fill-[#111620] stroke-slate-400 dark:stroke-slate-700" strokeWidth="1.1" />
              <text x="524" y="179" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="diagram-muted fill-slate-600 dark:fill-slate-400">
                BTN_RST / POR → U2B (4)
              </text>

              {/* ---- Gate U9A: 74HC32N OR ---- */}
              <g
                onClick={() => handleGateSymbolClick(INTERLOCK_GATES[4])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={722} y={114} w={56} h={52} selected={activeGate.id === 'U9A'} />
                <path
                  d="M 728 119 Q 738 139 728 159 Q 752 159 772 139 Q 752 119 728 119 Z"
                  className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500"
                  strokeWidth="1.35"
                />
                <text x="748" y="142" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">&ge;1</text>
                <text x="724" y="128" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">1</text>
                <text x="724" y="155" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">2</text>
                <text x="774" y="133" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">3</text>
                <text x="750" y="110" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U9A · 74HC32
                </text>
              </g>

              {/* ---- D2 + R31/C8 + U2E Parallel-Load Underflow Stretcher ---- */}
              <g
                onClick={() => handleGateSymbolClick(INTERLOCK_GATES[5])}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <GateSelectionFrame x={404} y={222} w={224} h={84} selected={activeGate.id === 'D2_U2E'} />
                {/* 1N4148 Diode D2 */}
                <polygon points="410,247 430,256 410,265" className="fill-white dark:fill-[#111620] stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.3" />
                <line x1="431" y1="246" x2="431" y2="266" className="stroke-rose-600 dark:stroke-rose-400" strokeWidth="1.8" />
                <text x="421" y="239" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  D2
                </text>

                {/* Shunt C8 & R31 to GND */}
                <circle cx="468" cy="256" r="2.3" className="diagram-dot fill-slate-600 dark:fill-slate-300" />
                <line x1="468" y1="256" x2="468" y2="274" className="diagram-line stroke-slate-500" strokeWidth="1.2" />
                <line x1="459" y1="274" x2="477" y2="274" className="diagram-line stroke-slate-500" strokeWidth="1.5" />
                <line x1="459" y1="278" x2="477" y2="278" className="diagram-line stroke-slate-500" strokeWidth="1.5" />
                <line x1="468" y1="278" x2="468" y2="290" className="diagram-line stroke-slate-500" strokeWidth="1.2" />
                <line x1="461" y1="290" x2="475" y2="290" className="diagram-line stroke-slate-500" strokeWidth="1.2" />
                <line x1="464" y1="293" x2="472" y2="293" className="diagram-line stroke-slate-500" strokeWidth="1.1" />
                <text x="441" y="284" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">R31 1k</text>
                <text x="480" y="284" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">C8 1nF</text>

                {/* U2E Schmitt Inverter */}
                <path d="M 578 242 L 606 256 L 578 270 Z" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <circle cx="610" cy="256" r="3.5" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-amber-500" strokeWidth="1.35" />
                <path d="M 582 260 L 588 260 L 588 252 L 593 252 M 586 252 L 590 252 L 590 260" fill="none" className="stroke-amber-600 dark:stroke-amber-400" strokeWidth="0.95" />
                <text x="574" y="250" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">11</text>
                <text x="617" y="250" fontFamily="IBM Plex Mono, monospace" fontSize="7" className="diagram-muted fill-slate-500">10</text>
                <text x="594" y="286" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="700" className="fill-slate-900 dark:fill-slate-200">
                  U2E · 74HC14
                </text>
              </g>
            </svg>
          )}
        </div>

        {/* ==================== GATE-BY-GATE EXPLANATION & PINOUT INSPECTOR ==================== */}
        <div
          className={`grid gap-3 pt-1 ${
            compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[1.15fr_1fr]'
          }`}
        >
          {/* Focused Gate Engineering Inspection Card */}
          <div className="print-surface border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-[2px] p-3.5 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                  {activeGate.refLabel} · {activeGate.part}
                </span>
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 print-ink">
                  {isPureAr ? activeGate.titleAr : activeGate.titleEn}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSpotlightRefs(activeGate.pcbRefs, activeGate.spotlightLabel)}
                className="no-print inline-flex items-center gap-1 text-[11px] font-mono text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                <Crosshair className="w-3 h-3 shrink-0" />
                <span>{isPureAr ? 'تحديد على اللوحة' : 'Spotlight PCB'}</span>
                <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] font-mono">
              <div className="print-recessed bg-slate-50 dark:bg-[#090C12] border border-slate-200/80 dark:border-slate-800/80 rounded-[2px] px-2.5 py-2 flex flex-col gap-0.5">
                <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Pinout Map → Output Net</span>
                <span className="text-slate-900 dark:text-slate-200 print-ink break-words">{activeGate.pinMap}</span>
                <span className="text-amber-700 dark:text-amber-400">{activeGate.netOut}</span>
              </div>

              <div className="print-recessed bg-slate-50 dark:bg-[#090C12] border border-slate-200/80 dark:border-slate-800/80 rounded-[2px] px-2.5 py-2 flex flex-col gap-0.5">
                <span className="text-[10px] uppercase text-slate-500 dark:text-slate-400">Boolean Transfer &amp; Voltage</span>
                <span className="text-slate-800 dark:text-slate-300 print-ink">{activeGate.equation}</span>
                <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {activeEval.inputSummary} → Out:{' '}
                  <span
                    className={
                      activeEval.outputVisual.tone === 'critical'
                        ? 'text-rose-700 dark:text-rose-400'
                        : activeEval.outputVisual.tone === 'low'
                          ? 'text-slate-600 dark:text-sky-300'
                          : 'text-amber-700 dark:text-amber-300'
                    }
                  >
                    {activeEval.outputVisual.voltage} ({activeEval.outputVisual.badge})
                  </span>
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1 text-xs text-slate-700 dark:text-slate-300 print-muted leading-relaxed">
              {(showEn || !isPureAr) && <p dir="ltr">{activeEval.explainEn}</p>}
              {(showAr || isPureAr) && (
                <p dir="rtl" className="font-arabic leading-[1.75]">
                  {activeEval.explainAr}
                </p>
              )}
            </div>
          </div>

          {/* Clickable Gate-by-Gate Propagation Schedule */}
          <div className="print-surface border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-[2px] divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {gates.map((gate) => {
              const ev = gate.evalGate(sigs);
              const selected = gate.id === activeGate.id;
              return (
                <button
                  key={gate.id}
                  type="button"
                  onClick={() => handleSelectGateOnly(gate)}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-amber-50/90 dark:bg-amber-500/12 print:bg-slate-100'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex flex-col min-w-0 gap-0.5">
                    <span
                      className={`font-mono text-[11px] font-semibold truncate ${
                        selected ? 'text-amber-800 dark:text-amber-300 print-ink' : 'text-slate-900 dark:text-slate-200 print-ink'
                      }`}
                    >
                      {gate.refLabel}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 print-muted truncate">
                      {ev.inputSummary}
                    </span>
                  </div>

                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums shrink-0 px-1.5 py-0.5 border rounded-[1px] print:bg-white print:text-slate-900 print:border-slate-500 ${
                      ev.outputVisual.tone === 'critical'
                        ? 'text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/60'
                        : ev.outputVisual.tone === 'low'
                          ? 'text-slate-700 dark:text-sky-300 border-slate-300 dark:border-sky-500/40 bg-slate-100 dark:bg-slate-900'
                          : 'text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/60'
                    }`}
                  >
                    {ev.outputVisual.badge} · {ev.outputVisual.voltage}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="font-mono">
          {isClockMux
            ? 'Fig. 3.2 — Interactive IEEE logic schematic: BTN_CLK Schmitt debounce, U3 clock multiplexer, and idle-HIGH U7/U8 direction clock-gating.'
            : 'Fig. 4.2 — Interactive IEEE logic schematic: U8D /H_Q3 lockout, U7C/D 101 rollover detector, and D1/D2 1.0 µs pulse stretchers.'}
        </span>
        {isPureAr && (
          <span dir="rtl" className="font-arabic">
            {isClockMux
              ? 'شكل 3.2 — مخطط البوابات المنطقية التفاعلي لمسار الساعة وإزالة الارتداد وتوجيه الاتجاه.'
              : 'شكل 4.2 — مخطط البوابات المنطقية التفاعلي لقفل الحدود 0–100 ومُطيل النبضات 1.0 ميكروثانية.'}
          </span>
        )}
      </figcaption>
    </figure>
  );
};

/* ============================================================================
 * FIG. 2.1 — INTERACTIVE POWER ENTRY, D3 CROWBAR & POR SCHEMATIC (CHAPTER 02)
 * ============================================================================ */

type PowerModeId = 'normal' | 'por_boot' | 'btn_rst' | 'reverse_fault' | 'live';

interface PowerStageDoc {
  id: 'entry' | 'crowbar' | 'decouple' | 'por_rc' | 'u2b' | 'u9a';
  refLabel: string;
  part: string;
  pinMap: string;
  pcbRefs: string[];
  spotlightLabel: string;
  titleEn: string;
  titleAr: string;
  evalStage: (mode: Exclude<PowerModeId, 'live'>) => {
    nodeReadout: string;
    tone: 'nominal' | 'active' | 'fault' | 'idle';
    explainEn: string;
    explainAr: string;
  };
}

const POWER_STAGES: PowerStageDoc[] = [
  {
    id: 'entry',
    refLabel: 'J1 → F1 → SW1',
    part: 'PJ-002A · 500 mA PPTC · SPDT',
    pinMap: 'J1.1 (+5V_IN) → F1 (1→2 +5V_FUSED) → SW1 (1→2 VCC)',
    pcbRefs: ['J1', 'F1', 'SW1'],
    spotlightLabel: 'Power Entry (J1, F1, SW1)',
    titleEn: '5.00V Entry, Resettable PPTC & Master Switch',
    titleAr: 'مدخل 5.00V والفيوز الحراري ومفتاح التشغيل',
    evalStage: (mode) => {
      if (mode === 'reverse_fault') {
        return {
          nodeReadout: '+5V_IN = -5.0V · F1 TRIPPED (High-Z)',
          tone: 'fault',
          explainEn:
            'Under accidental reverse polarity, D3 sinks heavy surge current through F1 (> 1.0 A trip), heating the PPTC polymer until it opens into high resistance (~kΩ) and self-resets after cooling.',
          explainAr:
            'عند عكس قطبية المصدر يمر تيار قصر عبر D3 والفيوز F1 فيرتفع تسخينه ويفصل الدائرة تلقائياً، ثم يعود للعمل بعد التبريد وتصحيح القطبية.',
        };
      }
      return {
        nodeReadout: '+5V_IN = +5.00V · VCC = +5.00V (0 V drop)',
        tone: 'nominal',
        explainEn:
          'Center-positive 5.00 V DC passes through F1 (500 mA hold / 1.0 A trip) and SW1 Pins 1→2 straight onto VCC with zero series diode voltage drop, preserving full 74HC noise margins.',
        explainAr:
          'يدخل جهد 5.00V عبر المقبس J1 مروراً بالفيوز F1 والمفتاح SW1 إلى خط VCC دون أي هبوط جهد متوالٍ، مما يحافظ على كامل هوامش الضوضاء لشرائح 74HC.',
      };
    },
  },
  {
    id: 'crowbar',
    refLabel: 'D3 (1N5819)',
    part: 'Schottky Shunt Crowbar (DO-41)',
    pinMap: 'Pin 1 Cathode → VCC · Pin 2 Anode → GND',
    pcbRefs: ['D3', 'F1'],
    spotlightLabel: 'D3 1N5819 Reverse-Polarity Crowbar',
    titleEn: 'Zero-Loss Reverse-Polarity Shunt Crowbar',
    titleAr: 'دايود شوتكي D3 للحماية التفرعية من عكس القطبية',
    evalStage: (mode) => {
      if (mode === 'reverse_fault') {
        return {
          nodeReadout: 'FORWARD CLAMP · VCC = -0.35V (Safe)',
          tone: 'fault',
          explainEn:
            'D3 conducts immediately in forward bias at Vf ≈ 0.35 V, clamping VCC to -0.35 V (safely inside 74HC -0.5 V substrate diode ratings) while forcing F1 to trip thermally.',
          explainAr:
            'يُوصّل D3 فورياً بالانحياز الأمامي عند 0.35V ليُقيّد الجهد العكسي عند -0.35V (أمان تام للشرائح) بينما يُجبر الفيوز F1 على الفصل الحراري.',
        };
      }
      return {
        nodeReadout: 'REVERSE-BIASED · I_D3 = 0.0 mA',
        tone: 'nominal',
        explainEn:
          'Under normal +5.00 V supply, D3 (Cathode at VCC, Anode at GND) is reverse-biased and draws zero current—eliminating the 0.35–0.70 V rail loss of a series blocking diode.',
        explainAr:
          'في الوضع الطبيعي يكون الدايود D3 في انحياز عكسي ولا يسحب أي تيار، مما يُلغي هبوط الجهد الذي تسببه الدايودات المتوالية.',
      };
    },
  },
  {
    id: 'decouple',
    refLabel: 'C1, C2, C9–C20 & LED1',
    part: '100 µF + 13× 100 nF + R1 (330 Ω) / LED1',
    pinMap: 'C1/C2/C9–C20: VCC–GND · R1: VCC→LED1_A → LED1 (2→1 GND)',
    pcbRefs: ['C1', 'C2', 'R1', 'LED1'],
    spotlightLabel: 'Bulk Cap, Local Bypass & Power LED1',
    titleEn: 'Rail Reservoir, Local Decoupling & Power Indicator',
    titleAr: 'التنعيم الرئيسي والعزل الموضعي ومؤشر الطاقة LED1',
    evalStage: (mode) => {
      if (mode === 'reverse_fault') {
        return {
          nodeReadout: 'VCC = -0.35V · LED1 OFF',
          tone: 'fault',
          explainEn:
            'Rail clamped near 0 V; green power LED1 stays extinguished and electrolytic C1 is protected from destructive reverse voltage.',
          explainAr:
            'ينطفئ مؤشر الطاقة الأخضر LED1 ويبقى الجهد العكسي مقيداً عند -0.35V لحماية المكثف الكيميائي C1 والشرائح.',
        };
      }
      return {
        nodeReadout: 'VCC = +5.00V · LED1 ON (~9.1 mA)',
        tone: 'nominal',
        explainEn:
          'C1 (100 µF) absorbs display step-load swings while C2 + twelve local 100 nF ceramics (C9–C20, ≤6 mm from each IC) supply <10 ns CMOS switching edges. R1 (330 Ω) sets LED1 ≈ 9 mA.',
        explainAr:
          'يعمل C1 (100 µF) كخزان تيار للشاشات، بينما توفر المكثفات الـ 13 (100 nF) تيار التبديل اللحظي للشرائح؛ وتُثبّت R1 تيار المؤشر الأخضر LED1 عند ~9 mA.',
      };
    },
  },
  {
    id: 'por_rc',
    refLabel: 'R5, R33, C6 & BTN_RST',
    part: '10 kΩ Pull-Up · 2.2 kΩ Surge Limiter · 100 nF · Tactile',
    pinMap: 'R5: VCC→BTN_RST_RAW · R33: RAW→FILT · C6: FILT→GND',
    pcbRefs: ['R5', 'R33', 'C6', 'BTN_RST'],
    spotlightLabel: 'POR & Manual Reset RC Network',
    titleEn: 'Power-On Reset & Manual Reset RC Filter',
    titleAr: 'شبكة RC لتصفير بدء التشغيل والزر اليدوي BTN_RST',
    evalStage: (mode) => {
      if (mode === 'por_boot') {
        return {
          nodeReadout: 'V(C6) = 0V → 3.15V (t < 1.21 ms)',
          tone: 'active',
          explainEn:
            'At power-up C6 starts completely discharged (0 V) and charges exponentially through R5 + R33 = 12.2 kΩ (τ = 1.22 ms), holding U2B Pin 3 below V_T+ (3.15 V) for 1.21 ms.',
          explainAr:
            'يبدأ المكثف C6 فارغاً (0V) عند التشغيل ويشحن عبر R5 + R33 = 12.2 kΩ بثابت زمني 1.22 ms، فيُبقي مدخل U2B منخفضاً لمدة 1.21 ms.',
        };
      }
      if (mode === 'btn_rst') {
        return {
          nodeReadout: 'BTN_RST CLOSED · V(C6) → 0.0V',
          tone: 'active',
          explainEn:
            'Pressing BTN_RST shorts BTN_RST_RAW to GND; C6 discharges safely through R33 (2.2 kΩ, τ = 0.22 ms), capping contact surge current to ≤ 2.3 mA and pulling U2B Pin 3 below V_T- (1.60 V).',
          explainAr:
            'الضغط على BTN_RST يُفرّغ المكثف C6 عبر المقاومة R33 (2.2 kΩ) لحماية ملامسات الزر، فينخفض الجهد تحت عتبة 1.60V فوراً.',
        };
      }
      if (mode === 'reverse_fault') {
        return {
          nodeReadout: 'V(C6) ≈ 0.0V (Unpowered)',
          tone: 'idle',
          explainEn: 'With VCC clamped by D3 and F1 tripped open, the RC reset network remains unpowered.',
          explainAr: 'مع فصل التغذية بواسطة F1 وD3 تبقى شبكة التصفير غير مُغذّاة.',
        };
      }
      return {
        nodeReadout: 'V(BTN_RST_FILT) = +5.00V (Charged)',
        tone: 'nominal',
        explainEn:
          'In steady operation C6 is fully charged to +5.00 V via R5/R33, keeping U2B Pin 3 firmly HIGH above 3.15 V so no spurious resets occur.',
        explainAr:
          'في التشغيل المستقر يكون المكثف C6 مشحوناً بالكامل عند 5.00V عبر R5 وR33، فيبقى التصفير خاملاً بأمان.',
      };
    },
  },
  {
    id: 'u2b',
    refLabel: 'U2B (74HC14N)',
    part: 'Schmitt Trigger Inverter (Gate 2 of 6)',
    pinMap: 'Pin 3 (BTN_RST_FILT) → Pin 4 (RST_PULSE)',
    pcbRefs: ['U2', 'C6', 'R33'],
    spotlightLabel: 'U2B 74HC14N Reset Schmitt Inverter',
    titleEn: 'Hysteresis Threshold Squaring (POR / BTN_RST)',
    titleAr: 'بوابة شميت U2B لتحويل شحن RC إلى نبضة رقمية حادة',
    evalStage: (mode) => {
      if (mode === 'por_boot' || mode === 'btn_rst') {
        return {
          nodeReadout: 'Pin 3 < V_T → Pin 4 RST_PULSE = +5.0V (1)',
          tone: 'active',
          explainEn:
            'Because BTN_RST_FILT sits below Schmitt threshold, U2B inverts cleanly to logic HIGH (+5.0 V) on RST_PULSE with a single crisp nanosecond edge and zero contact bounce.',
          explainAr:
            'عندما ينخفض جهد الطرف 3 تحت عتبة شميت تُخرج U2B نبضة نظيفة عالية (5.0V) على خط RST_PULSE دون أي تذبذب.',
        };
      }
      if (mode === 'reverse_fault') {
        return {
          nodeReadout: 'Unpowered (Protected by D3/F1)',
          tone: 'idle',
          explainEn: 'U2B is safely isolated at -0.35 V clamp while F1 remains open.',
          explainAr: 'تبقى شريحة U2 محمية بالكامل عند -0.35V أثناء فصل الفيوز F1.',
        };
      }
      return {
        nodeReadout: 'Pin 3 = 5.0V → Pin 4 RST_PULSE = 0.0V (0)',
        tone: 'nominal',
        explainEn:
          'With C6 charged to +5.00 V, U2B Pin 4 holds RST_PULSE firmly LOW (0 V), releasing U9A so counters run freely.',
        explainAr:
          'بعد اكتمال شحن C6 إلى 5.00V يُبقي الطرف 4 خط RST_PULSE منخفضاً (0V) فيعمل العدّاد بحرية.',
      };
    },
  },
  {
    id: 'u9a',
    refLabel: 'U9A (74HC32N)',
    part: '2-Input OR Bus Merger (Gate 1 of 4)',
    pinMap: 'Pin 1 (MR_AUTO) + Pin 2 (RST_PULSE) → Pin 3 (MR_ALL)',
    pcbRefs: ['U9', 'U4', 'U5', 'U6'],
    spotlightLabel: 'U9A Master Reset OR Bus & Counters',
    titleEn: 'Master Reset Bus Merger → U4–U6 Pin 14',
    titleAr: 'بوابة OR (U9A) لدمج التصفير التلقائي واليدوي نحو U4–U6',
    evalStage: (mode) => {
      if (mode === 'por_boot' || mode === 'btn_rst') {
        return {
          nodeReadout: 'MR_ALL = +5.0V (1) → U4–U6 Cleared to 000',
          tone: 'active',
          explainEn:
            'RST_PULSE = 1 drives U9A Pin 3 (MR_ALL) HIGH, asserting Pin 14 (MR) on U4, U5, and U6 simultaneously to force an immediate asynchronous clear to 000.',
          explainAr:
            'يرفع خط RST_PULSE مخرج البوابة U9A (طرف 3: MR_ALL) إلى 5.0V فيُصفّر العدّادات U4 وU5 وU6 معاً إلى 000 فوراً.',
        };
      }
      if (mode === 'reverse_fault') {
        return {
          nodeReadout: 'MR_ALL = 0.0V (Board Off)',
          tone: 'idle',
          explainEn: 'Board power is shut down by F1/D3 protection; all outputs remain safely inert.',
          explainAr: 'التغذية مفصولة عبر حماية F1/D3 وجميع المخارج خامدة بأمان.',
        };
      }
      return {
        nodeReadout: 'MR_AUTO=0, RST_PULSE=0 → MR_ALL = 0.0V (0)',
        tone: 'nominal',
        explainEn:
          'Both reset sources are inactive, keeping MR_ALL LOW (0 V) so U4–U6 count synchronously until either 101 rollover (MR_AUTO) or BTN_RST asserts Pin 1/2.',
        explainAr:
          'كلا مصدري التصفير غير نشطين فيبقى MR_ALL منخفضاً (0V) ويستمر العدّ المتزامن طبيعياً.',
      };
    },
  },
];

interface PowerAndPorSchematicDiagramProps {
  liveState?: CircuitState;
  compact?: boolean;
  onSpotlightRefs: (refs: string[], label: string) => void;
  isPureAr: boolean;
  showEn: boolean;
  showAr: boolean;
}

/**
 * Fig. 2.1 — Interactive Power Entry, D3 Shunt Crowbar & R5/R33/C6 Power-On Reset Schematic
 */
export const PowerAndPorSchematicDiagram: React.FC<PowerAndPorSchematicDiagramProps> = ({
  liveState,
  compact = false,
  onSpotlightRefs,
  isPureAr,
  showEn,
  showAr,
}) => {
  const [selectedMode, setSelectedMode] = useState<PowerModeId>('por_boot');
  const [activeStageId, setActiveStageId] = useState<PowerStageDoc['id']>('por_rc');

  const resolvedMode: Exclude<PowerModeId, 'live'> = useMemo(() => {
    if (selectedMode !== 'live') return selectedMode;
    if (!liveState || !liveState.powerOn) return 'normal';
    if (liveState.btnRstPressed) return 'btn_rst';
    if (liveState.mrPulseActive) return 'por_boot';
    return 'normal';
  }, [selectedMode, liveState]);

  const isPowerOffLive = selectedMode === 'live' && liveState !== undefined && !liveState.powerOn;
  const isFault = resolvedMode === 'reverse_fault';
  const isResetActive = !isPowerOffLive && (resolvedMode === 'por_boot' || resolvedMode === 'btn_rst');
  const isRailPowered = !isPowerOffLive && !isFault;

  const railStroke = isFault
    ? 'stroke-rose-600 dark:stroke-rose-400'
    : isRailPowered
      ? 'stroke-amber-600 dark:stroke-amber-400'
      : 'stroke-slate-400 dark:stroke-slate-600';

  const resetOutStroke = isResetActive
    ? 'stroke-rose-600 dark:stroke-rose-400'
    : 'stroke-slate-400 dark:stroke-slate-600';

  const porNodeStroke = isFault || isPowerOffLive
    ? 'stroke-slate-400 dark:stroke-slate-600'
    : isResetActive
      ? 'stroke-sky-600 dark:stroke-sky-400'
      : 'stroke-amber-600 dark:stroke-amber-400';

  const activeStage = POWER_STAGES.find((s) => s.id === activeStageId) ?? POWER_STAGES[0];
  const activeEval = activeStage.evalStage(resolvedMode);

  const modeButtons: Array<{ id: PowerModeId; labelEn: string; labelAr: string }> = [
    ...(liveState ? [{ id: 'live' as const, labelEn: 'Live Board', labelAr: 'اللوحة الحية' }] : []),
    { id: 'normal', labelEn: 'Normal +5.0V', labelAr: 'تشغيل 5.0V' },
    { id: 'por_boot', labelEn: 'POR Boot (<1.21 ms)', labelAr: 'بدء التشغيل POR' },
    { id: 'btn_rst', labelEn: 'Manual BTN_RST', labelAr: 'زر التصفير اليدوي' },
    { id: 'reverse_fault', labelEn: 'Reverse Fault (-5V)', labelAr: 'عكس القطبية (-5V)' },
  ];

  const zoneRing = (id: PowerStageDoc['id']) =>
    activeStageId === id
      ? 'fill-amber-500/8 dark:fill-amber-400/10 stroke-amber-600 dark:stroke-amber-400'
      : 'fill-transparent stroke-transparent hover:stroke-slate-400/70 dark:hover:stroke-slate-600';

  return (
    <figure className="print-avoid-break flex flex-col gap-2">
      <div
        dir="ltr"
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 flex flex-col gap-3"
      >
        {/* Top Mode Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 p-0.5 rounded-[2px] overflow-x-auto no-scrollbar max-w-full">
            {modeButtons.map((m) => {
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`px-2 py-1 text-[11px] font-mono rounded-[1px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? m.id === 'reverse_fault'
                        ? 'bg-rose-600 dark:bg-rose-500 text-white font-semibold'
                        : 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {isPureAr ? m.labelAr : m.labelEn}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {isPowerOffLive
              ? 'SW1 OPEN · VCC = 0.0V'
              : isFault
                ? 'D3 CLAMP -0.35V · F1 TRIPPED'
                : isResetActive
                  ? 'MR_ALL = +5.0V (ACTIVE RESET)'
                  : 'VCC = +5.00V · MR_ALL = 0.0V'}
          </span>
        </div>

        {/* Interactive IEEE Vector Schematic SVG */}
        <div className="overflow-x-auto print:overflow-visible">
          <svg
            viewBox="0 0 820 340"
            className="w-full min-w-[660px] print:min-w-0 h-auto block select-none"
            role="img"
            aria-label="5.00V Power Entry, D3 Crowbar Protection, and R5/R33/C6 Power-On Reset Schematic"
          >
            {/* Subtle section divider */}
            <line
              x1="14"
              y1="176"
              x2="806"
              y2="176"
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <text x="18" y="20" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className="fill-slate-600 dark:fill-slate-400">
              A. 5.00V DC ENTRY, PPTC POLYFUSE, SHUNT CROWBAR &amp; LOCAL DECOUPLING
            </text>
            <text x="18" y="196" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className="fill-slate-600 dark:fill-slate-400">
              B. POWER-ON RESET (POR) &amp; MANUAL RESET SCHMITT CHAIN (τ = 1.22 ms)
            </text>

            {/* ==================== UPPER SECTION: POWER RAIL ==================== */}
            {/* Clickable Zone: Entry (J1, F1, SW1) */}
            <rect
              x="16"
              y="30"
              width="332"
              height="134"
              rx="3"
              strokeWidth="1.1"
              strokeDasharray="3 2"
              onClick={() => setActiveStageId('entry')}
              className={`cursor-pointer transition-colors ${zoneRing('entry')}`}
            />
            {/* Clickable Zone: D3 Crowbar */}
            <rect
              x="356"
              y="30"
              width="124"
              height="134"
              rx="3"
              strokeWidth="1.1"
              strokeDasharray="3 2"
              onClick={() => setActiveStageId('crowbar')}
              className={`cursor-pointer transition-colors ${zoneRing('crowbar')}`}
            />
            {/* Clickable Zone: Decoupling & LED1 */}
            <rect
              x="488"
              y="30"
              width="316"
              height="134"
              rx="3"
              strokeWidth="1.1"
              strokeDasharray="3 2"
              onClick={() => setActiveStageId('decouple')}
              className={`cursor-pointer transition-colors ${zoneRing('decouple')}`}
            />

            {/* Main Upper +5V Rail Wires */}
            <line x1="94" y1="68" x2="148" y2="68" className={isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-amber-600 dark:stroke-amber-400'} strokeWidth="2.1" />
            <line x1="210" y1="68" x2="258" y2="68" className={isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-amber-600 dark:stroke-amber-400'} strokeWidth="2.1" />
            <line x1="316" y1="68" x2="778" y2="68" className={railStroke} strokeWidth="2.2" />

            {/* Lower GND Bus for Upper Section */}
            <line x1="94" y1="142" x2="778" y2="142" className="stroke-slate-500 dark:stroke-slate-500" strokeWidth="1.6" />
            {/* GND Symbol */}
            <line x1="778" y1="142" x2="778" y2="152" className="stroke-slate-500 dark:stroke-slate-500" strokeWidth="1.5" />
            <line x1="768" y1="152" x2="788" y2="152" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.8" />
            <line x1="772" y1="156" x2="784" y2="156" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.4" />
            <line x1="775" y1="160" x2="781" y2="160" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.2" />

            {/* J1 Barrel Jack Block */}
            <g onClick={() => setActiveStageId('entry')} className="cursor-pointer">
              <rect x="28" y="50" width="66" height="102" rx="2" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.3" />
              <text x="61" y="72" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="10" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                J1
              </text>
              <text x="61" y="85" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-slate-500 dark:fill-slate-400">
                PJ-002A
              </text>
              <text x="61" y="99" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className={isFault ? 'fill-rose-600 dark:fill-rose-400' : 'fill-amber-700 dark:fill-amber-400'}>
                {isFault ? '-5.0V!' : '+5.00V'}
              </text>
              <text x="88" y="64" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500 dark:fill-slate-400">1</text>
              <text x="88" y="138" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500 dark:fill-slate-400">2,3</text>
              <text x="121" y="60" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-slate-600 dark:fill-slate-400">
                +5V_IN
              </text>
            </g>

            {/* F1 500 mA PPTC Polyfuse */}
            <g onClick={() => setActiveStageId('entry')} className="cursor-pointer">
              <rect
                x="148"
                y="56"
                width="62"
                height="24"
                rx="2"
                className={
                  isFault
                    ? 'fill-rose-50 dark:fill-rose-950/60 stroke-rose-600 dark:stroke-rose-400'
                    : 'fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300'
                }
                strokeWidth="1.3"
              />
              {/* IEC Polyfuse diagonal thermal bar */}
              <line x1="158" y1="76" x2="200" y2="60" className={isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-slate-700 dark:stroke-slate-300'} strokeWidth="1.2" />
              <line x1="148" y1="68" x2="210" y2="68" className={isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-slate-700 dark:stroke-slate-300'} strokeWidth="1.1" strokeDasharray={isFault ? '3 3' : undefined} />
              <text x="179" y="48" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className={isFault ? 'fill-rose-700 dark:fill-rose-300' : 'fill-slate-900 dark:fill-slate-100'}>
                F1 · 500mA
              </text>
              <text x="179" y="93" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className={isFault ? 'fill-rose-600 dark:fill-rose-400 font-semibold' : 'fill-slate-500 dark:fill-slate-400'}>
                {isFault ? 'TRIPPED!' : 'PPTC Fuse'}
              </text>
              <text x="234" y="60" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500 dark:fill-slate-400">
                +5V_FUSED
              </text>
            </g>

            {/* SW1 SPDT Power Switch */}
            <g onClick={() => setActiveStageId('entry')} className="cursor-pointer">
              <circle cx="262" cy="68" r="3.2" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.4" />
              <circle cx="312" cy="68" r="3.2" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.4" />
              <line
                x1="265"
                y1="68"
                x2={isPowerOffLive ? '307' : '309'}
                y2={isPowerOffLive ? '51' : '68'}
                className={isPowerOffLive ? 'stroke-slate-500' : isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-amber-600 dark:stroke-amber-400'}
                strokeWidth="2.2"
              />
              <text x="287" y="48" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                SW1 (PWR)
              </text>
              <text x="287" y="90" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-slate-500 dark:fill-slate-400">
                {isPowerOffLive ? '1–2 OPEN' : '1→2 ON'}
              </text>
            </g>

            {/* VCC Rail Label */}
            <text x="342" y="60" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9" fontWeight="700" className={isFault ? 'fill-rose-600 dark:fill-rose-400' : 'fill-amber-700 dark:fill-amber-400'}>
              VCC
            </text>

            {/* D3 1N5819 Shunt Schottky Crowbar Diode (Cathode UP to VCC, Anode DOWN to GND) */}
            <g onClick={() => setActiveStageId('crowbar')} className="cursor-pointer">
              <circle cx="418" cy="68" r="3" className={isFault ? 'fill-rose-600' : 'fill-amber-600'} />
              <circle cx="418" cy="142" r="3" className="fill-slate-500" />
              <line x1="418" y1="68" x2="418" y2="92" className={isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-slate-600 dark:stroke-slate-400'} strokeWidth="1.8" />
              <line x1="418" y1="116" x2="418" y2="142" className={isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-slate-600 dark:stroke-slate-400'} strokeWidth="1.8" />
              {/* Diode Triangle pointing UP (Anode bottom -> Cathode top) */}
              <polygon
                points="418,92 406,116 430,116"
                className={
                  isFault
                    ? 'fill-rose-500/30 stroke-rose-600 dark:stroke-rose-400'
                    : 'fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300'
                }
                strokeWidth="1.5"
              />
              {/* Schottky S-hook Cathode Bar */}
              <path
                d="M 404,96 L 404,92 L 432,92 L 432,88"
                fill="none"
                className={isFault ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-slate-700 dark:stroke-slate-300'}
                strokeWidth="1.6"
              />
              <text x="438" y="96" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className={isFault ? 'fill-rose-700 dark:fill-rose-300' : 'fill-slate-900 dark:fill-slate-100'}>
                D3
              </text>
              <text x="438" y="109" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-slate-500 dark:fill-slate-400">
                1N5819
              </text>
              <text x="418" y="156" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.8" className={isFault ? 'fill-rose-600 dark:fill-rose-400 font-semibold' : 'fill-slate-500 dark:fill-slate-400'}>
                {isFault ? 'CLAMP -0.35V' : '0 mA Shunt'}
              </text>
            </g>

            {/* C1 (100 µF) Bulk Electrolytic */}
            <g onClick={() => setActiveStageId('decouple')} className="cursor-pointer">
              <circle cx="526" cy="68" r="2.8" className={isFault ? 'fill-rose-600' : 'fill-amber-600'} />
              <circle cx="526" cy="142" r="2.8" className="fill-slate-500" />
              <line x1="526" y1="68" x2="526" y2="99" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.6" />
              <line x1="514" y1="99" x2="538" y2="99" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2.2" />
              <path d="M 514,111 Q 526,105 538,111" fill="none" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2" />
              <line x1="526" y1="108" x2="526" y2="142" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.6" />
              <text x="514" y="92" fontFamily="IBM Plex Mono, monospace" fontSize="9" fontWeight="700" className="fill-amber-700 dark:fill-amber-400">+</text>
              <text x="543" y="102" fontFamily="IBM Plex Mono, monospace" fontSize="9" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">C1</text>
              <text x="543" y="114" fontFamily="IBM Plex Mono, monospace" fontSize="8" className="fill-slate-500 dark:fill-slate-400">100µF</text>
            </g>

            {/* C2 + C9..C20 Local 100 nF Ceramic Decoupling */}
            <g onClick={() => setActiveStageId('decouple')} className="cursor-pointer">
              <circle cx="614" cy="68" r="2.8" className={isFault ? 'fill-rose-600' : 'fill-amber-600'} />
              <circle cx="614" cy="142" r="2.8" className="fill-slate-500" />
              <line x1="614" y1="68" x2="614" y2="100" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.6" />
              <line x1="603" y1="100" x2="625" y2="100" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2" />
              <line x1="603" y1="108" x2="625" y2="108" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2" />
              <line x1="614" y1="108" x2="614" y2="142" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.6" />
              <text x="631" y="98" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">C2, C9–20</text>
              <text x="631" y="110" fontFamily="IBM Plex Mono, monospace" fontSize="7.8" className="fill-slate-500 dark:fill-slate-400">13× 100nF</text>
              <text x="631" y="121" fontFamily="IBM Plex Mono, monospace" fontSize="7.4" className="fill-slate-500 dark:fill-slate-400">(≤6mm/IC)</text>
            </g>

            {/* R1 (330 Ω) + LED1 Green Power Indicator */}
            <g onClick={() => setActiveStageId('decouple')} className="cursor-pointer">
              <circle cx="726" cy="68" r="2.8" className={isFault ? 'fill-rose-600' : 'fill-amber-600'} />
              <circle cx="726" cy="142" r="2.8" className="fill-slate-500" />
              <line x1="726" y1="68" x2="726" y2="79" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.5" />
              <rect x="720" y="79" width="12" height="24" rx="1" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.2" />
              <line x1="726" y1="103" x2="726" y2="114" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.5" />
              <polygon
                points="717,114 735,114 726,130"
                className={
                  isRailPowered
                    ? 'fill-emerald-500/80 stroke-emerald-700 dark:stroke-emerald-300'
                    : 'fill-white dark:fill-[#111620] stroke-slate-600 dark:stroke-slate-400'
                }
                strokeWidth="1.3"
              />
              <line x1="717" y1="130" x2="735" y2="130" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.5" />
              <line x1="726" y1="130" x2="726" y2="142" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.5" />
              <text x="741" y="92" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">R1 330Ω</text>
              <text x="741" y="124" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className={isRailPowered ? 'fill-emerald-700 dark:fill-emerald-400' : 'fill-slate-500'}>
                LED1 {isRailPowered ? 'ON' : 'OFF'}
              </text>
            </g>

            {/* ==================== LOWER SECTION: POR & RESET CHAIN ==================== */}
            {/* Clickable Zone: POR RC & BTN_RST */}
            <rect
              x="16"
              y="206"
              width="354"
              height="122"
              rx="3"
              strokeWidth="1.1"
              strokeDasharray="3 2"
              onClick={() => setActiveStageId('por_rc')}
              className={`cursor-pointer transition-colors ${zoneRing('por_rc')}`}
            />
            {/* Clickable Zone: U2B Schmitt Inverter */}
            <rect
              x="378"
              y="206"
              width="162"
              height="122"
              rx="3"
              strokeWidth="1.1"
              strokeDasharray="3 2"
              onClick={() => setActiveStageId('u2b')}
              className={`cursor-pointer transition-colors ${zoneRing('u2b')}`}
            />
            {/* Clickable Zone: U9A OR Gate */}
            <rect
              x="548"
              y="206"
              width="256"
              height="122"
              rx="3"
              strokeWidth="1.1"
              strokeDasharray="3 2"
              onClick={() => setActiveStageId('u9a')}
              className={`cursor-pointer transition-colors ${zoneRing('u9a')}`}
            />

            {/* VCC tap into R5 (10 kΩ) */}
            <g onClick={() => setActiveStageId('por_rc')} className="cursor-pointer">
              <text x="86" y="220" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-amber-700 dark:fill-amber-400">
                VCC (+5.0V)
              </text>
              <line x1="86" y1="224" x2="86" y2="233" className={railStroke} strokeWidth="1.7" />
              <rect x="80" y="233" width="12" height="24" rx="1" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.2" />
              <text x="100" y="248" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">R5 10kΩ</text>
              <line x1="86" y1="257" x2="86" y2="269" className={porNodeStroke} strokeWidth="1.8" />

              {/* BTN_RST Pushbutton to GND */}
              <circle cx="86" cy="269" r="3" className="fill-amber-600" />
              <line x1="86" y1="269" x2="86" y2="282" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.5" />
              <circle cx="86" cy="284" r="2.4" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.2" />
              <circle cx="86" cy="304" r="2.4" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.2" />
              <line
                x1={resolvedMode === 'btn_rst' ? '86' : '76'}
                y1="284"
                x2={resolvedMode === 'btn_rst' ? '86' : '76'}
                y2="304"
                className={resolvedMode === 'btn_rst' ? 'stroke-rose-600 dark:stroke-rose-400' : 'stroke-slate-700 dark:stroke-slate-300'}
                strokeWidth="2.2"
              />
              <line x1="66" y1="294" x2={resolvedMode === 'btn_rst' ? '85' : '76'} y2="294" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.4" />
              <line x1="86" y1="306" x2="86" y2="318" className="stroke-slate-500" strokeWidth="1.5" />
              <line x1="77" y1="318" x2="95" y2="318" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.6" />
              <line x1="81" y1="322" x2="91" y2="322" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.2" />
              <text x="26" y="290" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className={resolvedMode === 'btn_rst' ? 'fill-rose-600 dark:fill-rose-400' : 'fill-slate-900 dark:fill-slate-100'}>
                BTN_RST
              </text>
              <text x="26" y="302" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500 dark:fill-slate-400">
                {resolvedMode === 'btn_rst' ? 'PRESSED' : 'OPEN'}
              </text>

              {/* Wire BTN_RST_RAW -> R33 (2.2 kΩ) -> BTN_RST_FILT */}
              <line x1="86" y1="269" x2="178" y2="269" className={porNodeStroke} strokeWidth="2" />
              <text x="134" y="263" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500 dark:fill-slate-400">
                BTN_RST_RAW
              </text>
              <rect x="178" y="263" width="46" height="12" rx="1" className="fill-white dark:fill-[#111620] stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.2" />
              <text x="201" y="256" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                R33 2.2kΩ
              </text>
              <line x1="224" y1="269" x2="404" y2="269" className={porNodeStroke} strokeWidth="2" />
              <text x="326" y="261" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.8" className="fill-slate-600 dark:fill-slate-400">
                BTN_RST_FILT
              </text>

              {/* C6 (100 nF) POR Timing Cap to GND */}
              <circle cx="272" cy="269" r="3" className="fill-amber-600" />
              <line x1="272" y1="269" x2="272" y2="288" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.6" />
              <line x1="261" y1="288" x2="283" y2="288" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2" />
              <line x1="261" y1="295" x2="283" y2="295" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth="2" />
              <line x1="272" y1="295" x2="272" y2="318" className="stroke-slate-500" strokeWidth="1.5" />
              <line x1="263" y1="318" x2="281" y2="318" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.6" />
              <line x1="267" y1="322" x2="277" y2="322" className="stroke-slate-600 dark:stroke-slate-400" strokeWidth="1.2" />
              <text x="288" y="292" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">C6 100nF</text>
              <text x="288" y="304" fontFamily="IBM Plex Mono, monospace" fontSize="7.8" className={isResetActive ? 'fill-sky-700 dark:fill-sky-400 font-semibold' : 'fill-slate-500 dark:fill-slate-400'}>
                {resolvedMode === 'por_boot' ? '0→3.15V' : resolvedMode === 'btn_rst' ? '0.0V' : isFault || isPowerOffLive ? '0.0V' : '+5.00V'}
              </text>
            </g>

            {/* U2B 74HC14N Schmitt Trigger Inverter (Pin 3 -> Pin 4) */}
            <g onClick={() => setActiveStageId('u2b')} className="cursor-pointer">
              <polygon
                points="404,244 404,294 456,269"
                className="fill-white dark:fill-[#111620] stroke-slate-800 dark:stroke-slate-200"
                strokeWidth="1.5"
              />
              <circle cx="461" cy="269" r="4.5" className="fill-white dark:fill-[#111620] stroke-slate-800 dark:stroke-slate-200" strokeWidth="1.4" />
              {/* Hysteresis loop symbol inside Schmitt gate */}
              <path
                d="M 414,276 L 424,276 L 428,262 L 434,262 M 419,276 L 423,262 L 430,262"
                fill="none"
                className="stroke-amber-700 dark:stroke-amber-400"
                strokeWidth="1.2"
              />
              <text x="398" y="264" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500">3</text>
              <text x="470" y="264" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500">4</text>
              <text x="430" y="236" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                U2B · 74HC14N
              </text>
              <text x="430" y="309" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.8" className="fill-slate-500 dark:fill-slate-400">
                ΔV_hyst ≈ 1.55V
              </text>

              {/* Wire Pin 4 -> U9A Pin 2 (RST_PULSE) */}
              <line x1="466" y1="269" x2="594" y2="269" className={resetOutStroke} strokeWidth="2.1" />
              <text x="530" y="261" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="8" fontWeight="600" className={isResetActive ? 'fill-rose-600 dark:fill-rose-400' : 'fill-slate-500 dark:fill-slate-400'}>
                RST_PULSE ({isResetActive ? '1' : '0'})
              </text>
            </g>

            {/* U9A 74HC32N 2-Input OR Gate (Pin 1 MR_AUTO + Pin 2 RST_PULSE -> Pin 3 MR_ALL) */}
            <g onClick={() => setActiveStageId('u9a')} className="cursor-pointer">
              {/* Pin 1 input: MR_AUTO from 101 pulse stretcher */}
              <line x1="556" y1="248" x2="594" y2="248" className="stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.6" strokeDasharray="3 2" />
              <text x="556" y="241" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500 dark:fill-slate-400">
                MR_AUTO (101)
              </text>
              {/* OR Gate IEEE Body */}
              <path
                d="M 590,235 Q 604,258 590,281 L 616,281 Q 638,281 650,258 Q 638,235 616,235 Z"
                className="fill-white dark:fill-[#111620] stroke-slate-800 dark:stroke-slate-200"
                strokeWidth="1.5"
              />
              <text x="585" y="245" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500">1</text>
              <text x="585" y="274" textAnchor="end" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500">2</text>
              <text x="656" y="253" fontFamily="IBM Plex Mono, monospace" fontSize="7.5" className="fill-slate-500">3</text>
              <text x="620" y="227" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9.5" fontWeight="700" className="fill-slate-900 dark:fill-slate-100">
                U9A · 74HC32N
              </text>

              {/* Output Wire -> MR_ALL Bus */}
              <line x1="650" y1="258" x2="710" y2="258" className={resetOutStroke} strokeWidth="2.2" />
              <rect
                x="710"
                y="237"
                width="86"
                height="42"
                rx="2"
                className={
                  isResetActive
                    ? 'fill-rose-50 dark:fill-rose-950/60 stroke-rose-600 dark:stroke-rose-400'
                    : 'fill-white dark:fill-[#111620] stroke-slate-600 dark:stroke-slate-400'
                }
                strokeWidth="1.3"
              />
              <text x="753" y="254" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="9" fontWeight="700" className={isResetActive ? 'fill-rose-700 dark:fill-rose-300' : 'fill-slate-900 dark:fill-slate-100'}>
                MR_ALL ({isResetActive ? '1' : '0'})
              </text>
              <text x="753" y="269" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.6" className="fill-slate-500 dark:fill-slate-400">
                U4–U6 Pin 14
              </text>
            </g>
          </svg>
        </div>

        {/* Interactive Stage Inspector & Clickable Schedule */}
        <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[1.2fr_1fr]'}`}>
          <div className="print-surface border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-[2px] p-3 flex flex-col gap-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 pb-2">
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 print-ink">
                  {activeStage.refLabel} · {activeStage.part}
                </span>
                <span className={`text-xs text-slate-600 dark:text-slate-400 ${isPureAr ? 'font-arabic' : ''}`} dir={isPureAr ? 'rtl' : 'ltr'}>
                  {isPureAr ? activeStage.titleAr : activeStage.titleEn}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onSpotlightRefs(activeStage.pcbRefs, activeStage.spotlightLabel)}
                className="no-print inline-flex items-center gap-1 text-[11px] font-mono text-amber-700 dark:text-amber-400 hover:underline cursor-pointer shrink-0"
              >
                <Crosshair className="w-3 h-3" />
                <span>Spotlight PCB</span>
              </button>
            </div>

            <div className="font-mono text-[11px] flex flex-col gap-1 bg-slate-50 dark:bg-[#090C12] border border-slate-200/80 dark:border-slate-800/80 rounded-[2px] px-2.5 py-2">
              <span className="text-slate-500 dark:text-slate-400">{activeStage.pinMap}</span>
              <span
                className={`font-semibold tabular-nums ${
                  activeEval.tone === 'fault' || activeEval.tone === 'active'
                    ? 'text-rose-700 dark:text-rose-400'
                    : activeEval.tone === 'nominal'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {activeEval.nodeReadout}
              </span>
            </div>

            <div className="flex flex-col gap-1 text-xs text-slate-700 dark:text-slate-300 print-muted leading-relaxed">
              {(showEn || !isPureAr) && <p dir="ltr">{activeEval.explainEn}</p>}
              {(showAr || isPureAr) && (
                <p dir="rtl" className="font-arabic leading-[1.75]">
                  {activeEval.explainAr}
                </p>
              )}
            </div>
          </div>

          <div className="print-surface border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1119] rounded-[2px] divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {POWER_STAGES.map((stage) => {
              const ev = stage.evalStage(resolvedMode);
              const selected = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStageId(stage.id)}
                  className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-amber-50/90 dark:bg-amber-500/12 print:bg-slate-100'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex flex-col min-w-0 gap-0.5">
                    <span className={`font-mono text-[11px] font-semibold truncate ${selected ? 'text-amber-800 dark:text-amber-300 print-ink' : 'text-slate-900 dark:text-slate-200 print-ink'}`}>
                      {stage.refLabel}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {ev.nodeReadout}
                    </span>
                  </div>
                  <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${selected ? 'text-amber-700 dark:text-amber-400' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="font-mono">
          Fig. 2.1 — Interactive schematic of 5.00V power entry (J1/F1/SW1), D3 1N5819 reverse-polarity shunt crowbar, decoupling, and R5/R33/C6 → U2B → U9A Power-On Reset chain.
        </span>
        {isPureAr && (
          <span dir="rtl" className="font-arabic">
            شكل 2.1 — المخطط التفاعلي لمدخل 5.00V وحماية عكس القطبية D3 ومسار تصفير التشغيل (R5/R33/C6 ← U2B ← U9A).
          </span>
        )}
      </figcaption>
    </figure>
  );
};

// ==================== FIG 1.0: FULL-BOARD BLACK & WHITE ANNOTATED BLUEPRINT ====================
interface BoardPartSummary {
  id: string;
  badge: string;
  group: 'clock' | 'ic' | 'board';
  nameEn: string;
  nameAr: string;
  roleEn: string;
  roleAr: string;
  refs: string[];
  /** Board region box in mm [x, y, w, h] */
  boxMm: [number, number, number, number];
  /** Optional perimeter callout anchor [xMm, yMm] & elbow/text point in mm */
  callout?: {
    side: 'top' | 'bottom' | 'left' | 'right';
    anchorMm: [number, number];
    labelPosMm: [number, number];
  };
}

const FULL_BOARD_PARTS: BoardPartSummary[] = [
  {
    id: 'clock_block',
    badge: 'CLK',
    group: 'clock',
    nameEn: 'Clock Generator Block (U1 NE555P + RV1, R2, R3, C3, C4, LED3)',
    nameAr: 'وحدة مولّد النبضات (U1 NE555P مع RV1 وR2 وR3 وC3 وC4 وLED3)',
    roleEn: 'Generates the adjustable 0.46–9.7 Hz automatic square-wave beat; U1 + its RC network and indicator are grouped as one clock stage.',
    roleAr: 'تولّد نبضات الساعة التلقائية القابلة للضبط (0.46–9.7 Hz)؛ حيث تُجمع شريحة U1 مع مقاوماتها ومكثفاتها في وحدة ساعة واحدة.',
    refs: ['U1', 'RV1', 'R2', 'R3', 'C3', 'C4', 'R7', 'LED3'],
    boxMm: [11, 39, 41, 23],
    callout: { side: 'left', anchorMm: [11, 49], labelPosMm: [-4, 49] },
  },
  {
    id: 'ic_u2',
    badge: 'U2',
    group: 'ic',
    nameEn: 'U2 · 74HC14N (Hex Schmitt Inverter)',
    nameAr: 'U2 · 74HC14N (عاكس شميت سداسي)',
    roleEn: 'Squares noisy pushbutton edges (BTN_CLK, BTN_RST) with 1.55 V hysteresis and shapes the 1.0 µs MR/PL pulse stretchers.',
    roleAr: 'ينقّي نبضات الأزرار بفجوة هسترة 1.55 V ويشكّل نبضات التصفير والتحميل الممددة (1.0 µs).',
    refs: ['U2'],
    boxMm: [50, 70, 21, 12],
  },
  {
    id: 'ic_u3',
    badge: 'U3',
    group: 'ic',
    nameEn: 'U3 · 74HC157N (Quad 2:1 Clock Mux)',
    nameAr: 'U3 · 74HC157N (موزّع الساعة الرباعي)',
    roleEn: 'Selects between NE555P automatic clock (CLK_AUTO) and debounced BTN_CLK (CLK_MANUAL) using switch SW2.',
    roleAr: 'يختار مصدر نبضة العدّ إما التلقائي (CLK_AUTO) أو اليدوي (CLK_MANUAL) حسب وضع المفتاح SW2.',
    refs: ['U3'],
    boxMm: [53, 42, 23, 12],
  },
  {
    id: 'ic_u4',
    badge: 'U4',
    group: 'ic',
    nameEn: 'U4 · 74HC192N (Units Decade Counter)',
    nameAr: 'U4 · 74HC192N (عدّاد الآحاد 0–9)',
    roleEn: 'Counts 0–9 UP/DOWN on CPU_IN/CPD_IN and sends carry (/TCU) or borrow (/TCD) pulses into Tens counter U5.',
    roleAr: 'يعدّ خانة الآحاد (0–9) صعوداً وهبوطاً ويرسل نبضات الحمل والاستلاف إلى عدّاد العشرات U5.',
    refs: ['U4'],
    boxMm: [144, 79, 23, 12],
  },
  {
    id: 'ic_u5',
    badge: 'U5',
    group: 'ic',
    nameEn: 'U5 · 74HC192N (Tens Decade Counter)',
    nameAr: 'U5 · 74HC192N (عدّاد العشرات 0–9)',
    roleEn: 'Counts tens digits (0–9) synchronously from U4 and cascades /TCU or /TCD pulses forward to Hundreds counter U6.',
    roleAr: 'يعدّ خانة العشرات (0–9) بالتزامن مع U4 ويمرر نبضة الانتقال إلى عدّاد المئات U6.',
    refs: ['U5'],
    boxMm: [116, 79, 23, 12],
  },
  {
    id: 'ic_u6',
    badge: 'U6',
    group: 'ic',
    nameEn: 'U6 · 74HC192N (Hundreds Decade Counter)',
    nameAr: 'U6 · 74HC192N (عدّاد المئات 0/1)',
    roleEn: 'Tracks hundreds digit (0 or 1, plus transient 9) with parallel preset pins hardwired to load "1" when wrapping below 000.',
    roleAr: 'يسجّل خانة المئات مع تثبيت مداخله المتوازية على القيمة 1 لتحميل 100 عند النزول تحت الصفر.',
    refs: ['U6'],
    boxMm: [88, 79, 23, 12],
  },
  {
    id: 'ic_u7',
    badge: 'U7',
    group: 'ic',
    nameEn: 'U7 · 74HC08N (Quad 2-Input AND)',
    nameAr: 'U7 · 74HC08N (بوابات AND رباعية)',
    roleEn: 'Gates CLK_MAIN to UP/DOWN paths and combines H_Q0·/H_Q3·U_Q0 to detect the 101 rollover trigger (OVER_100).',
    roleAr: 'يوجّه نبضة الساعة لاتجاه العدّ، ويكتشف حالة تجاوز المئة 101 عبر الشرط H_Q0·/H_Q3·U_Q0.',
    refs: ['U7'],
    boxMm: [120, 104, 21, 12],
    callout: { side: 'bottom', anchorMm: [130, 116], labelPosMm: [126, 132] },
  },
  {
    id: 'ic_u8',
    badge: 'U8',
    group: 'ic',
    nameEn: 'U8 · 74HC04N (Hex Inverter)',
    nameAr: 'U8 · 74HC04N (عاكس منطقي سداسي)',
    roleEn: 'Inverts direction/clock lines to keep inactive CPU_IN/CPD_IN idle-HIGH and generates /H_Q3 lockout during 999.',
    roleAr: 'يُبقي مدخل الساعة غير النشط مرتفعاً (+5 V) ويولّد إشارة الحماية /H_Q3 لمنع التصفير عند 999.',
    refs: ['U8'],
    boxMm: [93, 104, 21, 12],
    callout: { side: 'bottom', anchorMm: [103, 116], labelPosMm: [94, 132] },
  },
  {
    id: 'ic_u9',
    badge: 'U9',
    group: 'ic',
    nameEn: 'U9 · 74HC32N (Quad 2-Input OR)',
    nameAr: 'U9 · 74HC32N (بوابات OR رباعية)',
    roleEn: 'Safely merges Power-On Reset, manual BTN_RST, and automatic 101 rollover into the global MR_ALL reset line.',
    roleAr: 'يدمج تصفير بدء التشغيل مع زر التصفير اليدوي وإشارة 101 على خط التصفير العام MR_ALL دون تعارض.',
    refs: ['U9'],
    boxMm: [147, 104, 21, 12],
    callout: { side: 'bottom', anchorMm: [157, 116], labelPosMm: [158, 132] },
  },
  {
    id: 'ic_u10',
    badge: 'U10',
    group: 'ic',
    nameEn: 'U10 · 74HC4511N (Units BCD Decoder)',
    nameAr: 'U10 · 74HC4511N (مفكك شاشة الآحاد)',
    roleEn: 'Converts U4 BCD bits (U_Q0–U_Q3) into active-HIGH 7-segment drive outputs for Units display DS3.',
    roleAr: 'يحوّل إشارات الآحاد الثنائية من U4 إلى مخارج موجبة لتشغيل شاشة الآحاد DS3.',
    refs: ['U10'],
    boxMm: [144, 57, 23, 12],
  },
  {
    id: 'ic_u11',
    badge: 'U11',
    group: 'ic',
    nameEn: 'U11 · 74HC4511N (Tens BCD Decoder)',
    nameAr: 'U11 · 74HC4511N (مفكك شاشة العشرات)',
    roleEn: 'Converts U5 BCD bits (T_Q0–T_Q3) into active-HIGH 7-segment drive outputs for Tens display DS2.',
    roleAr: 'يحوّل إشارات العشرات الثنائية من U5 إلى مخارج موجبة لتشغيل شاشة العشرات DS2.',
    refs: ['U11'],
    boxMm: [116, 57, 23, 12],
  },
  {
    id: 'ic_u12',
    badge: 'U12',
    group: 'ic',
    nameEn: 'U12 · 74HC4511N (Hundreds BCD Decoder)',
    nameAr: 'U12 · 74HC4511N (مفكك شاشة المئات)',
    roleEn: 'Converts U6 BCD bits (H_Q0–H_Q3) into active-HIGH 7-segment drive outputs for Hundreds display DS1.',
    roleAr: 'يحوّل إشارات المئات الثنائية من U6 إلى مخارج موجبة لتشغيل شاشة المئات DS1.',
    refs: ['U12'],
    boxMm: [88, 57, 23, 12],
  },
  {
    id: 'pwr_rail',
    badge: 'PWR',
    group: 'board',
    nameEn: '5.00V Power Entry & Protection (J1, F1, SW1, D3, C1, R1, LED1)',
    nameAr: 'دائرة التغذية والحماية (J1, F1, SW1, D3, C1, R1, LED1)',
    roleEn: '5V DC jack, 500 mA self-resetting fuse, master switch, reverse-polarity crowbar diode D3, bulk storage C1, and power LED.',
    roleAr: 'مقبس 5 فولت وفيوز حراري 500 mA ومفتاح تشغيل ودايود حماية عكس القطبية D3 ومكثف C1 ومؤشر الطاقة.',
    refs: ['J1', 'F1', 'SW1', 'D3', 'C1', 'R1', 'LED1'],
    boxMm: [11, 13, 52, 20],
    callout: { side: 'top', anchorMm: [37, 13], labelPosMm: [37, -7] },
  },
  {
    id: 'dsp_bank',
    badge: 'DSP',
    group: 'board',
    nameEn: 'Three 5161AS Common-Cathode 7-Segment Displays (DS1, DS2, DS3)',
    nameAr: 'شاشات السبع مقاطع كاثود مشترك (DS1, DS2, DS3)',
    roleEn: 'Displays Hundreds (DS1), Tens (DS2), and Units (DS3) digits continuously (Pins 3 & 8 hard-tied to GND).',
    roleAr: 'تعرض خانات المئات والعشرات والآحاد بإضاءة مستمرة بدون وميض (الأطراف 3 و8 متصلة بالأرضي).',
    refs: ['DS1', 'DS2', 'DS3'],
    boxMm: [88, 12, 77, 20],
    callout: { side: 'top', anchorMm: [127, 12], labelPosMm: [127, -7] },
  },
  {
    id: 'res_array',
    badge: 'RES',
    group: 'board',
    nameEn: '21× 330 Ω Current-Limiting Resistor Array (R9–R29)',
    nameAr: 'مصفوفة مقاومات تحديد التيار (21 × 330 Ω · R9–R29)',
    roleEn: 'Limits each segment to ~8.8 mA for uniform digit brightness and safe 74HC4511N output sourcing.',
    roleAr: 'تحدد تيار كل مقطع بنحو 8.8 mA لتساوي سطوع الأرقام وحماية مخارج شرائح العرض.',
    refs: ['R9', 'R10', 'R16', 'R23'],
    boxMm: [85, 35, 84, 16],
    callout: { side: 'right', anchorMm: [169, 43], labelPosMm: [185, 34] },
  },
  {
    id: 'stretch_net',
    badge: 'STR',
    group: 'board',
    nameEn: '1.0 µs Boundary Pulse Stretchers (D1, D2, R30, R31, C7, C8)',
    nameAr: 'مُطيلات نبضة الحدود 1.0 µs (D1, D2, R30, R31, C7, C8)',
    roleEn: 'Steering diodes + 1 kΩ / 1 nF RC hold rollover (101→000) and underflow (999→100) strobes long enough for all 3 ICs.',
    roleAr: 'دايودات ومكثفات تمدد نبضة الالتفاف لمدة 1.0 µs لضمان استجابة الشرائح الثلاث دون سباق زمني.',
    refs: ['D1', 'D2', 'R30', 'R31', 'C7', 'C8'],
    boxMm: [166, 58, 12, 43],
    callout: { side: 'right', anchorMm: [178, 79], labelPosMm: [185, 79] },
  },
  {
    id: 'btn_inputs',
    badge: 'BTN',
    group: 'board',
    nameEn: 'Manual Step & Power-On Reset Inputs (BTN_CLK, BTN_RST, R4/R32/C5, R5/R33/C6)',
    nameAr: 'أزرار الخطوة والتصفير ومرشحاتها (BTN_CLK, BTN_RST, C5, C6)',
    roleEn: 'Tactile buttons paired with pull-ups, surge resistors, and 100 nF RC debounce / power-on boot timing.',
    roleAr: 'أزرار الضغط اليدوي مع دوائر RC لامتصاص الارتداد وتصفير بدء التشغيل التلقائي.',
    refs: ['BTN_CLK', 'R4', 'R32', 'C5', 'BTN_RST', 'R5', 'R33', 'C6'],
    boxMm: [11, 66, 37, 40],
    callout: { side: 'left', anchorMm: [11, 86], labelPosMm: [-4, 86] },
  },
  {
    id: 'sw_mode_dir',
    badge: 'SW',
    group: 'board',
    nameEn: 'Mode & Direction Switches (SW2, SW3, R34, R35, R6, R8, LED2, LED4)',
    nameAr: 'مفاتيح الوضع والاتجاه (SW2, SW3, R34, R35, LED2, LED4)',
    roleEn: 'Slide switches selecting AUTO/MAN and UP/DOWN with 10 kΩ pull-downs and front-panel status LEDs.',
    roleAr: 'مفاتيح تمرير لتحديد التلقائي/اليدوي والصعود/النزول مع مقاومات تثبيت 10 kΩ ومؤشرات LED.',
    refs: ['SW2', 'R34', 'R6', 'LED2', 'SW3', 'R35', 'R8', 'LED4'],
    boxMm: [49, 91, 35, 29],
    callout: { side: 'bottom', anchorMm: [65, 120], labelPosMm: [50, 132] },
  },
  {
    id: 'byp_caps',
    badge: 'BYP',
    group: 'board',
    nameEn: '12× Local 100 nF Decoupling Capacitors (C2, C9–C20)',
    nameAr: 'مكثفات العزل الموضعية 100 nF (C2, C9–C20)',
    roleEn: 'Placed adjacent to every DIP IC supply pin pair to suppress fast CMOS switching voltage dips.',
    roleAr: 'مثبّتة بجوار تغذية كل شريحة لامتصاص هبوط الجهد اللحظي أثناء التبديل الرقمي.',
    refs: ['C2', 'C9', 'C10', 'C11', 'C12', 'C13', 'C14', 'C15', 'C16', 'C17', 'C18', 'C19', 'C20'],
    boxMm: [167, 105, 9, 9],
    callout: { side: 'right', anchorMm: [176, 110], labelPosMm: [185, 112] },
  },
];

interface FullBoardAnnotatedDiagramProps {
  onSpotlightRefs: (refs: string[], label: string) => void;
  showEn: boolean;
  showAr: boolean;
  isPureAr: boolean;
  compact?: boolean;
}

/**
 * Fig. 1.0 — Whole-Board Black & White Orthographic PCB Blueprint with Annotated Zones & ICs
 */
export const FullBoardAnnotatedDiagram: React.FC<FullBoardAnnotatedDiagramProps> = ({
  onSpotlightRefs,
  showEn,
  showAr,
  isPureAr,
  compact = false,
}) => {
  const [selectedId, setSelectedId] = useState<string>('clock_block');

  const { components, geometry } = useMemo(() => {
    const comps = buildPlacedComponents();
    const geom = routePcbGeometry();
    return { components: comps, geometry: geom };
  }, []);

  const activePart = useMemo(
    () => FULL_BOARD_PARTS.find((p) => p.id === selectedId) ?? FULL_BOARD_PARTS[0],
    [selectedId]
  );

  const highlightRefSet = useMemo(() => new Set(activePart.refs), [activePart]);

  // SVG viewport maps 180x125 mm board at 4 px/mm inside generous left/right margins for B&W callouts
  const scale = 4;
  const ox = 190;
  const oy = 56;
  const bw = BOARD_W_MM * scale; // 720
  const bh = BOARD_H_MM * scale; // 500
  const mx = (xmm: number) => ox + xmm * scale;
  const my = (ymm: number) => oy + ymm * scale;

  return (
    <figure className="print-avoid-break flex flex-col gap-3">
      <div className="print-diagram border border-slate-300 dark:border-slate-700 bg-white rounded-[3px] p-3 flex flex-col gap-3">
        {/* Monochrome Plate Header Bar */}
        <div
          dir={isPureAr ? 'rtl' : 'ltr'}
          className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-300 text-slate-900"
        >
          <span className={`text-xs font-semibold ${isPureAr ? 'font-arabic' : 'font-mono'}`}>
            {isPureAr
              ? 'لوحة الدائرة الكاملة (أبيض وأسود · 180 × 125 مم) — المكونات ووظائفها'
              : 'FULL BOARD ORTHOGRAPHIC PLATE (B&W · 180 × 125 mm) — ALL SUBSYSTEMS & INDIVIDUAL ICs'}
          </span>
          <span dir="ltr" className="text-[11px] font-mono text-slate-600 tabular-nums">
            {isPureAr ? 'U1 مدمج مع الساعة · U2–U12 كل شريحة منفردة' : 'Clock Grouped (U1+RC) · U2–U12 Individual'}
          </span>
        </div>

        {/* High-Contrast Black & White Full-Board Blueprint */}
        <div dir="ltr" className="w-full overflow-x-auto print:overflow-visible bg-white">
          <svg
            viewBox="0 0 1100 630"
            className="w-full min-w-[680px] print:min-w-0 h-auto block select-none bg-white"
            role="img"
            aria-label="Black and white annotated orthographic layout of the entire 180x125mm 0/100 BCD counter PCB"
          >
            {/* Outer Board Outline (Black Ink on White) */}
            <rect
              x={ox}
              y={oy}
              width={bw}
              height={bh}
              rx="4"
              fill="#FFFFFF"
              stroke="#0F172A"
              strokeWidth="2"
            />
            <rect
              x={ox + 4}
              y={oy + 4}
              width={bw - 8}
              height={bh - 8}
              rx="2"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="0.7"
            />

            {/* Corner Mounting Holes H1–H4 */}
            {MOUNTING_HOLES.map(([hx, hy], idx) => (
              <g key={`mh-${idx}`}>
                <circle cx={mx(hx)} cy={my(hy)} r="12" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.1" />
                <circle cx={mx(hx)} cy={my(hy)} r="6.4" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
                <text
                  x={mx(hx)}
                  y={my(hy) + (hy < 20 ? 19 : -15)}
                  textAnchor="middle"
                  fontFamily="IBM Plex Mono, monospace"
                  fontSize="8"
                  fontWeight="700"
                  fill="#475569"
                >
                  H{idx + 1}
                </text>
              </g>
            ))}

            {/* Subtle Grayscale B.Cu Copper Traces (Real Routed Geometry) */}
            <g>
              {geometry.segments.map((seg, idx) => (
                <line
                  key={`tr-${idx}`}
                  x1={mx(seg.x1)}
                  y1={my(seg.y1)}
                  x2={mx(seg.x2)}
                  y2={my(seg.y2)}
                  className="diagram-bw-trace"
                  stroke="#CBD5E1"
                  strokeWidth={Math.max(1.2, seg.width * 2.2)}
                  strokeLinecap="round"
                />
              ))}
              {geometry.jumpers.map((j) => (
                <line
                  key={j.id}
                  x1={mx(j.x1)}
                  y1={my(j.y1)}
                  x2={mx(j.x2)}
                  y2={my(j.y2)}
                  className="diagram-bw-jumper"
                  stroke="#94A3B8"
                  strokeWidth="0.85"
                  strokeDasharray="2.5 2.5"
                />
              ))}
            </g>

            {/* Physical Monochrome Component Silhouettes (Exact 1:1 Board Coordinates) */}
            {components.map((comp) => {
              const cx = mx(comp.x);
              const cy = my(comp.y);
              const isHighlighted = highlightRefSet.has(comp.ref);
              const pads = getLocalPads(comp.kind);

              if (comp.kind === 'dip8' || comp.kind === 'dip14' || comp.kind === 'dip16') {
                const count = comp.kind === 'dip8' ? 8 : comp.kind === 'dip14' ? 14 : 16;
                const half = count / 2;
                const w = (half - 1) * 2.54 * scale + 9;
                const h = 7.62 * scale - 4;
                const x0 = cx - 4.5;
                const y0 = cy - h / 2;
                return (
                  <g
                    key={comp.ref}
                    onClick={() => {
                      const found = FULL_BOARD_PARTS.find((p) => p.refs.includes(comp.ref));
                      if (found) setSelectedId(found.id);
                    }}
                    className="cursor-pointer"
                  >
                    {/* DIP IC pins */}
                    {pads.map((p) => (
                      <rect
                        key={`${comp.ref}-${p.pin}`}
                        x={mx(comp.x + p.lx) - 2.6}
                        y={my(comp.y + p.ly) - 2.6}
                        width="5.2"
                        height="5.2"
                        className="diagram-pin"
                        fill={p.pin === '1' ? '#0F172A' : '#E2E8F0'}
                        stroke="#0F172A"
                        strokeWidth="0.8"
                      />
                    ))}
                    {/* Black DIP Body */}
                    <rect
                      x={x0}
                      y={y0}
                      width={w}
                      height={h}
                      rx="1.5"
                      className="diagram-ic-body"
                      fill={isHighlighted ? '#000000' : '#1E293B'}
                      stroke="#0F172A"
                      strokeWidth={isHighlighted ? '2.2' : '1.2'}
                    />
                    {/* Pin-1 Notch */}
                    <path
                      d={`M ${x0},${y0 + h / 2 - 4} A 4,4 0 0,1 ${x0},${y0 + h / 2 + 4}`}
                      fill="#FFFFFF"
                    />
                    <text
                      x={x0 + w / 2}
                      y={cy + 2.5}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="9.5"
                      fontWeight="700"
                      className="diagram-ic-label"
                      fill="#FFFFFF"
                    >
                      {comp.ref} · {comp.value.replace('74HC', '')}
                    </text>
                  </g>
                );
              }

              if (comp.kind === 'seg7') {
                const w = 12.6 * scale;
                const h = 19.0 * scale;
                const x0 = cx - 4.5;
                const y0 = cy - 9.5 * scale;
                return (
                  <g
                    key={comp.ref}
                    onClick={() => setSelectedId('dsp_bank')}
                    className="cursor-pointer"
                  >
                    <rect
                      x={x0}
                      y={y0}
                      width={w}
                      height={h}
                      rx="2"
                      className="diagram-ic-body"
                      fill="#1E293B"
                      stroke="#0F172A"
                      strokeWidth={isHighlighted ? '2.4' : '1.4'}
                    />
                    {/* White 7-segment figure "8" preview inside monochrome display */}
                    <g stroke="#E2E8F0" strokeWidth="2.2" strokeLinecap="round" fill="none">
                      <line x1={x0 + 17} y1={y0 + 18} x2={x0 + 34} y2={y0 + 18} />
                      <line x1={x0 + 35} y1={y0 + 20} x2={x0 + 33} y2={y0 + 36} />
                      <line x1={x0 + 33} y1={y0 + 40} x2={x0 + 31} y2={y0 + 56} />
                      <line x1={x0 + 13} y1={y0 + 58} x2={x0 + 30} y2={y0 + 58} />
                      <line x1={x0 + 14} y1={y0 + 40} x2={x0 + 12} y2={y0 + 56} />
                      <line x1={x0 + 16} y1={y0 + 20} x2={x0 + 14} y2={y0 + 36} />
                      <line x1={x0 + 15} y1={y0 + 38} x2={x0 + 32} y2={y0 + 38} />
                    </g>
                    <circle cx={x0 + 38} cy={y0 + 58} r="2" fill="#FFFFFF" />
                    <text
                      x={x0 + w / 2}
                      y={y0 + 11}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="8.5"
                      fontWeight="700"
                      className="diagram-ic-label"
                      fill="#FFFFFF"
                    >
                      {comp.ref}
                    </text>
                  </g>
                );
              }

              if (comp.kind === 'res_h' || comp.kind === 'diode_h') {
                const span = comp.kind === 'res_h' ? 10.16 * scale : 7.62 * scale;
                return (
                  <g key={comp.ref}>
                    <line x1={cx} y1={cy} x2={cx + span} y2={cy} stroke="#0F172A" strokeWidth="1.2" />
                    <rect
                      x={cx + 5}
                      y={cy - 4.5}
                      width={span - 10}
                      height="9"
                      rx="1"
                      fill={comp.kind === 'diode_h' ? '#334155' : '#F1F5F9'}
                      stroke="#0F172A"
                      strokeWidth="1"
                    />
                    <text
                      x={cx + span / 2}
                      y={cy - 6.5}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="6.8"
                      fontWeight="600"
                      fill="#0F172A"
                    >
                      {comp.ref}
                    </text>
                  </g>
                );
              }

              if (comp.kind === 'res_v' || comp.kind === 'diode_v') {
                const span = comp.kind === 'res_v' ? 10.16 * scale : 7.62 * scale;
                const isArrayRes = /^R([9]|[1][0-9]|[2][0-9])$/.test(comp.ref);
                return (
                  <g key={comp.ref}>
                    <line x1={cx} y1={cy} x2={cx} y2={cy + span} stroke="#0F172A" strokeWidth="1.1" />
                    <rect
                      x={cx - 4}
                      y={cy + 5}
                      width="8"
                      height={span - 10}
                      rx="1"
                      fill={comp.kind === 'diode_v' ? '#334155' : '#F1F5F9'}
                      stroke="#0F172A"
                      strokeWidth="0.95"
                    />
                    {!isArrayRes && (
                      <text
                        x={cx}
                        y={cy - 3}
                        textAnchor="middle"
                        fontFamily="IBM Plex Mono, monospace"
                        fontSize="6.5"
                        fontWeight="600"
                        fill="#0F172A"
                      >
                        {comp.ref}
                      </text>
                    )}
                  </g>
                );
              }

              if (comp.kind === 'btn4') {
                return (
                  <g key={comp.ref}>
                    <rect
                      x={cx - 4}
                      y={cy - 4}
                      width={6.35 * scale + 8}
                      height={5.08 * scale + 8}
                      rx="2"
                      fill="#F1F5F9"
                      stroke="#0F172A"
                      strokeWidth="1.3"
                    />
                    <circle
                      cx={cx + 3.175 * scale}
                      cy={cy + 2.54 * scale}
                      r="7.5"
                      fill="#0F172A"
                    />
                    <text
                      x={cx + 3.175 * scale}
                      y={cy - 6.5}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="7.2"
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      {comp.ref}
                    </text>
                  </g>
                );
              }

              if (comp.kind === 'sw3' || comp.kind === 'pot3') {
                return (
                  <g key={comp.ref}>
                    <rect
                      x={cx - 5}
                      y={cy - 7}
                      width={5.08 * scale + 10}
                      height="14"
                      rx="1.5"
                      fill={comp.kind === 'pot3' ? '#E2E8F0' : '#0F172A'}
                      stroke="#0F172A"
                      strokeWidth="1.2"
                    />
                    {comp.kind === 'pot3' && (
                      <circle cx={cx + 2.54 * scale} cy={cy} r="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
                    )}
                    <text
                      x={cx + 2.54 * scale}
                      y={cy - 10}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="7.2"
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      {comp.ref}
                    </text>
                  </g>
                );
              }

              if (comp.kind === 'barrel') {
                return (
                  <g key={comp.ref}>
                    <rect
                      x={cx - 32}
                      y={cy - 14}
                      width="42"
                      height="36"
                      rx="2"
                      className="diagram-ic-body"
                      fill="#1E293B"
                      stroke="#0F172A"
                      strokeWidth="1.4"
                    />
                    <text
                      x={cx - 11}
                      y={cy + 6}
                      textAnchor="middle"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="8.5"
                      fontWeight="700"
                      className="diagram-ic-label"
                      fill="#FFFFFF"
                    >
                      J1 5V
                    </text>
                  </g>
                );
              }

              if (comp.kind === 'fuse') {
                return (
                  <g key={comp.ref}>
                    <rect x={cx - 4} y={cy - 6} width={5.08 * scale + 8} height="12" rx="4" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.2" />
                    <text x={cx + 2.54 * scale} y={cy - 8.5} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="7.2" fontWeight="700" fill="#0F172A">
                      {comp.ref}
                    </text>
                  </g>
                );
              }

              if (comp.kind === 'led') {
                return (
                  <g key={comp.ref}>
                    <circle cx={cx + 1.27 * scale} cy={cy} r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.4" />
                    <circle cx={cx + 1.27 * scale} cy={cy} r="2.8" fill="#0F172A" />
                    <text x={cx + 1.27 * scale} y={cy - 9.5} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="6.8" fontWeight="700" fill="#0F172A">
                      {comp.ref}
                    </text>
                  </g>
                );
              }

              // cap_elec / cap_cer
              const isElec = comp.kind === 'cap_elec';
              return (
                <g key={comp.ref}>
                  {isElec ? (
                    <circle cx={cx + 1.27 * scale} cy={cy} r="8.5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.3" />
                  ) : (
                    <rect x={cx - 2} y={cy - 4} width={2.54 * scale + 4} height="8" rx="3" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1" />
                  )}
                  <text
                    x={cx + 1.27 * scale}
                    y={cy + (isElec ? 16 : -6)}
                    textAnchor="middle"
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize="6.4"
                    fontWeight="600"
                    fill="#334155"
                  >
                    {comp.ref}
                  </text>
                </g>
              );
            })}

            {/* Zone Outlines & Interactive Monochrome Selection Boxes */}
            {FULL_BOARD_PARTS.map((part) => {
              const [bx, by, bwidth, bheight] = part.boxMm;
              const isSelected = part.id === selectedId;
              return (
                <g key={`zone-${part.id}`}>
                  <rect
                    x={mx(bx)}
                    y={my(by)}
                    width={bwidth * scale}
                    height={bheight * scale}
                    rx="2"
                    fill="none"
                    stroke={isSelected ? '#000000' : part.group === 'clock' ? '#0F172A' : '#64748B'}
                    strokeWidth={isSelected ? '2' : part.group === 'clock' ? '1.35' : '0.85'}
                    strokeDasharray={part.group === 'ic' && !isSelected ? 'none' : '4 2.5'}
                    strokeOpacity={part.group === 'ic' && !isSelected ? 0 : 0.9}
                    onClick={() => setSelectedId(part.id)}
                    className="cursor-pointer"
                  />

                  {/* Crisp Outer Callouts with Leader Lines */}
                  {part.callout && (() => {
                    const ax = mx(part.callout.anchorMm[0]);
                    const ay = my(part.callout.anchorMm[1]);
                    const lx = mx(part.callout.labelPosMm[0]);
                    const ly = my(part.callout.labelPosMm[1]);
                    const textAnchor =
                      part.callout.side === 'left'
                        ? 'end'
                        : part.callout.side === 'right'
                          ? 'start'
                          : 'middle';
                    const badgeText =
                      part.id === 'clock_block'
                        ? '[CLK] Clock (U1 NE555P+RC)'
                        : part.id === 'pwr_rail'
                          ? '[PWR] 5V Entry, F1, SW1, D3'
                          : part.id === 'dsp_bank'
                            ? '[DSP] 3× 5161AS (000–100)'
                            : part.id === 'res_array'
                              ? '[RES] 21× 330Ω'
                              : part.id === 'stretch_net'
                                ? '[STR] 1µs Stretchers'
                                : part.id === 'btn_inputs'
                                  ? '[BTN] Step & POR'
                                  : part.id === 'sw_mode_dir'
                                    ? '[SW] SW2 / SW3'
                                    : part.id === 'byp_caps'
                                      ? '[BYP] 12× 100nF'
                                      : `[${part.badge}] ${part.badge === 'U7' ? '74HC08' : part.badge === 'U8' ? '74HC04' : '74HC32'}`;
                    return (
                      <g onClick={() => setSelectedId(part.id)} className="cursor-pointer">
                        <line x1={ax} y1={ay} x2={lx} y2={ly} stroke="#0F172A" strokeWidth={isSelected ? '1.6' : '1.05'} />
                        <circle cx={ax} cy={ay} r="2.3" className="diagram-dot" fill="#0F172A" />
                        <text
                          x={lx + (part.callout.side === 'left' ? -4 : part.callout.side === 'right' ? 4 : 0)}
                          y={ly + (part.callout.side === 'top' ? -5 : part.callout.side === 'bottom' ? 11 : 3)}
                          textAnchor={textAnchor}
                          fontFamily="IBM Plex Mono, monospace"
                          fontSize="8.8"
                          fontWeight={isSelected ? '700' : '600'}
                          fill="#0F172A"
                        >
                          {badgeText}
                        </text>
                      </g>
                    );
                  })()}
                </g>
              );
            })}

            {/* On-Board IC Index Tag Badges Above U2, U3, U10–U12, U4–U6 */}
            {[
              { ref: 'U3', x: 65, y: 40.5, label: '[U3] 74HC157 Mux', id: 'ic_u3' },
              { ref: 'U2', x: 60.5, y: 68.5, label: '[U2] 74HC14 Schmitt', id: 'ic_u2' },
              { ref: 'U12', x: 99, y: 55.2, label: '[U12] 4511 (100s)', id: 'ic_u12' },
              { ref: 'U11', x: 127, y: 55.2, label: '[U11] 4511 (10s)', id: 'ic_u11' },
              { ref: 'U10', x: 155, y: 55.2, label: '[U10] 4511 (1s)', id: 'ic_u10' },
              { ref: 'U6', x: 99, y: 77.2, label: '[U6] 74HC192 (100s)', id: 'ic_u6' },
              { ref: 'U5', x: 127, y: 77.2, label: '[U5] 74HC192 (10s)', id: 'ic_u5' },
              { ref: 'U4', x: 155, y: 77.2, label: '[U4] 74HC192 (1s)', id: 'ic_u4' },
            ].map((tag) => {
              const activeTag = selectedId === tag.id;
              return (
                <g key={tag.ref} onClick={() => setSelectedId(tag.id)} className="cursor-pointer">
                  <rect
                    x={mx(tag.x) - 42}
                    y={my(tag.y) - 9}
                    width="84"
                    height="12"
                    rx="1.5"
                    className="diagram-tag-rect"
                    fill={activeTag ? '#0F172A' : '#FFFFFF'}
                    stroke="#0F172A"
                    strokeWidth={activeTag ? '1.3' : '0.8'}
                  />
                  <text
                    x={mx(tag.x)}
                    y={my(tag.y) - 0.5}
                    textAnchor="middle"
                    fontFamily="IBM Plex Mono, monospace"
                    fontSize="7.4"
                    fontWeight="700"
                    fill={activeTag ? '#FFFFFF' : '#0F172A'}
                  >
                    {tag.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Component Detail Banner (B&W Archival Bar) */}
        <div
          dir={isPureAr ? 'rtl' : 'ltr'}
          className="no-print border border-slate-300 bg-slate-50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-900"
        >
          <div className="flex flex-col gap-0.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-mono font-bold px-1.5 py-0.5 bg-slate-900 text-white text-[10.5px]">
                {activePart.badge}
              </span>
              <span className={`font-semibold ${isPureAr ? 'font-arabic' : ''}`}>
                {isPureAr ? activePart.nameAr : activePart.nameEn}
              </span>
            </div>
            <p className={`text-slate-700 leading-snug ${isPureAr ? 'font-arabic' : ''}`}>
              {isPureAr ? activePart.roleAr : activePart.roleEn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSpotlightRefs(activePart.refs, activePart.nameEn)}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-400 text-slate-900 hover:bg-slate-900 hover:text-white transition-colors font-mono text-[11px] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-3 h-3" />
            <span>{isPureAr ? 'تحديد على اللوحة' : 'Spotlight on PCB'}</span>
          </button>
        </div>

        {/* Complete Black & White Part Functionality Summary Table (All Board Zones + U2–U12 Individual + Clock Exception) */}
        <div className="overflow-x-auto print:overflow-visible border-t border-slate-300 pt-2">
          <table className="w-full text-start border-collapse text-xs text-slate-900" dir={isPureAr ? 'rtl' : 'ltr'}>
            <thead className="bg-slate-100 border-b border-slate-300">
              <tr className="text-[11px] font-mono text-slate-700">
                <th className="py-2 px-2 font-semibold whitespace-nowrap">{isPureAr ? 'الرمز' : 'Tag'}</th>
                <th className="py-2 px-2 font-semibold">{isPureAr ? 'الجزء / الشريحة' : 'Board Section / Individual IC'}</th>
                {!compact && (
                  <th className="py-2 px-2 font-semibold">{isPureAr ? 'ملخص الوظيفة' : 'Summarized Functionality'}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {FULL_BOARD_PARTS.map((part) => {
                const isSelected = part.id === selectedId;
                return (
                  <tr
                    key={`sum-${part.id}`}
                    onClick={() => setSelectedId(part.id)}
                    className={`cursor-pointer align-top transition-colors ${
                      isSelected ? 'bg-slate-200/75' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2 px-2 font-mono font-bold whitespace-nowrap tabular-nums text-slate-900">
                      [{part.badge}]
                    </td>
                    <td className="py-2 px-2">
                      {showEn && (
                        <div dir="ltr" className="font-medium text-slate-900">
                          {part.nameEn}
                        </div>
                      )}
                      {showAr && (
                        <div dir="rtl" className={`font-arabic ${showEn ? 'text-slate-600 mt-0.5' : 'font-medium text-slate-900'}`}>
                          {part.nameAr}
                        </div>
                      )}
                      {compact && (
                        <div className={`text-[11px] text-slate-600 mt-1 ${isPureAr ? 'font-arabic text-right' : ''}`} dir={isPureAr ? 'rtl' : 'ltr'}>
                          {isPureAr ? part.roleAr : part.roleEn}
                        </div>
                      )}
                    </td>
                    {!compact && (
                      <td className="py-2 px-2 text-slate-700 leading-relaxed">
                        {showEn && <div dir="ltr">{part.roleEn}</div>}
                        {showAr && (
                          <div dir="rtl" className={`font-arabic ${showEn ? 'text-slate-600 mt-0.5' : ''}`}>
                            {part.roleAr}
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="font-mono">
          Fig. 1.0 — Full-board monochrome orthographic blueprint (180 × 125 mm) labeling all board subsystems, the grouped Clock stage (U1 + RC), and every individual logic/counter/decoder IC (U2–U12).
        </span>
        {isPureAr && (
          <span dir="rtl" className="font-arabic">
            شكل 1.0 — مخطط أبيض وأسود كامل للوحة (180 × 125 مم) يوضّح كل أجزاء الدائرة ووظائفها، مع تجميع مرحلة الساعة (U1) وإفراد كل شريحة من U2 إلى U12.
          </span>
        )}
      </figcaption>
    </figure>
  );
};

