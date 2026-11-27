import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Crosshair,
  Maximize2,
  PanelRightOpen,
  Play,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { BOM_ITEMS, BomItem } from '../data/hardwareData';
import type { CircuitState } from '../engine/circuitEngine';
import type { UiLocale } from '../utils/i18n';
import {
  DipPinoutGallery,
  ModernAcademyEmblemSlot,
  StageSignalFlowDiagram,
  TimingAndDebounceDiagram,
} from './ManualDiagrams';

export type ManualScenarioId =
  | 'up_wrap_100'
  | 'down_wrap_000'
  | 'manual_debounce'
  | 'power_on_reset'
  | 'open_probe'
  | 'open_kicad';

type LangMode = 'en' | 'ar' | 'dual';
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
    titleEn: 'System Architecture & Signal Flow',
    titleAr: 'المعمارية الرقمية وتدفق الإشارات',
    shortEn: 'Architecture',
    shortAr: 'المعمارية',
  },
  {
    num: '02',
    id: 'manual-ch-02',
    titleEn: '5.00V Power Rail, Protection & Reset',
    titleAr: 'مصدر الجهد 5 فولت والحماية وتصفير التشغيل',
    shortEn: 'Power & Reset',
    shortAr: 'الطاقة والتصفير',
  },
  {
    num: '03',
    id: 'manual-ch-03',
    titleEn: 'NE555P Oscillator & Schmitt Debouncing',
    titleAr: 'مذبذب NE555P وإزالة ارتداد الأزرار',
    shortEn: 'Clock & Debounce',
    shortAr: 'الساعة والارتداد',
  },
  {
    num: '04',
    id: 'manual-ch-04',
    titleEn: '74HC192N Cascade, Pinouts & 0–100 Interlock',
    titleAr: 'عدّادات 74HC192N ومخططات الأطراف وقفل الحدود',
    shortEn: 'Counters & Interlock',
    shortAr: 'العدّادات والحدود',
  },
  {
    num: '05',
    id: 'manual-ch-05',
    titleEn: '74HC4511N Decoding & BCD Truth Lab',
    titleAr: 'مفكك 74HC4511N ومعمل جدول الحقيقة BCD',
    shortEn: 'Decoders & BCD Lab',
    shortAr: 'الشاشات ومعمل BCD',
  },
  {
    num: '06',
    id: 'manual-ch-06',
    titleEn: 'Hardware Verification Protocols',
    titleAr: 'بروتوكولات الاختبار العملي والتجارب',
    shortEn: 'Test Protocols',
    shortAr: 'التجارب العملية',
  },
  {
    num: '07',
    id: 'manual-ch-07',
    titleEn: 'Bench Commissioning & Fault Matrix',
    titleAr: 'قائمة الفحص المعملي وجدول تشخيص الأعطال',
    shortEn: 'Commissioning',
    shortAr: 'الفحص والأعطال',
  },
  {
    num: '08',
    id: 'manual-ch-08',
    titleEn: 'Complete Bill of Materials (85 THT Parts)',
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
    descEn:
      'Regulated 5.00V entry (J1) protected by 500 mA PPTC fuse F1, master switch SW1, and 1N5819 Schottky crowbar D3. Bulk cap C1 (100 µF) and twelve local 100 nF ceramics suppress rail droop; R5/R33/C6 holds U2B low for 1.22 ms at power-up to clear all counters.',
    descAr:
      'مدخل تغذية 5.00V عبر J1 محمي بفيوز F1 (500 mA) ومفتاح SW1 ودايود شوتكي D3 (1N5819). يحافظ المكثف C1 (100 µF) مع 12 مكثف عزل 100 nF على استقرار الجهد، بينما تُبقي دائرة R5/R33/C6 بوابة U2B منخفضة لمدة 1.22 ms عند البدء.',
    parts: 'J1, F1, SW1, D3, C1, R5, R33, C6, LED1',
    refs: ['J1', 'F1', 'SW1', 'D3', 'C1', 'R1', 'R5', 'C6', 'LED1'],
    spotlightLabel: 'Stage 1 — Power & POR',
  },
  {
    num: '02',
    titleEn: 'Clock Generation, Schmitt Debounce & Mode Mux',
    titleAr: 'توليد النبضات وإزالة الارتداد وموزع الوضع',
    descEn:
      'NE555P (U1) astable oscillator sweeps 0.46–9.7 Hz via RV1, multiplexed by U3 (74HC157N, Pin 1 SELECT from SW2) against manual button BTN_CLK conditioned through R4/R32/C5 and Schmitt inverter U2A (74HC14N, ΔV_hyst ≈ 1.55 V).',
    descAr:
      'مذبذب U1 (NE555P) بتردد متغير 0.46–9.7 Hz عبر RV1، يختار الموزع U3 (74HC157N، طرف 1 من SW2) بينه وبين الزر اليدوي BTN_CLK المرشّح عبر R4/R32/C5 وبوابة شميت U2A (74HC14N).',
    parts: 'U1, RV1, C3, C4, BTN_CLK, R4, R32, C5, U2, U3, SW2',
    refs: ['U1', 'RV1', 'C3', 'C4', 'BTN_CLK', 'R4', 'R32', 'C5', 'U2', 'U3', 'SW2'],
    spotlightLabel: 'Stage 2 — Clock & Debounce',
  },
  {
    num: '03',
    titleEn: 'Synchronous 74HC192N Cascade & 0–100 Limit Logic',
    titleAr: 'تسلسل 74HC192N المتزامن ومنطق قفل الحدود 0–100',
    descEn:
      'U4 (Units), U5 (Tens), and U6 (Hundreds) cascade via Pin 12 /TCU → Pin 5 CPU and Pin 13 /TCD → Pin 4 CPD. Combinational gates U7/U8/U9 detect transient 101 (OVER_100 = H_Q0·/H_Q3·U_Q0 → 1.0 µs MR_ALL) and 999 (H_Q3 → 1.0 µs /PL_ALL loading hardwired 100).',
    descAr:
      'تتسلسل عدّادات U4 وU5 وU6 عبر /TCU (طرف 12) إلى CPU (طرف 5) و/TCD (طرف 13) إلى CPD (طرف 4). تكتشف البوابات U7/U8/U9 حالة 101 اللحظية لتفعيل MR_ALL (1.0 µs) وحالة 999 (H_Q3=1) لتحميل القيمة 100 عبر /PL_ALL.',
    parts: 'U4, U5, U6, U7, U8, U9, D1, D2, R30, R31, C7, C8, SW3',
    refs: ['U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'D1', 'D2', 'R30', 'R31', 'C7', 'C8', 'SW3'],
    spotlightLabel: 'Stage 3 — Counters & Wrap Interlock',
  },
  {
    num: '04',
    titleEn: '74HC4511N Decoding & Common-Cathode Displays',
    titleAr: 'مفككات 74HC4511N وشاشات الكاثود المشترك',
    descEn:
      'Three 74HC4511N BCD decoders (U10–U12) run unlatched (Pin 5 LE = GND, Pin 3 /LT = 5V, Pin 4 /BI = 5V), driving 21 dedicated 330 Ω current-limiting resistors (R9–R29, ~8.8 mA/segment) into three static 5161AS common-cathode displays.',
    descAr:
      'تعمل شرائح U10–U12 (74HC4511N) في الوضع الشفاف المباشر (LE=GND، /LT=/BI=5V) لتقود 21 مقاومة مستقلة بقيمة 330 Ω (~8.8 mA لكل مقطع) نحو ثلاث شاشات 5161AS بدون وميض.',
    parts: 'U10, U11, U12, R9–R29, DS1–DS3',
    refs: ['U10', 'U11', 'U12', 'DS1', 'DS2', 'DS3', 'R9', 'R16', 'R23'],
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
    titleEn: 'Power-On Reset Verification (Boot to 000)',
    titleAr: 'التحقق من تصفير بدء التشغيل (000)',
    descEn:
      'Toggle SW1 ON. Discharged C6 (100 nF) holds U2B Pin 3 < 1.60 V for τ = 1.22 ms, driving U9A Pin 3 (MR_ALL) HIGH and forcing U4–U6 Pin 14 MR to clear all three displays to 000 synchronously.',
    descAr:
      'عند تشغيل SW1 يُبقي المكثف C6 مدخل U2B (طرف 3) أقل من 1.60 V لمدة 1.22 ms، فتُفعّل البوابة U9A خط MR_ALL (طرف 14 في U4–U6) لتصفير الخانات فوراً إلى 000.',
    actionLabelEn: 'Trigger Reset',
    actionLabelAr: 'اختبر التصفير',
    scenario: 'power_on_reset',
    refs: ['SW1', 'R5', 'R33', 'C6', 'BTN_RST', 'U2', 'U9'],
    spotlightLabel: 'Power-On Reset Path',
  },
  {
    num: '02',
    titleEn: 'Manual Step Mode & RC Schmitt Debouncing',
    titleAr: 'الخطوة اليدوية وإزالة ارتداد الزر عبر 74HC14N',
    descEn:
      'Set SW2 to MANUAL (U3 Pin 1 = LOW) and actuate BTN_CLK. Observe CH1 mechanical chatter on BTN_RAW clamped inside the 1.55 V deadband across C5 so U2A outputs a single clean pulse to CLK_MAIN.',
    descAr:
      'ضع SW2 على الوضع اليدوي (طرف 1 في U3 منخفض) واضغط BTN_CLK. يمتص المرشح R4/R32/C5 مع بوابة U2A ارتداد الملامس ليصل نبض واحد نظيف إلى CLK_MAIN.',
    actionLabelEn: 'Load Manual Mode',
    actionLabelAr: 'افتح الوضع اليدوي',
    scenario: 'manual_debounce',
    refs: ['SW2', 'BTN_CLK', 'R4', 'R32', 'C5', 'U2', 'U3'],
    spotlightLabel: 'Manual Debounce & Mux',
  },
  {
    num: '03',
    titleEn: 'Upper Modulus Rollover (099 → 100 → 000)',
    titleAr: 'التفاف الحد الأعلى (099 ← 100 ← 000)',
    descEn:
      'In AUTO + UP mode, clocking past 100 enters transient state 101 (H_Q0=1, H_Q3=0, U_Q0=1). U7A/U8D assert OVER_100, charging C7 (1 nF) via D1 to hold MR_ALL HIGH for 1.0 µs until all 3 ICs settle at 000.',
    descAr:
      'في العدّ التصاعدي بعد 100 يدخل النظام لحظياً إلى 101 فتتفعّل OVER_100، ويشحن الدايود D1 المكثف C7 (1 nF) لتمديد نبضة MR_ALL إلى 1.0 µs وتصفير U4–U6 إلى 000 دون تعليق.',
    actionLabelEn: 'Test 099 → 100',
    actionLabelAr: 'اختبر 100 ← 000',
    scenario: 'up_wrap_100',
    refs: ['U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'D1', 'R30', 'C7'],
    spotlightLabel: '100 → 000 Rollover Logic',
  },
  {
    num: '04',
    titleEn: 'Lower Modulus Underflow Preset (000 → 100 → 099)',
    titleAr: 'التفاف الحد الأدنى والتحميل المتوازي (000 ← 100 ← 099)',
    descEn:
      'Flip SW3 to DOWN (LED4 OFF). Clocking below 000 borrows U4–U6 to transient 999 (H_Q3 = 1). U8D (/H_Q3 = 0) inhibits false reset while D2/R31/C8 → U2E drives Pin 11 (/PL_ALL) LOW for 1.0 µs to load 100.',
    descAr:
      'عند النزول تحت 000 تستلف العدّادات لحظياً إلى 999 (H_Q3=1). تمنع البوابة U8D التصفير الخاطئ بينما تُنزل D2/R31/C8 → U2E طرف التحميل /PL_ALL (طرف 11) لمدة 1.0 µs لتحميل 100.',
    actionLabelEn: 'Test 000 → 100',
    actionLabelAr: 'اختبر 000 ← 100',
    scenario: 'down_wrap_000',
    refs: ['SW3', 'U4', 'U5', 'U6', 'U8', 'D2', 'R31', 'C8'],
    spotlightLabel: '000 → 100 Underflow Path',
  },
  {
    num: '05',
    titleEn: '6-Channel Timing Capture in Logic Probe',
    titleAr: 'التقاط القنوات الست في فاحص المنطق',
    descEn:
      'Inspect live waveforms across BTN_RAW, CLK_MAIN, idle-HIGH CPU_IN/CPD_IN clock gating, and deterministic MR_ALL / /PL_ALL wraparound strobes at 20 Hz rolling sweep.',
    descAr:
      'اعرض الموجات الحية لقنوات BTN_RAW وCLK_MAIN وبوابات CPU_IN/CPD_IN ونبضات الالتفاف MR_ALL و/PL_ALL في واجهة فاحص المنطق.',
    actionLabelEn: 'Open Logic Probe',
    actionLabelAr: 'افتح فاحص المنطق',
    scenario: 'open_probe',
    refs: ['U1', 'U2', 'U3', 'LED3'],
    spotlightLabel: 'Clock & Probe Test Nodes',
  },
  {
    num: '06',
    titleEn: '2-Layer KiCad Artwork & ngspice Export',
    titleAr: 'ملفات KiCad الممسورة ومحاكاة ngspice',
    descEn:
      'Verify zero-DRC 180 × 125 mm F.Cu/B.Cu routing, inspect manufacturing Gerbers/BOM, and download the complete KiCad 8 project bundle.',
    descAr:
      'راجع مسارات اللوحة (180×125 mm بصفر أخطاء DRC) وصدّر حزمة مشروع KiCad الكاملة مع ملفات المحاكاة.',
    actionLabelEn: 'Open KiCad Export',
    actionLabelAr: 'افتح تصدير KiCad',
    scenario: 'open_kicad',
    refs: ['DS1', 'DS2', 'DS3', 'J1'],
    spotlightLabel: 'Full 180×125 mm Assembly',
  },
];

interface LabCheckStep {
  id: string;
  num: string;
  titleEn: string;
  titleAr: string;
  specEn: string;
  en: string;
  ar: string;
  refs: string[];
  spotlightLabel: string;
}

const LAB_CHECKLIST: LabCheckStep[] = [
  {
    id: 'bare',
    num: '01',
    titleEn: 'Bare PCB Rail Isolation Check',
    titleAr: 'فحص عزل خطوط التغذية على اللوحة الفارغة',
    specEn: 'R(+5V_IN, GND) > 10 MΩ · R(VCC, GND) > 10 MΩ',
    en: 'Verify open-circuit resistance between +5V_IN, VCC, and GND planes before mounting components.',
    ar: 'تأكد بالأفوميتر من عدم وجود قصر بين خطوط +5V_IN وVCC والأرضي GND قبل اللحام.',
    refs: ['J1', 'F1', 'SW1', 'C1'],
    spotlightLabel: 'Power Entry & Continuity Rails',
  },
  {
    id: 'passives',
    num: '02',
    titleEn: 'Resistors & Polarized Signal Diodes',
    titleAr: 'لحام المقاومات المحورية والدايودات بالقطبية الصحيحة',
    specEn: '35× Axial 1/4W · D1/D2 1N4148 · D3 1N5819',
    en: 'Solder all 35 resistors (verify 330 Ω, 1 kΩ, 2.2 kΩ, 3.3 kΩ, 10 kΩ bands) and align cathode stripes on D1, D2, and D3.',
    ar: 'الحم المقاومات الـ 35 بعد مطابقة ألوان القيم، وطابق اتجاه خط الكاثود على D1 وD2 وD3.',
    refs: ['D1', 'D2', 'D3', 'R1', 'R2', 'R3', 'R30', 'R31'],
    spotlightLabel: 'Diodes & Critical Timing Resistors',
  },
  {
    id: 'sockets',
    num: '03',
    titleEn: 'DIP IC Sockets & Local 100 nF Decoupling',
    titleAr: 'قواعد الشرائح الـ 12 ومكثفات العزل',
    specEn: '1× DIP-8 · 4× DIP-14 · 7× DIP-16 · C2–C20',
    en: 'Orient Pin-1 notches toward board silkscreen markers and solder decoupling ceramics C9–C20 adjacent to each socket.',
    ar: 'ثبّت قواعد الشرائح الـ 12 بمحاذاة علامة الطرف 1، ثم الحم مكثفات العزل 100 nF بجوار كل قاعدة.',
    refs: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'U10', 'U11', 'U12'],
    spotlightLabel: 'All 12 DIP IC Sockets (U1–U12)',
  },
  {
    id: 'pwr',
    num: '04',
    titleEn: 'Empty-Socket 5.00V Power Rail Verification',
    titleAr: 'قياس جهد 5.00V على القواعد قبل تركيب الشرائح',
    specEn: '4.75 V ≤ V(VCC, GND) ≤ 5.25 V · LED1 ON',
    en: 'Apply 5V DC to J1, switch SW1 ON, confirm LED1 illuminates, and verify +5.0 V across Pins 16–8 (or 14–7 / 8–1) on every empty socket.',
    ar: 'وصّل مصدر 5V بالمقبس J1 وشغّل SW1، وتأكد من إضاءة LED1 وقياس +5.0 V على كل قاعدة شريحة قبل تركيبها.',
    refs: ['J1', 'F1', 'SW1', 'D3', 'C1', 'LED1'],
    spotlightLabel: '5V Power Rail Test Points',
  },
  {
    id: 'clk',
    num: '05',
    titleEn: 'NE555P Frequency Sweep Calibration',
    titleAr: 'معايرة نطاق تردد المذبذب عبر RV1',
    specEn: 'U1 Pin 3: 0.46 Hz – 9.7 Hz · Pin 5 CV ≈ 3.33 V',
    en: 'Insert U1 (NE555P) and U3 (74HC157N). Confirm LED3 pulses cleanly and spans ~0.5 Hz to ~9.7 Hz across full RV1 travel.',
    ar: 'ركّب U1 وU3 وتأكد من نبض LED3 وتغير التردد بسلاسة بين 0.5 و9.7 هرتز عبر المقاومة RV1.',
    refs: ['U1', 'RV1', 'C3', 'C4', 'R2', 'R3', 'LED3'],
    spotlightLabel: 'NE555P Clock Oscillator Stage',
  },
  {
    id: 'deb',
    num: '06',
    titleEn: 'Single-Step Debounce Integrity Test',
    titleAr: 'اختبار الخطوة اليدوية وخلوها من الارتداد',
    specEn: '1 Press (BTN_CLK) = Exactly +1 Count',
    en: 'Populate U2 (74HC14N) and remaining ICs. Set SW2 to MANUAL and verify 25 consecutive presses increment Units by 1 without double-triggering.',
    ar: 'ركّب U2 (74HC14N) وبقية الشرائح، حوّل SW2 لليدوي وتأكد أن كل ضغطة على BTN_CLK تزيد الآحاد بمقدار 1 فقط.',
    refs: ['SW2', 'BTN_CLK', 'R4', 'R32', 'C5', 'U2', 'LED2'],
    spotlightLabel: 'Schmitt Debouncer & Mode Switch',
  },
  {
    id: 'up',
    num: '07',
    titleEn: '000–100 Rollover & Underflow Proof',
    titleAr: 'إثبات الالتفاف الصحيح عند 100 و000',
    specEn: 'UP: 100 → 000 · DOWN: 000 → 100',
    en: 'Verify clean UP wraparound 099 → 100 → 000, flip SW3 to DOWN (LED4 OFF), and verify clean 000 → 100 → 099 preset.',
    ar: 'تحقق من انتقال الصعود 099 ← 100 ← 000، ثم اعكس SW3 للنزول وتحقق من انتقال 000 ← 100 ← 099.',
    refs: ['SW3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'LED4'],
    spotlightLabel: '74HC192 Counters & Limit Gates',
  },
  {
    id: 'seg',
    num: '08',
    titleEn: '21-Segment Luminance & Current Budget Check',
    titleAr: 'تجانس إضاءة المقاطع وفحص السحب الكلي للتيار',
    specEn: 'I_seg ≈ 8.8 mA · I_total(088) < 220 mA',
    en: 'Confirm all 21 segments across DS1–DS3 exhibit uniform brightness and total 5V current draw stays below 250 mA.',
    ar: 'تأكد من تساوي سطوع المقاطع الـ 21 في DS1–DS3 وبقاء التيار الكلي أقل من 250 mA.',
    refs: ['U10', 'U11', 'U12', 'DS1', 'DS2', 'DS3', 'R9', 'R16', 'R23'],
    spotlightLabel: 'Decoders, 330Ω Array & Displays',
  },
];

// 74HC192N Operating Mode Control Truth Table (Table 4.1)
const HC192_MODE_ROWS = [
  { modeKey: 'reset', mr: '1', pl: 'X', cpu: 'X', cpd: 'X', actionEn: 'Asynchronous Master Reset (Q3..Q0 = 0000)', actionAr: 'تصفير غير متزامن فوري (Q3..Q0 = 0000)' },
  { modeKey: 'load', mr: '0', pl: '0', cpu: 'X', cpd: 'X', actionEn: 'Asynchronous Parallel Load (Q3..Q0 = P3..P0)', actionAr: 'تحميل متوازي فوري من المداخل P3..P0' },
  { modeKey: 'up', mr: '0', pl: '1', cpu: '↑', cpd: '1', actionEn: 'Count Up (+1 BCD on rising CPU edge; CPD held HIGH)', actionAr: 'عدّ تصاعدي (+1 عند الجبهة الصاعدة لـ CPU مع إبقاء CPD=1)' },
  { modeKey: 'down', mr: '0', pl: '1', cpu: '1', cpd: '↑', actionEn: 'Count Down (-1 BCD on rising CPD edge; CPU held HIGH)', actionAr: 'عدّ تنازلي (-1 عند الجبهة الصاعدة لـ CPD مع إبقاء CPU=1)' },
  { modeKey: 'hold', mr: '0', pl: '1', cpu: '1', cpd: '1', actionEn: 'No Change (Idle HIGH clock gating holds state)', actionAr: 'ثبات الحالة (خطوط الساعة في حالة 1 مستقرة)' },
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
    actionEn: 'Stable zero; next DOWN clock borrows to transient 999',
    actionAr: 'صفر مستقر؛ النبضة التنازلية التالية تستلف لحظياً إلى 999',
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
    actionEn: 'Stable 100 (H_Q0=1, U_Q0=0); next UP clock enters 101',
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
    actionEn: 'OVER_100 fires 1.0 µs MR_ALL pulse → resets to 000',
    actionAr: 'تُفعّل OVER_100 نبضة MR_ALL (1.0 µs) ← تصفير إلى 000',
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

// Standard 74HC4511N segment decoding for digits 0..9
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
    symptomAr: 'الشاشات مطفأة رغم تشغيل SW1',
    causeEn: 'Reverse-polarity supply tripped F1 via D3, or common-anode displays used in place of 5161AS common-cathode.',
    causeAr: 'عكس قطبية المصدر فصل الفيوز F1 عبر D3، أو تركيب شاشات أنود مشترك بدل 5161AS.',
    fixEn: 'Verify center-positive +5.0V jack polarity, let F1 cool 10 s, and confirm 5161AS Pins 3 & 8 tie to GND.',
    fixAr: 'تأكد من قطبية +5.0V، انتظر 10 ثوانٍ ليبرد F1، وتأكد من توصيل الطرفين 3 و8 بالأرضي.',
    refs: ['J1', 'F1', 'D3', 'DS1', 'DS2', 'DS3'],
  },
  {
    symptomEn: 'Counter skips +2 or +3 per manual press',
    symptomAr: 'العدّاد يقفز رقمين أو أكثر بضغطة واحدة',
    causeEn: 'Open solder joint on C5 (100 nF) or non-Schmitt 74HC04 fitted in U2 instead of 74HC14N.',
    causeAr: 'عدم لحام المكثف C5 جيداً أو تركيب 74HC04 بدل شريحة شميت 74HC14N في قاعدة U2.',
    fixEn: 'Verify C5 ties directly to U2 Pin 1 & GND and confirm U2 marking is 74HC14N.',
    fixAr: 'تأكد من لحام C5 بين الطرف 1 لـ U2 والأرضي وتأكد أن الشريحة U2 هي 74HC14N.',
    refs: ['BTN_CLK', 'C5', 'R4', 'R32', 'U2'],
  },
  {
    symptomEn: 'Counter resets to 000 instead of 100 on DOWN wrap',
    symptomAr: 'العدّاد يصفّر إلى 000 بدل 100 عند النزول تحت الصفر',
    causeEn: 'Missing U8D (/H_Q3 interlock) or reversed cathode band on D1 / D2 pulse stretcher.',
    causeAr: 'غياب ربط بوابة U8D (/H_Q3) أو عكس اتجاه الدايود D1 أو D2.',
    fixEn: 'Check D1/D2 cathode stripes face C7/C8 and confirm U7 Pin 10 connects to /H_Q3 (U8 Pin 11).',
    fixAr: 'تأكد أن خط الكاثود في D1 وD2 متجه نحو C7 وC8 وأن الطرف 10 في U7 متصل بـ /H_Q3.',
    refs: ['U8', 'U7', 'D1', 'D2', 'C7', 'C8'],
  },
  {
    symptomEn: 'Single segment bar dark across a digit',
    symptomAr: 'مقطع واحد مطفأ في إحدى الشاشات',
    causeEn: 'Cold joint on 330 Ω array resistor (R9–R29) or bent 74HC4511N output pin (Pins 9–15).',
    causeAr: 'لحام بارد في إحدى مقاومات 330 Ω (R9–R29) أو انثناء أحد أطراف الخرج في 74HC4511N.',
    fixEn: 'Probe 74HC4511N segment output (~4.9V when active), then reflow the corresponding 330 Ω resistor.',
    fixAr: 'افحص جهد الخرج على طرف 74HC4511N (~4.9V عند النشاط) ثم أعد لحام مقاومة 330 Ω المقابلة.',
    refs: ['U10', 'U11', 'U12', 'R9', 'R16', 'R23'],
  },
];

const LAB_CHECKLIST_KEY = 'bcd_project_lab_checklist_v2';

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

interface TechnicalEquationProps {
  index: string;
  labelEn: string;
  labelAr: string;
  equation: string;
  captionEn?: string;
  captionAr?: string;
  showEn: boolean;
  showAr: boolean;
  isPureAr: boolean;
}

/**
 * Clean Tektronix / Horowitz & Hill horizontal-ruled equation block (zero thick left stripes, zero nested card chrome)
 */
const TechnicalEquation: React.FC<TechnicalEquationProps> = ({
  index,
  labelEn,
  labelAr,
  equation,
  captionEn,
  captionAr,
  showEn,
  showAr,
  isPureAr,
}) => (
  <div className="print-avoid-break py-3.5 border-y border-slate-200 dark:border-slate-800/90 flex flex-col gap-2">
    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
      <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400">
        {isPureAr ? labelAr : showAr && showEn ? `${labelEn} · ${labelAr}` : labelEn}
      </span>
      <span dir="ltr" className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
        ({index})
      </span>
    </div>
    <div
      dir="ltr"
      className="font-mono text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 print-ink tabular-nums overflow-x-auto leading-relaxed py-0.5"
    >
      {equation}
    </div>
    {(captionEn || captionAr) && (
      <div className="flex flex-col gap-1 text-xs text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
        {showEn && captionEn && <p dir="ltr">{captionEn}</p>}
        {showAr && captionAr && (
          <p dir="rtl" className="font-arabic">
            {captionAr}
          </p>
        )}
      </div>
    )}
  </div>
);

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
  <div className="pt-8 border-t border-slate-200 dark:border-slate-800/90 flex flex-wrap items-end justify-between gap-4">
    <div className="flex items-baseline gap-4 min-w-0">
      <span
        aria-hidden="true"
        className={`font-mono font-light tabular-nums leading-none select-none text-slate-300 dark:text-slate-700/80 print-chapter-num shrink-0 ${
          compact ? 'text-2xl' : 'text-3xl sm:text-4xl'
        }`}
      >
        {chapter.num}
      </span>
      <div className="flex flex-col gap-1 min-w-0">
        {showEn && (
          <h2
            dir="ltr"
            className={`type-section text-slate-900 dark:text-slate-100 print-ink ${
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
                ? 'text-sm sm:text-base text-slate-600 dark:text-slate-400 print-muted'
                : compact
                  ? 'text-base text-slate-900 dark:text-slate-100 print-ink'
                  : 'text-xl sm:text-[22px] text-slate-900 dark:text-slate-100 print-ink'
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
        className="no-print type-control inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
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
      ? 'text-rose-700 dark:text-rose-400 font-semibold print-bit-one'
      : 'text-emerald-700 dark:text-emerald-400 font-semibold print-bit-one';
  return (
    <span className={`font-mono tabular-nums text-xs ${value ? onClass : 'text-slate-400 dark:text-slate-600 print-bit-zero'}`}>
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

  // Active 74HC192 operating mode derived from live simulator state
  const live192ModeKey = useMemo(() => {
    if (!liveState) return null;
    if (liveState.mrPulseActive || liveState.btnRstPressed) return 'reset';
    if (liveState.plPulseActive) return 'load';
    if (liveState.clkMainLevel) return liveState.dirUp ? 'up' : 'down';
    return 'hold';
  }, [liveState]);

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

  // Shared Monograph Editorial Body (renders cleanly in both full 2-column monograph and 420px docked panel)
  const monographContent = (
    <article
      className={`min-w-0 flex-1 flex flex-col ${
        isDocked ? 'gap-10' : 'max-w-[76ch] gap-14'
      }`}
    >
      {/* ==================== ARCHITECTURAL COVER TITLE BLOCK ==================== */}
      <section className="print-surface print-avoid-break pb-7 border-b border-slate-200 dark:border-slate-800/90 flex flex-col gap-5">
        <div className={`flex items-start justify-between gap-5 ${isDocked ? 'flex-col' : 'flex-col sm:flex-row'}`}>
          <div className="flex items-start gap-4 min-w-0 flex-1">
            {/* Dedicated Modern Academy Institutional Emblem Slot */}
            <ModernAcademyEmblemSlot isPureAr={isPureAr} />

            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="text-xs text-slate-600 dark:text-slate-400 print-muted flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className={isPureAr ? 'font-arabic' : 'font-medium'}>
                  {isPureAr
                    ? 'الأكاديمية الحديثة للهندسة والتكنولوجيا · المرجع الفني للمشروع'
                    : 'Modern Academy for Engineering & Technology · Hardware Engineering Monograph'}
                </span>
              </div>

              <h1
                className={`type-page-title text-slate-900 dark:text-slate-50 print-ink ${
                  isDocked ? '!text-xl' : ''
                }`}
              >
                {isPureAr ? (
                  <>
                    العدّاد الرقمي العشري <span className="tech-ltr">0/100</span>
                  </>
                ) : (
                  '0/100 BCD Up/Down Counter'
                )}
              </h1>

              {lang === 'dual' && (
                <p dir="rtl" className="text-base font-semibold text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.55]">
                  العدّاد الرقمي العشري التصاعدي والتنازلي (<span className="tech-ltr">0/100</span>) بدوائر <span className="tech-ltr">74HC</span> المنفصلة
                </p>
              )}

              <div className="text-xs text-slate-800 dark:text-slate-200 print-ink font-medium pt-0.5">
                {isPureAr ? (
                  <>
                    تصميم: محمد مهران <span className="tech-ltr">· TH-3/4260005</span>
                  </>
                ) : (
                  <>
                    Designed by Muhammad Mahran <span className="tech-ltr text-amber-700 dark:text-amber-400">· TH-3/4260005</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {!isDocked && (
            <div className="no-print flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleDock}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-600 dark:hover:bg-amber-500 hover:text-white dark:hover:text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
              >
                <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
                <span>{isPureAr ? 'تثبيت بجانب اللوحة' : 'Dock Next to PCB'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-medium bg-white dark:bg-[#0D1119] border border-slate-200 dark:border-slate-700/90 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>{isPureAr ? 'طباعة / PDF' : 'Print / Save PDF'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Clean Hairline Board Specification Row */}
        <div
          dir="ltr"
          className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 print-muted"
        >
          <span className="text-slate-800 dark:text-slate-300 print-ink">
            180 × 125 mm · 2-Layer FR-4 · 85 THT Parts · 12 DIP ICs · 5.00V DC
          </span>
          <span className="text-slate-500 dark:text-slate-500">Doc. Rev 1.0</span>
        </div>

        {/* Functional Language Switcher */}
        {!isDocked && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Manual language selector"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0C1018] border border-slate-200 dark:border-slate-800 rounded-[2px]"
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
                  className={`type-control px-3 py-1 rounded-[1px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === id
                      ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  } ${id !== 'en' ? 'font-arabic' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {isPureAr ? '8 فصول هندسية · دوائر رقمية منفصلة' : '8 sections · Discrete 74HC CMOS reference'}
            </span>
          </div>
        )}
      </section>

      {/* ==================== CHAPTER 01: SYSTEM ARCHITECTURE & SIGNAL FLOW ==================== */}
      <section id={CHAPTERS[0].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[0]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        <div className="flex flex-col gap-4">
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
              The system implements a deterministic <strong className="text-slate-900 dark:text-slate-100 print-ink">000–100 modulo-101 synchronous Up/Down decimal counter</strong> using discrete <span className="font-mono text-slate-900 dark:text-slate-200 print-ink">74HC</span> high-speed CMOS logic and an <span className="font-mono text-slate-900 dark:text-slate-200 print-ink">NE555P</span> astable timebase—without a microcontroller or programmable memory. All timing margins, bounce suppression, carry/borrow propagation, boundary interlocks, and static 7-segment drive currents are enforced strictly in hardware.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
              ينفّذ هذا التصميم <strong className="text-slate-900 dark:text-slate-100 print-ink">عدّاداً عشرياً متزامناً من 000 إلى 100</strong> بالكامل عبر شرائح <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-200 print-ink">74HC</span> المنفصلة ومذبذب <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-200 print-ink">NE555P</span> دون أي متحكم دقيق. وتُضبط جميع الوظائف من إزالة الارتداد، وتسلسل الحمل والاستلاف، ومنع سباق الإشارات عند الحدود <span dir="ltr" className="tech-ltr">000–100</span>، وقيادة الشاشات السباعية بالعتاد الفعلي الخالص.
            </p>
          )}
        </div>

        {/* Fig. 1.1: Vector 4-Stage Signal-Flow Block Diagram */}
        <StageSignalFlowDiagram onSpotlightRefs={onSpotlightRefs} isPureAr={isPureAr} />

        {/* Hairline Stage Index */}
        <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800/80">
          {ARCHITECTURE_STAGES.map((stage) => (
            <div key={stage.num} className="py-3.5 flex flex-col gap-1.5 print-avoid-break">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                    Stage {stage.num}
                  </span>
                  {showEn && (
                    <h3 dir="ltr" className="text-sm font-semibold text-slate-900 dark:text-slate-100 print-ink">
                      {stage.titleEn}
                    </h3>
                  )}
                  {!showEn && showAr && (
                    <h3 dir="rtl" className="text-sm font-semibold text-slate-900 dark:text-slate-100 print-ink font-arabic">
                      {stage.titleAr}
                    </h3>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSpotlightRefs(stage.refs, stage.spotlightLabel)}
                  className="no-print inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{isPureAr ? 'تحديد على اللوحة' : 'Spotlight on PCB'}</span>
                  <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {showEn && showAr && (
                <p dir="rtl" className="text-xs font-semibold text-slate-700 dark:text-slate-300 print-muted font-arabic">
                  {stage.titleAr}
                </p>
              )}

              {showEn && (
                <p dir="ltr" className="text-xs sm:text-[13.5px] text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
                  {stage.descEn}
                </p>
              )}
              {showAr && (
                <p dir="rtl" className="text-xs sm:text-[13.5px] text-slate-600 dark:text-slate-400 print-muted font-arabic leading-relaxed">
                  {stage.descAr}
                </p>
              )}
              <div dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400 print-muted">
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
            onSpotlightRefs(['J1', 'F1', 'SW1', 'D3', 'C1', 'C2', 'R1', 'LED1', 'R5', 'R33', 'C6'], 'Ch. 02 — Power & POR Stage')
          }
        />

        <div className="flex flex-col gap-4">
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
              External 5.00V DC enters at center-positive barrel jack <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">J1</span>, passes through resettable PPTC polyfuse <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">F1</span> (500 mA hold / 1.0 A trip) and SPDT master power switch <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">SW1</span>. Shunt Schottky diode <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">D3 (1N5819, V_f ≈ 0.35 V)</span> clamps accidental reverse voltage across the rail until <span className="font-mono">F1</span> opens thermally, protecting all 12 CMOS ICs below their 6.0 V absolute maximum rating. Bulk capacitor <span className="font-mono">C1 (100 µF)</span> alongside twelve local <span className="font-mono">100 nF</span> ceramic bypasses (<span className="font-mono">C9–C20</span>) placed within 6 mm of every <span className="font-mono">VCC/GND</span> pin pair absorbs high-speed edge current spikes.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
              يدخل الجهد المنظّم <span dir="ltr" className="tech-ltr">5.00V DC</span> عبر المقبس <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">J1</span> مروراً بالفيوز الحراري <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">F1 (500 mA)</span> ومفتاح التشغيل <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">SW1</span>، بينما يقصر دايود شوتكي <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">D3 (1N5819)</span> أي عكس للقطبية لحماية الشرائح تحت الحد الأقصى <span dir="ltr" className="tech-ltr">6.0V</span>. ويعزل المكثف الرئيسي <span dir="ltr" className="tech-ltr">C1 (100 µF)</span> و12 مكثف سيراميك <span dir="ltr" className="tech-ltr">C9–C20 (100 nF)</span> ضوضاء التبديل السريع بجوار كل شريحة.
            </p>
          )}
        </div>

        <TechnicalEquation
          index="Eq. 2.1"
          labelEn="Power-On Reset (POR) RC Time Constant & Supply Budget"
          labelAr="الثابت الزمني لتصفير التشغيل وميزانية الطاقة"
          equation="τ_POR = (R5 + R33) · C6 = (10 kΩ + 2.2 kΩ) × 100 nF = 1.22 ms   |   t_rst ≈ τ_POR · ln(5.0 / (5.0 - 3.15)) ≈ 1.21 ms"
          captionEn="At power-up C6 starts at 0 V, driving U2B Pin 4 HIGH via Schmitt threshold V_T+ ≈ 3.15 V for ~1.2 ms. U9A (74HC32 OR) combines POR and BTN_RST into MR_ALL so U4–U6 Pin 14 always boot cleanly at 000."
          captionAr="يبدأ C6 فارغاً (0V) فيُخرج U2B (طرف 4) نبضة مرتفعة لمدة ~1.22 ms تمر عبر U9A إلى MR_ALL (طرف 14 في U4–U6) لضمان بدء العرض عند 000 دائماً."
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
            <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
              Quad 2-input multiplexer <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U3 (74HC157N)</span> selects the system clock via <span className="font-mono">Pin 1 (SELECT)</span> driven by <span className="font-mono">SW2</span>: either astable timer <span className="font-mono">U1 (NE555P, Pin 3)</span> or Schmitt-conditioned manual button <span className="font-mono">BTN_CLK</span>. Because tactile switches exhibit 5–15 ms contact chatter on closure and release, <span className="font-mono">R4 (10 kΩ)</span>, current-limiting <span className="font-mono">R32 (2.2 kΩ)</span>, and <span className="font-mono">C5 (100 nF)</span> integrate high-frequency bounce prior to <span className="font-mono">U2A (74HC14N, Pin 1 → Pin 2)</span>, whose 1.55 V hysteresis band prevents false clock edges.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
              يختار الموزع الرباعي <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">U3 (74HC157N · Pin 1 SELECT)</span> مصدر الساعة عبر <span dir="ltr" className="tech-ltr">SW2</span> بين المذبذب <span dir="ltr" className="tech-ltr">U1 (NE555P · Pin 3)</span> والزر اليدوي <span dir="ltr" className="tech-ltr">BTN_CLK</span>. ولكبح الارتداد الميكانيكي (<span dir="ltr" className="tech-ltr">5–15 ms</span>)، يُرشَّح الجهد عبر <span dir="ltr" className="tech-ltr">R4 (10 kΩ)</span> و<span dir="ltr" className="tech-ltr">R32 (2.2 kΩ)</span> و<span dir="ltr" className="tech-ltr">C5 (100 nF)</span> قبل دخوله إلى بوابة شميت <span dir="ltr" className="tech-ltr">U2A (74HC14N · Pin 1 → Pin 2)</span> ذات فجوة الهسترة <span dir="ltr" className="tech-ltr">1.55 V</span>.
            </p>
          )}
        </div>

        {/* Fig. 3.1: Dual-Panel NE555P RC Oscillator & Schmitt Debounce Waveforms */}
        <TimingAndDebounceDiagram freqHz={liveFreq} periodMs={livePeriodMs} isPureAr={isPureAr} />

        <TechnicalEquation
          index="Eq. 3.1"
          labelEn="NE555P Astable Frequency & 74HC14N Debounce Constants (Live Synced)"
          labelAr="معادلة تردد مذبذب NE555P وثوابت إزالة الارتداد"
          equation={`f_clk = 1.44 / ((R2 + 2·(R3 + RV1)) · C3)   →   Live: ${liveFreq.toFixed(1)} Hz (T = ${livePeriodMs} ms · RV1 ≈ ${estRv1Kohm} kΩ)\n74HC14N @ 5.0V:  V_T+ ≈ 3.15 V  |  V_T- ≈ 1.60 V  |  τ_rel = (R4+R32)·C5 = 1.22 ms  |  τ_press = R32·C5 = 0.22 ms`}
          captionEn="With R2 = R3 = 3.3 kΩ, RV1 = 0–100 kΩ, and C3 = 15 µF, f_clk sweeps smoothly from 0.46 Hz to 9.7 Hz. C4 (10 nF) decouples Pin 5 CV against supply ripple."
          captionAr="بقيم R2=R3=3.3 kΩ وRV1=0–100 kΩ وC3=15 µF يمتد التردد من 0.46 Hz إلى 9.7 Hz، مع عزل الطرف 5 بالمكثف C4 (10 nF)."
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
            <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
              Decade counters <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U4</span> (Units), <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U5</span> (Tens), and <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U6</span> (Hundreds) are dual-clock <span className="font-mono">74HC192N</span> BCD ICs. Inactive clock lines must remain <span className="font-mono">HIGH (+5V)</span>—enforced by NAND/OR clock-gating (<span className="font-mono">U8A–C</span>) from direction switch <span className="font-mono">SW3</span>—while active-low carry <span className="font-mono">Pin 12 (/TCU)</span> and borrow <span className="font-mono">Pin 13 (/TCD)</span> daisy-chain directly into the next stage&apos;s <span className="font-mono">Pin 5 (CPU)</span> and <span className="font-mono">Pin 4 (CPD)</span>.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
              تستخدم مراحل الآحاد (<span dir="ltr" className="tech-ltr">U4</span>) والعشرات (<span dir="ltr" className="tech-ltr">U5</span>) والمئات (<span dir="ltr" className="tech-ltr">U6</span>) عدّادات <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">74HC192N</span> ثنائية الساعة. تُحافظ بوابات التوجيه (<span dir="ltr" className="tech-ltr">U8A–C</span>) المرتبطة بالمفتاح <span dir="ltr" className="tech-ltr">SW3</span> على إبقاء خط الساعة غير النشط مرتفعاً (<span dir="ltr" className="tech-ltr">+5V</span>)، بينما تتصل مخارج الحمل <span dir="ltr" className="tech-ltr">Pin 12 (/TCU)</span> والاستلاف <span dir="ltr" className="tech-ltr">Pin 13 (/TCD)</span> مباشرة بمداخل <span dir="ltr" className="tech-ltr">Pin 5 (CPU)</span> و<span dir="ltr" className="tech-ltr">Pin 4 (CPD)</span> للخانة التالية.
            </p>
          )}
        </div>

        {/* Fig. 4.1: Crisp DIP Package Pinouts */}
        <DipPinoutGallery compact={isDocked} onSpotlightRefs={onSpotlightRefs} isPureAr={isPureAr} />

        <TechnicalEquation
          index="Eq. 4.1"
          labelEn="Race-Free Limit Interlock & 1.0 µs Diode-RC Pulse Stretcher"
          labelAr="معادلات قفل الحدود ومُطيل النبضة 1.0 ميكروثانية"
          equation="OVER_100 = H_Q0 · /H_Q3 · U_Q0   |   UNDER_000 = H_Q3   |   τ_stretch = R30·C7 = R31·C8 = 1 kΩ × 1 nF = 1.0 µs"
          captionEn="Timing rationale: Asynchronous reset on U4 cuts off OVER_100 within ~18 ns (1× 74HC192 t_pd), risking partial reset of slower U5/U6. Charging C7 (or C8) via fast 1N4148 diode D1 (or D2) holds MR_ALL (or /PL_ALL) active for a deterministic 1.0 µs across all three ICs. U8D (/H_Q3) locks out OVER_100 during transient 999 (where H_Q0=1 and U_Q0=1)."
          captionAr="سبب التصميم الزمني: تصفير U4 يزيل شرط OVER_100 خلال ~18 ns فقط، وهو زمن أسرع من استقرار U5/U6 أحياناً. لذا يشحن الدايود D1/D2 المكثف C7/C8 ليُمدّد النبضة إلى 1.0 µs عبر U2C–E لضمان تصفير أو تحميل الخانات الثلاث معاً."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        {/* Table 4.1 — 74HC192N Operating Mode Control Truth Table */}
        <div className="flex flex-col gap-2 print-avoid-break">
          <div className="flex items-baseline justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-200 print-ink">
              {isPureAr
                ? 'جدول 4.1 — جدول أوضاع التشغيل لشريحة 74HC192N'
                : 'Table 4.1 — 74HC192N Control Input Truth Table'}
            </span>
            {live192ModeKey && (
              <span dir="ltr" className="font-mono text-amber-700 dark:text-amber-400 font-semibold uppercase">
                Active Mode: {live192ModeKey}
              </span>
            )}
          </div>
          <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
                <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  <th className="py-2 px-2 text-center font-medium">MR (14)</th>
                  <th className="py-2 px-2 text-center font-medium">/PL (11)</th>
                  <th className="py-2 px-2 text-center font-medium">CPU (5)</th>
                  <th className="py-2 px-2 text-center font-medium">CPD (4)</th>
                  <th className="py-2 ps-3 font-medium">{isPureAr ? 'الوظيفة الناتجة' : 'Operating Mode'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
                {HC192_MODE_ROWS.map((row) => {
                  const active = live192ModeKey === row.modeKey;
                  return (
                    <tr
                      key={row.modeKey}
                      className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/35 ${
                        active ? 'bg-amber-50 dark:bg-amber-500/10' : ''
                      }`}
                    >
                      <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink">{row.mr}</td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink">{row.pl}</td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink">{row.cpu}</td>
                      <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink">{row.cpd}</td>
                      <td className={`py-2 ps-3 text-slate-700 dark:text-slate-300 print-muted ${isPureAr ? 'font-arabic' : ''}`}>
                        {isPureAr ? row.actionAr : row.actionEn}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 4.2 — 0–100 Boundary Interlock Truth Table */}
        <div className="flex flex-col gap-2 print-avoid-break">
          <div className="flex items-baseline justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-200 print-ink">
              {isPureAr
                ? 'جدول 4.2 — جدول الحقيقة لقفل الحدود (U7, U8, U9)'
                : 'Table 4.2 — Boundary Interlock Truth Table (U7, U8, U9)'}
            </span>
            {liveCount !== null && (
              <span dir="ltr" className="font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
                Live Count: {String(liveCount).padStart(3, '0')}
              </span>
            )}
          </div>
          <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
                <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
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
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
                {BOUNDARY_TRUTH_ROWS.map((row) => {
                  const isLiveMatch =
                    (row.regime.startsWith('000') && liveCount === 0) ||
                    (row.regime.startsWith('100') && liveCount === 100) ||
                    (row.regime.startsWith('001') && liveCount !== null && liveCount > 0 && liveCount < 100);
                  return (
                    <tr
                      key={row.regime}
                      className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/35 ${
                        isLiveMatch ? 'bg-amber-50 dark:bg-amber-500/8' : ''
                      }`}
                    >
                      <td className="py-2.5 pe-3 font-mono font-medium text-slate-900 dark:text-slate-200 print-ink whitespace-nowrap tabular-nums">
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
                      <td className={`py-2.5 ps-3 text-slate-600 dark:text-slate-400 print-muted ${isPureAr ? 'font-arabic' : ''}`}>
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
            <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
              Each 4-bit BCD output (<span className="font-mono">Q0–Q3</span>) feeds a dedicated <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">74HC4511N</span> latch/driver (<span className="font-mono">U10–U12</span>) configured in transparent mode (<span className="font-mono">Pin 3 /LT = 5V</span>, <span className="font-mono">Pin 4 /BI = 5V</span>, <span className="font-mono">Pin 5 LE = GND</span>). Twenty-one independent <span className="font-mono">330 Ω</span> resistors (<span className="font-mono">R9–R29</span>) drive static common-cathode <span className="font-mono">5161AS</span> LED displays with constant current per segment and zero multiplexing flicker.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
              يُغذّي كل مخرج BCD (<span dir="ltr" className="tech-ltr">Q0–Q3</span>) مفكك شيفرة مستقلاً <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">74HC4511N (U10–U12)</span> في الوضع الشفاف (<span dir="ltr" className="tech-ltr">Pin 3 /LT = 5V · Pin 4 /BI = 5V · Pin 5 LE = GND</span>). وتضمن 21 مقاومة مستقلة (<span dir="ltr" className="tech-ltr">330 Ω</span> في <span dir="ltr" className="tech-ltr">R9–R29</span>) إضاءة متجانسة وثابتة للشاشات الثلاث دون أي تقطيع.
            </p>
          )}
        </div>

        <TechnicalEquation
          index="Eq. 5.1"
          labelEn="Segment Drive Current & Total Board Dissipation (5161AS CC)"
          labelAr="حساب تيار المقطع الفردي والقدرة الكلية للشاشات"
          equation="I_seg = (V_OH - V_f) / R_seg ≈ (4.90 V - 2.00 V) / 330 Ω ≈ 8.79 mA   |   I_max(888) = 21 × 8.79 mA ≈ 185 mA"
          captionEn="Static per-segment resistors keep 74HC4511N output sourcing well within ±25 mA/pin and ±50 mA package VCC limits while keeping total board draw under half of the 500 mA F1 polyfuse rating."
          captionAr="تحافظ مقاومات 330 Ω على تيار الخرج في حدود آمنة أقل من ±25 mA للطرف، كما يبقى السحب الكلي (~185 mA) أقل من نصف سعة الفيوز F1."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        {/* Interactive 0–100 BCD Explorer */}
        <div className="no-print py-4 border-y border-slate-200 dark:border-slate-800/80 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                  {isPureAr ? 'مُعاين قيم BCD التفاعلي (000–100)' : 'Interactive 000–100 BCD & Units Segment Inspector'}
                </span>
                {liveCount !== null && (
                  <button
                    type="button"
                    onClick={() => setExplorerVal(liveCount)}
                    className="text-[11px] font-mono text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    Sync Live ({String(liveCount).padStart(3, '0')})
                  </button>
                )}
              </div>
              <span dir="ltr" className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                Value = {String(explorerVal).padStart(3, '0')} · H={expH} · T={expT} · U={expU}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <svg viewBox="0 0 42 66" className="w-9 h-14 bg-[#0B1019] dark:bg-[#080B12] border border-slate-300 dark:border-slate-800 rounded-[2px] p-1">
                <polygon points="9,6 33,6 30,10 12,10" fill={segs.a ? '#EF4444' : '#1E293B'} />
                <polygon points="34,7 36,10 34,30 31,28 32,11" fill={segs.b ? '#EF4444' : '#1E293B'} />
                <polygon points="33,35 35,37 33,57 30,54 31,37" fill={segs.c ? '#EF4444' : '#1E293B'} />
                <polygon points="9,58 31,58 28,54 12,54" fill={segs.d ? '#EF4444' : '#1E293B'} />
                <polygon points="8,35 11,37 10,54 7,57 6,37" fill={segs.e ? '#EF4444' : '#1E293B'} />
                <polygon points="9,7 12,11 11,28 8,30 7,10" fill={segs.f ? '#EF4444' : '#1E293B'} />
                <polygon points="10,32 13,30 30,30 33,32 30,34 13,34" fill={segs.g ? '#EF4444' : '#1E293B'} />
              </svg>
              <div dir="ltr" className="font-mono text-xs tabular-nums flex flex-col gap-0.5">
                <span className="text-slate-600 dark:text-slate-400">U4 BCD</span>
                <span className="text-amber-700 dark:text-amber-400 font-semibold">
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
                className={`px-2 py-1 text-[11px] font-mono tabular-nums rounded-[2px] border transition-colors cursor-pointer ${
                  explorerVal === preset
                    ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-amber-600 dark:border-amber-500 font-semibold'
                    : 'bg-white dark:bg-[#0C1018] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                {String(preset).padStart(3, '0')}
              </button>
            ))}
          </div>
        </div>

        {/* Sticky-Header 0–9 BCD-to-7-Segment Truth Table */}
        <div className="flex flex-col gap-2 print-avoid-break">
          <div className="flex items-baseline justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-200 print-ink">
              {isPureAr ? 'جدول 5.1 — جدول الحقيقة لمفكك 74HC4511N (0–9)' : 'Table 5.1 — 74HC4511N BCD-to-7-Segment Truth Table'}
            </span>
            <span dir="ltr" className="font-mono tabular-nums text-slate-500 dark:text-slate-500">
              Units Digit = {expU}
            </span>
          </div>
          <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800/90 max-h-[340px] bg-white dark:bg-transparent">
            <table className="w-full text-center border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
                <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  <th className="py-2 px-2 text-left font-medium">Digit</th>
                  <th className="py-2 px-1.5 font-medium">Q3</th>
                  <th className="py-2 px-1.5 font-medium">Q2</th>
                  <th className="py-2 px-1.5 font-medium">Q1</th>
                  <th className="py-2 px-1.5 font-medium border-e border-slate-200 dark:border-slate-800/80">Q0</th>
                  <th className="py-2 px-1.5 font-medium">a (13)</th>
                  <th className="py-2 px-1.5 font-medium">b (12)</th>
                  <th className="py-2 px-1.5 font-medium">c (11)</th>
                  <th className="py-2 px-1.5 font-medium">d (10)</th>
                  <th className="py-2 px-1.5 font-medium">e (9)</th>
                  <th className="py-2 px-1.5 font-medium">f (15)</th>
                  <th className="py-2 px-1.5 font-medium">g (14)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                  const s = SEG_MAP[d];
                  const active = d === expU;
                  return (
                    <tr
                      key={d}
                      onClick={() => setExplorerVal(expH * 100 + expT * 10 + d)}
                      className={`cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/35 ${
                        active ? 'bg-amber-50 dark:bg-amber-500/10' : ''
                      }`}
                    >
                      <td className={`py-2 px-2 text-left font-mono tabular-nums font-semibold ${active ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-slate-200 print-ink'}`}>
                        {d}
                      </td>
                      <td className="py-2 px-1.5"><BitCell value={(d >> 3) & 1} /></td>
                      <td className="py-2 px-1.5"><BitCell value={(d >> 2) & 1} /></td>
                      <td className="py-2 px-1.5"><BitCell value={(d >> 1) & 1} /></td>
                      <td className="py-2 px-1.5 border-e border-slate-200 dark:border-slate-800/80"><BitCell value={d & 1} /></td>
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

      {/* ==================== CHAPTER 06: HARDWARE VERIFICATION PROTOCOLS ==================== */}
      <section id={CHAPTERS[5].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[5]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        {/* Hairline Protocol Schedule (Zero Card Stacking) */}
        <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800/80">
          {WALKTHROUGH_STEPS.map((step) => (
            <div key={step.num} className="py-4 flex flex-col gap-2.5 print-avoid-break">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                    {isPureAr ? `تجربة ${step.num}` : `Test ${step.num}`}
                  </span>
                  {showEn && (
                    <h3 dir="ltr" className="text-sm font-semibold text-slate-900 dark:text-slate-100 print-ink">
                      {step.titleEn}
                    </h3>
                  )}
                  {!showEn && showAr && (
                    <h3 dir="rtl" className="text-sm font-semibold text-slate-900 dark:text-slate-100 print-ink font-arabic">
                      {step.titleAr}
                    </h3>
                  )}
                </div>

                <div className="no-print flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSpotlightRefs(step.refs, step.spotlightLabel)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{isPureAr ? 'تحديد' : 'Spotlight'}</span>
                    <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSpotlightRefs(step.refs, step.spotlightLabel);
                      onLaunchScenario(step.scenario);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-xs font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/35 hover:bg-amber-600 dark:hover:bg-amber-500 hover:text-white dark:hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3 h-3 shrink-0" />
                    <span>{isPureAr ? step.actionLabelAr : step.actionLabelEn}</span>
                  </button>
                </div>
              </div>

              {showEn && showAr && (
                <h4 dir="rtl" className="text-xs font-semibold text-slate-700 dark:text-slate-300 print-muted font-arabic">
                  {step.titleAr}
                </h4>
              )}

              {showEn && (
                <p dir="ltr" className="text-xs sm:text-[13.5px] text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
                  {step.descEn}
                </p>
              )}
              {showAr && (
                <p dir="rtl" className="text-xs sm:text-[13.5px] text-slate-600 dark:text-slate-400 print-muted font-arabic leading-relaxed">
                  {step.descAr}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ==================== CHAPTER 07: BENCH COMMISSIONING & FAULT MATRIX ==================== */}
      <section id={CHAPTERS[6].id} className="scroll-mt-24 flex flex-col gap-6">
        <ChapterHeader
          chapter={CHAPTERS[6]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        {/* Commissioning Progress */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300 print-ink">
              {isPureAr ? 'تقدّم الفحص والتشغيل المعملي' : 'Bench Commissioning Verification'}
            </span>
            <span dir="ltr" className="font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
              {completedChecks} / {LAB_CHECKLIST.length} ({checkPct}%)
            </span>
          </div>
          <div className="w-full h-1 bg-slate-200 dark:bg-slate-800/90 overflow-hidden">
            <div
              className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-200"
              style={{ width: `${checkPct}%` }}
            />
          </div>
        </div>

        {/* Hairline Service Bench Checklist Schedule */}
        <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800/80">
          {LAB_CHECKLIST.map((item) => {
            const done = !!checkedItems[item.id];
            return (
              <div key={item.id} className="py-3.5 flex items-start justify-between gap-3 print-avoid-break">
                <button
                  type="button"
                  onClick={() => toggleCheck(item.id)}
                  aria-pressed={done}
                  className="flex items-start gap-3 text-start cursor-pointer flex-1 min-w-0"
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors ${
                      done
                        ? 'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500 text-white dark:text-slate-950'
                        : 'border-slate-400 dark:border-slate-600 bg-white dark:bg-[#0D1119]'
                    }`}
                  >
                    {done && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                        {item.num}
                      </span>
                      {showEn && (
                        <span
                          dir="ltr"
                          className={`text-sm font-semibold ${
                            done ? 'text-emerald-700 dark:text-emerald-400 line-through decoration-emerald-600/50' : 'text-slate-900 dark:text-slate-100 print-ink'
                          }`}
                        >
                          {item.titleEn}
                        </span>
                      )}
                      {!showEn && showAr && (
                        <span
                          dir="rtl"
                          className={`text-sm font-semibold font-arabic ${
                            done ? 'text-emerald-700 dark:text-emerald-400 line-through decoration-emerald-600/50' : 'text-slate-900 dark:text-slate-100 print-ink'
                          }`}
                        >
                          {item.titleAr}
                        </span>
                      )}
                      <span dir="ltr" className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.specEn}
                      </span>
                    </div>
                    {showEn && showAr && (
                      <span dir="rtl" className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-arabic">
                        {item.titleAr}
                      </span>
                    )}
                    {showEn && (
                      <p dir="ltr" className="text-xs text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
                        {item.en}
                      </p>
                    )}
                    {showAr && (
                      <p dir="rtl" className="text-xs text-slate-600 dark:text-slate-400 print-muted font-arabic leading-relaxed">
                        {item.ar}
                      </p>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onSpotlightRefs(item.refs, item.spotlightLabel)}
                  className="no-print inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 mt-0.5"
                >
                  <span>{isPureAr ? 'على اللوحة' : 'Spotlight'}</span>
                  <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Sticky-Header Diagnostic Matrix */}
        <div className="pt-2 flex flex-col gap-2.5 print-avoid-break">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 print-ink">
            {isPureAr ? 'جدول 7.1 — مصفوفة تشخيص الأعطال الميداني' : 'Table 7.1 — Hardware Fault Diagnosis Matrix'}
          </h3>
          <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-start border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 border-b border-slate-200 dark:border-slate-800">
                <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 pe-3 font-medium">{isPureAr ? 'العرض الظاهر' : 'Observed Symptom'}</th>
                  <th className="py-2.5 px-3 font-medium">{isPureAr ? 'السبب الجذري' : 'Likely Root Cause'}</th>
                  <th className="py-2.5 ps-3 font-medium">{isPureAr ? 'الفحص والإصلاح' : 'Bench Verification & Fix'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
                {TROUBLESHOOT_ROWS.map((row) => (
                  <tr key={row.symptomEn} className="hover:bg-slate-50 dark:hover:bg-slate-800/35 align-top">
                    <td className="py-3 pe-3 font-medium text-slate-900 dark:text-slate-200 print-ink">
                      {showEn && <div dir="ltr">{row.symptomEn}</div>}
                      {showAr && (
                        <div dir="rtl" className={`font-arabic ${showEn ? 'text-slate-600 dark:text-slate-400 mt-1' : ''}`}>
                          {row.symptomAr}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => onSpotlightRefs(row.refs, row.symptomEn)}
                        className="no-print mt-1.5 inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-300 cursor-pointer"
                      >
                        <span>{isPureAr ? 'تحديد المكونات' : 'Spotlight parts'}</span>
                        <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                      </button>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
                      {showEn && <div dir="ltr">{row.causeEn}</div>}
                      {showAr && (
                        <div dir="rtl" className={`font-arabic ${showEn ? 'mt-1 text-slate-500' : ''}`}>
                          {row.causeAr}
                        </div>
                      )}
                    </td>
                    <td className="py-3 ps-3 text-slate-700 dark:text-slate-300 print-muted leading-relaxed">
                      {showEn && <div dir="ltr">{row.fixEn}</div>}
                      {showAr && (
                        <div dir="rtl" className={`font-arabic ${showEn ? 'mt-1 text-slate-500 dark:text-slate-400' : ''}`}>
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

        <div className="no-print flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {bomCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setBomCategory(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-[2px] border transition-colors whitespace-nowrap cursor-pointer ${
                  bomCategory === cat
                    ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-amber-600 dark:border-amber-500 font-semibold'
                    : 'bg-white dark:bg-[#0C1018] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={bomQuery}
                onChange={(e) => setBomQuery(e.target.value)}
                placeholder={isPureAr ? 'ابحث برمز القطعة أو القيمة (U4, 330)...' : 'Filter designator, part, or value (e.g. U4, 330Ω)...'}
                className="w-full ps-8 pe-3 py-1.5 text-xs bg-white dark:bg-[#0C1018] border border-slate-200 dark:border-slate-800 rounded-[3px] text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500/70"
              />
            </div>
            <span dir="ltr" className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
              {filteredBom.length} line items · {totalBomQty} THT parts
            </span>
          </div>
        </div>

        <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800/90 max-h-[460px] bg-white dark:bg-transparent">
          <table className="w-full text-left border-collapse text-xs" dir="ltr">
            <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 z-10">
              <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                <th className="py-2.5 pe-3 font-medium whitespace-nowrap">Ref</th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">Part / Value</th>
                {!isDocked && <th className="py-2.5 px-2 font-medium whitespace-nowrap">Package</th>}
                <th className="py-2.5 px-2 font-medium text-right whitespace-nowrap">Qty</th>
                <th className="py-2.5 ps-3 font-medium text-right whitespace-nowrap no-print">PCB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
              {filteredBom.map((item) => {
                const refs = expandBomDesignators(item.designators);
                return (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors align-top">
                    <td className="py-2.5 pe-3 font-mono font-semibold text-amber-700 dark:text-amber-300 print-ink whitespace-nowrap">
                      {item.designators}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="font-mono text-slate-900 dark:text-slate-100 print-ink">{item.partNumber}</div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 print-muted mt-0.5">{item.valueSpec}</div>
                    </td>
                    {!isDocked && (
                      <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-400 print-muted whitespace-nowrap">
                        {item.packageType}
                      </td>
                    )}
                    <td className="py-2.5 px-2 font-mono tabular-nums text-right text-slate-900 dark:text-slate-200 print-ink">
                      {item.qty}
                    </td>
                    <td className="py-2.5 ps-3 text-right whitespace-nowrap no-print">
                      <button
                        type="button"
                        onClick={() => onSpotlightRefs(refs, `${item.designators} (${item.partNumber})`)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-300 cursor-pointer"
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
        className={`w-full xl:w-[420px] shrink-0 xl:sticky xl:top-[68px] xl:h-[calc(100vh-88px)] flex flex-col bg-white dark:bg-[#0D1119] border border-slate-200 dark:border-slate-800 rounded-[4px] overflow-hidden shadow-xs dark:shadow-none ${
          isPureAr ? 'font-arabic' : ''
        }`}
      >
        {/* Docked Sticky Header */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-[#101520] border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {isPureAr ? 'الدليل الهندسي (مثبّت)' : 'Engineering Monograph'}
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
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[2px] text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 hover:text-amber-700 dark:hover:text-amber-300 hover:border-amber-500/50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="w-3 h-3" />
                <span>{isPureAr ? 'ملء الشاشة' : 'Full View'}</span>
              </button>
              {onCloseDock && (
                <button
                  type="button"
                  onClick={onCloseDock}
                  aria-label="Close docked manual"
                  className="p-1 rounded-[2px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <select
              aria-label="Jump to chapter"
              value={activeChapterId}
              onChange={(e) => scrollToChapter(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1 text-xs bg-white dark:bg-[#090C12] border border-slate-200 dark:border-slate-800 rounded-[2px] text-slate-900 dark:text-slate-200 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500/70"
            >
              {CHAPTERS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.num} · {isPureAr ? ch.shortAr : ch.shortEn}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center p-0.5 bg-white dark:bg-[#090C12] border border-slate-200 dark:border-slate-800 rounded-[2px] shrink-0">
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
                  className={`px-2 py-0.5 text-[11px] font-medium rounded-[1px] transition-colors cursor-pointer ${
                    lang === id
                      ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  } ${id === 'ar' ? 'font-arabic' : ''}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full h-[1.5px] bg-slate-200 dark:bg-slate-800/80 overflow-hidden">
            <div
              className="h-full bg-amber-600 dark:bg-amber-400 transition-all duration-150"
              style={{ width: `${readProgress}%` }}
            />
          </div>
        </div>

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
      className={`max-w-[1180px] mx-auto px-5 sm:px-8 py-8 ${isPureAr ? 'font-arabic' : ''}`}
    >
      <div className="flex flex-col lg:flex-row items-start gap-10 lg:gap-14">
        <aside className="no-print w-full lg:w-[240px] shrink-0 lg:sticky lg:top-[76px] flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-400">
              <span>{isPureAr ? 'فهرس الدليل' : 'Contents'}</span>
              <span className="tabular-nums text-amber-700 dark:text-amber-400 font-semibold">{Math.round(readProgress)}%</span>
            </div>
            <div className="w-full h-[2px] bg-slate-200 dark:bg-slate-800/90 overflow-hidden">
              <div
                className="h-full bg-amber-600 dark:bg-amber-400 transition-all duration-150"
                style={{ width: `${readProgress}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500">
              {isPureAr ? '8 فصول · المواصفات الهندسية' : '8 chapters · Rev 1.0'}
            </div>
          </div>

          <nav aria-label="Manual chapters" className="flex flex-col border-s border-slate-200 dark:border-slate-800">
            {CHAPTERS.map((ch) => {
              const active = activeChapterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => scrollToChapter(ch.id)}
                  className={`-ms-px ps-3.5 py-2 text-start text-xs transition-colors border-s-2 flex items-baseline gap-2.5 cursor-pointer ${
                    active
                      ? 'border-amber-600 dark:border-amber-400 text-slate-900 dark:text-slate-100 font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 ${
                      active ? 'text-amber-700 dark:text-amber-400' : 'text-slate-400 dark:text-slate-600'
                    }`}
                  >
                    {ch.num}
                  </span>
                  <span className="truncate">{isPureAr ? ch.shortAr : ch.shortEn}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2">
            <button
              type="button"
              onClick={onToggleDock}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[3px] text-xs font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PanelRightOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{isPureAr ? 'تثبيت الدليل بجانب اللوحة' : 'Dock Next to PCB'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-[3px] text-xs font-medium bg-white dark:bg-[#0E131D] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>{isPureAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
            </button>
          </div>
        </aside>

        {monographContent}
      </div>
    </div>
  );
};
