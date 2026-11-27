import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Crosshair,
  Maximize2,
  PanelRightOpen,
  Play,
  Printer,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { AcademyLogoMark, useAcademyBrand } from './AcademyLogo';
import { BOM_ITEMS, BomItem } from '../data/hardwareData';
import type { CircuitState } from '../engine/circuitEngine';
import type { UiLocale } from '../utils/i18n';

export type ManualScenarioId =
  | 'up_wrap_100'
  | 'down_wrap_000'
  | 'manual_debounce'
  | 'power_on_reset'
  | 'open_probe'
  | 'open_kicad';

type LangMode = 'en' | 'ar' | 'dual';
type CalloutTone = 'gold' | 'cyan' | 'amber';
type BomFilterCategory = 'All' | BomItem['category'];

interface ProjectManualViewProps {
  mode?: 'full' | 'docked';
  liveState?: CircuitState;
  locale?: UiLocale;
  onChangeLocale?: (next: UiLocale) => void;
  onLaunchScenario: (scenario: ManualScenarioId) => void;
  onSpotlightRefs: (refs: string[], label: string) => void;
  onToggleDock: () => void;
  onCloseDock?: () => void;
}

interface ChapterMeta {
  num: string;
  id: string;
  titleEn: string;
  titleAr: string;
  shortEn: string;
  shortAr: string;
}

const CHAPTERS: ChapterMeta[] = [
  {
    num: '01',
    id: 'manual-ch-01',
    titleEn: 'Project Idea & 4-Stage Architecture',
    titleAr: 'فكرة المشروع والهيكل المعماري للدائرة',
    shortEn: 'Idea & Architecture',
    shortAr: 'الفكرة والمعمارية',
  },
  {
    num: '02',
    id: 'manual-ch-02',
    titleEn: '5V Power Supply, Protection & Reset',
    titleAr: 'مصدر الطاقة 5 فولت والحماية والتصفير',
    shortEn: 'Power & Protection',
    shortAr: 'الطاقة والحماية',
  },
  {
    num: '03',
    id: 'manual-ch-03',
    titleEn: 'NE555 Clock & Schmitt Debouncing',
    titleAr: 'مولد النبضات NE555 وإزالة الارتداد',
    shortEn: 'Clock & Debounce',
    shortAr: 'الساعة والارتداد',
  },
  {
    num: '04',
    id: 'manual-ch-04',
    titleEn: 'Cascaded 74HC192 & 0–100 Interlock',
    titleAr: 'شرائح 74HC192 وقفل الحدود 0–100',
    shortEn: 'Counters & Interlock',
    shortAr: 'العدّادات والحدود',
  },
  {
    num: '05',
    id: 'manual-ch-05',
    titleEn: '74HC4511 Decoding & BCD Truth Lab',
    titleAr: 'مفكك 74HC4511 ومعمل BCD التفاعلي',
    shortEn: 'Decoders & BCD Lab',
    shortAr: 'الشاشات ومعمل BCD',
  },
  {
    num: '06',
    id: 'manual-ch-06',
    titleEn: 'Guided Hardware Experiments',
    titleAr: 'التجارب العملية التفاعلية خطوة بخطوة',
    shortEn: 'Guided Experiments',
    shortAr: 'التجارب التفاعلية',
  },
  {
    num: '07',
    id: 'manual-ch-07',
    titleEn: 'Assembly Checklist & Troubleshooting',
    titleAr: 'قائمة التجميع والفحص وتشخيص الأعطال',
    shortEn: 'Assembly & Debug',
    shortAr: 'التجميع والأعطال',
  },
  {
    num: '08',
    id: 'manual-ch-08',
    titleEn: 'Complete Bill of Materials (85 Parts)',
    titleAr: 'قائمة المكونات الكاملة (85 قطعة THT)',
    shortEn: 'Bill of Materials',
    shortAr: 'قائمة المكونات',
  },
];

interface StageSummary {
  num: string;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  parts: string;
  refs: string[];
  spotlightLabel: string;
}

const ARCHITECTURE_STAGES: StageSummary[] = [
  {
    num: '01',
    titleEn: 'Power Conditioning & Power-On Reset',
    titleAr: 'تكييف الطاقة وتصفير التشغيل التلقائي',
    descEn: '5V DC jack, 500 mA PPTC polyfuse, Schottky polarity crowbar, bulk & local decoupling, plus RC reset pulse.',
    descAr: 'مقبس 5 فولت، فيوز حراري 500 مللي أمبير، حماية عكس القطبية بشوتكي، ومكثفات العزل مع نبضة تصفير التشغيل.',
    parts: 'J1, F1, SW1, D3, C1, LED1',
    refs: ['J1', 'F1', 'SW1', 'D3', 'C1', 'R1', 'LED1'],
    spotlightLabel: 'Stage 1 — Power & Protection',
  },
  {
    num: '02',
    titleEn: 'Clock Generation, Debouncing & Mode Mux',
    titleAr: 'توليد النبضات وإزالة الارتداد وموزع الوضع',
    descEn: 'Variable NE555P oscillator (0.46–9.7 Hz) multiplexed with RC + 74HC14N Schmitt-debounced manual push button.',
    descAr: 'مذبذب NE555P متغير السرعة (0.46–9.7 هرتز) مع زر يدوي منزوع الارتداد عبر 74HC14N ومحدد وضع 74HC157N.',
    parts: 'U1, RV1, C3, BTN_CLK, U2, U3, SW2',
    refs: ['U1', 'RV1', 'C3', 'BTN_CLK', 'U2', 'U3', 'SW2'],
    spotlightLabel: 'Stage 2 — Clock & Debounce',
  },
  {
    num: '03',
    titleEn: 'Cascaded BCD Counters & 0–100 Boundary Interlock',
    titleAr: 'عدّادات BCD المتسلسلة ومنطق قفل 0–100',
    descEn: 'Three 74HC192N decade counters with discrete AND/NOT/OR wraparound logic and 1 µs diode-RC pulse stretchers.',
    descAr: 'ثلاث شرائح 74HC192N متصلة بالحمل والاستلاف مع بوابات قفل دقيقة عند 100 و000 ومُطيل نبضة 1 ميكروثانية.',
    parts: 'U4, U5, U6, U7, U8, U9, D1, D2, SW3',
    refs: ['U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'D1', 'D2', 'SW3'],
    spotlightLabel: 'Stage 3 — Counters & Wrap Logic',
  },
  {
    num: '04',
    titleEn: '7-Segment Decoding & Current-Limited Displays',
    titleAr: 'فك شيفرة المقاطع السبعة وشاشات العرض',
    descEn: 'Three 74HC4511N latch/drivers feeding 21× 330 Ω resistors and three common-cathode 5161AS displays.',
    descAr: 'ثلاث شرائح 74HC4511N تقود 21 مقاومة (330 أوم) وثلاث شاشات عرض سباعية 5161AS ذات كاثود مشترك.',
    parts: 'U10, U11, U12, R9–R29, DS1–DS3',
    refs: ['U10', 'U11', 'U12', 'DS1', 'DS2', 'DS3'],
    spotlightLabel: 'Stage 4 — Decoders & Displays',
  },
];

interface WalkthroughStep {
  num: string;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  actionLabelEn: string;
  actionLabelAr: string;
  scenario: ManualScenarioId;
  refs: string[];
  spotlightLabel: string;
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    num: '01',
    titleEn: 'Power-On Reset (Clean Startup at 000)',
    titleAr: 'التشغيل والتصفير التلقائي (بدء نظيف من 000)',
    descEn:
      'Turn SW1 ON. Capacitor C6 (100 nF) starts at 0 V, so U2B outputs a brief ~1.2 ms HIGH pulse through U9A into MR_ALL, resetting Units, Tens, and Hundreds simultaneously to 000.',
    descAr:
      'عند تشغيل المفتاح SW1، يبدأ المكثف C6 عند 0 فولت فتُخرج البوابة U2B نبضة مرتفعة قصيرة (1.2 مللي ثانية) عبر U9A إلى خط التصفير العام MR_ALL لتصفير الخانات الثلاث فوراً إلى 000.',
    actionLabelEn: 'Trigger Reset Live',
    actionLabelAr: 'جرّب التصفير الآن',
    scenario: 'power_on_reset',
    refs: ['SW1', 'R5', 'C6', 'BTN_RST', 'U2', 'U9'],
    spotlightLabel: 'Power-On Reset Path',
  },
  {
    num: '02',
    titleEn: 'Manual Step Mode & Schmitt Debouncing',
    titleAr: 'الوضع اليدوي وإزالة ارتداد الزر الميكانيكي',
    descEn:
      'Flip SW2 to MANUAL and press BTN_CLK. RC filter R4/R32/C5 + U2A (74HC14N) suppresses 5–15 ms mechanical contact bounce into one crisp pulse routed through U3 (74HC157N).',
    descAr:
      'حوّل المفتاح SW2 إلى الوضع اليدوي واضغط BTN_CLK. يقوم مرشح RC (R4/R32/C5) مع بوابة 74HC14N بقمع ارتداد الزر وإخراج نبضة واحدة دقيقة عبر الموزع U3 (74HC157N).',
    actionLabelEn: 'Load Manual Mode',
    actionLabelAr: 'افتح الوضع اليدوي',
    scenario: 'manual_debounce',
    refs: ['SW2', 'BTN_CLK', 'R4', 'R32', 'C5', 'U2', 'U3'],
    spotlightLabel: 'Manual Debounce & Mux',
  },
  {
    num: '03',
    titleEn: 'Automatic Counting & 099 → 100 → 000 Rollover',
    titleAr: 'العدّ التلقائي والتفاف القمة (099 ← 100 ← 000)',
    descEn:
      'In AUTO + UP mode, NE555P clocks U4. One pulse past 100 hits transient 101, firing OVER_100 → D1/R30/C7 → U2C/D → MR_ALL for 1 µs, snapping cleanly back to 000.',
    descAr:
      'في الوضع التلقائي التصاعدي، النبضة التالية بعد 100 تصل لحظياً إلى 101 فتُفعّل OVER_100 ثم D1/R30/C7 ومُطيل النبضة (1 ميكروثانية) لتصفير جميع العدّادات نظيفاً إلى 000.',
    actionLabelEn: 'Test 099 → 100 Wrap',
    actionLabelAr: 'اختبر التفاف 100 ← 000',
    scenario: 'up_wrap_100',
    refs: ['U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'D1', 'R30', 'C7'],
    spotlightLabel: '100 → 000 Rollover Logic',
  },
  {
    num: '04',
    titleEn: 'Counting Down & 000 → 100 Underflow Load',
    titleAr: 'العدّ التنازلي والتفاف القاع (000 ← 100 ← 099)',
    descEn:
      'Flip SW3 to DOWN. Below 000, U4–U6 borrow to transient 999 (H_Q3 = 1). U8D blocks false OVER_100 while D2/R31/C8 → U2E asserts /PL_ALL LOW for 1 µs, loading hardwired 100.',
    descAr:
      'في الوضع التنازلي تحت 000 يستلف العدّاد لحظياً إلى 999 (H_Q3=1)، فتمنع U8D التصفير الخاطئ وتُفعّل U2E إشارة التحميل /PL_ALL لمدة 1 ميكروثانية لتحميل القيمة 100 فوراً.',
    actionLabelEn: 'Test 000 → 100 Load',
    actionLabelAr: 'اختبر التفاف 000 ← 100',
    scenario: 'down_wrap_000',
    refs: ['SW3', 'U4', 'U5', 'U6', 'U8', 'D2', 'R31', 'C8'],
    spotlightLabel: '000 → 100 Underflow Path',
  },
  {
    num: '05',
    titleEn: 'Live 6-Channel Waveform & Pin Verification',
    titleAr: 'فحص الإشارات الحية ومراقب الموجات المنطقية',
    descEn:
      'Observe BTN_RAW mechanical bounce versus clean CLK_MAIN, idle-HIGH CPU_IN/CPD_IN pulses, and deterministic MR_ALL / /PL_ALL wrap pulses in the Logic Probe view.',
    descAr:
      'راقب ارتداد الزر BTN_RAW مقارنة بإشارة CLK_MAIN النظيفة ونبضات CPU_IN/CPD_IN وإشارات الالتفاف MR_ALL و/PL_ALL في واجهة فاحص المنطق.',
    actionLabelEn: 'Open Logic Probe',
    actionLabelAr: 'افتح فاحص المنطق',
    scenario: 'open_probe',
    refs: ['U1', 'U2', 'U3', 'LED3'],
    spotlightLabel: 'Clock & Signal Probe Nodes',
  },
  {
    num: '06',
    titleEn: '2-Layer Routed KiCad PCB & ngspice Verification',
    titleAr: 'ملفات KiCad الممسورة ومحاكاة ngspice',
    descEn:
      'Inspect and export the complete 180 × 125 mm KiCad project (0 DRC errors, 100% routed tracks) alongside the 3D & ngspice transient simulation edition.',
    descAr:
      'صدّر مشروع KiCad الكامل (180×125 مم بصفر أخطاء DRC ومسارات مكتملة 100%) مع نسخة المعاينة ثلاثية الأبعاد ومحاكاة ngspice.',
    actionLabelEn: 'Open KiCad Export',
    actionLabelAr: 'افتح تصدير KiCad',
    scenario: 'open_kicad',
    refs: ['DS1', 'DS2', 'DS3', 'J1'],
    spotlightLabel: 'Full 180×125 mm PCB Assembly',
  },
];

interface LabCheckStep {
  id: string;
  num: string;
  titleEn: string;
  titleAr: string;
  en: string;
  ar: string;
  refs: string[];
  spotlightLabel: string;
}

const LAB_CHECKLIST: LabCheckStep[] = [
  {
    id: 'bare',
    num: '01',
    titleEn: 'Bare PCB Continuity & Short Check',
    titleAr: 'فحص استمرارية اللوحة الفارغة وعدم وجود قصر',
    en: 'Before soldering, verify infinity resistance between +5V_IN, VCC, and GND rails on the bare 180 × 125 mm board.',
    ar: 'قبل اللحام، تأكد بالأفوميتر من عدم وجود قصر بين خطوط +5V_IN وVCC والأرضي GND على اللوحة الفارغة.',
    refs: ['J1', 'F1', 'SW1', 'C1'],
    spotlightLabel: 'Power Entry & Continuity Rails',
  },
  {
    id: 'passives',
    num: '02',
    titleEn: 'Low-Profile Resistors & Signal Diodes First',
    titleAr: 'لحام المقاومات والدايودات منخفضة الارتفاع أولاً',
    en: 'Solder all 35 axial resistors (verify 330 Ω, 1 kΩ, 2.2 kΩ, 3.3 kΩ, 10 kΩ) and diodes D1, D2 (1N4148), D3 (1N5819) matching cathode bands.',
    ar: 'الحم المقاومات المحورية الـ 35 (مع التأكد من القيم بالألوان) والدايودات D1 وD2 وD3 مع مطابقة اتجاه خط الكاثود.',
    refs: ['D1', 'D2', 'D3', 'R1', 'R2', 'R3', 'R30', 'R31'],
    spotlightLabel: 'Diodes & Critical Timing Resistors',
  },
  {
    id: 'sockets',
    num: '03',
    titleEn: 'DIP IC Sockets & Decoupling Capacitors',
    titleAr: 'قواعد الشرائح ومكثفات العزل 100nF',
    en: 'Install 12 machined DIP sockets (1× DIP-8, 4× DIP-14, 7× DIP-16) aligned with Pin-1 notches, then solder all ceramic decoupling caps C2–C20.',
    ar: 'ركّب قواعد الشرائح الـ 12 مع محاذاة علامة الطرف رقم 1 بدقة، ثم الحم مكثفات العزل السيراميكية C2–C20.',
    refs: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'U10', 'U11', 'U12'],
    spotlightLabel: 'All 12 DIP IC Sockets (U1–U12)',
  },
  {
    id: 'pwr',
    num: '04',
    titleEn: 'Power-On Rail Verification (Empty Sockets)',
    titleAr: 'اختبار جهد 5 فولت قبل تركيب الشرائح',
    en: 'Apply 5V DC to J1, flip SW1 ON, verify green LED1 lights, and measure +5.0 V (±0.2 V) across C1 and every IC socket VCC/GND pair before inserting ICs.',
    ar: 'وصّل مصدر 5 فولت بالمقبس J1 وشغّل SW1، وتأكد من إضاءة LED1 وقياس 5.0 فولت (±0.2 فولت) على كل قاعدة شريحة قبل تركيبها.',
    refs: ['J1', 'F1', 'SW1', 'D3', 'C1', 'LED1'],
    spotlightLabel: '5V Power Rail Test Points',
  },
  {
    id: 'clk',
    num: '05',
    titleEn: 'NE555 Oscillator & Variable Speed Check',
    titleAr: 'فحص مذبذب NE555 وتغيير السرعة بـ RV1',
    en: 'Insert U1 (NE555P) and U3 (74HC157N). Confirm blue LED3 blinks steadily and sweeps smoothly from ~0.5 Hz to ~9.7 Hz as trimmer RV1 is rotated.',
    ar: 'ركّب الشريحتين U1 وU3 وتأكد من وميض المصباح الأزرق LED3 وتغيّر سرعته بسلاسة بين 0.5 و9.7 هرتز عند تدوير RV1.',
    refs: ['U1', 'RV1', 'C3', 'C4', 'R2', 'R3', 'LED3'],
    spotlightLabel: 'NE555P Clock Oscillator Stage',
  },
  {
    id: 'deb',
    num: '06',
    titleEn: 'Manual Mode & Bounce-Free Single Stepping',
    titleAr: 'اختبار الوضع اليدوي وإزالة الارتداد',
    en: 'Insert U2 (74HC14N) and remaining ICs. Set SW2 to MANUAL and verify each single press of BTN_CLK increments the Units digit by exactly +1.',
    ar: 'ركّب بقية الشرائح، حوّل SW2 للوضع اليدوي وتأكد أن كل ضغطة على BTN_CLK تزيد خانة الآحاد بمقدار 1 بالضبط دون قفز.',
    refs: ['SW2', 'BTN_CLK', 'R4', 'R32', 'C5', 'U2', 'LED2'],
    spotlightLabel: 'Schmitt Debouncer & Mode Switch',
  },
  {
    id: 'up',
    num: '07',
    titleEn: '000–100 UP Rollover & DOWN Underflow Proof',
    titleAr: 'إثبات التفاف القمة (100←000) والقاع (000←100)',
    en: 'Verify UP wraparound 099 → 100 → 000 without hanging at 101, then flip SW3 to DOWN and verify 000 → 100 → 099 underflow preset via /PL_ALL.',
    ar: 'تحقق من التفاف الصعود 099 ← 100 ← 000 دون تعليق عند 101، ثم اعكس SW3 للنزول وتحقق من 000 ← 100 ← 099 عبر /PL_ALL.',
    refs: ['SW3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'LED4'],
    spotlightLabel: '74HC192 Counters & Limit Gates',
  },
  {
    id: 'seg',
    num: '08',
    titleEn: 'Uniform 21-Segment Illumination & Thermal Check',
    titleAr: 'تساوي إضاءة المقاطع الـ 21 والفحص الحراري',
    en: 'Confirm all 21 segments across DS1–DS3 glow uniformly (~9.1 mA/segment via 330 Ω) and total board current stays safely below 250 mA.',
    ar: 'تأكد من تساوي سطوع جميع المقاطع الـ 21 في الشاشات DS1–DS3 (نحو 9.1 مللي أمبير لكل مقطع) وبقاء التيار الكلي أقل من 250 مللي أمبير.',
    refs: ['U10', 'U11', 'U12', 'DS1', 'DS2', 'DS3', 'R9', 'R16', 'R23'],
    spotlightLabel: 'Decoders, 330Ω Array & Displays',
  },
];

const BOUNDARY_TRUTH_ROWS = [
  {
    regime: '000 (Min)',
    hBits: [0, 0, 0, 0],
    u0: 0,
    notHq3: 1,
    over100: 0,
    under000: 0,
    mrAll: 0,
    plAll: 1,
    actionEn: 'Stable zero; next DOWN clock borrows to 999',
    actionAr: 'صفر مستقر؛ النبضة التنازلية التالية تستلف إلى 999',
  },
  {
    regime: '001 – 099',
    hBits: [0, 0, 0, 0],
    u0: 1,
    notHq3: 1,
    over100: 0,
    under000: 0,
    mrAll: 0,
    plAll: 1,
    actionEn: 'Normal UP/DOWN synchronous BCD decade cascade',
    actionAr: 'عدّ عشري متزامن طبيعي صعوداً أو هبوطاً',
  },
  {
    regime: '100 (Max)',
    hBits: [0, 0, 0, 1],
    u0: 0,
    notHq3: 1,
    over100: 0,
    under000: 0,
    mrAll: 0,
    plAll: 1,
    actionEn: 'Stable 100 (H_Q0=1, U_Q0=0); next UP hits 101',
    actionAr: 'قيمة 100 مستقرة؛ النبضة التصاعدية التالية تصل إلى 101',
  },
  {
    regime: '101 (Transient)',
    hBits: [0, 0, 0, 1],
    u0: 1,
    notHq3: 1,
    over100: 1,
    under000: 0,
    mrAll: 1,
    plAll: 1,
    actionEn: 'OVER_100 fires 1 µs MR_ALL pulse → resets cleanly to 000',
    actionAr: 'تُفعّل OVER_100 نبضة MR_ALL (1µs) ← تصفير فوري إلى 000',
  },
  {
    regime: '999 (Transient)',
    hBits: [1, 0, 0, 1],
    u0: 1,
    notHq3: 0,
    over100: 0,
    under000: 1,
    mrAll: 0,
    plAll: 0,
    actionEn: 'U8D (/H_Q3=0) blocks OVER_100; /PL_ALL=0 loads 100',
    actionAr: 'تمنع U8D التصفير الخاطئ وتُحمّل /PL_ALL=0 القيمة 100',
  },
];

// Standard 74HC4511 segment decoding for digits 0..9
const SEG_MAP: Record<number, { a: boolean; b: boolean; c: boolean; d: boolean; e: boolean; f: boolean; g: boolean }> = {
  0: { a: true, b: true, c: true, d: true, e: true, f: true, g: false },
  1: { a: false, b: true, c: true, d: false, e: false, f: false, g: false },
  2: { a: true, b: true, c: false, d: true, e: true, f: false, g: true },
  3: { a: true, b: true, c: true, d: true, e: false, f: false, g: true },
  4: { a: false, b: true, c: true, d: false, e: false, f: true, g: true },
  5: { a: true, b: false, c: true, d: true, e: false, f: true, g: true },
  6: { a: true, b: false, c: true, d: true, e: true, f: true, g: true },
  7: { a: true, b: true, c: true, d: false, e: false, f: false, g: false },
  8: { a: true, b: true, c: true, d: true, e: true, f: true, g: true },
  9: { a: true, b: true, c: true, d: true, e: false, f: true, g: true },
};

const TROUBLESHOOT_ROWS = [
  {
    symptomEn: 'Displays stay blank when SW1 is ON',
    symptomAr: 'الشاشات لا تضيء رغم تشغيل المفتاح SW1',
    causeEn: 'Reversed 5V adapter tripped F1 via D3, or common-anode display installed instead of 5161AS common-cathode.',
    causeAr: 'عكس قطبية المحول فصل الفيوز F1 عبر D3، أو تركيب شاشة أنود مشترك بدل 5161AS كاثود مشترك.',
    fixEn: 'Verify center-positive 5V supply, let F1 cool for 10 s, and confirm 5161AS pins 3 & 8 connect to GND.',
    fixAr: 'تأكد من قطبية المحول، انتظر 10 ثوانٍ ليبرد F1، وتأكد من توصيل الطرفين 3 و8 في الشاشة بالأرضي.',
    refs: ['J1', 'F1', 'D3', 'DS1', 'DS2', 'DS3'],
  },
  {
    symptomEn: 'Counter jumps by +2 or +3 on one manual press',
    symptomAr: 'العدّاد يقفز رقمين أو أكثر بضغطة يدوية واحدة',
    causeEn: 'Missing C5 (100 nF) debounce capacitor or 74HC04 installed in U2 socket instead of 74HC14N Schmitt.',
    causeAr: 'عدم تركيب مكثف إزالة الارتداد C5 أو تركيب شريحة 74HC04 بدل 74HC14N في قاعدة U2.',
    fixEn: 'Verify C5 is soldered cleanly to GND and U2 is a genuine 74HC14N Schmitt-trigger hex inverter.',
    fixAr: 'تأكد من لحام C5 بالأرضي وتأكد أن الشريحة U2 هي 74HC14N ذات خاصية الهسترة.',
    refs: ['BTN_CLK', 'C5', 'R4', 'R32', 'U2'],
  },
  {
    symptomEn: 'Counter resets to 000 instead of 100 on DOWN underflow',
    symptomAr: 'العدّاد يصفّر إلى 000 بدل 100 عند النزول تحت الصفر',
    causeEn: 'Missing U8D (/H_Q3 interlock) or D1/D2 diode orientation reversed on pulse stretchers.',
    causeAr: 'عدم توصيل بوابة الحماية U8D (/H_Q3) أو تركيب الدايود D1 أو D2 بشكل معكوس.',
    fixEn: 'Confirm cathode bands on D1 & D2 point toward C7/C8 and U7 pin 10 receives /H_Q3.',
    fixAr: 'تأكد أن خط الكاثود في D1 وD2 متجه نحو C7 وC8 وأن الطرف 10 في U7 متصل بـ /H_Q3.',
    refs: ['U8', 'U7', 'D1', 'D2', 'C7', 'C8'],
  },
  {
    symptomEn: 'One 7-segment bar stays dark across all digits',
    symptomAr: 'أحد المقاطع السبعة يبقى مطفأً في جميع الأرقام',
    causeEn: 'Cold solder joint on one of the 21× 330 Ω segment resistors (R9–R29) or bent 74HC4511N output pin.',
    causeAr: 'لحام بارد في إحدى مقاومات المقاطع (R9–R29) أو انثناء أحد أطراف الخرج في شريحة 74HC4511N.',
    fixEn: 'Probe the 74HC4511N segment pin first (should be ~5 V when lit), then reflow the corresponding 330 Ω resistor.',
    fixAr: 'افحص جهد الخرج على طرف 74HC4511N أولاً (يجب أن يكون ~5 فولت) ثم أعد لحام المقاومة 330 أوم المقابلة.',
    refs: ['U10', 'U11', 'U12', 'R9', 'R16', 'R23'],
  },
];

const LAB_CHECKLIST_KEY = 'bcd_project_lab_checklist_v2';

/** Expands BOM designator strings like "R9–R29" or "U4, U5, U6" into exact PCB refs */
function expandBomDesignators(designators: string): string[] {
  const result: string[] = [];
  const tokens = designators
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  for (const token of tokens) {
    const rangeMatch = token.match(/^([A-Za-z_]+)(\d+)\s*[–-]\s*(?:[A-Za-z_]+)?(\d+)$/);
    if (rangeMatch) {
      const prefix = rangeMatch[1];
      const start = Number(rangeMatch[2]);
      const end = Number(rangeMatch[3]);
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start && end - start <= 40) {
        for (let i = start; i <= end; i++) {
          result.push(`${prefix}${i}`);
        }
        continue;
      }
    }
    result.push(token);
  }
  return result;
}

interface FormulaCalloutProps {
  tone: CalloutTone;
  labelEn: string;
  labelAr: string;
  equation: string;
  captionEn?: string;
  captionAr?: string;
  showEn: boolean;
  showAr: boolean;
  isPureAr: boolean;
}

const FormulaCallout: React.FC<FormulaCalloutProps> = ({
  tone,
  labelEn,
  labelAr,
  equation,
  captionEn,
  captionAr,
  showEn,
  showAr,
  isPureAr,
}) => {
  const accentBar =
    tone === 'gold'
      ? 'border-s-amber-400'
      : tone === 'cyan'
        ? 'border-s-cyan-400'
        : 'border-s-orange-400';

  const labelTone =
    tone === 'gold'
      ? 'text-amber-400'
      : tone === 'cyan'
        ? 'text-cyan-400'
        : 'text-orange-400';

  return (
    <div
      className={`print-recessed print-avoid-break bg-[#0C1018] border border-slate-800/80 border-s-2 ${accentBar} rounded-e-md px-4 py-3.5 flex flex-col gap-2`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tracking-wider uppercase">
        <span className={`font-semibold ${labelTone}`}>
          {isPureAr ? labelAr : showAr && showEn ? `${labelEn} · ${labelAr}` : labelEn}
        </span>
      </div>
      <div
        dir="ltr"
        className="font-mono text-xs sm:text-[13px] text-slate-100 print-ink tabular-nums overflow-x-auto leading-relaxed"
      >
        {equation}
      </div>
      {(captionEn || captionAr) && (
        <div className="flex flex-col gap-1 pt-1 border-t border-slate-800/70">
          {showEn && captionEn && (
            <p dir="ltr" className="text-xs text-slate-400 print-muted leading-relaxed">
              {captionEn}
            </p>
          )}
          {showAr && captionAr && (
            <p dir="rtl" className="text-xs text-slate-400 print-muted font-arabic leading-relaxed">
              {captionAr}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

interface ChapterHeaderProps {
  chapter: ChapterMeta;
  showEn: boolean;
  showAr: boolean;
  isPureAr: boolean;
  compact?: boolean;
  onSpotlight?: () => void;
  spotlightText?: string;
}

const ChapterHeader: React.FC<ChapterHeaderProps> = ({
  chapter,
  showEn,
  showAr,
  isPureAr,
  compact = false,
  onSpotlight,
  spotlightText,
}) => (
  <div className="pt-8 border-t border-slate-800/90 flex flex-wrap items-end justify-between gap-4">
    <div className="flex items-baseline gap-4 min-w-0">
      <span
        aria-hidden="true"
        className={`font-mono font-light tabular-nums leading-none select-none text-slate-700/80 print-chapter-num shrink-0 ${
          compact ? 'text-2xl' : 'text-4xl sm:text-5xl'
        }`}
      >
        {chapter.num}
      </span>
      <div className="flex flex-col gap-1 min-w-0">
        {showEn && (
          <h2
            dir="ltr"
            className={`type-section text-slate-100 print-ink ${
              compact ? '!text-base' : ''
            }`}
          >
            {chapter.titleEn}
          </h2>
        )}
        {showAr && (
          <h2
            dir="rtl"
            className={`type-section-ar font-semibold text-balance ${
              showEn
                ? 'text-sm sm:text-base text-slate-400 print-muted'
                : compact
                  ? 'text-base text-slate-100 print-ink'
                  : 'text-xl sm:text-[22px] text-slate-100 print-ink'
            }`}
          >
            {chapter.titleAr}
          </h2>
        )}
      </div>
    </div>

    {onSpotlight && (
      <button
        type="button"
        onClick={onSpotlight}
        className="no-print type-control inline-flex items-center gap-1.5 text-amber-400/90 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
      >
        <Crosshair className="w-3.5 h-3.5 shrink-0" />
        <span>{spotlightText || (isPureAr ? 'تحديد على اللوحة' : 'Spotlight on PCB')}</span>
        <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${isPureAr ? 'rotate-180' : ''}`} />
      </button>
    )}
  </div>
);

const BitCell: React.FC<{ value: number; highlightTone?: 'emerald' | 'crimson' }> = ({
  value,
  highlightTone = 'emerald',
}) => {
  const onClass =
    highlightTone === 'crimson'
      ? 'text-rose-400 font-semibold print-bit-one'
      : 'text-emerald-400 font-semibold print-bit-one';
  return (
    <span className={`font-mono tabular-nums text-xs ${value ? onClass : 'text-slate-600 print-bit-zero'}`}>
      {value}
    </span>
  );
};

export const ProjectManualView: React.FC<ProjectManualViewProps> = ({
  mode = 'full',
  liveState,
  locale = 'en',
  onChangeLocale,
  onLaunchScenario,
  onSpotlightRefs,
  onToggleDock,
  onCloseDock,
}) => {
  const { brand, updateLogo, updateNames, resetBrand } = useAcademyBrand();
  const [lang, setLang] = useState<LangMode>(() => (locale === 'ar' ? 'ar' : 'dual'));

  useEffect(() => {
    setLang((prev) => {
      if (locale === 'ar') return 'ar';
      return prev === 'ar' ? 'dual' : prev;
    });
  }, [locale]);

  const handleSelectLang = (next: LangMode) => {
    setLang(next);
    if (onChangeLocale) {
      if (next === 'ar') onChangeLocale('ar');
      else if (next === 'en') onChangeLocale('en');
    }
  };
  const [activeChapterId, setActiveChapterId] = useState<string>(CHAPTERS[0].id);
  const [readProgress, setReadProgress] = useState<number>(0);
  const [explorerVal, setExplorerVal] = useState<number>(42);
  const [bomCategory, setBomCategory] = useState<BomFilterCategory>('All');
  const [bomQuery, setBomQuery] = useState<string>('');
  const [editingBrand, setEditingBrand] = useState(false);
  const [draftEn, setDraftEn] = useState(brand.nameEn);
  const [draftAr, setDraftAr] = useState(brand.nameAr);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const raw = window.localStorage.getItem(LAB_CHECKLIST_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    setDraftEn(brand.nameEn);
    setDraftAr(brand.nameAr);
  }, [brand.nameEn, brand.nameAr]);

  // Track active chapter & scroll reading progress hairline
  useEffect(() => {
    const scrollEl = mode === 'docked' ? scrollContainerRef.current : null;

    const updateProgress = () => {
      if (scrollEl) {
        const max = scrollEl.scrollHeight - scrollEl.clientHeight;
        setReadProgress(max > 0 ? Math.min(100, Math.max(0, (scrollEl.scrollTop / max) * 100)) : 0);
      } else {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        setReadProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
      }

      // Compute current active chapter cleanly
      const offsetTop = scrollEl ? scrollEl.getBoundingClientRect().top + 96 : 130;
      let current = CHAPTERS[0].id;
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offsetTop) {
          current = ch.id;
        }
      }
      setActiveChapterId(current);
    };

    const target: EventTarget = scrollEl ?? window;
    target.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
    return () => target.removeEventListener('scroll', updateProgress);
  }, [mode]);

  const scrollToChapter = (chapterId: string) => {
    const el = document.getElementById(chapterId);
    if (!el) return;
    setActiveChapterId(chapterId);
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleCheck = (id: string) => {
    setCheckedItems((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(LAB_CHECKLIST_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadErr(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setUploadErr(lang === 'ar' ? 'الحد الأقصى لحجم الشعار 1 ميجابايت.' : 'Logo file must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateLogo(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const isDocked = mode === 'docked';
  const showEn = lang === 'en' || lang === 'dual';
  const showAr = lang === 'ar' || lang === 'dual';
  const isPureAr = lang === 'ar';

  // Derived BCD explorer values
  const expH = Math.floor(explorerVal / 100);
  const expT = Math.floor((explorerVal % 100) / 10);
  const expU = explorerVal % 10;
  const segs = SEG_MAP[expU] ?? SEG_MAP[0];
  const liveCount = liveState ? liveState.hundreds * 100 + liveState.tens * 10 + liveState.units : null;
  const liveFreq = liveState?.freqHz ?? 1.5;
  const livePeriodMs = Math.round(1000 / liveFreq);
  const estRv1Kohm = Math.max(
    0,
    Math.min(100, Math.round((((1.44 / (liveFreq * 15e-6) - 3300) / 2 - 3300) / 1000) * 10) / 10)
  );

  const completedChecks = LAB_CHECKLIST.filter((c) => checkedItems[c.id]).length;
  const checkPct = Math.round((completedChecks / LAB_CHECKLIST.length) * 100);

  const filteredBom = useMemo(() => {
    const q = bomQuery.trim().toLowerCase();
    return BOM_ITEMS.filter((item) => {
      if (bomCategory !== 'All' && item.category !== bomCategory) return false;
      if (!q) return true;
      return (
        item.designators.toLowerCase().includes(q) ||
        item.partNumber.toLowerCase().includes(q) ||
        item.valueSpec.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [bomCategory, bomQuery]);

  const totalBomQty = useMemo(() => BOM_ITEMS.reduce((acc, it) => acc + it.qty, 0), []);

  const bomCategories: BomFilterCategory[] = [
    'All',
    'IC',
    'Display & LED',
    'Resistor',
    'Capacitor',
    'Switch & Control',
    'Diode & Power',
  ];

  // Shared Monograph Editorial Body (renders inside both 2-column full view and 420px docked drawer)
  const monographContent = (
    <article
      className={`min-w-0 flex-1 flex flex-col ${
        isDocked ? 'gap-10' : 'max-w-[74ch] gap-14'
      }`}
    >
      {/* ==================== MONOGRAPH COVER BANNER ==================== */}
      <section className="print-surface print-avoid-break pb-8 border-b border-slate-800/90 flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <AcademyLogoMark logoDataUrl={brand.logoDataUrl} size={isDocked ? 'sm' : 'lg'} alt={brand.nameEn} />
            <div className="flex flex-col gap-1 min-w-0">
              {showEn && (
                <p dir="ltr" className="text-xs font-mono tracking-wider uppercase text-amber-400">
                  {brand.nameEn}
                </p>
              )}
              {showAr && (
                <p dir="rtl" className="text-xs font-medium text-amber-400/90 font-arabic">
                  {brand.nameAr}
                </p>
              )}
            </div>
          </div>

          {!isDocked && (
            <div className="no-print flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleDock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/40 hover:bg-amber-500 hover:text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
              >
                <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
                <span>{isPureAr ? 'تثبيت بجانب اللوحة' : 'Dock Next to PCB'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-900 border border-slate-700/90 text-slate-200 hover:border-slate-500 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{isPureAr ? 'طباعة / PDF' : 'Print / Save PDF'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Cover Display Headline */}
        <div className="flex flex-col gap-2.5">
          <div className="type-micro text-slate-500 print-muted flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className={isPureAr ? 'font-arabic' : ''}>
              {isPureAr ? 'مرجع هندسي رقمي ودليل مختبر' : 'Digital Hardware Monograph & Interactive Lab Guide'}
            </span>
            <span className="hairline-sep" aria-hidden="true" />
            <span className="tech-ltr">Rev 1.0</span>
          </div>

          <h1
            className={`type-page-title text-slate-50 print-ink ${
              isDocked ? '!text-xl' : ''
            }`}
          >
            {isPureAr
              ? 'العدّاد الرقمي العشري التصاعدي والتنازلي (0–100) بدوائر BCD المنفصلة'
              : '0–100 Discrete BCD Up/Down Counter'}
          </h1>

          {lang === 'dual' && (
            <p dir="rtl" className="text-lg font-semibold text-slate-300 print-muted font-arabic leading-[1.6]">
              العدّاد الرقمي العشري (<span className="tech-ltr">0–100</span>) بدوائر <span className="tech-ltr">74HC</span> المنفصلة بدون متحكم دقيق
            </p>
          )}
        </div>

        {/* Clean Unboxed Board Specification Strip (Hairline Vertical Dividers, Zero Pills) */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-xs text-slate-400 print-muted">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-slate-100 print-ink font-semibold">
              {isPureAr ? (
                <>
                  محمد مهران <span className="tech-ltr">· TH-3</span>
                </>
              ) : (
                'Muhammad Mahran · TH-3'
              )}
            </span>
            <span className="hairline-sep" aria-hidden="true" />
            <span className="tech-ltr text-slate-300 print-ink">
              180×125 mm · 85 Parts · 12 ICs · 5.00V DC · 0–100 BCD
            </span>
          </div>

          {!isDocked && (
            <div className="no-print flex items-center gap-3 text-[11px]">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3 h-3" />
                <span>{isPureAr ? 'رفع الشعار' : 'Upload Logo'}</span>
              </button>
              <span className="hairline-sep" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setEditingBrand((v) => !v)}
                className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isPureAr ? 'تعديل اسم الأكاديمية' : 'Edit Academy Name'}
              </button>
            </div>
          )}
        </div>

        {/* Language Segmented Control (Functional Filter Control) */}
        {!isDocked && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Manual language selector"
              className="inline-flex items-center gap-1 p-1 bg-[#0C1018] border border-slate-800 rounded-sm"
            >
              {(
                [
                  ['en', 'English'],
                  ['dual', 'Dual (EN + عربي)'],
                  ['ar', 'العربية'],
                ] as Array<[LangMode, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectLang(id)}
                  className={`type-control px-3 py-1.5 rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === id
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  } ${id !== 'en' ? 'font-arabic' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <span className="type-micro text-slate-500">
              {isPureAr ? 'وقت القراءة: 12 دقيقة · 8 فصول' : '~12 min read · 8 chapters'}
            </span>
          </div>
        )}

        {uploadErr && (
          <div className="text-xs text-rose-400 bg-rose-950/30 border border-rose-900/60 rounded-md px-3 py-2">
            {uploadErr}
          </div>
        )}

        {editingBrand && !isDocked && (
          <div className="pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end no-print">
            <label className="flex flex-col gap-1 text-xs text-slate-400">
              <span>Academy Name (English)</span>
              <input
                type="text"
                value={draftEn}
                onChange={(e) => setDraftEn(e.target.value)}
                dir="ltr"
                className="px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-slate-400">
              <span className="font-arabic">اسم الأكاديمية (بالعربية)</span>
              <input
                type="text"
                value={draftAr}
                onChange={(e) => setDraftAr(e.target.value)}
                dir="rtl"
                className="px-3 py-2 rounded-md bg-slate-950 border border-slate-700 text-xs text-slate-100 font-arabic focus:outline-none focus:border-amber-500"
              />
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  updateNames(draftEn, draftAr);
                  setEditingBrand(false);
                }}
                className="px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                {isPureAr ? 'حفظ' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetBrand();
                  setEditingBrand(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs text-slate-300 bg-slate-900 border border-slate-700 hover:border-slate-500 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isPureAr ? 'افتراضي' : 'Reset'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ==================== CHAPTER 01: PROJECT IDEA & ARCHITECTURE ==================== */}
      <section id={CHAPTERS[0].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[0]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        <div className="flex flex-col gap-5">
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-300 print-muted leading-[1.75]">
              This monograph documents a complete <strong className="text-slate-100 print-ink">000–100 synchronous Up/Down decimal counter</strong>{' '}
              engineered exclusively from discrete <span className="font-mono text-slate-200 print-ink">74HC</span> CMOS logic and an{' '}
              <span className="font-mono text-slate-200 print-ink">NE555P</span> timer—with{' '}
              <strong className="text-slate-100 print-ink">zero microcontroller or firmware</strong>. Contact debouncing,
              automatic/manual clock multiplexing, 3-decade BCD cascading, race-free <span className="font-mono">100 → 000</span> rollover and{' '}
              <span className="font-mono">000 → 100</span> underflow wraparound, and flicker-free 7-segment driving are all executed deterministically in physical hardware.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-300 print-muted font-arabic leading-[1.9]">
              يوثّق هذا الدليل الهندسي تصميم وتنفيذ <strong className="text-slate-100 print-ink">عدّاد رقمي عشري تصاعدي وتنازلي من 000 إلى 100</strong>{' '}
              باستخدام شرائح المنطق الرقمي المنفصلة من عائلة <span dir="ltr" className="font-mono text-slate-200 print-ink">74HC</span> ومؤقت{' '}
              <span dir="ltr" className="font-mono text-slate-200 print-ink">NE555P</span> — <strong className="text-slate-100 print-ink">دون أي متحكم دقيق أو برمجة</strong>.
              تُنفَّذ جميع الوظائف من إزالة ارتداد الأزرار، والاختيار بين العدّ التلقائي واليدوي، وتسلسل عدّادات BCD الثلاثة، وقفل الحدين{' '}
              <span dir="ltr" className="font-mono">000–100</span>، وقيادة الشاشات السباعية بالكامل عبر البوابات المنطقية الحقيقية.
            </p>
          )}
        </div>

        {/* 4-Stage Architectural Breakdown (Hairline List, Zero Box Nesting) */}
        <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
          {ARCHITECTURE_STAGES.map((stage) => (
            <div
              key={stage.num}
              className="py-4 flex flex-col gap-2 print-avoid-break"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs text-amber-400 font-semibold tabular-nums">
                    Stage {stage.num}
                  </span>
                  {showEn && (
                    <h3 dir="ltr" className="text-sm font-semibold text-slate-100 print-ink">
                      {stage.titleEn}
                    </h3>
                  )}
                  {!showEn && showAr && (
                    <h3 dir="rtl" className="text-sm font-semibold text-slate-100 print-ink font-arabic">
                      {stage.titleAr}
                    </h3>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSpotlightRefs(stage.refs, stage.spotlightLabel)}
                  className="no-print inline-flex items-center gap-1 text-xs font-medium text-amber-400/90 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isPureAr ? 'تحديد على اللوحة' : 'Spotlight on PCB'}</span>
                  <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {showEn && showAr && (
                <p dir="rtl" className="text-xs font-semibold text-slate-300 print-muted font-arabic">
                  {stage.titleAr}
                </p>
              )}

              {showEn && (
                <p dir="ltr" className="text-xs sm:text-sm text-slate-400 print-muted leading-relaxed">
                  {stage.descEn}
                </p>
              )}
              {showAr && (
                <p dir="rtl" className="text-xs sm:text-sm text-slate-400 print-muted font-arabic leading-relaxed">
                  {stage.descAr}
                </p>
              )}
              <div dir="ltr" className="text-[11px] font-mono text-cyan-400/90 print-muted">
                {stage.parts}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CHAPTER 02: POWER SUPPLY, PROTECTION & RESET ==================== */}
      <section id={CHAPTERS[1].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[1]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlight={() =>
            onSpotlightRefs(['J1', 'F1', 'SW1', 'D3', 'C1', 'C2', 'R1', 'LED1', 'R5', 'C6'], 'Ch. 02 — Power & POR Stage')
          }
        />

        <div className="flex flex-col gap-4">
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-300 print-muted leading-[1.75]">
              Regulated 5V DC enters via standard barrel jack <span className="font-mono text-slate-100 print-ink">J1</span>, passes through a
              500 mA resettable PPTC polyfuse <span className="font-mono text-slate-100 print-ink">F1</span> and master slide switch{' '}
              <span className="font-mono text-slate-100 print-ink">SW1</span>, and is safeguarded against accidental reverse polarity by a{' '}
              <span className="font-mono text-slate-100 print-ink">1N5819</span> Schottky crowbar diode (<span className="font-mono">D3</span>). A 100 µF bulk electrolytic capacitor (<span className="font-mono">C1</span>) plus twelve dedicated 100 nF ceramic decoupling capacitors (<span className="font-mono">C9–C20</span>) positioned adjacent to every DIP IC suppress high-speed CMOS switching transients.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-300 print-muted font-arabic leading-[1.9]">
              يدخل الجهد المنظّم 5 فولت مستمر عبر المقبس <span dir="ltr" className="font-mono text-slate-100 print-ink">J1</span>، ويمر بفيوز حراري ذاتي الاستعادة{' '}
              <span dir="ltr" className="font-mono text-slate-100 print-ink">F1 (500 mA)</span> ومفتاح التشغيل الرئيسي{' '}
              <span dir="ltr" className="font-mono text-slate-100 print-ink">SW1</span>، بينما يحمي دايود شوتكي{' '}
              <span dir="ltr" className="font-mono text-slate-100 print-ink">D3 (1N5819)</span> الشرائح من عكس القطبية. ويحافظ المكثف الرئيسي{' '}
              <span dir="ltr" className="font-mono">C1 (100 µF)</span> و12 مكثف عزل <span dir="ltr" className="font-mono">100 nF</span> بجوار كل شريحة على استقرار خط التغذية ومنع الضوضاء الرقمية.
            </p>
          )}
        </div>

        <FormulaCallout
          tone="gold"
          labelEn="Design Rule · Power Budget & Power-On Reset"
          labelAr="قاعدة تصميم · ميزانية الطاقة وتصفير التشغيل"
          equation="V_rail = +5.0 V DC   |   I_max ≈ 220 mA (all 21 segments lit)   |   τ_POR = (R5 + R33) × C6 = 12.2 kΩ × 100 nF ≈ 1.22 ms"
          captionEn="At power-up, C6 starts discharged (0 V), holding U2B input LOW for ~1.2 ms so U9A drives MR_ALL HIGH and guarantees a deterministic 000 boot state."
          captionAr="عند التشغيل يبدأ المكثف C6 عند 0 فولت فيُبقي مدخل U2B منخفضاً لمدة 1.2 مللي ثانية، مما يضمن تصفير الخانات الثلاث تلقائياً إلى 000."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        <FormulaCallout
          tone="amber"
          labelEn="Lab Safety · Pre-Insertion Rail Check"
          labelAr="سلامة المختبر · فحص الجهد قبل تركيب الشرائح"
          equation="VERIFY:  +4.75 V ≤ V(VCC, GND) ≤ +5.25 V  on all 12 empty DIP sockets BEFORE inserting 74HC ICs."
          captionEn="Never apply 9 V or 12 V directly to J1. All 74HC CMOS devices have an absolute maximum supply rating of 6.0 V; reversing polarity trips F1 via D3 within milliseconds."
          captionAr="لا تُوصّل محول 9 أو 12 فولت أبداً بمقبس J1؛ الحد الأقصى الآمن لعائلة 74HC هو 6 فولت، وعكس القطبية يفصل الفيوز الحراري F1 فوراً لحماية الدائرة."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />
      </section>

      {/* ==================== CHAPTER 03: NE555 CLOCK & SCHMITT DEBOUNCING ==================== */}
      <section id={CHAPTERS[2].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[2]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlight={() =>
            onSpotlightRefs(['U1', 'R2', 'R3', 'RV1', 'C3', 'C4', 'BTN_CLK', 'R4', 'R32', 'C5', 'U2', 'U3', 'SW2'], 'Ch. 03 — Clock & Debounce')
          }
        />

        <div className="flex flex-col gap-4">
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-300 print-muted leading-[1.75]">
              Clock pulses originate from two cleanly multiplexed sources selected by <span className="font-mono text-slate-100 print-ink">SW2</span> through{' '}
              <span className="font-mono text-slate-100 print-ink">U3 (74HC157N)</span>: an astable{' '}
              <span className="font-mono text-slate-100 print-ink">NE555P (U1)</span> oscillator whose speed is tuned via trimmer{' '}
              <span className="font-mono text-slate-100 print-ink">RV1</span>, or manual single-step pulses from tactile switch{' '}
              <span className="font-mono text-slate-100 print-ink">BTN_CLK</span>. Because mechanical switches chatter for 5–15 ms,{' '}
              <span className="font-mono">R4 / R32 / C5</span> integrates the bounce while{' '}
              <span className="font-mono text-slate-100 print-ink">U2A (74HC14N)</span> applies Schmitt-trigger hysteresis to emit one razor-sharp edge per press.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-300 print-muted font-arabic leading-[1.9]">
              تأتي نبضات الساعة من مصدرين يختار بينهما الموزع <span dir="ltr" className="font-mono text-slate-100 print-ink">U3 (74HC157N)</span> عبر المفتاح{' '}
              <span dir="ltr" className="font-mono text-slate-100 print-ink">SW2</span>: مذبذب <span dir="ltr" className="font-mono text-slate-100 print-ink">NE555P (U1)</span>{' '}
              القابل لضبط التردد عبر المقاومة المتغيرة <span dir="ltr" className="font-mono text-slate-100 print-ink">RV1</span>، أو زر الخطوة اليدوية{' '}
              <span dir="ltr" className="font-mono text-slate-100 print-ink">BTN_CLK</span>. ولمنع العدّ المتكرر بسبب ارتداد الزر الميكانيكي، يُرشّح المسار عبر{' '}
              <span dir="ltr" className="font-mono">R4 / R32 / C5</span> ثم بوابة شميت <span dir="ltr" className="font-mono text-slate-100 print-ink">U2A (74HC14N)</span> لإخراج نبضة رقمية نظيفة.
            </p>
          )}
        </div>

        <FormulaCallout
          tone="cyan"
          labelEn="Signal Theory · NE555P Astable Frequency Equation (Live Synced)"
          labelAr="نظرية الإشارة · معادلة تردد مذبذب NE555P (متزامنة حياً)"
          equation={`f_clk = 1.44 / ((R2 + 2·(R3 + RV1)) · C3)   →   Live: f = ${liveFreq.toFixed(1)} Hz  (T = ${livePeriodMs} ms · RV1 ≈ ${estRv1Kohm} kΩ)`}
          captionEn="With R2 = R3 = 3.3 kΩ, RV1 = 0–100 kΩ, and C3 = 15 µF, output frequency sweeps cleanly from 0.46 Hz (max RV1) to 9.7 Hz (min RV1). Pin 5 is decoupled by C4 (10 nF)."
          captionAr="بقيم R2=R3=3.3kΩ وC3=15µF وRV1 حتى 100kΩ يتغير التردد بسلاسة من 0.46 هرتز حتى 9.7 هرتز، مع عزل الطرف 5 بالمكثف C4 (10nF)."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        <FormulaCallout
          tone="cyan"
          labelEn="Signal Theory · Schmitt Trigger Hysteresis Window (74HC14N @ 5V)"
          labelAr="نظرية الإشارة · نافذة الهسترة في بوابة 74HC14N"
          equation="V_T+ ≈ 3.1 V  |  V_T- ≈ 1.6 V  |  ΔV_hyst ≈ 1.5 V  |  τ_charge = (R4+R32)·C5 ≈ 1.22 ms  |  τ_disch = R32·C5 ≈ 0.22 ms"
          captionEn="Series resistor R32 (2.2 kΩ) limits contact discharge surge across BTN_CLK while ensuring chatter never crosses the 1.5 V deadband."
          captionAr="تحد المقاومة المتوالية R32 (2.2kΩ) من تيار التفريغ اللحظي وتضمن بقاء ارتداد الزر داخل نافذة الأمان البالغة 1.5 فولت."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />
      </section>

      {/* ==================== CHAPTER 04: CASCADED 74HC192 & 0-100 INTERLOCK ==================== */}
      <section id={CHAPTERS[3].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[3]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlight={() =>
            onSpotlightRefs(['U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'D1', 'D2', 'R30', 'R31', 'C7', 'C8', 'SW3'], 'Ch. 04 — 74HC192 & 0–100 Interlock')
          }
        />

        <div className="flex flex-col gap-4">
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-300 print-muted leading-[1.75]">
              Three synchronous <span className="font-mono text-slate-100 print-ink">74HC192N</span> decade counters (Units{' '}
              <span className="font-mono">U4</span>, Tens <span className="font-mono">U5</span>, Hundreds <span className="font-mono">U6</span>) cascade via{' '}
              <span className="font-mono">/TCU → CPU</span> (carry) and <span className="font-mono">/TCD → CPD</span> (borrow). Because 3 decades naturally span{' '}
              <span className="font-mono">000–999</span>, discrete interlock gates enforce the exact <span className="font-mono">000–100</span> modulus without race conditions:
              counting UP past 100 transiently enters <span className="font-mono">101</span> and fires a 1 µs stretched{' '}
              <span className="font-mono">MR_ALL</span> pulse to <span className="font-mono">000</span>; counting DOWN below 000 borrows to{' '}
              <span className="font-mono">999</span> (<span className="font-mono">H_Q3 = 1</span>), firing a 1 µs stretched{' '}
              <span className="font-mono">/PL_ALL</span> pulse that loads the hardwired preset <span className="font-mono">100</span>.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-300 print-muted font-arabic leading-[1.9]">
              تتسلسل ثلاث شرائح <span dir="ltr" className="font-mono text-slate-100 print-ink">74HC192N</span> (الآحاد <span dir="ltr" className="font-mono">U4</span>، العشرات{' '}
              <span dir="ltr" className="font-mono">U5</span>، المئات <span dir="ltr" className="font-mono">U6</span>) عبر مخارج الحمل <span dir="ltr" className="font-mono">/TCU</span> والاستلاف{' '}
              <span dir="ltr" className="font-mono">/TCD</span>. ولحصر المدى بدقة عند <span dir="ltr" className="font-mono">000–100</span> دون سباق إشارات، يكتشف المنطق حالة{' '}
              <span dir="ltr" className="font-mono">101</span> اللحظية لتفعيل التصفير <span dir="ltr" className="font-mono">MR_ALL → 000</span> لمدة 1 ميكروثانية، ويكتشف حالة{' '}
              <span dir="ltr" className="font-mono">999</span> (<span dir="ltr" className="font-mono">H_Q3=1</span>) لتفعيل التحميل المتوازي <span dir="ltr" className="font-mono">/PL_ALL → 100</span>.
            </p>
          )}
        </div>

        <FormulaCallout
          tone="gold"
          labelEn="Design Rule · Race-Free Boolean Boundary Equations"
          labelAr="قاعدة تصميم · المعادلات البوليانية لقفل الحدود بدون سباق إشارات"
          equation="OVER_100 = H_Q0 · /H_Q3 · U_Q0   |   UNDER_000 = H_Q3   |   τ_stretch = R30·C7 = R31·C8 = 1 kΩ × 1 nF = 1.0 µs"
          captionEn="Critical interlock: U8D inverts H_Q3 so transient 999 (where H_Q0=1 and U_Q0=1) NEVER falsely triggers OVER_100. Preset inputs are hardwired to P = 100 (U6.P0 = VCC, all others GND)."
          captionAr="قفل الأمان الحاسم: تعكس البوابة U8D الإشارة H_Q3 حتى لا تُفعّل لحظة 999 إشارة التصفير OVER_100 بالخطأ؛ ومداخل التحميل المتوازي ثابتة على القيمة 100."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        {/* Hairline Technical Boundary Interlock Truth Table */}
        <div className="flex flex-col gap-2 print-avoid-break">
          <div className="flex items-baseline justify-between gap-2 text-xs text-slate-400">
            <span className="font-medium text-slate-200 print-ink">
              {isPureAr ? 'جدول الحقيقة لمنطق قفل الحدود (U7, U8, U9)' : 'Table 4.1 — Boundary Interlock Truth Table (U7, U8, U9)'}
            </span>
            {liveCount !== null && (
              <span dir="ltr" className="font-mono tabular-nums text-amber-400">
                Live Count: {String(liveCount).padStart(3, '0')}
              </span>
            )}
          </div>
          <div className="overflow-x-auto border-y border-slate-800/90">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-800">
                <tr className="text-[11px] font-mono text-slate-400">
                  <th className="py-2.5 pe-3 font-medium whitespace-nowrap">State</th>
                  <th className="py-2.5 px-2 font-medium text-center">H_Q3</th>
                  <th className="py-2.5 px-2 font-medium text-center">H_Q0</th>
                  <th className="py-2.5 px-2 font-medium text-center">U_Q0</th>
                  <th className="py-2.5 px-2 font-medium text-center">/H_Q3</th>
                  <th className="py-2.5 px-2 font-medium text-center">OVER</th>
                  <th className="py-2.5 px-2 font-medium text-center">MR</th>
                  <th className="py-2.5 px-2 font-medium text-center">/PL</th>
                  <th className="py-2.5 ps-3 font-medium">{isPureAr ? 'السلوك المنطقي' : 'Hardware Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {BOUNDARY_TRUTH_ROWS.map((row) => {
                  const isLiveMatch =
                    (row.regime.startsWith('000') && liveCount === 0) ||
                    (row.regime.startsWith('100') && liveCount === 100) ||
                    (row.regime.startsWith('001') && liveCount !== null && liveCount > 0 && liveCount < 100);
                  return (
                    <tr
                      key={row.regime}
                      className={`transition-colors hover:bg-slate-800/35 ${
                        isLiveMatch ? 'bg-amber-500/8' : ''
                      }`}
                    >
                      <td className="py-2.5 pe-3 font-mono font-medium text-slate-200 print-ink whitespace-nowrap tabular-nums">
                        {row.regime}
                      </td>
                      <td className="py-2.5 px-2 text-center"><BitCell value={row.hBits[0]} /></td>
                      <td className="py-2.5 px-2 text-center"><BitCell value={row.hBits[3]} /></td>
                      <td className="py-2.5 px-2 text-center"><BitCell value={row.u0} /></td>
                      <td className="py-2.5 px-2 text-center"><BitCell value={row.notHq3} /></td>
                      <td className="py-2.5 px-2 text-center">
                        <BitCell value={row.over100} highlightTone="crimson" />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <BitCell value={row.mrAll} highlightTone="crimson" />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <BitCell value={row.plAll} highlightTone={row.plAll === 0 ? 'crimson' : 'emerald'} />
                      </td>
                      <td className={`py-2.5 ps-3 text-slate-400 print-muted ${isPureAr ? 'font-arabic' : ''}`}>
                        {isPureAr ? row.actionAr : row.actionEn}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 05: 74HC4511 DECODERS & INTERACTIVE BCD LAB ==================== */}
      <section id={CHAPTERS[4].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[4]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlight={() =>
            onSpotlightRefs(['U10', 'U11', 'U12', 'DS1', 'DS2', 'DS3', 'R9', 'R10', 'R16', 'R23'], 'Ch. 05 — Decoders & 7-Segment Displays')
          }
        />

        <div className="flex flex-col gap-4">
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-300 print-muted leading-[1.75]">
              Each 4-bit BCD nibble (<span className="font-mono">Q0–Q3</span>) drives a dedicated{' '}
              <span className="font-mono text-slate-100 print-ink">74HC4511N</span> decoder (<span className="font-mono">U10–U12</span>) wired in transparent
              mode (<span className="font-mono">/LT = VCC</span>, <span className="font-mono">/BI = VCC</span>, <span className="font-mono">LE = GND</span>). Twenty-one independent{' '}
              <span className="font-mono">330 Ω</span> current-limiting resistors (<span className="font-mono">R9–R29</span>) guarantee uniform optical luminance whether displaying{' '}
              <span className="font-mono">1</span> (2 segments) or <span className="font-mono">8</span> (7 segments), with zero multiplexing flicker.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-300 print-muted font-arabic leading-[1.9]">
              يُغذّي كل مخرج BCD رباعي البتات (<span dir="ltr" className="font-mono">Q0–Q3</span>) مفكك شيفرة مستقلاً{' '}
              <span dir="ltr" className="font-mono text-slate-100 print-ink">74HC4511N</span> في الوضع الشفاف المباشر. وتضمن 21 مقاومة مستقلة{' '}
              (<span dir="ltr" className="font-mono">330 Ω</span> لكل مقطع في <span dir="ltr" className="font-mono">R9–R29</span>) سطوعاً متجانساً تماماً بين جميع الأرقام دون أي تقطيع أو وميض.
            </p>
          )}
        </div>

        <FormulaCallout
          tone="cyan"
          labelEn="Signal Theory · Segment Current Limiting (5161AS Common Cathode)"
          labelAr="نظرية الإشارة · حساب تيار المقاطع السبعة"
          equation="I_seg = (V_OH - V_f) / R_seg ≈ (4.9 V - 2.0 V) / 330 Ω ≈ 8.8 – 9.1 mA per segment"
          captionEn="Worst-case all-segments display (888 = 21 segments) draws ~188 mA, staying comfortably within the 500 mA PPTC fuse F1 and 74HC4511 package limits."
          captionAr="عند إضاءة جميع المقاطع (21 مقطعاً) يسحب العرض نحو 188 مللي أمبير فقط، ضمن الحدود الآمنة للفيوز F1 وشرائح 74HC4511N."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        {/* Interactive 0–100 BCD Explorer */}
        <div className="no-print py-4 border-y border-slate-800/80 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-slate-200">
                {isPureAr ? 'اختبار تفاعلي لقيم BCD من 000 إلى 100' : 'Interactive 000–100 BCD & Units Segment Inspector'}
              </span>
              <span dir="ltr" className="text-xs font-mono tabular-nums text-slate-400">
                Value = {String(explorerVal).padStart(3, '0')} · H={expH} · T={expT} · U={expU}
              </span>
            </div>

            {/* Compact Live Units 7-Segment SVG Preview */}
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 42 66" className="w-9 h-14 bg-[#080B12] border border-slate-800 rounded-sm p-1">
                <polygon points="9,6 33,6 30,10 12,10" fill={segs.a ? '#EF4444' : '#1E293B'} />
                <polygon points="34,7 36,10 34,30 31,28 32,11" fill={segs.b ? '#EF4444' : '#1E293B'} />
                <polygon points="33,35 35,37 33,57 30,54 31,37" fill={segs.c ? '#EF4444' : '#1E293B'} />
                <polygon points="9,58 31,58 28,54 12,54" fill={segs.d ? '#EF4444' : '#1E293B'} />
                <polygon points="8,35 11,37 10,54 7,57 6,37" fill={segs.e ? '#EF4444' : '#1E293B'} />
                <polygon points="9,7 12,11 11,28 8,30 7,10" fill={segs.f ? '#EF4444' : '#1E293B'} />
                <polygon points="10,32 13,30 30,30 33,32 30,34 13,34" fill={segs.g ? '#EF4444' : '#1E293B'} />
              </svg>
              <div dir="ltr" className="font-mono text-xs tabular-nums flex flex-col gap-0.5">
                <span className="text-slate-400">U4 BCD</span>
                <span className="text-amber-400 font-semibold">
                  {((expU >> 3) & 1)}{((expU >> 2) & 1)}{((expU >> 1) & 1)}{(expU & 1)}₂
                </span>
              </div>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            value={explorerVal}
            onChange={(e) => setExplorerVal(Number(e.target.value))}
            aria-label="Scrub BCD value from 0 to 100"
            className="w-full bench-slider"
          />

          <div className="flex flex-wrap items-center gap-1.5" dir="ltr">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 42, 99, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setExplorerVal(preset)}
                className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-sm border transition-colors cursor-pointer ${
                  explorerVal === preset
                    ? 'bg-amber-500 text-slate-950 border-amber-500 font-semibold'
                    : 'bg-[#0C1018] text-slate-400 border-slate-800 hover:text-slate-100 hover:border-slate-600'
                }`}
              >
                {String(preset).padStart(3, '0')}
              </button>
            ))}
          </div>
        </div>

        {/* Hairline 0–9 BCD-to-7-Segment Truth Table */}
        <div className="flex flex-col gap-2 print-avoid-break">
          <div className="flex items-baseline justify-between gap-2 text-xs text-slate-400">
            <span className="font-medium text-slate-200 print-ink">
              {isPureAr ? 'جدول الحقيقة لمفكك الشيفرة 74HC4511N (0–9)' : 'Table 5.1 — 74HC4511N BCD-to-7-Segment Truth Table'}
            </span>
            <span dir="ltr" className="font-mono tabular-nums text-slate-500">
              Units Digit = {expU}
            </span>
          </div>
          <div className="overflow-x-auto border-y border-slate-800/90 max-h-[340px]">
            <table className="w-full text-center border-collapse text-xs">
              <thead className="sticky top-0 bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-800">
                <tr className="text-[11px] font-mono text-slate-400">
                  <th className="py-2 px-2 text-left font-medium">Digit</th>
                  <th className="py-2 px-1.5 font-medium">Q3</th>
                  <th className="py-2 px-1.5 font-medium">Q2</th>
                  <th className="py-2 px-1.5 font-medium">Q1</th>
                  <th className="py-2 px-1.5 font-medium border-e border-slate-800/80">Q0</th>
                  <th className="py-2 px-1.5 font-medium">a</th>
                  <th className="py-2 px-1.5 font-medium">b</th>
                  <th className="py-2 px-1.5 font-medium">c</th>
                  <th className="py-2 px-1.5 font-medium">d</th>
                  <th className="py-2 px-1.5 font-medium">e</th>
                  <th className="py-2 px-1.5 font-medium">f</th>
                  <th className="py-2 px-1.5 font-medium">g</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                  const s = SEG_MAP[d];
                  const active = d === expU;
                  return (
                    <tr
                      key={d}
                      onClick={() => setExplorerVal(expH * 100 + expT * 10 + d)}
                      className={`cursor-pointer transition-colors hover:bg-slate-800/35 ${
                        active ? 'bg-amber-500/10' : ''
                      }`}
                    >
                      <td className={`py-2 px-2 text-left font-mono tabular-nums font-semibold ${active ? 'text-amber-400' : 'text-slate-200 print-ink'}`}>
                        {d}
                      </td>
                      <td className="py-2 px-1.5"><BitCell value={(d >> 3) & 1} /></td>
                      <td className="py-2 px-1.5"><BitCell value={(d >> 2) & 1} /></td>
                      <td className="py-2 px-1.5"><BitCell value={(d >> 1) & 1} /></td>
                      <td className="py-2 px-1.5 border-e border-slate-800/80"><BitCell value={d & 1} /></td>
                      <td className="py-2 px-1.5"><BitCell value={s.a ? 1 : 0} highlightTone="crimson" /></td>
                      <td className="py-2 px-1.5"><BitCell value={s.b ? 1 : 0} highlightTone="crimson" /></td>
                      <td className="py-2 px-1.5"><BitCell value={s.c ? 1 : 0} highlightTone="crimson" /></td>
                      <td className="py-2 px-1.5"><BitCell value={s.d ? 1 : 0} highlightTone="crimson" /></td>
                      <td className="py-2 px-1.5"><BitCell value={s.e ? 1 : 0} highlightTone="crimson" /></td>
                      <td className="py-2 px-1.5"><BitCell value={s.f ? 1 : 0} highlightTone="crimson" /></td>
                      <td className="py-2 px-1.5"><BitCell value={s.g ? 1 : 0} highlightTone="crimson" /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 06: GUIDED HARDWARE EXPERIMENTS ==================== */}
      <section id={CHAPTERS[5].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[5]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        <div className="flex flex-col gap-3">
          {WALKTHROUGH_STEPS.map((step) => (
            <div
              key={step.num}
              className="print-surface print-avoid-break bg-[#0E131D] border border-slate-800/85 rounded-md p-4 sm:p-5 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold tracking-wider uppercase text-amber-400 tabular-nums">
                  {isPureAr ? `تجربة ${step.num}` : `Step ${step.num}`}
                </span>
                <div className="no-print flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSpotlightRefs(step.refs, step.spotlightLabel)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{isPureAr ? 'تحديد على اللوحة' : 'Spotlight on PCB'}</span>
                    <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSpotlightRefs(step.refs, step.spotlightLabel);
                      onLaunchScenario(step.scenario);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/35 hover:bg-amber-500 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3 h-3 shrink-0" />
                    <span>{isPureAr ? step.actionLabelAr : step.actionLabelEn}</span>
                  </button>
                </div>
              </div>

              {showEn && (
                <div dir="ltr" className="flex flex-col gap-1">
                  <h3 className="text-sm font-semibold text-slate-100 print-ink">{step.titleEn}</h3>
                  <p className="text-xs sm:text-sm text-slate-400 print-muted leading-relaxed">{step.descEn}</p>
                </div>
              )}
              {showAr && (
                <div
                  dir="rtl"
                  className={`flex flex-col gap-1 font-arabic ${showEn ? 'pt-2 border-t border-slate-800/70' : ''}`}
                >
                  <h3 className="text-sm font-semibold text-slate-100 print-ink">{step.titleAr}</h3>
                  <p className="text-xs sm:text-sm text-slate-400 print-muted leading-relaxed">{step.descAr}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CHAPTER 07: ASSEMBLY CHECKLIST & TROUBLESHOOTING ==================== */}
      <section id={CHAPTERS[6].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[6]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        {/* Completion Progress Bar */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300 print-ink">
              {isPureAr ? 'تقدّم قائمة التجميع والاختبار المعملي' : 'Commissioning & Bench Verification Progress'}
            </span>
            <span dir="ltr" className="font-mono tabular-nums text-amber-400 font-semibold">
              {completedChecks} / {LAB_CHECKLIST.length} ({checkPct}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${checkPct}%` }}
            />
          </div>
        </div>

        {/* Interactive Numbered Stepper Checklist Cards */}
        <div className="flex flex-col gap-2.5">
          {LAB_CHECKLIST.map((item) => {
            const done = !!checkedItems[item.id];
            return (
              <div
                key={item.id}
                className={`print-surface print-avoid-break rounded-md border p-4 flex flex-col gap-2.5 transition-colors ${
                  done
                    ? 'bg-emerald-950/15 border-emerald-800/50'
                    : 'bg-[#0E131D] border-slate-800/85 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCheck(item.id)}
                    aria-pressed={done}
                    className="flex items-start gap-3 text-start cursor-pointer flex-1 min-w-0"
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                          : 'border-slate-600 bg-slate-950'
                      }`}
                    >
                      {done && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-400 tabular-nums">
                          {isPureAr ? `الخطوة ${item.num}` : `Step ${item.num}`}
                        </span>
                        {showEn && (
                          <span
                            dir="ltr"
                            className={`text-sm font-semibold ${
                              done ? 'text-emerald-300 line-through decoration-emerald-600/60' : 'text-slate-100 print-ink'
                            }`}
                          >
                            {item.titleEn}
                          </span>
                        )}
                        {!showEn && showAr && (
                          <span
                            dir="rtl"
                            className={`text-sm font-semibold font-arabic ${
                              done ? 'text-emerald-300 line-through decoration-emerald-600/60' : 'text-slate-100 print-ink'
                            }`}
                          >
                            {item.titleAr}
                          </span>
                        )}
                      </div>
                      {showEn && showAr && (
                        <span dir="rtl" className="text-xs font-semibold text-slate-300 font-arabic">
                          {item.titleAr}
                        </span>
                      )}
                      {showEn && (
                        <p dir="ltr" className="text-xs text-slate-400 print-muted leading-relaxed">
                          {item.en}
                        </p>
                      )}
                      {showAr && (
                        <p dir="rtl" className="text-xs text-slate-400 print-muted font-arabic leading-relaxed">
                          {item.ar}
                        </p>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSpotlightRefs(item.refs, item.spotlightLabel)}
                    className="no-print inline-flex items-center gap-1 text-[11px] font-medium text-amber-400/90 hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 mt-0.5"
                  >
                    <span>{isPureAr ? 'على اللوحة' : 'Spotlight on PCB'}</span>
                    <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Hairline Diagnostic Troubleshooting Matrix */}
        <div className="pt-4 flex flex-col gap-2.5 print-avoid-break">
          <h3 className="text-sm font-semibold text-slate-200 print-ink">
            {isPureAr ? 'دليل تشخيص الأعطال الميداني' : 'Table 7.1 — Hardware Troubleshooting Matrix'}
          </h3>
          <div className="overflow-x-auto border-y border-slate-800/90">
            <table className="w-full text-start border-collapse text-xs">
              <thead className="sticky top-0 bg-[#0D1119]/95 border-b border-slate-800">
                <tr className="text-[11px] font-mono text-slate-400">
                  <th className="py-2.5 pe-3 font-medium">{isPureAr ? 'العرض الظاهر' : 'Observed Symptom'}</th>
                  <th className="py-2.5 px-3 font-medium">{isPureAr ? 'السبب الجذري' : 'Likely Root Cause'}</th>
                  <th className="py-2.5 ps-3 font-medium">{isPureAr ? 'الحل والفحص' : 'Verification & Fix'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {TROUBLESHOOT_ROWS.map((row) => (
                  <tr key={row.symptomEn} className="hover:bg-slate-800/35 align-top">
                    <td className="py-3 pe-3 font-medium text-slate-200 print-ink">
                      {showEn && <div dir="ltr">{row.symptomEn}</div>}
                      {showAr && (
                        <div dir="rtl" className={`font-arabic ${showEn ? 'text-slate-400 mt-1' : ''}`}>
                          {row.symptomAr}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onSpotlightRefs(row.refs, row.symptomEn)}
                        className="no-print mt-1.5 inline-flex items-center gap-1 text-[11px] text-amber-400/90 hover:text-amber-300 cursor-pointer"
                      >
                        <span>{isPureAr ? 'تحديد المكونات' : 'Spotlight parts'}</span>
                        <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                      </button>
                    </td>
                    <td className="py-3 px-3 text-slate-400 print-muted leading-relaxed">
                      {showEn && <div dir="ltr">{row.causeEn}</div>}
                      {showAr && (
                        <div dir="rtl" className={`font-arabic ${showEn ? 'mt-1 text-slate-500' : ''}`}>
                          {row.causeAr}
                        </div>
                      )}
                    </td>
                    <td className="py-3 ps-3 text-slate-300 print-muted leading-relaxed">
                      {showEn && <div dir="ltr">{row.fixEn}</div>}
                      {showAr && (
                        <div dir="rtl" className={`font-arabic ${showEn ? 'mt-1 text-slate-400' : ''}`}>
                          {row.fixAr}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 08: COMPLETE BILL OF MATERIALS ==================== */}
      <section id={CHAPTERS[7].id} className="scroll-mt-24 flex flex-col gap-5 pb-12">
        <ChapterHeader
          chapter={CHAPTERS[7]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        {/* Functional BOM Category Filter + Search */}
        <div className="no-print flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {bomCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setBomCategory(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm border transition-colors whitespace-nowrap cursor-pointer ${
                  bomCategory === cat
                    ? 'bg-amber-500 text-slate-950 border-amber-500 font-semibold'
                    : 'bg-[#0C1018] text-slate-400 border-slate-800 hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={bomQuery}
                onChange={(e) => setBomQuery(e.target.value)}
                placeholder={isPureAr ? 'ابحث برمز القطعة أو القيمة (مثل U4 أو 330)...' : 'Filter designator, part, or value (e.g. U4, 330Ω)...'}
                className="w-full ps-8 pe-3 py-1.5 text-xs bg-[#0C1018] border border-slate-800 rounded-md text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500/70"
              />
            </div>
            <span dir="ltr" className="text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
              {filteredBom.length} line items · {totalBomQty} THT parts
            </span>
          </div>
        </div>

        {/* Sticky-Header Hairline BOM Table */}
        <div className="overflow-x-auto border-y border-slate-800/90 max-h-[460px]">
          <table className="w-full text-left border-collapse text-xs" dir="ltr">
            <thead className="sticky top-0 bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-800 z-10">
              <tr className="text-[11px] font-mono text-slate-400">
                <th className="py-2.5 pe-3 font-medium whitespace-nowrap">Ref</th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">Part / Value</th>
                {!isDocked && <th className="py-2.5 px-2 font-medium whitespace-nowrap">Package</th>}
                <th className="py-2.5 px-2 font-medium text-right whitespace-nowrap">Qty</th>
                <th className="py-2.5 ps-3 font-medium text-right whitespace-nowrap no-print">PCB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredBom.map((item) => {
                const refs = expandBomDesignators(item.designators);
                return (
                  <tr key={item.id} className="hover:bg-slate-800/35 transition-colors align-top">
                    <td className="py-2.5 pe-3 font-mono font-semibold text-amber-300 print-ink whitespace-nowrap">
                      {item.designators}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="font-mono text-slate-100 print-ink">{item.partNumber}</div>
                      <div className="text-[11px] text-slate-400 print-muted mt-0.5">{item.valueSpec}</div>
                    </td>
                    {!isDocked && (
                      <td className="py-2.5 px-2 font-mono text-slate-400 print-muted whitespace-nowrap">
                        {item.packageType}
                      </td>
                    )}
                    <td className="py-2.5 px-2 font-mono tabular-nums text-right text-slate-200 print-ink">
                      {item.qty}
                    </td>
                    <td className="py-2.5 ps-3 text-right whitespace-nowrap no-print">
                      <button
                        type="button"
                        onClick={() => onSpotlightRefs(refs, `${item.designators} (${item.partNumber})`)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400/90 hover:text-amber-300 cursor-pointer"
                      >
                        <span>Spotlight</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </article>
  );

  // ==================== DOCKED 420PX SPLIT-VIEW PANEL ====================
  if (isDocked) {
    return (
      <aside
        dir={isPureAr ? 'rtl' : 'ltr'}
        aria-label="Docked interactive hardware manual"
        className={`w-full xl:w-[420px] shrink-0 xl:sticky xl:top-[68px] xl:h-[calc(100vh-88px)] flex flex-col bg-[#0D1119] border border-slate-800 rounded-lg overflow-hidden ${
          isPureAr ? 'font-arabic' : ''
        }`}
      >
        {/* Docked Sticky Header */}
        <div className="px-4 py-3 bg-[#101520] border-b border-slate-800 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-slate-100 truncate">
                {isPureAr ? 'الدليل التفاعلي (مثبّت)' : 'Hardware Monograph'}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {Math.round(readProgress)}%
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleDock}
                title={isPureAr ? 'فتح الدليل الكامل' : 'Expand full two-column monograph'}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] font-medium text-slate-300 bg-slate-900 border border-slate-700/80 hover:text-amber-300 hover:border-amber-500/50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="w-3 h-3" />
                <span>{isPureAr ? 'ملء الشاشة' : 'Full View'}</span>
              </button>
              {onCloseDock && (
                <button
                  type="button"
                  onClick={onCloseDock}
                  aria-label="Close docked manual"
                  className="p-1 rounded-sm text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Quick Chapter Jump + Language Switcher */}
          <div className="flex items-center justify-between gap-2">
            <select
              aria-label="Jump to chapter"
              value={activeChapterId}
              onChange={(e) => scrollToChapter(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1 text-xs bg-[#090C12] border border-slate-800 rounded-sm text-slate-200 focus:outline-none focus:border-amber-500/70"
            >
              {CHAPTERS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.num} · {isPureAr ? ch.shortAr : ch.shortEn}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center p-0.5 bg-[#090C12] border border-slate-800 rounded-sm shrink-0">
              {(
                [
                  ['en', 'EN'],
                  ['dual', 'Dual'],
                  ['ar', 'عربي'],
                ] as Array<[LangMode, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectLang(id)}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded-[2px] transition-colors cursor-pointer ${
                    lang === id ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-slate-100'
                  } ${id === 'ar' ? 'font-arabic' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Active Hairline Reading Progress Bar */}
          <div className="w-full h-[1.5px] bg-slate-800/80 overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-all duration-150"
              style={{ width: `${readProgress}%` }}
            />
          </div>
        </div>

        {/* Scrollable Docked Body */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-5 py-5">
          {monographContent}
        </div>
      </aside>
    );
  }

  // ==================== FULL TWO-COLUMN EDITORIAL MONOGRAPH ====================
  return (
    <div
      dir={isPureAr ? 'rtl' : 'ltr'}
      className={`max-w-[1160px] mx-auto px-5 sm:px-8 py-8 ${isPureAr ? 'font-arabic' : ''}`}
    >
      <div className="flex flex-col lg:flex-row items-start gap-10 lg:gap-14">
        {/* Sticky 240px Outline Rail (Mirrors cleanly in Arabic RTL via flex + dir) */}
        <aside className="no-print w-full lg:w-[240px] shrink-0 lg:sticky lg:top-[76px] flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>{isPureAr ? 'فهرس الدليل' : 'Monograph Outline'}</span>
              <span className="tabular-nums text-amber-400">{Math.round(readProgress)}%</span>
            </div>
            {/* Active Hairline Progress Bar */}
            <div className="w-full h-[2px] bg-slate-800/90 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-150"
                style={{ width: `${readProgress}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500">
              {isPureAr ? '12 دقيقة قراءة · 8 فصول' : '~12 min read · 8 chapters'}
            </div>
          </div>

          {/* Numbered Chapters 01–08 with Active Start Hairline Indicator */}
          <nav aria-label="Manual chapters" className="flex flex-col border-s border-slate-800">
            {CHAPTERS.map((ch) => {
              const active = activeChapterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => scrollToChapter(ch.id)}
                  className={`-ms-px ps-3.5 py-2 text-start text-xs transition-colors border-s-2 flex items-baseline gap-2.5 cursor-pointer ${
                    active
                      ? 'border-amber-400 text-slate-100 font-semibold'
                      : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-600'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      active ? 'text-amber-400' : 'text-slate-600'
                    }`}
                  >
                    {ch.num}
                  </span>
                  <span className="truncate">{isPureAr ? ch.shortAr : ch.shortEn}</span>
                </button>
              );
            })}
          </nav>

          {/* Rail Actions: Dock Next to PCB + Print PDF */}
          <div className="pt-4 border-t border-slate-800/80 flex flex-col gap-2">
            <button
              type="button"
              onClick={onToggleDock}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{isPureAr ? 'تثبيت الدليل بجانب اللوحة' : 'Dock Next to PCB'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium bg-[#0E131D] border border-slate-800 text-slate-300 hover:text-slate-100 hover:border-slate-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>{isPureAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
            </button>
          </div>
        </aside>

        {/* Generous Editorial Reading Column (max-w-[74ch]) */}
        {monographContent}
      </div>
    </div>
  );
};
