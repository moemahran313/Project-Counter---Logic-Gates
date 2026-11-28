import React from 'react';
import { CircuitState, DerivedSignals, SignalState } from '../engine/circuitEngine';
import type { UiLocale } from '../utils/i18n';

interface LogicProbeViewProps {
  state: CircuitState;
  signals: DerivedSignals;
  locale?: UiLocale;
}

function fmtSig(s: SignalState): { label: string; cls: string } {
  switch (s) {
    case 'HIGH':
      return { label: '5.00V HIGH', cls: 'text-red-600 dark:text-red-400' };
    case 'LOW':
      return { label: '0.00V LOW', cls: 'text-blue-700 dark:text-blue-400' };
    case 'CLK':
      return { label: 'PULSE', cls: 'text-amber-700 dark:text-yellow-300' };
    default:
      return { label: '0.00V OFF', cls: 'text-slate-500' };
  }
}

export const LogicProbeView: React.FC<LogicProbeViewProps> = ({ state, signals, locale = 'en' }) => {
  const isAr = locale === 'ar';
  const countNum = state.hundreds * 100 + state.tens * 10 + state.units;

  const icCards: Array<{
    ref: string;
    part: string;
    roleEn: string;
    roleAr: string;
    pins: Array<{ p: string; net: string; sig: SignalState }>;
  }> = [
    {
      ref: 'U1',
      part: 'NE555P',
      roleEn: 'Astable Auto Clock Oscillator',
      roleAr: 'مذبذب الساعة التلقائي الحر',
      pins: [
        { p: 'Pin 3 (OUT)', net: 'CLK_AUTO', sig: signals.clkAuto },
        { p: 'Pin 5 (CONT)', net: 'C4 10nF→GND', sig: state.powerOn ? 'HIGH' : 'OFF' },
        { p: 'Freq / RV1', net: `${state.freqHz.toFixed(1)} Hz / ${signals.rv1Kohm} kΩ`, sig: signals.vcc },
      ],
    },
    {
      ref: 'U2',
      part: '74HC14N',
      roleEn: 'Schmitt Debounce & 1 µs Pulse Stretcher',
      roleAr: 'بوابات شميت لإزالة الارتداد وإطالة النبضة',
      pins: [
        { p: 'Pin 2 (1Y)', net: 'CLK_MANUAL', sig: signals.clkManual },
        { p: 'Pin 4 (2Y)', net: 'RST_PULSE', sig: signals.rstPulse },
        { p: 'Pin 8 (4Y)', net: 'MR_AUTO', sig: signals.mrAuto },
        { p: 'Pin 10 (5Y)', net: '/PL_ALL', sig: signals.plAll },
      ],
    },
    {
      ref: 'U3',
      part: '74HC157N',
      roleEn: '2-to-1 Clock Multiplexer (SW2)',
      roleAr: 'موزّع اختيار الساعة التلقائية واليدوية',
      pins: [
        { p: 'Pin 1 (S)', net: 'MODE_SEL', sig: signals.modeSel },
        { p: 'Pin 2 (1A)', net: 'CLK_MANUAL', sig: signals.clkManual },
        { p: 'Pin 3 (1B)', net: 'CLK_AUTO', sig: signals.clkAuto },
        { p: 'Pin 4 (1Y)', net: 'CLK_MAIN', sig: signals.clkMain },
      ],
    },
    {
      ref: 'U7',
      part: '74HC08N',
      roleEn: 'Quad AND · Direction Gate & 101 Detector',
      roleAr: 'بوابات AND لتوجيه العدّ واكتشاف 101',
      pins: [
        { p: 'Pin 3 (1Y)', net: 'CLK_UP_RAW', sig: signals.cpuIn === 'CLK' ? 'CLK' : state.powerOn ? 'LOW' : 'OFF' },
        { p: 'Pin 6 (2Y)', net: 'CLK_DN_RAW', sig: signals.cpdIn === 'CLK' ? 'CLK' : state.powerOn ? 'LOW' : 'OFF' },
        { p: 'Pin 8 (3Y)', net: 'H_IS_1 (H0·/H3)', sig: state.powerOn ? (state.hundreds === 1 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 11 (4Y)', net: 'OVER_100 (H1·U0)', sig: signals.over100 },
      ],
    },
    {
      ref: 'U8',
      part: '74HC04N',
      roleEn: 'Hex Inverter · Idle-HIGH Clocks & /H_Q3',
      roleAr: 'عاكس سداسي لتأمين نبضات CPU/CPD ومنع خطأ 999',
      pins: [
        { p: 'Pin 2 (1Y)', net: '/DIR_SEL', sig: signals.dirSelInv },
        { p: 'Pin 4 (2Y)', net: 'CPU_IN → U4:5', sig: signals.cpuIn },
        { p: 'Pin 6 (3Y)', net: 'CPD_IN → U4:4', sig: signals.cpdIn },
        { p: 'Pin 8 (4Y)', net: '/H_Q3 → U7:10', sig: state.powerOn ? (signals.under0 === 'HIGH' ? 'LOW' : 'HIGH') : 'OFF' },
      ],
    },
    {
      ref: 'U9',
      part: '74HC32N',
      roleEn: 'Quad OR · Master Reset Merge',
      roleAr: 'بوابة OR لدمج التصفير اليدوي وتصفير الالتفاف',
      pins: [
        { p: 'Pin 1 (1A)', net: 'MR_AUTO', sig: signals.mrAuto },
        { p: 'Pin 2 (1B)', net: 'RST_PULSE', sig: signals.rstPulse },
        { p: 'Pin 3 (1Y)', net: 'MR_ALL → U4–U6', sig: signals.mrAll },
      ],
    },
    {
      ref: 'U4',
      part: '74HC192N',
      roleEn: `Units Decade Counter (Digit = ${state.powerOn ? state.units : '-'})`,
      roleAr: `عدّاد الآحاد العشري (القيمة = ${state.powerOn ? state.units : '-'})`,
      pins: [
        { p: 'Q3..Q0', net: signals.uBits.map((b) => (b ? '1' : '0')).reverse().join(''), sig: state.powerOn ? (state.units > 0 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 12 (/TCU)', net: 'U4_TCU → U5:5', sig: signals.u4Tcu },
        { p: 'Pin 13 (/TCD)', net: 'U4_TCD → U5:4', sig: signals.u4Tcd },
        { p: 'Preset D3..D0', net: '0000 (GND)', sig: signals.gnd },
      ],
    },
    {
      ref: 'U5',
      part: '74HC192N',
      roleEn: `Tens Decade Counter (Digit = ${state.powerOn ? state.tens : '-'})`,
      roleAr: `عدّاد العشرات العشري (القيمة = ${state.powerOn ? state.tens : '-'})`,
      pins: [
        { p: 'Q3..Q0', net: signals.tBits.map((b) => (b ? '1' : '0')).reverse().join(''), sig: state.powerOn ? (state.tens > 0 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 12 (/TCU)', net: 'U5_TCU → U6:5', sig: signals.u5Tcu },
        { p: 'Pin 13 (/TCD)', net: 'U5_TCD → U6:4', sig: signals.u5Tcd },
        { p: 'Preset D3..D0', net: '0000 (GND)', sig: signals.gnd },
      ],
    },
    {
      ref: 'U6',
      part: '74HC192N',
      roleEn: `Hundreds Decade Counter (Digit = ${state.powerOn ? state.hundreds : '-'})`,
      roleAr: `عدّاد المئات العشري (القيمة = ${state.powerOn ? state.hundreds : '-'})`,
      pins: [
        { p: 'Q3..Q0', net: signals.hBits.map((b) => (b ? '1' : '0')).reverse().join(''), sig: state.powerOn ? (state.hundreds > 0 ? 'HIGH' : 'LOW') : 'OFF' },
        { p: 'Pin 14 (MR)', net: 'MR_ALL', sig: signals.mrAll },
        { p: 'Pin 11 (/PL)', net: '/PL_ALL', sig: signals.plAll },
        { p: 'Preset D3..D0', net: '0001 (D0=VCC)', sig: signals.vcc },
      ],
    },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col gap-6 sm:gap-8 ${isAr ? 'font-arabic' : ''}`}
    >
      {/* Swiss Industrial Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="flex flex-col gap-1.5">
          <span className={`type-micro text-amber-700 dark:text-amber-400 ${isAr ? 'font-arabic' : ''}`}>
            {isAr ? 'فحص الإشارات المباشرة · 74HC CMOS' : 'Real-Time Telemetry · 74HC CMOS'}
          </span>
          <h1 className="type-page-title text-slate-900 dark:text-slate-100">
            {isAr ? 'فاحص المنطق الحي ومعمارية التوقيت' : 'Live IC Logic Probe & Timing Architecture'}
          </h1>
          <p className="type-body text-slate-600 dark:text-slate-400 max-w-2xl">
            {isAr ? (
              <>
                قراءة فورية لمستويات الجهد على جميع أطراف الشرائح المنفصلة مع توثيق آلية قفل الحدود{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">000–100</span> الخالية من سباق الإشارات.
              </>
            ) : (
              'Real-time pin logic levels across all discrete 74HC ICs with silicon-verified 0–100 boundary interlock diagnostics.'
            )}
          </p>
        </div>

        {/* Hairline Key-Value Telemetry Strip */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300" dir="ltr">
          <span>
            COUNT <strong className="text-amber-700 dark:text-amber-400 text-base ms-1">{state.powerOn ? String(countNum).padStart(3, '0') : 'OFF'}</strong>
          </span>
          <span className="hairline-sep" aria-hidden="true" />
          <span>MODE {state.modeAuto ? 'AUTO' : 'MANUAL'}</span>
          <span className="hairline-sep" aria-hidden="true" />
          <span>DIR {state.dirUp ? 'UP' : 'DOWN'}</span>
        </div>
      </div>

      {/* Live IC State Grid (Hairline Matrix, Zero Pill Bloat) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {icCards.map((ic) => (
          <div key={ic.ref} className="min-w-0 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-md p-4 sm:p-5 flex flex-col gap-3 shadow-2xs dark:shadow-none">
            <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800/80" dir="ltr">
              <div className="flex items-center gap-2 font-mono text-sm min-w-0">
                <span className="font-semibold text-amber-700 dark:text-amber-400 shrink-0">{ic.ref}</span>
                <span className="hairline-sep" aria-hidden="true" />
                <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{ic.part}</span>
              </div>
            </div>
            <p className={`text-xs text-slate-600 dark:text-slate-400 ${isAr ? 'leading-[1.8]' : 'leading-relaxed'}`}>
              {isAr ? ic.roleAr : ic.roleEn}
            </p>
            <div className="flex flex-col divide-y divide-slate-200/80 dark:divide-slate-800/60 border-t border-slate-200/80 dark:border-slate-800/60 pt-1 min-w-0" dir="ltr">
              {ic.pins.map((row) => {
                const f = fmtSig(row.sig);
                return (
                  <div key={row.p} className="py-1.5 flex items-center justify-between gap-2 text-xs font-mono tabular-nums min-w-0">
                    <span className="text-slate-500 dark:text-slate-400 shrink-0">{row.p}</span>
                    <span className="text-slate-800 dark:text-slate-200 truncate min-w-0">{row.net}</span>
                    <span className={`font-semibold shrink-0 ${f.cls}`}>{f.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Hardware Reliability Breakdown (Hairline Top Dividers) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800/90">
        <div className="flex flex-col gap-2">
          <span className="type-micro text-amber-700 dark:text-amber-400">01</span>
          <h2 className="type-section text-slate-900 dark:text-slate-100">
            {isAr ? 'توجيه الاتجاه الخالي من النبضات الخاطئة' : 'Glitch-Free Direction & Switch Protection'}
          </h2>
          <p className="type-body text-slate-600 dark:text-slate-400">
            {isAr ? (
              <>
                تتطلب شرائح <span className="tech-ltr text-slate-900 dark:text-slate-200">74HC192N</span> بقاء مدخل الساعة غير النشط مرتفعاً؛ لذلك تُبقي البوابات{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">U7A/B + U8B/C</span> خطي{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">CPU_IN</span> و<span className="tech-ltr text-slate-900 dark:text-slate-200">CPD_IN</span> في حالة{' '}
                <span className="tech-ltr">HIGH</span> عند الخمول، بينما تمنع <span className="tech-ltr text-slate-900 dark:text-slate-200">R34/R35 (10 kΩ)</span> تعويم المفاتيح.
              </>
            ) : (
              <>
                Because <span className="tech-ltr text-slate-900 dark:text-slate-200">74HC192N</span> requires the inactive clock pin to stay HIGH,{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">U7A/B + U8B/C</span> drive <span className="tech-ltr text-slate-900 dark:text-slate-200">CPU_IN</span> and{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">CPD_IN</span> idle-HIGH so flipping <span className="tech-ltr text-slate-900 dark:text-slate-200">SW3</span> never injects spurious counts.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="type-micro text-amber-700 dark:text-amber-400">02</span>
          <h2 className="type-section text-slate-900 dark:text-slate-100">
            {isAr ? 'قفل الأمان بين 101 و999 (صفر سباق إشارات)' : 'Audited 101 vs 999 Interlock (Zero Race)'}
          </h2>
          <p className="type-body text-slate-600 dark:text-slate-400">
            {isAr ? (
              <>
                عند لحظة الاستلاف <span className="tech-ltr text-slate-900 dark:text-slate-200">999</span> تكون <span className="tech-ltr text-slate-900 dark:text-slate-200">H_Q0=1</span> و
                <span className="tech-ltr text-slate-900 dark:text-slate-200">U_Q0=1</span> معاً. تعكس <span className="tech-ltr text-slate-900 dark:text-slate-200">U8D (/H_Q3)</span> الإشارة لتقفل{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">OVER_100 = H_Q0·/H_Q3·U_Q0</span> تماماً أثناء <span className="tech-ltr">999</span> وتضمن تحميل{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">100</span> بنبضة <span className="tech-ltr">1 µs</span>.
              </>
            ) : (
              <>
                At <span className="tech-ltr text-slate-900 dark:text-slate-200">999</span> underflow, both <span className="tech-ltr text-slate-900 dark:text-slate-200">H_Q0</span> and{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">U_Q0</span> are HIGH. <span className="tech-ltr text-slate-900 dark:text-slate-200">U8D (/H_Q3)</span> interlocks{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">OVER_100 = H_Q0·/H_Q3·U_Q0</span> strictly OFF during 999, guaranteeing clean 1 µs{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">/PL_ALL</span> loads to <span className="tech-ltr text-slate-900 dark:text-slate-200">100</span>.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="type-micro text-amber-700 dark:text-amber-400">03</span>
          <h2 className="type-section text-slate-900 dark:text-slate-100">
            {isAr ? 'حماية خط 5 فولت وإزالة الارتداد وتصفير التشغيل' : 'Protected 5V Rail, Debounce & POR'}
          </h2>
          <p className="type-body text-slate-600 dark:text-slate-400">
            {isAr ? (
              <>
                يحمي الفيوز <span className="tech-ltr text-slate-900 dark:text-slate-200">F1 (500 mA PPTC)</span> ودايود شوتكي{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">D3 (1N5819)</span> الشرائح الـ 12 من عكس القطبية دون هبوط جهد، بينما تصفّر{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">R5/C6 → U2B</span> العدّاد تلقائياً إلى <span className="tech-ltr">000</span> عند التشغيل.
              </>
            ) : (
              <>
                <span className="tech-ltr text-slate-900 dark:text-slate-200">F1 (500 mA PPTC)</span> and <span className="tech-ltr text-slate-900 dark:text-slate-200">D3 (1N5819)</span> protect all 12 CMOS ICs from reverse polarity with zero voltage drop, while{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">R5/C6 → U2B</span> triggers a ~1.2 ms Power-On Reset to <span className="tech-ltr text-slate-900 dark:text-slate-200">000</span>.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};
