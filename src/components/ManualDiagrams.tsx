import React, { useRef, useState } from 'react';
import { RotateCcw, Upload } from 'lucide-react';

const CUSTOM_ACADEMY_LOGO_KEY = 'bcd_modern_academy_logo_v1';
const OFFICIAL_ACADEMY_LOGO_URL = 'https://eng.modern-academy.edu.eg/themes/mti/images/logo32.png';

interface EmblemSlotProps {
  isPureAr: boolean;
}

/**
 * Architectural Institutional Emblem Slot
 * Loads the official Modern Academy logo (with instant offline SVG seal fallback)
 * and lets the author/student upload & persist a custom high-res emblem directly.
 */
export const ModernAcademyEmblemSlot: React.FC<EmblemSlotProps> = ({ isPureAr }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [customLogo, setCustomLogo] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(CUSTOM_ACADEMY_LOGO_KEY);
    } catch {
      return null;
    }
  });
  const [remoteFailed, setRemoteFailed] = useState<boolean>(false);

  const activeSrc = customLogo || (!remoteFailed ? OFFICIAL_ACADEMY_LOGO_URL : null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomLogo(reader.result);
        setRemoteFailed(false);
        try {
          window.localStorage.setItem(CUSTOM_ACADEMY_LOGO_KEY, reader.result);
        } catch {
          // Ignore storage quota errors
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetLogo = () => {
    setCustomLogo(null);
    setRemoteFailed(false);
    try {
      window.localStorage.removeItem(CUSTOM_ACADEMY_LOGO_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0">
      <div
        className="w-[82px] h-[82px] border border-slate-300 dark:border-slate-700/90 bg-slate-50 dark:bg-[#0B0E14] rounded-[3px] flex items-center justify-center p-2 overflow-hidden relative print-surface"
        title="Modern Academy for Engineering & Technology"
      >
        {activeSrc ? (
          <img
            src={activeSrc}
            alt="Modern Academy for Engineering and Technology emblem"
            referrerPolicy="no-referrer"
            onError={() => {
              if (!customLogo) setRemoteFailed(true);
            }}
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <svg
            viewBox="0 0 64 64"
            className="w-full h-full text-slate-700 dark:text-slate-300 print-ink"
            aria-label="Modern Academy Engineering Seal"
          >
            <rect
              x="4"
              y="4"
              width="56"
              height="56"
              rx="2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.45"
            />
            <polygon
              points="32,10 50,20 50,42 32,54 14,42 14,20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <line x1="20" y1="26" x2="44" y2="26" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
            <text
              x="32"
              y="36.5"
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="12"
              fontWeight="700"
              fill="currentColor"
            >
              MA
            </text>
            <text
              x="32"
              y="46"
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
              fontSize="5.5"
              letterSpacing="0.8"
              fill="currentColor"
              opacity="0.72"
            >
              ENG · TECH
            </text>
          </svg>
        )}
      </div>

      <div className="no-print flex items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1 text-[10.5px] font-mono text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-2.5 h-2.5 shrink-0" />
          <span>{isPureAr ? 'تغيير الشعار' : 'Replace Logo'}</span>
        </button>

        {customLogo && (
          <button
            type="button"
            onClick={handleResetLogo}
            title={isPureAr ? 'استعادة الشعار الرسمي' : 'Restore official logo'}
            className="inline-flex items-center gap-0.5 text-[10.5px] font-mono text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Upload Modern Academy logo image"
      />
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
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 overflow-x-auto"
      >
        <svg viewBox="0 0 820 198" className="w-full min-w-[660px] h-auto block select-none">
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
            className="diagram-line stroke-slate-300 dark:stroke-slate-700"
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
                className="diagram-muted fill-slate-400 dark:fill-slate-500 group-hover:fill-amber-600"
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
            className="fill-slate-50 dark:fill-[#0A0D14]"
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
        className="print-diagram border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0A0D14] rounded-[3px] p-3 overflow-x-auto"
      >
        <svg viewBox="0 0 820 218" className="w-full min-w-[660px] h-auto block select-none">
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
          <line x1="48" y1="50" x2="386" y2="50" className="diagram-line stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" strokeWidth="0.9" />
          <line x1="48" y1="92" x2="386" y2="92" className="diagram-line stroke-slate-300 dark:stroke-slate-700" strokeDasharray="3 3" strokeWidth="0.9" />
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
              className="diagram-line stroke-slate-200 dark:stroke-slate-800"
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
            className="fill-amber-500/10 dark:fill-amber-400/10"
          />
          <line x1="466" y1="54" x2="800" y2="54" className="stroke-amber-600/70 dark:stroke-amber-400/70" strokeDasharray="3 3" strokeWidth="0.9" />
          <line x1="466" y1="88" x2="800" y2="88" className="stroke-amber-600/70 dark:stroke-amber-400/70" strokeDasharray="3 3" strokeWidth="0.9" />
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
            className="diagram-line stroke-slate-400 dark:stroke-slate-500"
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
          <line x1="533" y1="88" x2="533" y2="178" className="diagram-line stroke-slate-200 dark:stroke-slate-800" strokeDasharray="2 2" strokeWidth="0.8" />
          <line x1="704" y1="54" x2="704" y2="178" className="diagram-line stroke-slate-200 dark:stroke-slate-800" strokeDasharray="2 2" strokeWidth="0.8" />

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
        className="fill-slate-700 dark:fill-slate-300"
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
              className="fill-slate-200 dark:fill-slate-700 stroke-slate-600 dark:stroke-slate-400"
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
              className="fill-slate-200 dark:fill-slate-700 stroke-slate-600 dark:stroke-slate-400"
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
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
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
