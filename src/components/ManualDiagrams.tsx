import React, { useMemo, useState } from 'react';
import { ArrowRight, Crosshair } from 'lucide-react';
import { type CircuitState, toBcdBits } from '../engine/circuitEngine';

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
  role?: 'pwr' | 'gnd' | 'clk' | 'ctrl' | 'data';
}

interface DipSpec {
  id: string;
  part: string;
  designators: string;
  pkg: string;
  titleEn: string;
  leftPins: DipPinDef[];
  rightPins: DipPinDef[]; // top-to-bottom visually on right side (16 down to 9, or 8 down to 5)
}

const DIP_SPECS: DipSpec[] = [
  {
    id: '74hc192',
    part: '74HC192N',
    designators: 'U4, U5, U6',
    pkg: 'DIP-16',
    titleEn: 'Presettable Synchronous BCD Up/Down Counter',
    leftPins: [
      { pin: 1, name: 'P1 (0)', role: 'data' },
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
      { pin: 15, name: 'P0 (U6=1)', role: 'data' },
      { pin: 14, name: 'MR (RST)', role: 'ctrl' },
      { pin: 13, name: '/TCD', role: 'clk' },
      { pin: 12, name: '/TCU', role: 'clk' },
      { pin: 11, name: '/PL (LOAD)', role: 'ctrl' },
      { pin: 10, name: 'P2 (0)', role: 'data' },
      { pin: 9, name: 'P3 (0)', role: 'data' },
    ],
  },
  {
    id: '74hc4511',
    part: '74HC4511N',
    designators: 'U10, U11, U12',
    pkg: 'DIP-16',
    titleEn: 'BCD-to-7-Segment Latch/Decoder/Driver',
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
  },
  {
    id: 'ne555',
    part: 'NE555P',
    designators: 'U1',
    pkg: 'DIP-8',
    titleEn: 'Astable Precision RC Clock Oscillator',
    leftPins: [
      { pin: 1, name: 'GND', role: 'gnd' },
      { pin: 2, name: 'TRIG (C3)', role: 'clk' },
      { pin: 3, name: 'OUT (CLK)', role: 'clk' },
      { pin: 4, name: 'RST (5V)', role: 'ctrl' },
    ],
    rightPins: [
      { pin: 8, name: 'VCC (+5V)', role: 'pwr' },
      { pin: 7, name: 'DISCH', role: 'ctrl' },
      { pin: 6, name: 'THRES (C3)', role: 'clk' },
      { pin: 5, name: 'CV (C4)', role: 'data' },
    ],
  },
];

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
        return (
          <g key={`lp-${p.pin}`}>
            <rect
              x={bodyX - 10}
              y={y - 3.5}
              width="10"
              height="7"
              className="diagram-pin fill-slate-200 dark:fill-slate-700 stroke-slate-600 dark:stroke-slate-400"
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
        return (
          <g key={`rp-${p.pin}`}>
            <rect
              x={bodyX + bodyW}
              y={y - 3.5}
              width="10"
              height="7"
              className="diagram-pin fill-slate-200 dark:fill-slate-700 stroke-slate-600 dark:stroke-slate-400"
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
}

/**
 * Fig. 4.1 — DIP Package Pinout Drawings (Top View)
 */
export const DipPinoutGallery: React.FC<DipPinoutGalleryProps> = ({
  compact = false,
  onSpotlightRefs,
  isPureAr,
}) => {
  const [selectedId, setSelectedId] = useState<string>('74hc192');
  const selected = DIP_SPECS.find((d) => d.id === selectedId) ?? DIP_SPECS[0];

  const handleSpotlight = (spec: DipSpec) => {
    const refs = spec.designators.split(',').map((s) => s.trim()).filter(Boolean);
    onSpotlightRefs(refs, `${spec.designators} (${spec.part})`);
  };

  return (
    <figure className="print-avoid-break flex flex-col gap-2">
      <div
        dir="ltr"
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 flex flex-col gap-3"
      >
        {/* Interactive Single-IC Screen Inspector */}
        <div className="print:hidden flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <div className="inline-flex flex-wrap items-center gap-1 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 p-0.5 rounded-[2px]">
              {DIP_SPECS.map((spec) => {
                const active = spec.id === selected.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setSelectedId(spec.id)}
                    className={`px-2.5 py-1 text-[11px] font-mono rounded-[1px] transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {spec.part} ({spec.pkg})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => handleSpotlight(selected)}
              className="text-[11px] font-mono text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              Highlight {selected.designators} on PCB →
            </button>
          </div>

          <div className={`grid gap-4 items-center ${compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[1.25fr_1fr]'}`}>
            <div className="max-w-[340px] w-full mx-auto">
              <DipPackageSvg spec={selected} />
            </div>

            <div className="flex flex-col gap-2 text-xs font-mono border-t md:border-t-0 md:border-s border-slate-200 dark:border-slate-800 pt-3 md:pt-0 md:ps-4">
              <div className="text-slate-900 dark:text-slate-100 font-semibold">
                {selected.part} · {selected.pkg}
              </div>
              <div className="font-sans text-slate-600 dark:text-slate-400 leading-relaxed">
                {selected.titleEn}
              </div>
              <div className="pt-1 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-1 text-[11px] text-slate-600 dark:text-slate-400">
                <span>
                  <strong className="text-slate-900 dark:text-slate-200">Ref:</strong> {selected.designators}
                </span>
                {selected.id === '74hc192' && (
                  <>
                    <span>
                      <strong className="text-amber-700 dark:text-amber-400">Clock Rule:</strong> Idle unused clock HIGH (+5V)
                    </span>
                    <span>
                      <strong className="text-amber-700 dark:text-amber-400">Preset 100:</strong> U6.P0=5V; all other P=0V
                    </span>
                  </>
                )}
                {selected.id === '74hc4511' && (
                  <>
                    <span>
                      <strong className="text-amber-700 dark:text-amber-400">Latch Control:</strong> LE=GND (Transparent), /LT=/BI=5V
                    </span>
                    <span>
                      <strong className="text-amber-700 dark:text-amber-400">Output Drive:</strong> 330Ω series to 5161AS CC
                    </span>
                  </>
                )}
                {selected.id === 'ne555' && (
                  <>
                    <span>
                      <strong className="text-amber-700 dark:text-amber-400">Sweep:</strong> R2=R3=3.3kΩ, RV1=0–100kΩ, C3=15µF
                    </span>
                    <span>
                      <strong className="text-amber-700 dark:text-amber-400">Decoupling:</strong> C4=10nF on Pin 5 CV
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Print-Only Complete 3-Column DIP Package Blueprint Grid */}
        <div className="hidden print:grid print:grid-cols-3 print:gap-3 print:items-start">
          {DIP_SPECS.map((spec) => (
            <div
              key={`print-${spec.id}`}
              className="border border-slate-300 rounded-[2px] p-2 flex flex-col gap-1.5 bg-white"
            >
              <div className="border-b border-slate-300 pb-1 flex items-baseline justify-between gap-1 font-mono text-[9.5px] font-bold text-slate-900">
                <span>{spec.part}</span>
                <span className="text-slate-600 font-normal">{spec.pkg}</span>
              </div>
              <DipPackageSvg spec={spec} />
              <div className="border-t border-slate-200 pt-1 text-[8.5px] font-mono text-slate-700 leading-snug">
                <div>Ref: {spec.designators}</div>
                {spec.id === '74hc192' && <div>Idle clock HIGH · U6.P0=5V</div>}
                {spec.id === '74hc4511' && <div>LE=GND · /LT=/BI=5V · 330Ω</div>}
                {spec.id === 'ne555' && <div>C3=15µF · C4=10nF · 0.46–9.7Hz</div>}
              </div>
            </div>
          ))}
        </div>
      </div>

      <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
        <span dir="ltr" className="font-mono">
          Fig. 4.1 — Top-view DIP package pinouts (notch up, Pin 1 top-left) for primary counter, decoder, and clock ICs.
        </span>
        {isPureAr && (
          <span dir="rtl" className="font-arabic">
            شكل 4.1 — مخطط أطراف الشرائح (منظور علوي، التجويف لأعلى والطرف 1 أعلى اليسار).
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
