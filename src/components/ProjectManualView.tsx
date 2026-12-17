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
  Zap,
} from 'lucide-react';
import { BOM_ITEMS, BomItem } from '../data/hardwareData';
import type { CircuitState } from '../engine/circuitEngine';
import type { UiLocale } from '../utils/i18n';
import {
  DipPinoutGallery,
  FullBoardAnnotatedDiagram,
  LogicGateSchematicExplorer,
  ModernAcademyEmblemSlot,
  PowerAndPorSchematicDiagram,
  StageSignalFlowDiagram,
  TimingAndDebounceDiagram,
} from './ManualDiagrams';
import { LatexMath } from './LatexMath';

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
  onTraceNet?: (netName: string, sourcePin?: string) => void;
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
  {
    num: '09',
    id: 'manual-ch-09',
    titleEn: 'Project Contributors & Engineering Team',
    titleAr: 'فريق العمل والمشاركون في المشروع',
    shortEn: 'Contributors',
    shortAr: 'فريق العمل',
  },
  {
    num: '10',
    id: 'manual-ch-10',
    titleEn: 'References, Journals & Project Blueprints',
    titleAr: 'المراجع والمجلات العلمية ومخططات التصميم',
    shortEn: 'References',
    shortAr: 'المراجع والمخططات',
  },
];

interface ReferenceEntry {
  code: string;
  titleEn: string;
  titleAr: string;
  sourceEn: string;
  sourceAr: string;
  noteEn: string;
  noteAr: string;
}

const REFERENCE_DATASHEETS: ReferenceEntry[] = [
  {
    code: 'DS-01',
    titleEn: 'SN74HC192 / 74HC192N — Presettable Synchronous BCD Up/Down Counter',
    titleAr: 'ورقة مواصفات شريحة العدّاد العشري المتزامن 74HC192N',
    sourceEn: 'Texas Instruments / Nexperia Semiconductor Datasheet (Rev. D)',
    sourceAr: 'الشركة المصنعة: Texas Instruments / Nexperia',
    noteEn: 'Defines idle-HIGH dual-clock requirement (CPU/CPD), synchronous /TCU & /TCD carry/borrow timing, MR priority over /PL, and t_pd ≈ 18 ns.',
    noteAr: 'تحدد شرط بقاء خط الساعة غير النشط عند +5 V (Idle-HIGH)، وزمن الانتشار (~18 ns)، وأولوية التصفير MR على التحميل المتوازي /PL.',
  },
  {
    code: 'DS-02',
    titleEn: 'CD4511BE / 74HC4511N — BCD-to-7-Segment Latch/Decoder/Driver',
    titleAr: 'ورقة مواصفات مفكك الشاشات 74HC4511N / CD4511BE',
    sourceEn: 'Texas Instruments CMOS Integrated Circuits Data Book',
    sourceAr: 'كتيّب بيانات دوائر CMOS من Texas Instruments',
    noteEn: 'Documents active-HIGH segment sourcing (±25 mA/pin), transparent latch control (LE = GND, /LT = /BI = VCC), and Common-Cathode LED matching.',
    noteAr: 'توضح مخارج الدفع الموجبة (+5 V) لشاشات الكاثود المشترك (5161AS/5611AS) وإعدادات التشغيل الشفاف (LE=GND).',
  },
  {
    code: 'DS-03',
    titleEn: 'NE555P / LM555 — Precision Astable Timer',
    titleAr: 'ورقة مواصفات مؤقت النبضات NE555P',
    sourceEn: 'Texas Instruments SLFS022 / Signetics Application Note AN170',
    sourceAr: 'مرجع Texas Instruments SLFS022 ومذكرة Signetics AN170',
    noteEn: 'Provides astable charge/discharge timing formulas (t_H, t_L, f_clk, D) and Pin 5 (CONT) 10 nF bypass stabilization.',
    noteAr: 'توفّر معادلات تردد المذبذب وزمن الشحن والتفريغ مع تثبيت جهد المرجع على الطرف 5 عبر C4.',
  },
  {
    code: 'DS-04',
    titleEn: '74HC14N, 74HC157N, 74HC08N, 74HC04N, 74HC32N — High-Speed CMOS Logic',
    titleAr: 'مواصفات بوابات المنطق 74HC (شميت والموزع والبوابات المنطقية)',
    sourceEn: 'Nexperia / Texas Instruments 74HC Family Specifications',
    sourceAr: 'أوراق مواصفات عائلة 74HC من Nexperia وTI',
    noteEn: 'Specifies 74HC14N hysteresis window (ΔV_hyst ≈ 1.55 V), 74HC157N clock select switching, and noise margin limits at VCC = 5.00 V.',
    noteAr: 'تحدد نافذة الهسترة في عاكس شميت (1.55 V) وهسترة إزالة الارتداد وهوامش جهد التغذية 5 فولت.',
  },
  {
    code: 'DS-05',
    titleEn: '1N5819 (Schottky), 1N4148 (Fast Diode) & 5161AS / 5611AS 7-Segment LED',
    titleAr: 'مواصفات دايودات 1N5819 و1N4148 وشاشات الكاثود المشترك 5161AS/5611AS',
    sourceEn: 'Vishay / Diodes Inc. & Kingbright Optoelectronics Pinout Standards',
    sourceAr: 'معايير Vishay وشركات الإضاءة لشاشات 10 أطراف',
    noteEn: 'Defines 1N5819 low V_f ≈ 0.35 V crowbar clamping, 1N4148 < 4 ns recovery for pulse stretchers, and Pins 3 & 8 Common-Cathode GND pinout (vs. 5011BS Common-Anode).',
    noteAr: 'توثّق هبوط جهد شوتكي (0.35 V) وزمن تعافي 1N4148 (< 4 ns)، وتوزيع أطراف الشاشة ذات القطب السالب المشترك (الأطراف 3 و8 للأرضي).',
  },
];

const REFERENCE_JOURNALS: ReferenceEntry[] = [
  {
    code: 'LIT-01',
    titleEn: 'TI Application Report SCBA004 — "Implications of Slow or Floating CMOS Inputs"',
    titleAr: 'تقرير Texas Instruments SCBA004 — مخاطر ترك مداخل CMOS بطيئة أو عائمة',
    sourceEn: 'Texas Instruments Semiconductor Group · Application Engineering Note',
    sourceAr: 'تقرير تطبيقات هندسي معتمد · مجموعة Texas Instruments',
    noteEn: 'Explains shoot-through MOSFET conduction when inputs dwell near VCC/2, motivating both U2A Schmitt conditioning and grounding every spare gate pin on U2, U3, U8, and U9.',
    noteAr: 'يفسّر ظاهرة السحب الخطي للتيار عند ترك المداخل عائمة أو بطيئة، وهو الأساس العملي لتأريض كل الأطراف الفائضة واستخدام 74HC14N.',
  },
  {
    code: 'LIT-02',
    titleEn: 'Horowitz, P. & Hill, W. — "The Art of Electronics" (3rd Ed.)',
    titleAr: 'كتاب «فن الإلكترونيات» (الطبعة الثالثة) — هورويتز وهيل',
    sourceEn: 'Cambridge University Press · Ch. 9 (Power/Crowbar) & Ch. 10 (Digital CMOS)',
    sourceAr: 'مطبعة جامعة كامبريدج · فصول الحماية وعزل التغذية والمنطق الرقمي',
    noteEn: 'Reference authority for PPTC + shunt crowbar reverse protection, local 100 nF ceramic decoupling against trace inductance (L·di/dt), and static display power budgeting.',
    noteAr: 'المرجع الرئيسي لتصميم حماية عكس القطبية بدون هبوط جهد، والعزل الموضعي بـ 100 nF أمام محاثة مسارات النحاس.',
  },
  {
    code: 'LIT-03',
    titleEn: 'Mano, M. M. & Ciletti, M. D. — "Digital Design" (6th Ed.)',
    titleAr: 'كتاب «التصميم الرقمي» (الطبعة السادسة) — موريس مانو وتشيلتي',
    sourceEn: 'Pearson Education · Cascaded BCD Counters & Combinational Limit Logic',
    sourceAr: 'دار Pearson · تصميم العدّادات العشرية المتسلسلة والمنطق التوافقي',
    noteEn: 'Theoretical foundation for synchronous decade cascading (/TCU & /TCD), MOD-101 state encoding (000–100), and eliminating self-clearing asynchronous race hazards.',
    noteAr: 'الأساس النظري لربط العدّادات العشرية المتزامنة وتصميم منطق الحدود 000–100 ومنع سباق التصفير الذاتي.',
  },
  {
    code: 'LIT-04',
    titleEn: 'Ganssle, J. G. — "A Guide to Debouncing" (Switch Bounce & RC Conditioning)',
    titleAr: 'دراسة جاك جانسل — دليل إزالة ارتداد المفاتيح الميكانيكية',
    sourceEn: 'Embedded Systems Engineering Monograph · The Ganssle Group',
    sourceAr: 'بحث هندسي محكّم في خصائص ارتداد الملامسات الميكانيكية',
    noteEn: 'Bench oscilloscope studies confirming 5–15 ms tactile bounce durations and validating asymmetric RC filtering (R4/R32/C5) paired with Schmitt hysteresis.',
    noteAr: 'دراسات معملية لقياس مدة ارتداد الأزرار (5–15 ms) وحساب ثوابت دوائر RC غير المتماثلة مع بوابات شميت.',
  },
  {
    code: 'LIT-05',
    titleEn: 'IEEE Std 91/91A & IPC-2221 / IPC-2152 Printed Board Design Standards',
    titleAr: 'معايير معهد IEEE 91 للرموز المنطقية ومعايير IPC-2221 / IPC-2152 لتصميم اللوحات',
    sourceEn: 'IEEE Standards Association & IPC International',
    sourceAr: 'معهد مهندسي الكهرباء والإلكترونيات (IEEE) ومنظمة IPC',
    noteEn: 'Governs IEEE standard gate schematic notation across Chapter 03–04 diagrams and 1 oz/ft² bottom-copper trace width rules (≥ 0.60 mm signal, 1.00 mm power) for reliable non-PTH etching.',
    noteAr: 'تُعتمد في رسم الرموز المنطقية المعيارية، وتحديد عروض مسارات النحاس الآمنة (≥ 0.60 مم) ومسافات العزل للتصنيع المحلي أحادي الطبقة.',
  },
  {
    code: 'LIT-06',
    titleEn: 'Roux, S., Morancho, F. et al. (IUT A Paul Sabatier · GEII) — "Électronique : tout le cours en fiches"',
    titleAr: 'مرجع معهد IUT A Paul Sabatier (قسم GEII) — «الإلكترونيات: المنهج الكامل في بطاقات موجزة»',
    sourceEn: 'Dunod / Département Génie Électrique et Informatique Industrielle (GEII), IUT A Paul Sabatier (via Scribd)',
    sourceAr: 'دار Dunod وقسم الهندسة الكهربائية والمعلوماتية الصناعية (GEII)، معهد IUT A Paul Sabatier (متاح على Scribd)',
    noteEn: 'Section 3 ("Le décodeur BCD – 7 segments") defines standard 4-bit BCD encoding (0000 to 1001 for decimal digits 0–9) and the combinational logic decoding stage required to drive 7-segment LED displays.',
    noteAr: 'يحدّد القسم الثالث (Le décodeur BCD – 7 segments) ترميز BCD رباعي البت (0000 إلى 1001 للأرقام العشرية 0–9) ومرحلة فك التشفير المنطقي التوافقي اللازمة لتشغيل شاشات السبع مقاطع.',
  },
];

const REFERENCE_BLUEPRINTS: ReferenceEntry[] = [
  {
    code: 'CAD-01',
    titleEn: 'logicbench_0_100_3d.kicad_sch — Master Multi-Stage Electrical Schematic (A0)',
    titleAr: 'مخطط الدائرة الكهربائية الكامل (KiCad 8/9 Schematic)',
    sourceEn: 'Project Export Bundle · Stages 1–5 (Power, Clock Mux, Counters, Interlock, Drivers, Decoupling)',
    sourceAr: 'ملف التصدير الهندسي · المراحل 1–5 شاملةً التغذية والعزل',
    noteEn: 'Contains every net node, pin number, IC power pin decoupling pair (C9–C20), and unused gate tie-off with 100% netlist parity to the 2-layer PCB.',
    noteAr: 'يضم جميع أسماء الشبكات وأرقام الأطراف ومكثفات العزل وربط الأطراف الفائضة بتطابق تام مع اللوحة ثنائية الطبقات.',
  },
  {
    code: 'CAD-02',
    titleEn: 'logicbench_0_100_3d.kicad_pcb — 180 × 125 mm 2-Layer Plated Copper PCB Blueprint',
    titleAr: 'مخطط لوحة الدوائر المطبوعة ثنائية الطبقات (180 × 125 مم)',
    sourceEn: 'KiCad 8/9 2-Layer Board Layout (F.Cu + B.Cu Plated Through-Hole)',
    sourceAr: 'تصميم المسارات النحاسية على الطبقتين العلوية والسفلية (F.Cu + B.Cu)',
    noteEn: '100% routed 2-layer FR-4 PCB (F.Cu + B.Cu tracks ≥ 0.60 mm, full B.Cu GND copper pour, plated vias, and 0 external wire jumpers) ready for standard PCB fabrication.',
    noteAr: 'مسارات نحاس ثنائية الطبقات (F.Cu + B.Cu بعروض ≥ 0.60 مم، مستوى أرضي سفلي، ثقوب مطلية Vias، وصفر وصلات سلك خارجية) جاهزة للتصنيع القياسي.',
  },
  {
    code: 'CAD-03',
    titleEn: 'logicbench_0_100_bom_jlcpcb.csv & logicbench_0_100_cpl.csv — Manufacturing Tables',
    titleAr: 'جداول الإنتاج ومواقع التركيب (85 قطعة THT)',
    sourceEn: 'Netlist-Verified Assembly & Centroid Coordinates',
    sourceAr: 'ملفات BOM وCPL المتطابقة كلياً مع المخطط واللوحة',
    noteEn: 'Exact component values, DIP footprints, orientations, and XY coordinates for all 12 DIP ICs, 3 displays, 35 axial resistors, and 20 capacitors.',
    noteAr: 'القيم الدقيقة والقياسات واتجاهات التركيب وإحداثيات كل قطعة من المكونات الـ 85 على اللوحة.',
  },
  {
    code: 'CAD-04',
    titleEn: 'Gerber / Excellon Fabrication Package & Gate-Accurate Timing Verification Engine',
    titleAr: 'ملفات التصنيع (Gerber / Drill) ونموذج المحاكاة الزمنية',
    sourceEn: 'B.Cu + B.Mask + F.SilkS + Edge.Cuts + Interactive Logic Probe / 2D-3D Inspector',
    sourceAr: 'حزمة الطباعة والحفر بالإضافة لمحاكي البوابات المنطقية المباشر',
    noteEn: 'Used to validate propagation behavior, pulse stretching (1.0 µs), 101/999 rollover interlocks, and copper net continuity across all pins before physical soldering.',
    noteAr: 'تُستخدم لمراجعة التحقق من التوصيل الكهربائي وسلوك التمديد (1.0 µs) وحالات الالتفاف قبل التجميع النهائي.',
  },
];

interface SignalJourneyStep {
  step: string;
  titleEn: string;
  titleAr: string;
  plainEn: string;
  plainAr: string;
  parts: string;
  refs: string[];
  traceNet?: string;
  tracePin?: string;
}

const SIGNAL_JOURNEY_STEPS: SignalJourneyStep[] = [
  {
    step: '01',
    titleEn: 'Safe 5 V Power Entry',
    titleAr: 'دخول طاقة 5 فولت بأمان',
    plainEn:
      '5.00 V enters at J1, passes through self-resetting fuse F1 and power switch SW1, while Schottky diode D3 protects against backwards plugs and C1 + 12× 100 nF caps keep voltage rock-steady.',
    plainAr:
      'يدخل جهد 5.00 V من J1 عبر الفيوز F1 ومفتاح SW1، ويحمي D3 الدائرة من عكس القطبية بينما يثبّت C1 و12 مكثف 100 nF الجهد أمام نبضات الشرائح.',
    parts: 'J1 → F1 → SW1 → D3 → C1, C9–C20',
    refs: ['J1', 'F1', 'SW1', 'D3', 'C1', 'LED1'],
    traceNet: 'VCC',
    tracePin: 'SW1:2',
  },
  {
    step: '02',
    titleEn: 'Automatic Clean Start at 000',
    titleAr: 'بدء التشغيل دائماً عند 000',
    plainEn:
      'At power-on, empty capacitor C6 triggers Schmitt inverter U2B and OR gate U9A to pulse MR_ALL HIGH for 1.21 ms—wiping random startup garbage so every display starts cleanly on 000.',
    plainAr:
      'عند لحظة التشغيل يكون C6 فارغاً فيُطلق U2B وبوابة U9A نبضة MR_ALL لمدة 1.21 ms لمسح أي أرقام عشوائية وبدء العرض عند 000 دائماً.',
    parts: 'R5, R33, C6 → U2B → U9A → MR_ALL',
    refs: ['R5', 'R33', 'C6', 'U2', 'U9', 'BTN_RST'],
    traceNet: 'MR_ALL',
    tracePin: 'U9:3',
  },
  {
    step: '03',
    titleEn: 'Choosing Automatic or Manual Beat',
    titleAr: 'اختيار العدّ التلقائي أو الخطوة اليدوية',
    plainEn:
      'SW2 selects between NE555P timer pulses (0.46–9.7 Hz via knob RV1) or one clean debounce-free pulse from BTN_CLK + R4/R32/C5 + Schmitt gate U2A inside multiplexer U3.',
    plainAr:
      'يختار مفتاح SW2 داخل الموزّع U3 بين نبضات المؤقت NE555P (المتغير عبر RV1) أو ضغطة واحدة نظيفة بدون ارتداد من الزر BTN_CLK ومرشّح U2A.',
    parts: 'U1 / BTN_CLK → U2A → U3 (CLK_MAIN)',
    refs: ['U1', 'RV1', 'BTN_CLK', 'R4', 'R32', 'C5', 'U2', 'U3', 'SW2'],
    traceNet: 'CLK_MAIN',
    tracePin: 'U3:4',
  },
  {
    step: '04',
    titleEn: 'Steering Pulse to UP or DOWN Pin',
    titleAr: 'توجيه النبضة لمدخل الصعود أو النزول',
    plainEn:
      'SW3 + gates U7A/B & U8A–C route the beat solely to Pin 5 (CPU_IN) when counting UP, or Pin 4 (CPD_IN) when counting DOWN—keeping the unused clock pin safely HIGH (+5 V).',
    plainAr:
      'يوّجه SW3 مع بوابات U7A/B وU8A–C النبضة إلى CPU_IN (للصعود) أو CPD_IN (للنزول)، مع إبقاء المدخل غير المستخدم مرتفعاً (+5 V) وفق مواصفات الشريحة.',
    parts: 'SW3 → U7A/B → U8A–C → CPU_IN / CPD_IN',
    refs: ['SW3', 'U7', 'U8', 'U4', 'LED4'],
    traceNet: 'CPU_IN',
    tracePin: 'U4:5',
  },
  {
    step: '05',
    titleEn: 'Carrying Across Units, Tens & Hundreds',
    titleAr: 'نقل العشرات والمئات عبر الشرائح الثلاث',
    plainEn:
      'Units chip U4 counts 0–9. On 9→0 (UP) its /TCU pin clocks Tens chip U5; on 99→100 U5 clocks Hundreds chip U6. Going DOWN reverses via /TCD borrow pins.',
    plainAr:
      'يعدّ الآحاد U4 من 0 إلى 9، وعند الانتقال من 9 إلى 0 يرسل نبضة /TCU لتشغيل العشرات U5، وعند 99 يرسل U5 للمئات U6؛ وفي النزول يعمل خط /TCD بالعكس.',
    parts: 'U4 (/TCU, /TCD) → U5 → U6',
    refs: ['U4', 'U5', 'U6'],
    traceNet: 'U4_TCU',
    tracePin: 'U4:12',
  },
  {
    step: '06',
    titleEn: 'Stopping Safely at 000–100',
    titleAr: 'الالتفاف الذكي داخل حدود 000–100',
    plainEn:
      'Counting past 100 touches 101 for 1 µs and fires OVER_100 → MR_ALL to reset cleanly to 000. Counting below 000 touches 999 for 1 µs and fires /PL_ALL to load hardwired 100.',
    plainAr:
      'بعد 100 يدخل العداد لحظة واحدة إلى 101 فتشتعل OVER_100 لتصفيره إلى 000؛ وتحت 000 يمر لحظياً بـ 999 فيعمل التحميل المتوازي /PL_ALL لإظهار 100.',
    parts: 'U7C/D + U8D + D1/D2 + R30/31 + C7/C8 → U2C–E',
    refs: ['U7', 'U8', 'U9', 'D1', 'D2', 'R30', 'R31', 'C7', 'C8'],
    traceNet: 'OVER_100',
    tracePin: 'U7:11',
  },
  {
    step: '07',
    titleEn: 'Translating Binary to Red Digits',
    titleAr: 'تحويل الثنائي إلى أرقام على الشاشات',
    plainEn:
      'Each 4-bit BCD output drives a 74HC4511N decoder (U10–U12), which lights the matching a–g segments through 21 dedicated 330 Ω resistors onto common-cathode 5161AS/5611AS displays.',
    plainAr:
      'يستقبل كل مفكك 74HC4511N أربع بتّات BCD ليخرج جهد +5 V عبر 21 مقاومة 330 Ω إلى مقاطع a–g في شاشات الكاثود المشترك 5161AS/5611AS بدون أي وميض.',
    parts: 'U10–U12 → R9–R29 (330 Ω) → DS1–DS3',
    refs: ['U10', 'U11', 'U12', 'DS1', 'DS2', 'DS3', 'R9', 'R16', 'R23'],
    traceNet: 'DS3_DRV_A',
    tracePin: 'U10:13',
  },
];

interface DesignRationaleItem {
  id: string;
  chapter: 'ch01' | 'ch02' | 'ch03' | 'ch04' | 'ch05';
  questionEn: string;
  questionAr: string;
  tags: string;
  whyEn: string;
  whyAr: string;
  failEn: string;
  failAr: string;
  refs: string[];
  traceNet?: string;
  tracePin?: string;
}

const DESIGN_RATIONALES: DesignRationaleItem[] = [
  {
    id: 'single-layer-pcb',
    chapter: 'ch01',
    questionEn: 'Why use a 2-Layer Plated Copper PCB (F.Cu + B.Cu, ≥0.60 mm) with Zero Wire Jumpers?',
    questionAr: 'لماذا نستخدم لوحة ثنائية الطبقات مطلية (F.Cu + B.Cu، ≥0.60 مم) بدون أي وصلات سلك؟',
    tags: 'F.Cu + B.Cu 2-Layer · Plated PTH',
    whyEn:
      'Dual-sided copper with plated through-hole (PTH) pads and vias routes dense 74HC BCD counter buses cleanly under green solder mask without loose top-side jumper wires snagging switches or displays.',
    whyAr:
      'النحاس ثنائي الطبقات مع الثقوب المطلية يتيح توجيه نواقل العدادات بكثافة وأمان تحت قناع اللحام الأخضر دون أي أسلاك خارجية تعيق المفاتيح أو الشاشات.',
    failEn:
      'Without wide etched copper tracks (≥0.60 mm) and plated PTH barrels, high-pin-count DIP sockets suffer cold solder joints, lifted pads, or fragile exposed jumper wires.',
    failAr:
      'بدون مسارات نحاس عريضة وثقوب مطلية على الوجهين تتعرض قواعد الشرائح لضعف التثبيت أو انقطاع الأسلاك العلوية.',
    refs: ['J1', 'U4', 'U5', 'U6', 'DS1', 'DS2', 'DS3'],
  },
  {
    id: 'shunt-crowbar-vs-series',
    chapter: 'ch02',
    questionEn: 'Why pair PPTC Fuse F1 with Shunt Diode D3 instead of a simple series diode?',
    questionAr: 'لماذا نستخدم الفيوز F1 مع دايود توازي D3 بدل وضع دايود حماية على التوالي؟',
    tags: 'F1 (500 mA PPTC) + D3 (1N5819)',
    whyEn:
      'A series diode steals 0.35–0.70 V from your 5 V supply all the time, dimming displays and shrinking logic margin. Putting Schottky D3 across the rails downstream of F1 gives 0.00 V loss in normal use.',
    whyAr:
      'الدايود المتوالي يسرق 0.35–0.70 V باستمرار فيُضعف إضاءة الشاشات وهامش الأمان. وضع الدايود D3 على التوازي بعد F1 يحقق 0 V فقد في التشغيل الطبيعي.',
    failEn:
      'If you wire power backwards without F1 + D3, all twelve 74HC chips instantly receive −5 V and burn out; with D3 alone and no F1, the wire or power adapter overheats instead of tripping safely.',
    failAr:
      'عكس القطبية بدون F1+D3 يحرق الشرائح الـ 12 فوراً؛ ووجود D3 بدون فيوز F1 يُحدث قفلة مباشرة تسخّن المصدر والأسلاك.',
    refs: ['J1', 'F1', 'SW1', 'D3'],
    traceNet: 'VCC',
    tracePin: 'SW1:2',
  },
  {
    id: 'bulk-plus-local-caps',
    chapter: 'ch02',
    questionEn: 'Why have BOTH one big 100 µF capacitor (C1) AND twelve tiny 100 nF ceramics (C9–C20)?',
    questionAr: 'لماذا نضع مكثفاً كبيراً C1 (100 µF) ومعه 12 مكثف سيراميك صغيراً (100 nF)؟',
    tags: 'C1 (100 µF) + C2, C9–C20 (100 nF)',
    whyEn:
      'Large electrolytic C1 acts like a water tank for slow LED current changes, while tiny 100 nF ceramic caps sit within 6 mm of every IC to supply nanosecond switching bursts without copper trace inductance getting in the way.',
    whyAr:
      'المكثف الكبير C1 يعوّض تغيرات التيار البطيئة، بينما تقف مكثفات السيراميك الـ 12 بجوار كل شريحة مباشرة لتغذية نبضات التبديل السريعة (<10 ns) دون تأثر بمحاثة النحاس.',
    failEn:
      'Removing local 100 nF caps causes sharp voltage dips when multiple segments switch, making counters jump random counts or reset unexpectedly.',
    failAr:
      'غياب مكثفات العزل الموضعية يسبّب هبوطاً لحظياً حاداً في الجهد عند تبديل الشرائح، مما يولّد قفزات عدّ عشوائية أو تصفير مفاجئ.',
    refs: ['C1', 'C2', 'U4', 'U5', 'U6'],
  },
  {
    id: 'por-plus-u9a',
    chapter: 'ch02',
    questionEn: 'Why do we need Power-On Reset (R5 + R33 + C6) AND OR Gate U9A?',
    questionAr: 'لماذا نحتاج دائرة تصفير التشغيل (R5/R33/C6) ومعها بوابة OR (U9A)؟',
    tags: 'R5 + R33 + C6 + U2B + U9A',
    whyEn:
      'Flip-flops wake up in unpredictable states when switched on. Discharged C6 holds U2B high for 1.21 ms to clear U4–U6 to 000, and U9A OR-combines startup reset, manual BTN_RST, and rollover OVER_100 without shorting their outputs together.',
    whyAr:
      'الشرائح الرقمية تستيقظ على أرقام عشوائية؛ لذا يضمن C6 تصفيرها إلى 000 لأول 1.21 ms، وتجمع بوابة U9A بين تصفير التشغيل وزر BTN_RST وخط 101 بأمان دون تصادم المخارج.',
    failEn:
      'Without POR the board powers up showing garbage like 648; tying reset sources directly together without U9A would short HIGH and LOW gate outputs.',
    failAr:
      'بدون POR يبدأ العداد بأرقام عشوائية، ووصل مصادر التصفير معاً مباشرة دون U9A يسبّب قفلة بين مخارج البوابات.',
    refs: ['R5', 'R33', 'C6', 'BTN_RST', 'U2', 'U9'],
    traceNet: 'MR_ALL',
    tracePin: 'U9:3',
  },
  {
    id: 'schmitt-vs-74hc04',
    chapter: 'ch03',
    questionEn: 'Why R4 + R32 + C5 + Schmitt Trigger 74HC14N (U2) instead of a regular 74HC04?',
    questionAr: 'لماذا مرشّح R4/R32/C5 مع بوابة شميت 74HC14N بدل عاكس 74HC04 العادي؟',
    tags: 'BTN_CLK · R4 · R32 · C5 · U2A',
    whyEn:
      'Pushbuttons mechanically chatter for 5–15 ms on every press. R4/C5 smooths the bounce into a ramp (with R32 limiting capacitor spark current), and 74HC14N uses a 1.55 V hysteresis snap window to convert that slow ramp into one clean step.',
    whyAr:
      'الأزرار الميكانيكية ترتد كهربائياً لمدة 5–15 ms؛ يرشّح R4/C5 هذا الارتداد وتحمي R32 الملامسات، ثم تحوّل 74HC14N بفضل فجوة الهسترة (1.55 V) المنحنى البطيء إلى نبضة واحدة حادة.',
    failEn:
      'Putting a normal 74HC04 in U2 makes it chatter violently as the slow capacitor voltage crosses 2.5 V, jumping +3 or +8 per press.',
    failAr:
      'استخدام 74HC04 عادية مكان U2 يسبّب تذبذباً سريعاً عند الجهد الوسطي فترتفع القراءة +3 أو +8 بضغطة واحدة.',
    refs: ['BTN_CLK', 'R4', 'R32', 'C5', 'U2'],
    traceNet: 'BTN_CLK_FILT',
    tracePin: 'U2:1',
  },
  {
    id: 'switch-pulldowns-c4',
    chapter: 'ch03',
    questionEn: 'Why include pull-down resistors R34, R35 and NE555 Pin 5 capacitor C4?',
    questionAr: 'لماذا وُضعت مقاومات السحب R34 وR35 ومكثف C4 على طرف 5 في NE555P؟',
    tags: 'R34 (SW2) · R35 (SW3) · C4 (10 nF)',
    whyEn:
      'Slide switches open momentarily mid-throw (break-before-make). R34 and R35 tie SW2/SW3 inputs firmly to 0 V during that split-second gap. C4 anchors the NE555P internal 2/3 VCC comparator threshold against rail noise.',
    whyAr:
      'مفاتيح التمرير تنفصل لحظياً أثناء التحريك، لذا تثبّت R34 وR35 الجهد عند 0 V كي لا يطفو المدخل. كما يثبّت C4 جهد المقارن الداخلي لـ NE555P ضد ضوضاء التغذية.',
    failEn:
      'Without R34/R35, sliding AUTO/MAN or UP/DOWN triggers stray counts mid-slide; without C4, segment load changes shift NE555P pulse timing erratically.',
    failAr:
      'بدون R34/R35 يلتقط العداد نبضات زائفة أثناء تحريك المفتاح، وبدون C4 يتذبذب تردد المؤقت مع تغير استهلاك الشاشات.',
    refs: ['SW2', 'R34', 'SW3', 'R35', 'U1', 'C4'],
  },
  {
    id: 'idle-high-clock-gating',
    chapter: 'ch03',
    questionEn: 'Why keep BOTH CPU_IN and CPD_IN idle-HIGH (+5 V) via U7A/B + U8A–C?',
    questionAr: 'لماذا نُبقي خطّي CPU_IN وCPD_IN عند +5 V (HIGH) وقت الخمول عبر U7/U8؟',
    tags: 'U7A · U7B · U8A · U8B · U8C',
    whyEn:
      'The 74HC192N datasheet strictly requires whichever clock pin is unused (CPU or CPD) to stay HIGH (+5 V). Using NAND gating (U7 AND followed by U8 NOT) keeps both lines at +5 V at rest and pulses only the selected line.',
    whyAr:
      'تشترط ورقة مواصفات 74HC192N بقاء مدخل الساعة غير النشط مرتفعاً (+5 V). تنفيذ بوابات NAND عبر U7+U8 يُبقي الخطين عند +5 V أثناء السكون ويمرر النبضة للخط المختار فقط.',
    failEn:
      'Leaving an inactive clock pin LOW corrupts internal flip-flop steering and inserts a phantom +1 or −1 jump every time you flip SW3 between UP and DOWN.',
    failAr:
      'ترك خط الساعة الخامل منخفضاً (0 V) يُسبب قفزة عدّ خاطئة في كل مرة تبدّل فيها مفتاح الاتجاه SW3.',
    refs: ['U7', 'U8', 'U4', 'SW3'],
    traceNet: 'CPU_IN',
    tracePin: 'U4:5',
  },
  {
    id: 'detect-101-and-999',
    chapter: 'ch04',
    questionEn: 'Why detect transient 101 and 999 instead of stopping right on 100 and 000?',
    questionAr: 'لماذا نكتشف الحالة اللحظية 101 و999 بدلاً من التصفير مباشرة عند 100؟',
    tags: 'OVER_100 (101) · UNDER_000 (999)',
    whyEn:
      'If reset triggered on 100, the digits would wipe back to 000 in ~18 nanoseconds—so fast you could never read 100 on the display! Letting 100 sit for one full clock beat and resetting on the very next step (101) makes 000–100 inclusive.',
    whyAr:
      'لو عمل التصفير عند 100 لامّحت 100 خلال 18 نانو ثانية قبل أن تراها العين! الانتظار حتى النبضة التالية (101) يسمح ببقاء 100 مضيئة لدورة كاملة، وبالمثل عند النزول تحت 000 ننتظر حالة الاستلاف 999 لنحمّل 100.',
    failEn:
      'Resetting on 100 gives a 000–099 counter that skips 100 completely; loading on 000 prevents the counter from ever resting at zero.',
    failAr:
      'التصفير عند 100 يحول العداد إلى 000–099 فقط ويُخفي الـ 100 تماماً.',
    refs: ['U4', 'U5', 'U6', 'U7'],
    traceNet: 'OVER_100',
    tracePin: 'U7:11',
  },
  {
    id: 'pulse-stretcher-and-u8d',
    chapter: 'ch04',
    questionEn: 'Why add D1/D2 + R30/R31 + C7/C8 pulse stretchers AND lockout inverter U8D?',
    questionAr: 'لماذا أضفنا مطيلات النبضة (D1/D2 + R30/31 + C7/8) وبوابة القفل U8D؟',
    tags: 'D1/D2 · R30/R31 · C7/C8 (1.0 µs) · U8D',
    whyEn:
      'Two hidden hazards happen at rollover: (1) fast U4 clears in 18 ns and kills OVER_100 before slower U5/U6 finish resetting—diode+RC holds the command steady for 1.0 µs; (2) 999 (1001₂) has H_Q0=1 and U_Q0=1 just like 101, so U8D (/H_Q3) locks out OVER_100.',
    whyAr:
      'يحلّان مشكلتين حرجتين: (1) تصفير U4 السريع خلال 18 ns يقطع الإشارة قبل استقرار U6، فيمدّد D1/C7 النبضة إلى 1.0 µs؛ (2) الرقم 999 يطابق شرطي H_Q0 وU_Q0 معاً، لذا تمنع U8D (/H_Q3) تفعيل MR_ALL بالخطأ.',
    failEn:
      'Without D1/C7, UP rollover leaves stuck partial digits (like 100→100 lock or 010); without U8D, counting DOWN past 000 resets to 000 instead of wrapping to 100.',
    failAr:
      'بدون مطيل النبضة تبقى خانات غير مصفّرة؛ وبدون U8D يصفّر العداد إلى 000 عند النزول تحت الصفر بدل إظهار 100.',
    refs: ['D1', 'D2', 'R30', 'R31', 'C7', 'C8', 'U8', 'U2'],
    traceNet: '/H_Q3',
    tracePin: 'U8:8',
  },
  {
    id: 'unused-cmos-tieoff',
    chapter: 'ch04',
    questionEn: 'Why tie every unused gate input on U2, U3, U8, U9 directly to GND?',
    questionAr: 'لماذا نربط كل مداخل البوابات غير المستخدمة في U2, U3, U8, U9 بالأرضي GND؟',
    tags: 'U2.13 · U3 (5,6,10,11,13,14) · U8 (11,13) · U9',
    whyEn:
      '74HC CMOS inputs have >10¹² Ω impedance—like tiny antennas. Leaving an unused gate pin floating lets static charges bias it to ~2.5 V where both upper and lower MOSFETs turn ON simultaneously.',
    whyAr:
      'مداخل CMOS ذات ممانعة فائقة تتأثر بأقل شحنة كهربائية، وتركها عائمة يجعلها تستقر قرب 2.5 V فتفتح الترانزستورات العلوية والسفلية معاً وتولّد حرارة وضوضاء.',
    failEn:
      'Floating CMOS inputs cause chip overheating, wasted battery current, and high-frequency MHz oscillation that triggers false counts.',
    failAr:
      'ترك المداخل عائمة يسبّب سخونة الشرائح واستنزافاً زائداً للتيار وتذبذبات تُفسد العدّ.',
    refs: ['U2', 'U3', 'U8', 'U9'],
  },
  {
    id: '21-resistors-static-drive',
    chapter: 'ch05',
    questionEn: 'Why use 21 separate 330 Ω resistors (R9–R29) + 3 decoders instead of 3 resistors or multiplexing?',
    questionAr: 'لماذا 21 مقاومة 330 Ω مستقلة و3 مفككات بدل 3 مقاومات أو المسح الزمني؟',
    tags: 'U10–U12 (74HC4511N) · R9–R29 (330 Ω)',
    whyEn:
      'One resistor per segment gives every LED the exact same ~8.8 mA regardless of whether digit "1" (2 segments) or "8" (7 segments) is displayed, and static drive eliminates camera flicker and makes every pin testable with a multimeter.',
    whyAr:
      'تخصيص مقاومة لكل مقطع يضمن سطوعاً متساوياً (~8.8 mA) سواء أضاء الرقم «1» أو «8»، كما تُلغي القيادة الثابتة أي وميض وتُسهّل تتبع الأعطال بالأفوميتر.',
    failEn:
      'Sharing a single 330 Ω resistor on a digit common pin makes "8" look dim and "1" glaringly bright; multiplexing adds scan transistor complexity and high-speed rail noise.',
    failAr:
      'استخدام مقاومة واحدة على الطرف المشترك يجعل الرقم «8» باهتاً مقارنة بـ«1»؛ والمسح الزمني يضيف تعقيد ترانزستورات ووميضاً.',
    refs: ['U10', 'U11', 'U12', 'R9', 'R16', 'R23'],
    traceNet: 'DS3_DRV_A',
    tracePin: 'U10:13',
  },
  {
    id: 'cc-5611as-vs-ca-5011bs',
    chapter: 'ch05',
    questionEn: 'Why strictly Common Cathode (5161AS / 5611AS) — and why Common Anode (5011BS) will NOT work here?',
    questionAr: 'لماذا يجب استخدام شاشة كاثود مشترك (5161AS/5611AS) ولماذا لا تعمل 5011BS؟',
    tags: '5161AS / 5611AS (CC) ≠ 5011BS (CA) · Pins 3 & 8 = GND',
    whyEn:
      '74HC4511N / CD4511 outputs actively push +5 V HIGH to turn a segment ON, and the PCB connects display common pins 3 & 8 directly to GND—which matches Common Cathode (5161AS / 5611AS). Also always match the bottom-right Decimal Point (DP) orientation so segments are not flipped 180°.',
    whyAr:
      'مخارج 74HC4511N / CD4511 تُخرج جهداً موجباً (+5 V) لإضاءة المقطع، والأطراف المشتركة 3 و8 على البوردة متصلة بالأرضي GND، وهذا يطابق شاشة الكاثود المشترك (5161AS / 5611AS) فقط. احرص أيضاً على مطابقة موقع النقطة العشرية DP أسفل اليمين حتى لا تُركّب مقلوبة 180°.',
    failEn:
      'Plugging in a Common-Anode display (like 5011BS) reverses every LED diode: Pins 3 & 8 on GND block current completely so the display stays dark (or glows dimly/scrambled if rotated 180°). Using 7447 Common-Anode drivers also requires rewiring Pins 3 & 8 to VCC and changing Pin 5 (/RBI).',
    failAr:
      'تركيب شاشة أنود مشترك مثل 5011BS يعكس أقطاب الدايودات على GND فلا تضيء المقاطع أو تظهر مقاطع عشوائية ضعيفة (خصوصاً إذا رُكّبت مقلوبة 180°). ولا يصلح مفكك 7447 بديلاً مباشراً دون تعديل توصيل الطرفين 3 و8 من GND إلى VCC وفصل الطرف 5.',
    refs: ['DS1', 'DS2', 'DS3', 'U10', 'U11', 'U12'],
  },
];

interface ContributorMember {
  num: string;
  nameAr: string;
  sectionAr: string;
  idCode: string;
  noteAr?: string;
}

const PROJECT_CONTRIBUTORS: ContributorMember[] = [
  { num: '01', nameAr: 'محمد احمد محمد احمد مهران', sectionAr: 'سكشن 3', idCode: '4260005' },
  { num: '02', nameAr: 'مصطفى اسامه مصطفى حسن السيد', sectionAr: 'سكشن 1', idCode: '425055' },
  { num: '03', nameAr: 'جاسر محمد سيد محمود عواد', sectionAr: 'سكشن 1', idCode: '4260218' },
  { num: '04', nameAr: 'علي محمد علي نصير', sectionAr: 'سكشن 3', idCode: '4250455' },
  { num: '05', nameAr: 'حسن اشرف عثمان فزاع', sectionAr: 'سكشن 9', idCode: '4240419' },
  { num: '06', nameAr: 'على عصام عبدالجواد عبدالحفيظ', sectionAr: 'سكشن 9', idCode: '4240420' },
  { num: '07', nameAr: 'محمود محمد صبرى عبدالعزيز متولى', sectionAr: 'سكشن 3', idCode: '4240377' },
  { num: '08', nameAr: 'يوسف احمد رجب عبدالبديع', sectionAr: 'سكشن 3', idCode: '4260290' },
  { num: '09', nameAr: 'احمد نبيل سليمان محمد حسن', sectionAr: 'سكشن 2', idCode: '4250057' },
  { num: '10', nameAr: 'فادى منير سعد', sectionAr: 'سكشن 1', idCode: 'لائحة 2012' },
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
    titleEn: '2-Layer F.Cu + B.Cu KiCad Artwork & ngspice Export',
    titleAr: 'ملفات KiCad ثنائية الطبقات (F.Cu + B.Cu)',
    descEn:
      'Verify zero-DRC 180 × 125 mm 2-layer plated (F.Cu + B.Cu ≥ 0.60 mm) routing with plated vias and zero wire jumpers, inspect BOM/Gerbers, and download the complete KiCad 8 project bundle.',
    descAr:
      'راجع مسارات اللوحة ثنائية الطبقات (180×125 mm مطلية بالكامل بعروض ≥ 0.60 mm بدون أسلاك خارجية) وصدّر حزمة مشروع KiCad الكاملة.',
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

// Unused CMOS Gate & Input Tie-Off Schedule (Table 4.3 — verified against KiCad & pcbBoardData.ts)
const UNUSED_CMOS_TIEOFF_ROWS = [
  {
    ref: 'U2',
    part: '74HC14N',
    pkg: 'DIP-14',
    used: '5 / 6 (U2A–U2E)',
    unusedGates: 'U2F (Gate 6)',
    tiedInputs: 'Pin 13 (6A) → GND',
    openOutputs: 'Pin 12 (6Y) → NC',
    reasonEn: 'Prevents unused Schmitt inverter input from floating into linear shoot-through.',
    reasonAr: 'يمنع طفو مدخل عاكس شميت السادس ودخوله منطقة الاستهلاك الخطي.',
    refs: ['U2'],
  },
  {
    ref: 'U3',
    part: '74HC157N',
    pkg: 'DIP-16',
    used: '1 / 4 (Ch. 1 + /G)',
    unusedGates: 'Channels 2, 3, 4',
    tiedInputs: 'Pins 5, 6, 10, 11, 13, 14 → GND',
    openOutputs: 'Pins 7 (2Y), 9 (3Y), 12 (4Y) → NC',
    reasonEn: 'Pins 15 (/G) + all 6 unused A/B data inputs tied directly to B.Cu GND plane.',
    reasonAr: 'ربط الطرف 15 (/G) ومداخل القنوات 2 و3 و4 الستة بالأرضي GND مباشرة.',
    refs: ['U3'],
  },
  {
    ref: 'U4–U6',
    part: '74HC192N',
    pkg: 'DIP-16',
    used: '3 / 3 Decades',
    unusedGates: 'Parallel inputs P0–P3 & U6 carry/borrow',
    tiedInputs: 'U6.15 (P0) → VCC; all other P (1,9,10,15) → GND',
    openOutputs: 'U6 Pins 12 (/TCU), 13 (/TCD) → NC',
    reasonEn: 'Hardwires constant 100 (0001_0000_0000) for /PL_ALL while leaving U6 cascade outputs open.',
    reasonAr: 'يُثبّت قيمة التحميل المتوازي 100 ويترك مخارج الحمل والاستلاف غير المستخدمة في U6 مفتوحة.',
    refs: ['U4', 'U5', 'U6'],
  },
  {
    ref: 'U7',
    part: '74HC08N',
    pkg: 'DIP-14',
    used: '4 / 4 (100% Full)',
    unusedGates: 'None',
    tiedInputs: '— (All inputs active)',
    openOutputs: '— (All outputs active)',
    reasonEn: 'All 4 AND gates utilized for direction clock-gating (U7A/B) and 101 rollover (U7C/D).',
    reasonAr: 'جميع بوابات AND الأربع مستخدمة بالكامل دون أي أطراف فائضة.',
    refs: ['U7'],
  },
  {
    ref: 'U8',
    part: '74HC04N',
    pkg: 'DIP-14',
    used: '4 / 6 (U8A–U8D)',
    unusedGates: 'U8E, U8F',
    tiedInputs: 'Pins 11 (5A), 13 (6A) → GND',
    openOutputs: 'Pins 10 (5Y), 12 (6Y) → NC',
    reasonEn: 'Eliminates parasitic MHz oscillation on the two spare unbuffered CMOS inverters.',
    reasonAr: 'يمنع التذبذب الطفيلي عالي التردد في العاكسين الفائضين.',
    refs: ['U8'],
  },
  {
    ref: 'U9',
    part: '74HC32N',
    pkg: 'DIP-14',
    used: '1 / 4 (U9A)',
    unusedGates: 'U9B, U9C, U9D',
    tiedInputs: 'Pins 4, 5, 9, 10, 12, 13 → GND',
    openOutputs: 'Pins 6 (2Y), 8 (3Y), 11 (4Y) → NC',
    reasonEn: 'Ties all 6 spare OR inputs to GND so static supply current stays below 20 µA.',
    reasonAr: 'تأريض مداخل البوابات الثلاث الفائضة يحافظ على تيار السكون أقل من 20 µA.',
    refs: ['U9'],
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
    traceNet: 'VCC',
    tracePin: 'SW1:2',
  },
  {
    symptomEn: 'Counter skips +2 or +3 per manual press',
    symptomAr: 'العدّاد يقفز رقمين أو أكثر بضغطة واحدة',
    causeEn: 'Open solder joint on C5 (100 nF) or non-Schmitt 74HC04 fitted in U2 instead of 74HC14N.',
    causeAr: 'عدم لحام المكثف C5 جيداً أو تركيب 74HC04 بدل شريحة شميت 74HC14N في قاعدة U2.',
    fixEn: 'Verify C5 ties directly to U2 Pin 1 & GND and confirm U2 marking is 74HC14N.',
    fixAr: 'تأكد من لحام C5 بين الطرف 1 لـ U2 والأرضي وتأكد أن الشريحة U2 هي 74HC14N.',
    refs: ['BTN_CLK', 'C5', 'R4', 'R32', 'U2'],
    traceNet: 'BTN_CLK_FILT',
    tracePin: 'U2:1',
  },
  {
    symptomEn: 'Counter resets to 000 instead of 100 on DOWN wrap',
    symptomAr: 'العدّاد يصفّر إلى 000 بدل 100 عند النزول تحت الصفر',
    causeEn: 'Missing U8D (/H_Q3 interlock) or reversed cathode band on D1 / D2 pulse stretcher.',
    causeAr: 'غياب ربط بوابة U8D (/H_Q3) أو عكس اتجاه الدايود D1 أو D2.',
    fixEn: 'Check D1/D2 cathode stripes face C7/C8 and confirm U7 Pin 10 connects to /H_Q3 (U8 Pin 8).',
    fixAr: 'تأكد أن خط الكاثود في D1 وD2 متجه نحو C7 وC8 وأن الطرف 10 في U7 متصل بـ /H_Q3 (الطرف 8 في U8).',
    refs: ['U8', 'U7', 'D1', 'D2', 'C7', 'C8'],
    traceNet: '/H_Q3',
    tracePin: 'U8:8',
  },
  {
    symptomEn: 'Single segment bar dark across a digit',
    symptomAr: 'مقطع واحد مطفأ في إحدى الشاشات',
    causeEn: 'Cold joint on 330 Ω array resistor (R9–R29) or bent 74HC4511N output pin (Pins 9–15).',
    causeAr: 'لحام بارد في إحدى مقاومات 330 Ω (R9–R29) أو انثناء أحد أطراف الخرج في 74HC4511N.',
    fixEn: 'Probe 74HC4511N segment output (~4.9V when active), then reflow the corresponding 330 Ω resistor.',
    fixAr: 'افحص جهد الخرج على طرف 74HC4511N (~4.9V عند النشاط) ثم أعد لحام مقاومة 330 Ω المقابلة.',
    refs: ['U10', 'U11', 'U12', 'R9', 'R16', 'R23'],
    traceNet: 'DS3_DRV_A',
    tracePin: 'U10:13',
  },
];

type BenchProbeGroup = 'all' | 'power' | 'clock' | 'interlock' | 'display';

interface BenchVoltageRow {
  netName: string;
  sourcePin: string;
  pinLabel: string;
  group: Exclude<BenchProbeGroup, 'all'>;
  roleEn: string;
  roleAr: string;
  idle000: string;
  countingUp: string;
  at100Wrap: string;
  resetHeld: string;
}

const BENCH_VOLTAGE_ROWS: BenchVoltageRow[] = [
  {
    netName: 'VCC',
    sourcePin: 'SW1:2',
    pinLabel: 'SW1:2 · U4–U12:16',
    group: 'power',
    roleEn: 'Switched +5.00 V regulated CMOS rail',
    roleAr: 'خط التغذية الرئيسي +5.00 V بعد مفتاح SW1',
    idle000: '+5.00 V (1)',
    countingUp: '+5.00 V (1)',
    at100Wrap: '+5.00 V (1)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'TIM_CONT',
    sourcePin: 'U1:5',
    pinLabel: 'U1:5 · C4:1',
    group: 'power',
    roleEn: 'NE555P internal 2/3 VCC threshold reference',
    roleAr: 'جهد المرجع الداخلي (⅔ VCC) لمذبذب NE555P',
    idle000: '≈ 3.33 V',
    countingUp: '≈ 3.33 V',
    at100Wrap: '≈ 3.33 V',
    resetHeld: '≈ 3.33 V',
  },
  {
    netName: 'RST_PULSE',
    sourcePin: 'U2:4',
    pinLabel: 'U2:4 → U9:2',
    group: 'power',
    roleEn: 'Schmitt-cleaned POR & BTN_RST pulse',
    roleAr: 'نبضة التصفير المنقّاة من U2B نحو بوابة U9A',
    idle000: '0.00 V (0)',
    countingUp: '0.00 V (0)',
    at100Wrap: '0.00 V (0)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'CLK_AUTO',
    sourcePin: 'U1:3',
    pinLabel: 'U1:3 → U3:3',
    group: 'clock',
    roleEn: 'NE555P astable square wave (0.46–9.7 Hz)',
    roleAr: 'خرج مذبذب NE555P التلقائي',
    idle000: '0↔5 V (~2.6 V avg)',
    countingUp: '0↔5 V (~2.6 V avg)',
    at100Wrap: '0↔5 V (~2.6 V avg)',
    resetHeld: '0↔5 V (~2.6 V avg)',
  },
  {
    netName: 'BTN_CLK_FILT',
    sourcePin: 'U2:1',
    pinLabel: 'U2:1 · C5:1',
    group: 'clock',
    roleEn: 'RC-filtered manual STEP input (active-LOW)',
    roleAr: 'مدخل الخطوة اليدوية المرشّح قبل عاكس شميت U2A',
    idle000: '+5.00 V (1)',
    countingUp: '+5.00 V (0V press)',
    at100Wrap: '+5.00 V (1)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'CLK_MAIN',
    sourcePin: 'U3:4',
    pinLabel: 'U3:4 → U7:1,4',
    group: 'clock',
    roleEn: 'Selected clock mux output (AUTO / MANUAL)',
    roleAr: 'إشارة الساعة المختارة من الناخب U3',
    idle000: '0.00 V (MAN idle)',
    countingUp: '0↔5 V Pulse',
    at100Wrap: '0↔5 V Pulse',
    resetHeld: '0↔5 V (ignored)',
  },
  {
    netName: 'DIR_SEL',
    sourcePin: 'SW3:2',
    pinLabel: 'SW3:2 → U7:2, U8:1',
    group: 'clock',
    roleEn: 'UP / DOWN direction bus (+5V UP, 0V DOWN)',
    roleAr: 'إشارة اتجاه العد (+5V تصاعدي، 0V تنازلي)',
    idle000: '+5.00 V (UP)',
    countingUp: '+5.00 V (UP)',
    at100Wrap: '5V UP / 0V DN',
    resetHeld: '+5.00 V (UP)',
  },
  {
    netName: 'CPU_IN',
    sourcePin: 'U4:5',
    pinLabel: 'U8:4 → U4:5',
    group: 'clock',
    roleEn: 'Units UP clock (idle-HIGH, counts on ↑ edge)',
    roleAr: 'ساعة العد التصاعدي للآحاد (خمول 5V، عد عند ↑)',
    idle000: '+5.00 V (1)',
    countingUp: '5→0→5 V Pulse',
    at100Wrap: '5→0→5 V (UP)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'CPD_IN',
    sourcePin: 'U4:4',
    pinLabel: 'U8:6 → U4:4',
    group: 'clock',
    roleEn: 'Units DOWN clock (idle-HIGH, counts on ↑ edge)',
    roleAr: 'ساعة العد التنازلي للآحاد (خمول 5V، عد عند ↑)',
    idle000: '+5.00 V (1)',
    countingUp: '+5.00 V (1 in UP)',
    at100Wrap: '5→0→5 V (DN)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'U4_TCU',
    sourcePin: 'U4:12',
    pinLabel: 'U4:12 → U5:5',
    group: 'interlock',
    roleEn: 'Units terminal-count carry into Tens CPU',
    roleAr: 'نبضة الحمل من الآحاد (U4) إلى ساعة العشرات (U5)',
    idle000: '+5.00 V (1)',
    countingUp: '0V Pulse @ 9→0',
    at100Wrap: '+5.00 V (1)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'U5_TCU',
    sourcePin: 'U5:12',
    pinLabel: 'U5:12 → U6:5',
    group: 'interlock',
    roleEn: 'Tens terminal-count carry into Hundreds CPU',
    roleAr: 'نبضة الحمل من العشرات (U5) إلى ساعة المئات (U6)',
    idle000: '+5.00 V (1)',
    countingUp: '0V Pulse @ 99→100',
    at100Wrap: '+5.00 V (1)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'H_Q0',
    sourcePin: 'U6:3',
    pinLabel: 'U6:3 → U7:9, U12:7',
    group: 'interlock',
    roleEn: 'Hundreds BCD bit 0 (HIGH only when digit = 1)',
    roleAr: 'بت المئات H_Q0 (يرتفع إلى 5V عند العدد 100)',
    idle000: '0.00 V (0)',
    countingUp: '0.00 V (001–099)',
    at100Wrap: '+5.00 V (1 @ 100)',
    resetHeld: '0.00 V (0)',
  },
  {
    netName: '/H_Q3',
    sourcePin: 'U8:8',
    pinLabel: 'U8:8 → U7:10',
    group: 'interlock',
    roleEn: 'Transient-999 lockout gating U7C',
    roleAr: 'قفل منع التصفير الخاطئ عند الاستلاف اللحظي 999',
    idle000: '+5.00 V (1)',
    countingUp: '+5.00 V (1)',
    at100Wrap: '5V (0V @ 999)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'OVER_100',
    sourcePin: 'U7:11',
    pinLabel: 'U7:11 → D1:2',
    group: 'interlock',
    roleEn: 'Rollover detector (H_Q0 · /H_Q3 · U_Q0)',
    roleAr: 'كاشف تجاوز المئة (101) لتشغيل مطيل التصفير',
    idle000: '0.00 V (0)',
    countingUp: '0.00 V (0)',
    at100Wrap: '0V (5V spike @101)',
    resetHeld: '0.00 V (0)',
  },
  {
    netName: 'MR_ALL',
    sourcePin: 'U9:3',
    pinLabel: 'U9:3 → U4/5/6:14',
    group: 'interlock',
    roleEn: 'Global async Master Reset (1.0 µs @ 101→000)',
    roleAr: 'التصفير الشامل للشرائح الثلاث (نشط عند 5V)',
    idle000: '0.00 V (0)',
    countingUp: '0.00 V (0)',
    at100Wrap: '+5V (1µs @ 101→0)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: '/PL_ALL',
    sourcePin: 'U2:10',
    pinLabel: 'U2:10 → U4/5/6:11',
    group: 'interlock',
    roleEn: 'Global async Parallel Load 100 (active-LOW 1.0 µs)',
    roleAr: 'التحميل المتوازي للقيمة 100 (نشط عند 0V)',
    idle000: '+5.00 V (1)',
    countingUp: '+5.00 V (1)',
    at100Wrap: '0V (1µs @ 000→100)',
    resetHeld: '+5.00 V (1)',
  },
  {
    netName: 'DS3_DRV_A',
    sourcePin: 'U10:13',
    pinLabel: 'U10:13 → R23:2',
    group: 'display',
    roleEn: 'Units 74HC4511N Seg-a output (DS3:7 ≈ 2.0 V lit)',
    roleAr: 'خرج مقطع a في U10 قبل مقاومة 330 Ω (أنود DS3 ≈ 2V)',
    idle000: '+4.90 V (Lit)',
    countingUp: '4.9V / 0V (BCD)',
    at100Wrap: '+4.90 V (0 lit)',
    resetHeld: '+4.90 V (0 lit)',
  },
];

const QUICK_TRACE_SIGNALS: Array<{ netName: string; sourcePin: string; noteEn: string; noteAr: string }> = [
  { netName: 'MR_ALL', sourcePin: 'U9:3', noteEn: 'Master Reset Bus', noteAr: 'خط التصفير' },
  { netName: '/PL_ALL', sourcePin: 'U2:10', noteEn: 'Load-100 Bus', noteAr: 'تحميل 100' },
  { netName: 'U4_TCU', sourcePin: 'U4:12', noteEn: 'Units Carry', noteAr: 'حمل الآحاد' },
  { netName: 'OVER_100', sourcePin: 'U7:11', noteEn: '101 Detect', noteAr: 'كاشف 101' },
  { netName: 'CLK_MAIN', sourcePin: 'U3:4', noteEn: 'Muxed Clock', noteAr: 'الساعة' },
  { netName: 'CPU_IN', sourcePin: 'U4:5', noteEn: 'UP Clock', noteAr: 'ساعة الصعود' },
];

function evaluateLiveBenchNode(
  netName: string,
  liveState: CircuitState | undefined
): { label: string; tone: 'high' | 'low' | 'pulse' | 'analog' | 'off' } | null {
  if (!liveState) return null;
  if (!liveState.powerOn) return { label: '0.00 V (OFF)', tone: 'off' };

  const clkMain = liveState.modeAuto ? liveState.clkAutoLevel : liveState.clkManualLevel;
  const cpuIn = !(clkMain && liveState.dirUp);
  const cpdIn = !(clkMain && !liveState.dirUp);
  const mrActive = liveState.btnRstPressed || liveState.mrPulseActive;
  const plActive = liveState.plPulseActive;
  const hQ0 = (liveState.hundreds & 1) === 1;
  const uSegA = SEG_MAP[liveState.units]?.a ?? false;

  switch (netName) {
    case 'VCC':
      return { label: '+5.00 V · 1', tone: 'high' };
    case 'TIM_CONT':
      return { label: '≈ 3.33 V', tone: 'analog' };
    case 'RST_PULSE':
      return liveState.btnRstPressed
        ? { label: '+5.00 V · 1', tone: 'pulse' }
        : { label: '0.00 V · 0', tone: 'low' };
    case 'CLK_AUTO':
      return liveState.clkAutoLevel
        ? { label: '+5.00 V · 1', tone: 'high' }
        : { label: '0.00 V · 0', tone: 'low' };
    case 'BTN_CLK_FILT':
      return liveState.btnClkPressed
        ? { label: '0.00 V · 0', tone: 'pulse' }
        : { label: '+5.00 V · 1', tone: 'high' };
    case 'CLK_MAIN':
      return clkMain ? { label: '+5.00 V · 1', tone: 'high' } : { label: '0.00 V · 0', tone: 'low' };
    case 'DIR_SEL':
      return liveState.dirUp
        ? { label: '+5.00 V · UP', tone: 'high' }
        : { label: '0.00 V · DN', tone: 'low' };
    case 'CPU_IN':
      return cpuIn ? { label: '+5.00 V · 1', tone: 'high' } : { label: '0.00 V · 0', tone: 'pulse' };
    case 'CPD_IN':
      return cpdIn ? { label: '+5.00 V · 1', tone: 'high' } : { label: '0.00 V · 0', tone: 'pulse' };
    case 'U4_TCU':
      return liveState.units === 9 && !cpuIn
        ? { label: '0.00 V · 0', tone: 'pulse' }
        : { label: '+5.00 V · 1', tone: 'high' };
    case 'U5_TCU':
      return liveState.tens === 9 && liveState.units === 9 && !cpuIn
        ? { label: '0.00 V · 0', tone: 'pulse' }
        : { label: '+5.00 V · 1', tone: 'high' };
    case 'H_Q0':
      return hQ0 ? { label: '+5.00 V · 1', tone: 'high' } : { label: '0.00 V · 0', tone: 'low' };
    case '/H_Q3':
      return plActive ? { label: '0.00 V · 0', tone: 'pulse' } : { label: '+5.00 V · 1', tone: 'high' };
    case 'OVER_100':
      return liveState.mrPulseActive && !liveState.btnRstPressed
        ? { label: '+5.00 V · 1', tone: 'pulse' }
        : { label: '0.00 V · 0', tone: 'low' };
    case 'MR_ALL':
      return mrActive ? { label: '+5.00 V · 1', tone: 'pulse' } : { label: '0.00 V · 0', tone: 'low' };
    case '/PL_ALL':
      return plActive ? { label: '0.00 V · 0', tone: 'pulse' } : { label: '+5.00 V · 1', tone: 'high' };
    case 'DS3_DRV_A':
      return uSegA ? { label: '+4.90 V · ON', tone: 'high' } : { label: '0.00 V · OFF', tone: 'low' };
    default:
      return null;
  }
}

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
  equations: string[];
  liveEvalMath?: string;
  captionEn?: string;
  captionAr?: string;
  showEn: boolean;
  showAr: boolean;
  isPureAr: boolean;
}

/**
 * Clean Tektronix / Horowitz & Hill horizontal-ruled LaTeX derivation block
 */
const TechnicalEquation: React.FC<TechnicalEquationProps> = ({
  index,
  labelEn,
  labelAr,
  equations,
  liveEvalMath,
  captionEn,
  captionAr,
  showEn,
  showAr,
  isPureAr,
}) => (
  <div className="print-avoid-break py-4 border-y border-slate-200 dark:border-slate-800/90 flex flex-col gap-2.5">
    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
      <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400">
        {isPureAr ? labelAr : showAr && showEn ? `${labelEn} · ${labelAr}` : labelEn}
      </span>
      <span dir="ltr" className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
        ({index})
      </span>
    </div>

    <div className="flex flex-col gap-1.5 py-0.5">
      {equations.map((eq) => (
        <LatexMath key={eq} math={eq} displayMode className="text-sm sm:text-[15px]" />
      ))}
    </div>

    {liveEvalMath && (
      <div
        dir="ltr"
        className="print-recessed border-t border-slate-200/80 dark:border-slate-800/80 pt-2.5 flex flex-col gap-1"
      >
        <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400">
          {isPureAr ? 'القيمة المحسوبة حياً' : 'Live Parameter Substitution'}
        </span>
        <LatexMath
          math={liveEvalMath}
          displayMode
          className="text-xs sm:text-[13.5px] text-amber-800 dark:text-amber-300"
        />
      </div>
    )}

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
  <div className="print-chapter-header pt-8 print:pt-5 border-t border-slate-200 dark:border-slate-800/90 flex flex-wrap items-end justify-between gap-4">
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

interface WhyRationaleSectionProps {
  chapterKey: DesignRationaleItem['chapter'];
  headingEn: string;
  headingAr: string;
  showEn: boolean;
  showAr: boolean;
  isPureAr: boolean;
  compact?: boolean;
  onSpotlightRefs: (refs: string[], label: string) => void;
  onTraceNet?: (netName: string, sourcePin?: string) => void;
}

const WhyRationaleSection: React.FC<WhyRationaleSectionProps> = ({
  chapterKey,
  headingEn,
  headingAr,
  showEn,
  showAr,
  isPureAr,
  compact = false,
  onSpotlightRefs,
  onTraceNet,
}) => {
  const items = DESIGN_RATIONALES.filter((item) => item.chapter === chapterKey);
  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5 pt-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          {showEn && (
            <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-amber-800 dark:text-amber-300 print-ink">
              {headingEn}
            </h3>
          )}
          {showAr && (
            <h3 dir="rtl" className="text-xs font-semibold text-amber-800 dark:text-amber-300 print-ink font-arabic">
              {headingAr}
            </h3>
          )}
        </div>
        <span dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          {items.length} {items.length === 1 ? 'decision' : 'decisions'}
        </span>
      </div>

      <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800/80 bg-slate-50/45 dark:bg-[#0B0F17]/60 print:bg-white">
        {items.map((item, idx) => (
          <div key={item.id} className="px-3 sm:px-4 py-3.5 flex flex-col gap-2 print-avoid-break">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2.5 min-w-0 flex-1">
                <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                  Q{idx + 1}
                </span>
                <div className="flex flex-col gap-0.5 min-w-0">
                  {showEn && (
                    <h4 dir="ltr" className="text-xs sm:text-[13.5px] font-semibold text-slate-900 dark:text-slate-100 print-ink">
                      {item.questionEn}
                    </h4>
                  )}
                  {showAr && (
                    <h4
                      dir="rtl"
                      className={`text-xs sm:text-[13.5px] font-semibold font-arabic ${
                        showEn ? 'text-slate-700 dark:text-slate-300 print-muted' : 'text-slate-900 dark:text-slate-100 print-ink'
                      }`}
                    >
                      {item.questionAr}
                    </h4>
                  )}
                </div>
              </div>

              <div className="no-print flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onSpotlightRefs(item.refs, item.questionEn)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <span>{isPureAr ? 'تحديد' : 'Spotlight'}</span>
                  <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                </button>
                {onTraceNet && item.traceNet && (
                  <button
                    type="button"
                    onClick={() => onTraceNet(item.traceNet!, item.tracePin)}
                    className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-700 dark:text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <Zap className="w-3 h-3 shrink-0" />
                    <span dir="ltr">{item.traceNet}</span>
                  </button>
                )}
              </div>
            </div>

            <div dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {item.tags}
            </div>

            <div className={`grid grid-cols-1 ${compact ? '' : 'sm:grid-cols-2'} gap-3 pt-1 text-xs leading-relaxed`}>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 print-ink">
                  {isPureAr ? 'السبب الهندسي (لماذا وُجدت؟)' : 'Why It Exists (Design Purpose)'}
                </span>
                {showEn && (
                  <p dir="ltr" className="text-slate-700 dark:text-slate-300 print-muted">
                    {item.whyEn}
                  </p>
                )}
                {showAr && (
                  <p dir="rtl" className="text-slate-700 dark:text-slate-300 print-muted font-arabic leading-relaxed">
                    {item.whyAr}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400 print-ink">
                  {isPureAr ? 'ماذا يحدث بدونها أو عند الخطأ؟' : 'What Fails Without It'}
                </span>
                {showEn && (
                  <p dir="ltr" className="text-slate-600 dark:text-slate-400 print-muted">
                    {item.failEn}
                  </p>
                )}
                {showAr && (
                  <p dir="rtl" className="text-slate-600 dark:text-slate-400 print-muted font-arabic leading-relaxed">
                    {item.failAr}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProjectManualView: React.FC<ProjectManualViewProps> = ({
  mode = 'full',
  liveState,
  locale = 'en',
  onChangeLocale,
  onLaunchScenario,
  onSpotlightRefs,
  onTraceNet,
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
  const [pinoutPkgId, setPinoutPkgId] = useState<string>('74hc192');
  const [benchProbeGroup, setBenchProbeGroup] = useState<BenchProbeGroup>('all');
  const [bomCategory, setBomCategory] = useState<BomFilterCategory>('All');
  const [bomQuery, setBomQuery] = useState<string>('');
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const jumpToPinoutPackage = (pkgId: string) => {
    setPinoutPkgId(pkgId);
    const el = document.getElementById('manual-pinout-gallery');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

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

  // Derived BCD explorer & live NE555P / 5161AS LaTeX substitution values
  const expH = Math.floor(explorerVal / 100);
  const expT = Math.floor((explorerVal % 100) / 10);
  const expU = explorerVal % 10;
  const segs = SEG_MAP[expU] ?? SEG_MAP[0];
  const countLitSegs = (d: number) =>
    Object.values(SEG_MAP[d] ?? SEG_MAP[0]).filter(Boolean).length;
  const litH = countLitSegs(expH);
  const litT = countLitSegs(expT);
  const litU = countLitSegs(expU);
  const totalLitSegs = litH + litT + litU;
  const liveDispCurrentMa = totalLitSegs * 8.79;
  const liveLedPowerMw = totalLitSegs * 2.0 * 8.79;

  const liveCount = liveState ? liveState.hundreds * 100 + liveState.tens * 10 + liveState.units : null;
  const liveFreq = liveState?.freqHz ?? 1.5;
  const livePeriodMs = Math.round(1000 / liveFreq);
  const estRv1Kohm = Math.max(
    0,
    Math.min(100, Math.round((((1.44 / (liveFreq * 15e-6) - 3300) / 2 - 3300) / 1000) * 10) / 10)
  );
  const rv1Ohms = estRv1Kohm * 1000;
  const liveThMs = Math.LN2 * (3300 + 3300 + rv1Ohms) * 15e-6 * 1000;
  const liveTlMs = Math.LN2 * (3300 + rv1Ohms) * 15e-6 * 1000;
  const liveDutyPct = ((3300 + 3300 + rv1Ohms) / (3300 + 2 * (3300 + rv1Ohms))) * 100;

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

  const filteredBomIdSet = useMemo(() => new Set(filteredBom.map((i) => i.id)), [filteredBom]);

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
      className={`w-full min-w-0 flex-1 flex flex-col ${
        isDocked ? 'gap-10' : 'max-w-[76ch] gap-10 sm:gap-14 print:max-w-none print:w-full print:gap-7'
      }`}
    >
      {/* ==================== ARCHITECTURAL COVER TITLE BLOCK ==================== */}
      <section className="print-surface print-avoid-break pb-7 print:pb-5 border-b border-slate-200 dark:border-slate-800/90 print:border-b-2 print:border-slate-900 flex flex-col gap-5 print:gap-4">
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
            <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleDock}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-xs font-medium bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-600 dark:hover:bg-amber-500 hover:text-white dark:hover:text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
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

        {/* Clean Hairline Board Specification Row (Screen) */}
        <div
          dir="ltr"
          className="print:hidden pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400"
        >
          <span className="text-slate-800 dark:text-slate-300">
            180 × 125 mm · 2-Layer Plated Copper (F.Cu + B.Cu ≥0.60mm) · 85 THT Parts · 12 DIP ICs · 5.00V DC
          </span>
          <span className="text-slate-500 dark:text-slate-500">Doc. Rev 1.0</span>
        </div>

        {/* Formal A4 Print Cover Metadata & Hardware Specification Table */}
        <div className="hidden print:flex flex-col gap-3 pt-2 border-t border-slate-400">
          <div
            dir="ltr"
            className="flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-mono tabular-nums text-slate-700"
          >
            <span>Document ID: <strong className="text-slate-900">MA-TH3-BCD100-REV1</strong></span>
            <span>Revision: <strong className="text-slate-900">Rev 1.0 (Archival Monograph)</strong></span>
            <span>Date: <strong className="text-slate-900">2026-11-27</strong></span>
          </div>

          <table className="w-full border border-slate-400 text-[9.5px] font-mono" dir={isPureAr ? 'rtl' : 'ltr'}>
            <tbody>
              <tr className="border-b border-slate-300">
                <td className="py-1.5 px-2.5 font-semibold text-slate-900 border-e border-slate-300 w-1/4">
                  {isPureAr ? 'أبعاد اللوحة' : 'Board Footprint'}
                </td>
                <td className="py-1.5 px-2.5 text-slate-800 border-e border-slate-300 w-1/4" dir="ltr">
                  180 × 125 mm (2-Layer F.Cu + B.Cu PTH)
                </td>
                <td className="py-1.5 px-2.5 font-semibold text-slate-900 border-e border-slate-300 w-1/4">
                  {isPureAr ? 'المكونات والشرائح' : 'Assembly BOM'}
                </td>
                <td className="py-1.5 px-2.5 text-slate-800 w-1/4" dir="ltr">
                  85 THT Parts · 12 DIP ICs
                </td>
              </tr>
              <tr>
                <td className="py-1.5 px-2.5 font-semibold text-slate-900 border-e border-slate-300">
                  {isPureAr ? 'التغذية والحماية' : 'Supply & Protection'}
                </td>
                <td className="py-1.5 px-2.5 text-slate-800 border-e border-slate-300" dir="ltr">
                  5.00V DC · 500mA PPTC + 1N5819
                </td>
                <td className="py-1.5 px-2.5 font-semibold text-slate-900 border-e border-slate-300">
                  {isPureAr ? 'النطاق والمذبذب' : 'Range & Timebase'}
                </td>
                <td className="py-1.5 px-2.5 text-slate-800" dir="ltr">
                  000–100 Mod-101 · 0.46–9.7 Hz
                </td>
              </tr>
            </tbody>
          </table>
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
              {isPureAr ? '10 فصول هندسية · دوائر رقمية منفصلة' : '10 sections · Discrete 74HC CMOS reference'}
            </span>
          </div>
        )}
      </section>

      {/* ==================== PRINT-ONLY TABLE OF CONTENTS & REVISION BLOCK ==================== */}
      {!isDocked && (
        <section className="hidden print:block print-avoid-break pb-4 border-b border-slate-300">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="text-xs font-mono font-bold text-slate-900">
              {isPureAr ? 'فهرس الأقسام الهندسية (الفصول 01–10)' : 'Table of Contents — Engineering Sections (Chapters 01–10)'}
            </h2>
            <span dir="ltr" className="text-[9px] font-mono text-slate-600">
              {showEn && showAr ? 'Bilingual Archival Edition (EN / AR)' : isPureAr ? 'النسخة العربية الكاملة' : 'English Archival Edition'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[10px] border-y border-slate-300 py-2">
            {CHAPTERS.map((ch) => (
              <div key={`toc-${ch.id}`} className="flex items-baseline gap-2 leading-snug">
                <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">{ch.num}</span>
                <span className="text-slate-800 truncate">
                  {isPureAr ? ch.titleAr : showAr && showEn ? `${ch.titleEn} · ${ch.titleAr}` : ch.titleEn}
                </span>
              </div>
            ))}
          </div>

          <div
            dir="ltr"
            className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono text-slate-600"
          >
            <span>Rev 1.0 — Full Discrete 74HC Schematic Equations, Pinouts, Bench Verification &amp; 85-Part THT BOM</span>
            <span>Modern Academy · Maadi · TH-3/4260005</span>
          </div>
        </section>
      )}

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
              This project builds a reliable <strong className="text-slate-900 dark:text-slate-100 print-ink">000–100 Up/Down decimal counter</strong> purely out of standard <span className="font-mono text-slate-900 dark:text-slate-200 print-ink">74HC</span> logic ICs and an <span className="font-mono text-slate-900 dark:text-slate-200 print-ink">NE555P</span> timer—no Arduino, no microcontroller, and no code. Follow the seven physical steps below to trace how a button press or clock pulse becomes a lighted number on the displays, and read every &ldquo;Why X &amp; Y?&rdquo; breakdown to see exactly what problem each part solves.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
              ينفّذ هذا المشروع <strong className="text-slate-900 dark:text-slate-100 print-ink">عدّاداً عشرياً تصاعدياً وتنازلياً من 000 إلى 100</strong> بالكامل باستخدام شرائح <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-200 print-ink">74HC</span> المنطقية ومؤقت <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-200 print-ink">NE555P</span> دون أي متحكم دقيق أو برمجة. تتبّع الخطوات السبع التالية خطوة بخطوة لمعرفة كيف تتحول الضغطة إلى رقم مضيء على الشاشة، مع تفسير واضح لسبب وجود كل عنصر في الدائرة.
            </p>
          )}
        </div>

        {/* Plate 1.0: Fabricated Hardware PCB Photograph (Assembled 2-Layer Board) */}
        <figure className="print-avoid-break flex flex-col gap-3">
          <div className="print-diagram border border-slate-300 dark:border-slate-700 bg-white rounded-[3px] p-3 flex flex-col gap-3">
            <div
              dir={isPureAr ? 'rtl' : 'ltr'}
              className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-300 text-slate-900"
            >
              <span className={`text-xs font-semibold ${isPureAr ? 'font-arabic' : 'font-mono'}`}>
                {isPureAr
                  ? 'صورة اللوحة المطبوعة الفعلية (طبقتان نحاس F.Cu + B.Cu · تجميع عملي)'
                  : 'FABRICATED HARDWARE PROTOTYPE — ASSEMBLED 2-LAYER GREEN PCB (TOP VIEW)'}
              </span>
              <span dir="ltr" className="text-[11px] font-mono text-slate-600 tabular-nums">
                {isPureAr ? 'بدون أسلاك خارجية · TH-3/4260005' : 'Plated TH · Zero External Wires · TH-3/4260005'}
              </span>
            </div>

            <div className="w-full max-w-[820px] mx-auto relative aspect-[1600/738] overflow-hidden rounded-[2px] border border-slate-200 bg-slate-100 print:max-w-full print:border-slate-400">
              <img
                src="/assets/aistudio/image_94470a37.png"
                alt="Assembled 2-layer plated green PCB prototype of the 0/100 BCD Up/Down Counter (Muhammad Mahran TH-3/4260005)"
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 w-[46.125%] max-w-none h-auto block"
              />
            </div>
          </div>

          <figcaption className="text-xs text-slate-500 dark:text-slate-400 print-muted flex flex-wrap items-center justify-between gap-2">
            {showEn && (
              <span dir="ltr" className="font-mono">
                Plate 1.0 — Physical fabricated and soldered 2-layer FR-4 PCB (socketed 74HC/NE555P ICs, 3× 5161AS 7-segment displays, tactile step/reset switches, and mode/direction selectors).
              </span>
            )}
            {showAr && (
              <span dir="rtl" className="font-arabic">
                لوحة 1.0 — الصورة الواقعية للوحة الدوائر المطبوعة ثنائية الطبقات بعد التجميع واللحام، وتظهر فيها الشرائح المثبّتة على قواعد، وشاشات العرض الثلاثية 5161AS، وأزرار التحكم.
              </span>
            )}
          </figcaption>
        </figure>

        {/* Fig. 1.0: Whole-Board Black & White Annotated Print Plate (Beginning of Manual) */}
        <FullBoardAnnotatedDiagram
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        {/* Step-by-Step Signal Journey (Plain-Language Walkthrough) */}
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              {showEn && (
                <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-100 print-ink">
                  Step-by-Step Signal Story: From 5V Jack to 7-Segment Display
                </h3>
              )}
              {showAr && (
                <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-200 print-ink font-arabic">
                  رحلة الإشارة خطوة بخطوة: من مقبس الـ 5 فولت حتى ظهور الرقم على الشاشة
                </h3>
              )}
            </div>
            <span dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              7 sequential steps
            </span>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800/80">
            {SIGNAL_JOURNEY_STEPS.map((item) => (
              <div key={item.step} className="py-3 flex flex-col gap-1.5 print-avoid-break">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                      Step {item.step}
                    </span>
                    {showEn && (
                      <h4 dir="ltr" className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 print-ink">
                        {item.titleEn}
                      </h4>
                    )}
                    {!showEn && showAr && (
                      <h4 dir="rtl" className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 print-ink font-arabic">
                        {item.titleAr}
                      </h4>
                    )}
                  </div>

                  <div className="no-print flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSpotlightRefs(item.refs, `Step ${item.step}: ${item.titleEn}`)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <span>{isPureAr ? 'تحديد' : 'Spotlight'}</span>
                      <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                    </button>
                    {onTraceNet && item.traceNet && (
                      <button
                        type="button"
                        onClick={() => onTraceNet(item.traceNet!, item.tracePin)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-700 dark:text-cyan-400 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <Zap className="w-3 h-3 shrink-0" />
                        <span dir="ltr">{item.traceNet}</span>
                      </button>
                    )}
                  </div>
                </div>

                {showEn && showAr && (
                  <p dir="rtl" className="text-xs font-semibold text-slate-700 dark:text-slate-300 print-muted font-arabic">
                    {item.titleAr}
                  </p>
                )}

                {showEn && (
                  <p dir="ltr" className="text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300 print-muted leading-relaxed">
                    {item.plainEn}
                  </p>
                )}
                {showAr && (
                  <p dir="rtl" className="text-xs sm:text-[13.5px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-relaxed">
                    {item.plainAr}
                  </p>
                )}
                <div dir="ltr" className="text-[11px] font-mono text-slate-500 dark:text-slate-400 print-muted">
                  {item.parts}
                </div>
              </div>
            ))}
          </div>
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

        <WhyRationaleSection
          chapterKey="ch01"
          headingEn="Why Do We Use a 2-Layer Plated F.Cu + B.Cu PCB?"
          headingAr="لماذا اعتمدنا لوحة ثنائية الطبقات مطلية (F.Cu + B.Cu)؟"
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          onSpotlightRefs={onSpotlightRefs}
          onTraceNet={onTraceNet}
        />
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

        <div className="flex flex-col gap-5">
          {/* 2.1 Shunt Crowbar vs Series Blocking */}
          <div className="flex flex-col gap-2">
            {showEn && (
              <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-200 print-ink">
                2.1 Shunt Crowbar Protection vs. Series Diode Loss
              </h3>
            )}
            {showAr && (
              <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-300 print-ink font-arabic">
                2.1 الحماية التفرعية (Crowbar) مقابل الدايود المتوالي
              </h3>
            )}
            {showEn && (
              <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
                External <LatexMath math="5.00\text{ V}" /> DC enters at center-positive jack <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">J1</span> through resettable PPTC polyfuse <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">F1</span> (<LatexMath math="500\text{ mA}" /> hold / <LatexMath math="1.0\text{ A}" /> trip) and switch <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">SW1</span>. Rather than wiring a diode in series—which steals <LatexMath math="0.35\text{–}0.70\text{ V}" /> continuously from the bus, starving <span className="font-mono">74HC</span> noise margins and dimming LEDs—Schottky diode <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">D3</span> (<span className="font-mono">1N5819</span>, <LatexMath math="V_f \approx 0.35\text{ V}" />) is placed as a reverse-biased shunt crowbar downstream of <span className="font-mono">F1</span>. Under normal polarity <span className="font-mono">D3</span> conducts zero current (<LatexMath math="0\text{ V}" /> rail drop); if wired backwards, <span className="font-mono">D3</span> clamps the rail to <LatexMath math="-0.35\text{ V}" /> while forcing high fault current through <span className="font-mono">F1</span> until it trips thermally, keeping all 12 CMOS ICs safely below their <LatexMath math="6.0\text{ V}" /> absolute limit.
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
                يدخل جهد <LatexMath math="5.00\text{ V}" /> عبر المقبس <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">J1</span> مروراً بالفيوز الحراري <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">F1</span> (<LatexMath math="500\text{ mA}" />) والمفتاح <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">SW1</span>. لم يُوضع الدايود على التوالي لأنه يقتطع <LatexMath math="0.35\text{–}0.70\text{ V}" /> من خط التغذية فيُضعف هوامش الضوضاء في شرائح <span dir="ltr" className="tech-ltr">74HC</span> ويُخفت إضاءة الشاشات؛ بل وُصل دايود شوتكي <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">D3 (1N5819)</span> على التوازي كقاطع حماية بعد <span dir="ltr" className="tech-ltr">F1</span>. في الوضع الطبيعي لا يمر به تيار (هبوط جهد صفر)، وعند عكس القطبية يُقيد الجهد عند <LatexMath math="-0.35\text{ V}" /> ويفصل <span dir="ltr" className="tech-ltr">F1</span> حرارياً قبل تلف الشرائح عند <LatexMath math="6.0\text{ V}" />.
              </p>
            )}
          </div>

          {/* 2.2 Bulk Electrolytic vs Local Ceramic Decoupling + POR Trace */}
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
            {showEn && (
              <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-200 print-ink">
                2.2 Trace Inductance, Local Decoupling &amp; POR Chain
              </h3>
            )}
            {showAr && (
              <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-300 print-ink font-arabic">
                2.2 محاثة المسارات والعزل الموضعي ومسار تصفير التشغيل (POR)
              </h3>
            )}
            {showEn && (
              <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
                Bulk electrolytic <span className="font-mono">C1</span> (<LatexMath math="100\;\mu\text{F}" />) stabilizes low-frequency load steps, yet fails against <LatexMath math="< 10\text{ ns}" /> CMOS switching edges: electrolytic foil carries high <span className="font-mono">ESL</span>, and several centimeters of copper trace add <LatexMath math="10\text{–}30\text{ nH}" /> of inductance where rapid <LatexMath math="L \cdot di/dt" /> transients dip the local rail. Placing twelve low-ESL <LatexMath math="100\text{ nF}" /> ceramic capacitors (<span className="font-mono">C9–C20</span>) within <LatexMath math="6\text{ mm}" /> across every IC&apos;s <span className="font-mono">VCC/GND</span> pair provides instantaneous charge delivery. At power-up, discharged <span className="font-mono">C6</span> (<LatexMath math="0\text{ V}" />) charges through <span className="font-mono">R5 + R33</span> along the deterministic reset chain: <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">C6 (0 V) → R33 (2.2 kΩ limiter) → U2B (74HC14N Pins 3→4) → U9A (74HC32 OR Pins 1/2→3) → MR_ALL → U4–U6 Pin 14</span>, booting all decades strictly to <span className="font-mono">000</span>.
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
                يعجز المكثف الرئيسي <span dir="ltr" className="tech-ltr">C1</span> (<LatexMath math="100\;\mu\text{F}" />) وحده أمام حواف تبديل <span dir="ltr" className="tech-ltr">CMOS</span> الأسرع من <LatexMath math="10\text{ ns}" /> بسبب محاثته الداخلية ومحاثة مسارات النحاس (<LatexMath math="L\cdot di/dt" />)؛ لذا خُصص 12 مكثف سيراميك (<span dir="ltr" className="tech-ltr">C9–C20, 100 nF</span>) على بُعد <LatexMath math="\le 6\text{ mm}" /> من تغذية كل شريحة. وعند التشغيل يبدأ <span dir="ltr" className="tech-ltr">C6</span> فارغاً (<LatexMath math="0\text{ V}" />) ليشحن عبر مسار التصفير: <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">C6 → R33 (2.2 kΩ) → U2B (3→4) → U9A (1/2→3) → MR_ALL → U4–U6 Pin 14</span> فيبدأ العداد دائماً عند <span dir="ltr" className="tech-ltr">000</span>.
              </p>
            )}
          </div>
        </div>

        {/* Fig. 2.1: Interactive Power Entry, D3 Crowbar Protection & POR Schematic */}
        <PowerAndPorSchematicDiagram
          liveState={liveState}
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          isPureAr={isPureAr}
          showEn={showEn}
          showAr={showAr}
        />

        <TechnicalEquation
          index="Eq. 2.1"
          labelEn="Power-On Reset (POR) RC Time Constant & Threshold Duration"
          labelAr="الثابت الزمني لتصفير التشغيل وزمن تجاوز العتبة"
          equations={[
            '\\tau_{\\text{POR}} = (R_5 + R_{33}) \\cdot C_6 = (10\\text{ k}\\Omega + 2.2\\text{ k}\\Omega) \\times 100\\text{ nF} = 1.22\\text{ ms}',
            't_{\\text{rst}} = \\tau_{\\text{POR}} \\cdot \\ln\\!\\left(\\frac{V_{CC}}{V_{CC} - V_{T+}}\\right) \\approx 1.22\\text{ ms} \\cdot \\ln\\!\\left(\\frac{5.00}{5.00 - 3.15}\\right) \\approx 1.21\\text{ ms}',
          ]}
          captionEn="At power-up C6 starts at 0 V, driving U2B Pin 4 HIGH via Schmitt positive threshold V_T+ ≈ 3.15 V for 1.21 ms. U9A (74HC32 OR) combines POR and BTN_RST into MR_ALL so U4–U6 Pin 14 always boot cleanly at 000."
          captionAr="يبدأ C6 فارغاً (0V) فيُخرج U2B (طرف 4) نبضة مرتفعة لمدة ~1.21 ms تمر عبر U9A إلى MR_ALL (طرف 14 في U4–U6) لضمان بدء العرض عند 000 دائماً."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        <WhyRationaleSection
          chapterKey="ch02"
          headingEn="Why Do We Have These Power, Decoupling & Reset Parts?"
          headingAr="لماذا نضع هذه القطع في دائرة التغذية والتصفير؟"
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          onTraceNet={onTraceNet}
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

        <div className="flex flex-col gap-5">
          {/* 3.1 Why Standard 74HC04 Oscillates vs 74HC14N Schmitt */}
          <div className="flex flex-col gap-2">
            {showEn && (
              <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-200 print-ink">
                3.1 Why 74HC04 Fails on Slow RC Edges vs. 74HC14N Hysteresis
              </h3>
            )}
            {showAr && (
              <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-300 print-ink font-arabic">
                3.1 لماذا تتذبذب 74HC04 مع حواف RC البطيئة مقارنةً ببوابة شميت 74HC14N
              </h3>
            )}
            {showEn && (
              <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
                Quad 2-to-1 multiplexer <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U3 (74HC157N)</span> selects the system clock via <span className="font-mono">Pin 1 (SELECT)</span> driven by <span className="font-mono">SW2</span> (stabilized by pull-down <span className="font-mono">R34</span> against break-before-make slide bounce) between astable timer <span className="font-mono">U1 (NE555P, Pin 3)</span> and manual key <span className="font-mono">BTN_CLK</span>. Because mechanical contacts bounce for <LatexMath math="5\text{–}15\text{ ms}" />, <span className="font-mono">R4/R32/C5</span> slows the node edge—which would cause a standard unbuffered <span className="font-mono">74HC04</span> inverter to dwell in its linear crossover band, amplifying millivolt noise into multi-pulse bursts and severe shoot-through current. <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U2A (74HC14N)</span> solves this using regenerative positive feedback that separates switching thresholds by <LatexMath math="\Delta V_{\text{hyst}} \approx 1.55\text{ V}" /> (<LatexMath math="V_{T+} \approx 3.15\text{ V},\;V_{T-} \approx 1.60\text{ V}" />), guaranteeing a single monotonic step edge per press.
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
                يختار الموزع <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">U3 (74HC157N)</span> مصدر الساعة عبر <span dir="ltr" className="tech-ltr">SW2</span> (مع مقاومة السحب <span dir="ltr" className="tech-ltr">R34</span> لمنع طفو المدخل أثناء التحريك) بين المذبذب <span dir="ltr" className="tech-ltr">U1 (NE555P)</span> والزر <span dir="ltr" className="tech-ltr">BTN_CLK</span>. عند إبطاء حافة الارتداد (<LatexMath math="5\text{–}15\text{ ms}" />) عبر <span dir="ltr" className="tech-ltr">R4/R32/C5</span>، تتذبذب البوابة التقليدية <span dir="ltr" className="tech-ltr">74HC04</span> عند عبور منطقة الانتقال الخطية فتنتج نبضات مضاعفة. بينما تُحقق <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">U2A (74HC14N)</span> فجوة هسترة قدرها <LatexMath math="\Delta V_{\text{hyst}} \approx 1.55\text{ V}" /> تضمن حافة نبضية واحدة صارمة لكل ضغطة.
              </p>
            )}
          </div>

          {/* 3.2 Dual-Clock Idle-HIGH Rule */}
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
            {showEn && (
              <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-200 print-ink">
                3.2 The 74HC192N Idle-HIGH Dual-Clock Rule (U8A–U8C)
              </h3>
            )}
            {showAr && (
              <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-300 print-ink font-arabic">
                3.2 قاعدة إبقاء مدخل الساعة غير النشط مرتفعاً (HIGH) عبر U8A–U8C
              </h3>
            )}
            {showEn && (
              <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
                Unlike single-clock counters with a mode pin, the <span className="font-mono">74HC192N</span> has separate positive-edge inputs—<span className="font-mono">Pin 5 (CPU)</span> and <span className="font-mono">Pin 4 (CPD)</span>—whose datasheet mandates that whichever clock line is inactive <em>must remain held HIGH (<LatexMath math="+5\text{ V}" />)</em>; if the unused line idled LOW, the internal carry/borrow steering latches would corrupt or fire false counts whenever direction changes. Therefore, <span className="font-mono">U7A/U7B</span> (<span className="font-mono">74HC08 AND</span>) followed by inverters <span className="font-mono">U8A–U8C</span> (<span className="font-mono">74HC04</span>) implement NAND clock-gating from <span className="font-mono">SW3</span>: both <span className="font-mono">CPU_IN</span> and <span className="font-mono">CPD_IN</span> park safely HIGH at <LatexMath math="5.0\text{ V}" /> between beats, and active-LOW clock pulses (<LatexMath math="5\text{ V} \to 0\text{ V} \to 5\text{ V}" />) route exclusively to the selected rail without ever glitching on <span className="font-mono">SW3</span> toggle.
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
                تشترط ورقة مواصفات <span dir="ltr" className="tech-ltr">74HC192N</span> بقاء مدخل الساعة غير المستخدم في مستوى مرتفع (<LatexMath math="+5\text{ V}" />) دائماً؛ لأن بقاءه منخفضاً يُسبّب قفزات عدّ خاطئة عند تبديل الاتجاه. لذلك تنفّذ البوابات <span dir="ltr" className="tech-ltr">U7A/B</span> مع العواكس <span dir="ltr" className="tech-ltr">U8A–U8C</span> بوابات <span dir="ltr" className="tech-ltr">NAND</span> تضمن بقاء خطي <span dir="ltr" className="tech-ltr">CPU_IN</span> و<span dir="ltr" className="tech-ltr">CPD_IN</span> مرتفعين (<LatexMath math="5.0\text{ V}" />) في الخمول وتمرير النبضة للخط المختار عبر <span dir="ltr" className="tech-ltr">SW3</span> فقط.
              </p>
            )}
          </div>
        </div>

        {/* Fig. 3.1: Dual-Panel NE555P RC Oscillator & Schmitt Debounce Waveforms */}
        <TimingAndDebounceDiagram freqHz={liveFreq} periodMs={livePeriodMs} isPureAr={isPureAr} />

        <TechnicalEquation
          index="Eq. 3.1"
          labelEn="NE555P Astable Timing, Frequency & Duty Cycle (Live Synced)"
          labelAr="معادلات تردد وزمن ونسبة تشغيل مذبذب NE555P"
          equations={[
            't_H = \\ln(2)\\,(R_2 + R_3 + R_{V1})\\,C_3, \\qquad t_L = \\ln(2)\\,(R_3 + R_{V1})\\,C_3',
            'f_{\\text{clk}} = \\frac{1.44}{\\bigl(R_2 + 2(R_3 + R_{V1})\\bigr)\\,C_3}, \\qquad D = \\frac{R_2 + R_3 + R_{V1}}{R_2 + 2(R_3 + R_{V1})} \\times 100\\%',
          ]}
          liveEvalMath={`R_{V1} \\approx ${estRv1Kohm.toFixed(1)}\\text{ k}\\Omega \\;\\Rightarrow\\; t_H \\approx ${liveThMs.toFixed(1)}\\text{ ms},\\;\\; t_L \\approx ${liveTlMs.toFixed(1)}\\text{ ms},\\;\\; f_{\\text{clk}} = ${liveFreq.toFixed(1)}\\text{ Hz}\\;(T=${livePeriodMs}\\text{ ms}),\\;\\; D = ${liveDutyPct.toFixed(1)}\\%`}
          captionEn="With R2 = R3 = 3.3 kΩ, RV1 = 0–100 kΩ, and C3 = 15 µF, f_clk sweeps smoothly from 0.46 Hz to 9.7 Hz. C4 (10 nF) decouples Pin 5 CV against supply ripple."
          captionAr="بقيم R2=R3=3.3 kΩ وRV1=0–100 kΩ وC3=15 µF يمتد التردد من 0.46 Hz إلى 9.7 Hz، مع عزل الطرف 5 بالمكثف C4 (10 nF)."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        <TechnicalEquation
          index="Eq. 3.2"
          labelEn="74HC14N Schmitt Hysteresis Deadband & Asymmetric Debounce Constants"
          labelAr="فجوة الهسترة وثوابت إزالة الارتداد في 74HC14N"
          equations={[
            '\\Delta V_{\\text{hyst}} = V_{T+} - V_{T-} \\approx 3.15\\text{ V} - 1.60\\text{ V} = 1.55\\text{ V}',
            '\\tau_{\\text{press}} = R_{32}C_5 = 2.2\\text{ k}\\Omega \\times 100\\text{ nF} = 0.22\\text{ ms}, \\qquad \\tau_{\\text{rel}} = (R_4 + R_{32})C_5 = 12.2\\text{ k}\\Omega \\times 100\\text{ nF} = 1.22\\text{ ms}',
          ]}
          captionEn="R32 limits peak capacitor discharge surge current through BTN_CLK contacts while asymmetric τ_rel / τ_press filters both press chatter and spring release bounce cleanly."
          captionAr="تُحدّد R32 تيار تفريغ المكثف عبر ملامس الزر، بينما يرشّح التباين بين ثابت الضغطة والتحرير كل ارتدادات الفتح والغلق."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        {/* Fig. 3.2: Interactive Vector IEEE Schematic — Clock Mux, Debounce & Direction Gating */}
        <LogicGateSchematicExplorer
          diagram="clock_mux"
          liveState={liveState}
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          isPureAr={isPureAr}
          showEn={showEn}
          showAr={showAr}
        />

        <WhyRationaleSection
          chapterKey="ch03"
          headingEn="Why Do We Have These Clock, Debounce & Direction Parts?"
          headingAr="لماذا نستخدم هذه الشرائح والمقاومات في دائرة الساعة والاتجاه؟"
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          onTraceNet={onTraceNet}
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

        <div className="flex flex-col gap-5">
          {/* 4.1 Modulo-101 Cascade & Transient Boundary Choice */}
          <div className="flex flex-col gap-2">
            {showEn && (
              <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-200 print-ink">
                4.1 Modulo-101 Cascade &amp; Why Transient 101 / 999 Detection Replaces 100
              </h3>
            )}
            {showAr && (
              <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-300 print-ink font-arabic">
                4.1 التسلسل العشري ولماذا نكشف القيمة اللحظية 101 و999 بدل 100
              </h3>
            )}
            {showEn && (
              <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
                Three cascaded <span className="font-mono">74HC192N</span> decades—<span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U4</span> (Units), <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U5</span> (Tens), and <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U6</span> (Hundreds), chained via <span className="font-mono">Pin 12 (/TCU) → Pin 5 (CPU)</span> and <span className="font-mono">Pin 13 (/TCD) → Pin 4 (CPD)</span>—span <span className="font-mono">000–999</span> natively. Decoding <span className="font-mono">100</span> directly to reset would instantaneously clear the displays to <span className="font-mono">000</span> within nanoseconds of arriving at <span className="font-mono">100</span>, making the terminal count <span className="font-mono">100</span> invisible. Instead, the UP rollover gate monitors the first forbidden post-limit state <span className="font-mono">101</span> (<LatexMath math="H_{Q0}=1,\;U_{Q0}=1" />), allowing <span className="font-mono">100</span> to dwell stably for an entire clock period before the next beat triggers reset back to <span className="font-mono">000</span>. Symmetrically, counting DOWN past <span className="font-mono">000</span> synchronously borrows across all three decades into transient <span className="font-mono">999</span> (<LatexMath math="H_{Q3}=1" />), immediately triggering parallel load (<span className="font-mono">/PL_ALL</span>) of hardwired <span className="font-mono">100</span> (<span className="font-mono">U6.P0 = VCC</span>).
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
                تمتد شرائح <span dir="ltr" className="tech-ltr">U4</span> و<span dir="ltr" className="tech-ltr">U5</span> و<span dir="ltr" className="tech-ltr">U6 (74HC192N)</span> طبيعياً عبر <span dir="ltr" className="tech-ltr">000–999</span> عبر <span dir="ltr" className="tech-ltr">/TCU → CPU</span> و<span dir="ltr" className="tech-ltr">/TCD → CPD</span>. لو صُمّم التصفير عند الوصول إلى <span dir="ltr" className="tech-ltr">100</span> مباشرة لانمسحت القيمة <span dir="ltr" className="tech-ltr">100</span> خلال نانو ثوانٍ ولم يَرَها المستخدم أبداً؛ لذا نكشف الحالة اللحظية <span dir="ltr" className="tech-ltr">101</span> فقط فتبقى <span dir="ltr" className="tech-ltr">100</span> ظاهرة دورة ساعة كاملة. وفي العد التنازلي تحت <span dir="ltr" className="tech-ltr">000</span> تستلف الشرائح لحظياً إلى <span dir="ltr" className="tech-ltr">999</span> (<LatexMath math="H_{Q3}=1" />) لتفعيل التحميل المتوازي <span dir="ltr" className="tech-ltr">/PL_ALL</span> وإظهار <span dir="ltr" className="tech-ltr">100</span>.
              </p>
            )}
          </div>

          {/* 4.2 The 18 ns Self-Clearing Race Condition & U8D Mandatory Lockout */}
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
            {showEn && (
              <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-200 print-ink">
                4.2 The 18 ns Self-Clearing Race Hazard, Pulse Stretching &amp; U8D Interlock
              </h3>
            )}
            {showAr && (
              <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-300 print-ink font-arabic">
                4.2 سباق التصفير الذاتي (18 ns) وتمديد النبضة (1.0 µs) وقفل البوابة U8D
              </h3>
            )}
            {showEn && (
              <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
                Direct asynchronous feedback creates a classic CMOS race hazard: as soon as <span className="font-mono">U4</span> clears <span className="font-mono">U_Q0</span> to <span className="font-mono">0</span> within <LatexMath math="t_{pd} \approx 18\text{ ns}" />, <span className="font-mono">OVER_100</span> collapses before slower stages <span className="font-mono">U5/U6</span> finish resetting, stranding partial counts such as <span className="font-mono">100</span>. Steering diodes <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">D1/D2 (1N4148)</span> charge <span className="font-mono">C7/C8 (1 nF)</span> in under <LatexMath math="5\text{ ns}" /> and block reverse bleed when <span className="font-mono">OVER_100</span> disappears, letting <span className="font-mono">R30/R31 (1 kΩ)</span> stretch <span className="font-mono">MR_ALL</span> and <span className="font-mono">/PL_ALL</span> via <span className="font-mono">U2C–E</span> for a deterministic <LatexMath math="\tau_{\text{stretch}} = 1.0\;\mu\text{s}" /> (<LatexMath math="> 50\times t_{pd}" />). Finally, <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">U8D (/H_Q3)</span> is mandatory: during transient <span className="font-mono">999</span> (<LatexMath math="1001_2" /> in both <span className="font-mono">U6</span> and <span className="font-mono">U4</span>), both <LatexMath math="H_{Q0}=1" /> and <LatexMath math="U_{Q0}=1" /> are true—without <LatexMath math="\overline{H_{Q3}} = 0" /> starving <span className="font-mono">U7C</span>, <span className="font-mono">999</span> would falsely assert <span className="font-mono">MR_ALL</span> (which overrides <span className="font-mono">/PL</span>) and crash the counter to <span className="font-mono">000</span> instead of <span className="font-mono">100</span>.
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
                الربط المباشر لإشارة الكشف يولّد سباقاً زمنياً خطيراً: بمجرد تصفير <span dir="ltr" className="tech-ltr">U4</span> يسقط بت <span dir="ltr" className="tech-ltr">U_Q0</span> خلال <LatexMath math="t_{pd} \approx 18\text{ ns}" /> فتختفي إشارة <span dir="ltr" className="tech-ltr">OVER_100</span> قبل اكتمال تصفير <span dir="ltr" className="tech-ltr">U6</span>. لذلك يشحن الدايود السريع <span dir="ltr" className="tech-ltr">D1/D2 (1N4148)</span> المكثف <span dir="ltr" className="tech-ltr">C7/C8</span> ويُمدّد النبضة عبر <span dir="ltr" className="tech-ltr">R30/R31</span> إلى <LatexMath math="1.0\;\mu\text{s}" /> لتصفير أو تحميل الشرائح الثلاث بثبات. أما بوابة <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">U8D (/H_Q3)</span> فهي حتمية لأن القيمة <span dir="ltr" className="tech-ltr">999</span> (<LatexMath math="1001_2" />) تحوي <LatexMath math="H_{Q0}=1" /> و<LatexMath math="U_{Q0}=1" /> معاً؛ وبدون حجبها عبر <LatexMath math="\overline{H_{Q3}}=0" /> سيتغلب <span dir="ltr" className="tech-ltr">MR_ALL</span> على <span dir="ltr" className="tech-ltr">/PL_ALL</span> ويصفّر العداد إلى <span dir="ltr" className="tech-ltr">000</span> بالخطأ بدل <span dir="ltr" className="tech-ltr">100</span>.
              </p>
            )}
          </div>
        </div>

        {/* Fig. 4.1: Complete Active DIP IC & 5161AS 7-Segment Pinout Reference */}
        <DipPinoutGallery
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          isPureAr={isPureAr}
          activeId={pinoutPkgId}
          onChangeActiveId={setPinoutPkgId}
        />

        <TechnicalEquation
          index="Eq. 4.1"
          labelEn="Race-Free Limit Interlock & 1.0 µs Diode-RC Pulse Stretcher"
          labelAr="معادلات قفل الحدود ومُطيل النبضة 1.0 ميكروثانية"
          equations={[
            '\\text{OVER}_{100} = H_{Q0} \\cdot \\overline{H_{Q3}} \\cdot U_{Q0}, \\qquad \\text{UNDER}_{000} = H_{Q3}, \\qquad \\tau_{\\text{stretch}} = R_{30}C_7 = R_{31}C_8 = 1\\text{ k}\\Omega \\times 1\\text{ nF} = 1.0\\;\\mu\\text{s}',
          ]}
          captionEn="Timing rationale: Asynchronous reset on U4 cuts off OVER_100 within ~18 ns (1× 74HC192 t_pd), risking partial reset of slower U5/U6. Charging C7 (or C8) via fast 1N4148 diode D1 (or D2) holds MR_ALL (or /PL_ALL) active for a deterministic 1.0 µs across all three ICs. U8D (/H_Q3) locks out OVER_100 during transient 999 (where H_Q0=1 and U_Q0=1)."
          captionAr="سبب التصميم الزمني: تصفير U4 يزيل شرط OVER_100 خلال ~18 ns فقط، وهو زمن أسرع من استقرار U5/U6 أحياناً. لذا يشحن الدايود D1/D2 المكثف C7/C8 ليُمدّد النبضة إلى 1.0 µs عبر U2C–E لضمان تصفير أو تحميل الخانات الثلاث معاً."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        {/* Fig. 4.2: Interactive Vector IEEE Schematic — 0-100 Boundary Interlock & 1.0 µs Pulse Stretchers */}
        <LogicGateSchematicExplorer
          diagram="interlock"
          liveState={liveState}
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          isPureAr={isPureAr}
          showEn={showEn}
          showAr={showAr}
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
          <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky print:static top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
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
          <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky print:static top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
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

        {/* Table 4.3 — Unused CMOS Gate & Input Tie-Off Schedule */}
        <div className="flex flex-col gap-2.5 pt-2 print-avoid-break">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-medium text-slate-900 dark:text-slate-200 print-ink">
                {isPureAr
                  ? 'جدول 4.3 — جدول ربط البوابات والأطراف غير المستخدمة في شرائح 74HC CMOS'
                  : 'Table 4.3 — Unused CMOS Gate & Input Tie-Off Schedule (Zero Floating Inputs)'}
              </span>
              <span dir="ltr" className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Inputs → GND/VCC · Outputs → NC
              </span>
            </div>
            {showEn && (
              <p dir="ltr" className="text-xs text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
                High-speed <span className="font-mono">74HC</span> CMOS inputs have <LatexMath math="> 10^{12}\;\Omega" /> impedance: leaving any unused input floating lets its gate drift near <LatexMath math="V_{CC}/2" />, biasing both P- and N-channel MOSFETs on simultaneously (shoot-through current, heating, and MHz oscillation). Every spare input on <span className="font-mono">U2, U3, U8, U9</span> is hard-tied to <span className="font-mono">GND</span> while unused outputs remain strictly open (<span className="font-mono">NC</span>).
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-xs text-slate-600 dark:text-slate-400 print-muted font-arabic leading-relaxed">
                تتمتع مداخل <span dir="ltr" className="tech-ltr">74HC CMOS</span> بممانعة فائقة، لذا فإن ترك أي مدخل غير مستخدم عائماً يدفع الترانزستورات للعمل في المنطقة الخطية مسبباً سحب تيار وتذبذباً وحرارة؛ لذلك رُبطت جميع المداخل الفائضة في <span dir="ltr" className="tech-ltr">U2, U3, U8, U9</span> مباشرة بالأرضي <span dir="ltr" className="tech-ltr">GND</span> مع ترك المخارج غير المستخدمة مفتوحة (<span dir="ltr" className="tech-ltr">NC</span>).
              </p>
            )}
          </div>

          <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-left border-collapse text-xs" dir="ltr">
              <thead className="sticky print:static top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
                <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  <th className="py-2 pe-3 font-medium whitespace-nowrap">IC / Part</th>
                  <th className="py-2 px-2 font-medium whitespace-nowrap">Used</th>
                  <th className="py-2 px-2 font-medium whitespace-nowrap">Unused Inputs Tied</th>
                  <th className="py-2 px-2 font-medium whitespace-nowrap">Unused Outputs</th>
                  <th className="py-2 ps-2 font-medium text-right whitespace-nowrap no-print">PCB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
                {UNUSED_CMOS_TIEOFF_ROWS.map((row) => (
                  <tr key={row.ref} className="hover:bg-slate-50 dark:hover:bg-slate-800/35 align-top">
                    <td className="py-2.5 pe-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-amber-700 dark:text-amber-400 print-ink">
                        {row.ref} · {row.part}
                      </div>
                      <div className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400">{row.pkg}</div>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-800 dark:text-slate-200 print-ink whitespace-nowrap">
                      <div>{row.used}</div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 font-sans">
                        {row.unusedGates}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-900 dark:text-slate-100 print-ink">
                      <div>{row.tiedInputs}</div>
                      <div className={`text-[11px] font-sans text-slate-600 dark:text-slate-400 print-muted mt-0.5 ${isPureAr ? 'font-arabic text-right' : ''}`} dir={isPureAr ? 'rtl' : 'ltr'}>
                        {isPureAr ? row.reasonAr : row.reasonEn}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 font-mono text-slate-600 dark:text-slate-400 print-muted whitespace-nowrap">
                      {row.openOutputs}
                    </td>
                    <td className="py-2.5 ps-2 text-right whitespace-nowrap no-print">
                      <button
                        type="button"
                        onClick={() => onSpotlightRefs(row.refs, `${row.ref} (${row.part}) Unused Tie-Offs`)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-300 cursor-pointer"
                      >
                        <span>Spotlight</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <WhyRationaleSection
          chapterKey="ch04"
          headingEn="Why Do We Have the 101/999 Logic, Pulse Stretchers & Grounded Pins?"
          headingAr="لماذا نستخدم كشف 101/999 ومُطيلات النبضة وتأريض الأطراف الفائضة؟"
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          onTraceNet={onTraceNet}
        />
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
            <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-slate-900 dark:text-slate-200 print-ink">
              5.1 Static Parallel Drive vs. Time-Division Multiplexing
            </h3>
          )}
          {showAr && (
            <h3 dir="rtl" className="text-xs font-semibold text-slate-800 dark:text-slate-300 print-ink font-arabic">
              5.1 القيادة الثابتة المستقلة مقابل المسح الزمني (Multiplexing)
            </h3>
          )}
          {showEn && (
            <p dir="ltr" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted leading-[1.72]">
              Each 4-bit BCD bus (<span className="font-mono">Q0–Q3</span>) feeds an independent <span className="font-mono text-slate-900 dark:text-slate-100 print-ink">74HC4511N</span> decoder/driver (<span className="font-mono">U10–U12</span>) locked in transparent mode (<LatexMath math="\overline{LT} = \overline{BI} = 5.0\text{ V},\;\; LE = 0\text{ V}" />), driving twenty-one dedicated <LatexMath math="330\;\Omega" /> current-limiting resistors (<span className="font-mono">R9–R29</span>) into static common-cathode <span className="font-mono">5161AS</span> LEDs. Unlike time-division multiplexing—which saves two ICs only by requiring a kHz scan oscillator, transistor digit drivers, <LatexMath math="3\times" /> pulsed segment currents, and camera shutter banding—static parallel drive delivers continuous <LatexMath math="100\%" /> DC illumination with zero flicker, quiet rail edges (<LatexMath math="di/dt \approx 0" /> between beats), and effortless multimeter fault probing on every individual pin.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-[15px] text-slate-700 dark:text-slate-300 print-muted font-arabic leading-[1.85]">
              يُغذّي كل مخرج BCD (<span dir="ltr" className="tech-ltr">Q0–Q3</span>) مفكك شيفرة مستقلاً <span dir="ltr" className="tech-ltr text-slate-900 dark:text-slate-100 print-ink">74HC4511N (U10–U12)</span> في الوضع الشفاف (<LatexMath math="\overline{LT}=\overline{BI}=5.0\text{ V},\;LE=0\text{ V}" />) ليقود 21 مقاومة مستقلة بقيمة <LatexMath math="330\;\Omega" /> (<span dir="ltr" className="tech-ltr">R9–R29</span>) نحو شاشات <span dir="ltr" className="tech-ltr">5161AS</span>. وقد اختيرت هذه القيادة الثابتة بدلاً من المسح الزمني (<span dir="ltr" className="tech-ltr">Multiplexing</span>) لأنها تُلغي الوميض تماماً في التصوير، وتُبقي سحب التيار مستمراً هادئاً بلا نبضات عالية التردد، وتسمح بفحص كل مقطع على حدة مباشرة بالأفوميتر.
            </p>
          )}
          <div className="no-print flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <button
              type="button"
              onClick={() => jumpToPinoutPackage('5161as')}
              className="inline-flex items-center gap-1 font-mono text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              <span>{isPureAr ? 'عرض مخطط أطراف شاشة 5161AS التفاعلي (شكل 4.1)' : 'Inspect Interactive 5161AS 10-Pin Wiring Diagram (Fig. 4.1)'}</span>
              <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => jumpToPinoutPackage('74hc4511')}
              className="inline-flex items-center gap-1 font-mono text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:underline cursor-pointer"
            >
              <span>{isPureAr ? 'مخطط 74HC4511N' : '74HC4511N Pinout'}</span>
              <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        <TechnicalEquation
          index="Eq. 5.1"
          labelEn="Segment Drive Current & Total Board Dissipation (5161AS CC)"
          labelAr="حساب تيار المقطع الفردي والقدرة الكلية للشاشات"
          equations={[
            'I_{\\text{seg}} = \\frac{V_{OH} - V_f}{R_{\\text{seg}}} = \\frac{4.90\\text{ V} - 2.00\\text{ V}}{330\\;\\Omega} \\approx 8.79\\text{ mA}, \\qquad I_{\\max}(888) = 21 \\times 8.79\\text{ mA} \\approx 185\\text{ mA}',
          ]}
          liveEvalMath={`N_{\\text{lit}}(${String(explorerVal).padStart(3, '0')}) = ${litH} + ${litT} + ${litU} = ${totalLitSegs}\\text{ segs} \\;\\Rightarrow\\; I_{\\text{disp}} \\approx ${liveDispCurrentMa.toFixed(1)}\\text{ mA},\\;\\; P_{\\text{LED}} \\approx ${liveLedPowerMw.toFixed(0)}\\text{ mW}`}
          captionEn="Static per-segment resistors keep 74HC4511N output sourcing well within ±25 mA/pin and ±50 mA package VCC limits while keeping total board draw under half of the 500 mA F1 polyfuse rating."
          captionAr="تحافظ مقاومات 330 Ω على تيار الخرج في حدود آمنة أقل من ±25 mA للطرف، كما يبقى السحب الكلي (~185 mA) أقل من نصف سعة الفيوز F1."
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
        />

        <WhyRationaleSection
          chapterKey="ch05"
          headingEn="Why 21 Resistors, 74HC4511N & Common-Cathode 5161AS/5611AS (Not 5011BS)?"
          headingAr="لماذا 21 مقاومة وشاشات كاثود مشترك 5161AS/5611AS (وليس 5011BS)؟"
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
          onSpotlightRefs={onSpotlightRefs}
          onTraceNet={onTraceNet}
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
          <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 max-h-[340px] print:max-h-none bg-white dark:bg-transparent">
            <table className="w-full text-center border-collapse text-xs">
              <thead className="sticky print:static top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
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
          <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-start border-collapse text-xs">
              <thead className="sticky print:static top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 border-b border-slate-200 dark:border-slate-800">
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
                      <div className="no-print mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <button
                          type="button"
                          onClick={() => onSpotlightRefs(row.refs, row.symptomEn)}
                          className="inline-flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400/90 hover:text-amber-800 dark:hover:text-amber-300 cursor-pointer"
                        >
                          <span>{isPureAr ? 'تحديد المكونات' : 'Spotlight parts'}</span>
                          <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                        </button>
                        {onTraceNet && (
                          <button
                            type="button"
                            onClick={() => onTraceNet(row.traceNet, row.tracePin)}
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-sky-700 dark:text-cyan-400 hover:text-sky-800 dark:hover:text-cyan-300 cursor-pointer"
                          >
                            <Zap className="w-3 h-3 shrink-0" />
                            <span>
                              {isPureAr ? `تتبّع ${row.traceNet}` : `Trace ${row.traceNet}`}
                            </span>
                          </button>
                        )}
                      </div>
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

        {/* Table 7.2 — Pin-by-Pin Expected Multimeter Voltage & Logic Reference + 2D/3D Continuity Links */}
        <div className="pt-4 flex flex-col gap-3 print-avoid-break">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 print-ink">
                {isPureAr
                  ? 'جدول 7.2 — جدول الجهود والمنطق المتوقّعة للفحص بالأفوميتر (مع التتبّع المباشر للشبكة)'
                  : 'Table 7.2 — Pin-by-Pin Expected Voltage & Logic Reference (Bench Multimeter)'}
              </h3>
              <span dir="ltr" className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                COM Probe → GND (J1:2 / H1–H4) · V_CC = 5.00 V
              </span>
            </div>
            {showEn && (
              <p dir="ltr" className="text-xs text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
                Expected DC voltages and logic states at key IC pins across four bench states: <span className="font-mono">Idle (000)</span>, <span className="font-mono">Counting (AUTO/UP)</span>, <span className="font-mono">Limit 100 / Wrap</span>, and <span className="font-mono">Reset Held (BTN_RST)</span>. Click <span className="font-mono text-sky-700 dark:text-cyan-400">Trace Net</span> on any node to jump into 2D/3D Net Continuity Mode and illuminate its copper route across both PCB layers.
              </p>
            )}
            {showAr && (
              <p dir="rtl" className="text-xs text-slate-600 dark:text-slate-400 print-muted font-arabic leading-relaxed">
                قيم الجهد المستمر والمنطق المتوقعة على أهم أطراف الشرائح في 4 حالات تشغيل عملية: <span dir="ltr" className="tech-ltr">Idle (000)</span>، والعد التصاعدي، والوصول إلى <span dir="ltr" className="tech-ltr">100</span>، والضغط على <span dir="ltr" className="tech-ltr">BTN_RST</span>. اضغط <span dir="ltr" className="tech-ltr text-sky-700 dark:text-cyan-400">Trace Net</span> لإضاءة المسار النحاسي للشبكة مباشرة على اللوحة ثنائية وثلاثية الأبعاد.
              </p>
            )}
          </div>

          {/* Quick-Access Key Signal Continuity Bar */}
          {onTraceNet && (
            <div className="no-print flex flex-wrap items-center gap-1.5 py-2 border-y border-slate-200/80 dark:border-slate-800/80">
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 me-1">
                {isPureAr ? 'تتبّع سريع:' : 'Quick Continuity Trace:'}
              </span>
              {QUICK_TRACE_SIGNALS.map((sig) => (
                <button
                  key={sig.netName}
                  type="button"
                  onClick={() => onTraceNet(sig.netName, sig.sourcePin)}
                  title={`${sig.netName} (${sig.sourcePin})`}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded-[2px] border border-sky-200 dark:border-cyan-500/35 bg-sky-50/70 dark:bg-cyan-500/10 text-sky-800 dark:text-cyan-300 hover:bg-sky-100 dark:hover:bg-cyan-500/20 hover:border-sky-400 dark:hover:border-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Zap className="w-3 h-3 shrink-0" />
                  <span dir="ltr">{sig.netName}</span>
                  <span className="text-[10px] text-sky-700/75 dark:text-cyan-300/70 hidden sm:inline">
                    · {isPureAr ? sig.noteAr : sig.noteEn}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Subsystem Filter Bar */}
          <div className="no-print flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5 sm:pb-0">
            {(
              [
                ['all', 'All Nodes (17)', 'كل النقاط (17)'],
                ['power', 'Power & POR', 'الطاقة والتصفير'],
                ['clock', 'Clock & Dir', 'الساعة والاتجاه'],
                ['interlock', 'Cascade & 0–100', 'التسلسل والقفل'],
                ['display', 'Display Drive', 'قيادة الشاشات'],
              ] as Array<[BenchProbeGroup, string, string]>
            ).map(([id, enLabel, arLabel]) => (
              <button
                key={id}
                type="button"
                onClick={() => setBenchProbeGroup(id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-[2px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  benchProbeGroup === id
                    ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-amber-600 dark:border-amber-500 font-semibold'
                    : 'bg-white dark:bg-[#0C1018] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {isPureAr ? arLabel : enLabel}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent">
            <table className="w-full text-left border-collapse text-xs" dir="ltr">
              <thead className="sticky print:static top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
                <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 pe-3 font-medium whitespace-nowrap">
                    {isPureAr ? 'الشبكة / الطرف' : 'Signal / Probe Pin'}
                  </th>
                  <th className="py-2.5 px-2 font-medium whitespace-nowrap">Idle (000)</th>
                  <th className="py-2.5 px-2 font-medium whitespace-nowrap">Counting (UP)</th>
                  <th className="py-2.5 px-2 font-medium whitespace-nowrap">100 / Wrap</th>
                  <th className="py-2.5 px-2 font-medium whitespace-nowrap">Reset (BTN_RST)</th>
                  {liveState && !isDocked && (
                    <th className="py-2.5 px-2 font-medium whitespace-nowrap no-print">Live Sim</th>
                  )}
                  {onTraceNet && (
                    <th className="py-2.5 ps-2 font-medium text-right whitespace-nowrap no-print">2D / 3D</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
                {BENCH_VOLTAGE_ROWS.map((row) => {
                  const matchesFilter = benchProbeGroup === 'all' || row.group === benchProbeGroup;
                  const liveEval = evaluateLiveBenchNode(row.netName, liveState);
                  const liveToneClass =
                    liveEval?.tone === 'pulse'
                      ? 'text-rose-700 dark:text-rose-400 font-semibold'
                      : liveEval?.tone === 'high'
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : liveEval?.tone === 'analog'
                          ? 'text-amber-700 dark:text-amber-400 font-medium'
                          : 'text-slate-500 dark:text-slate-400';

                  return (
                    <tr
                      key={row.netName}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/35 align-top transition-colors ${
                        matchesFilter ? '' : 'hidden print:table-row'
                      }`}
                    >
                      <td className="py-2.5 pe-3">
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 print-ink whitespace-nowrap">
                          {row.netName}
                        </div>
                        <div className="font-mono text-[10.5px] text-amber-700 dark:text-amber-400/90 print-muted whitespace-nowrap">
                          {row.pinLabel}
                        </div>
                        <div
                          dir={isPureAr ? 'rtl' : 'ltr'}
                          className={`text-[11px] text-slate-600 dark:text-slate-400 print-muted mt-0.5 leading-snug ${
                            isPureAr ? 'font-arabic text-right' : ''
                          }`}
                        >
                          {isPureAr ? row.roleAr : row.roleEn}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink whitespace-nowrap">
                        {row.idle000}
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink whitespace-nowrap">
                        {row.countingUp}
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink whitespace-nowrap">
                        {row.at100Wrap}
                      </td>
                      <td className="py-2.5 px-2 font-mono tabular-nums text-slate-800 dark:text-slate-200 print-ink whitespace-nowrap">
                        {row.resetHeld}
                      </td>
                      {liveState && !isDocked && (
                        <td className={`py-2.5 px-2 font-mono tabular-nums whitespace-nowrap no-print ${liveToneClass}`}>
                          {liveEval?.label ?? '—'}
                        </td>
                      )}
                      {onTraceNet && (
                        <td className="py-2.5 ps-2 text-right whitespace-nowrap no-print">
                          <button
                            type="button"
                            onClick={() => onTraceNet(row.netName, row.sourcePin)}
                            title={`Open 2D/3D Continuity Mode on ${row.netName} (${row.sourcePin})`}
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono font-medium rounded-[2px] border border-sky-200 dark:border-cyan-500/35 bg-sky-50/80 dark:bg-cyan-500/10 text-sky-800 dark:text-cyan-300 hover:bg-sky-100 dark:hover:bg-cyan-500/20 hover:border-sky-400 dark:hover:border-cyan-400 transition-colors cursor-pointer"
                          >
                            <Zap className="w-3 h-3 shrink-0" />
                            <span>{isPureAr ? 'تتبّع' : 'Trace Net'}</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ==================== CHAPTER 08: COMPLETE BILL OF MATERIALS ==================== */}
      <section id={CHAPTERS[7].id} className="scroll-mt-24 flex flex-col gap-5">
        <ChapterHeader
          chapter={CHAPTERS[7]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        <div className="no-print flex flex-col gap-3">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5 sm:pb-0">
            {bomCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setBomCategory(cat)}
                className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-[2px] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bomCategory === cat
                    ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 border-amber-600 dark:border-amber-500 font-semibold'
                    : 'bg-white dark:bg-[#0C1018] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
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

        {/* Print-Only Complete BOM Header */}
        <div
          dir="ltr"
          className="hidden print:flex items-baseline justify-between text-xs font-mono text-slate-900 pb-1 border-b border-slate-400"
        >
          <span className="font-semibold">
            {isPureAr ? 'قائمة المكونات الكاملة (85 قطعة)' : 'Complete 85-Part Through-Hole Bill of Materials'}
          </span>
          <span className="tabular-nums text-slate-700">
            {BOM_ITEMS.length} line items · {totalBomQty} THT parts
          </span>
        </div>

        <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 max-h-[460px] print:max-h-none bg-white dark:bg-transparent">
          <table className="w-full text-left border-collapse text-xs" dir="ltr">
            <thead className="sticky print:static top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 z-10">
              <tr className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                <th className="py-2.5 pe-3 font-medium whitespace-nowrap">Ref</th>
                <th className="py-2.5 px-2 font-medium whitespace-nowrap">Part / Value</th>
                {!isDocked && <th className="py-2.5 px-2 font-medium whitespace-nowrap">Package</th>}
                <th className="py-2.5 px-2 font-medium text-right whitespace-nowrap">Qty</th>
                <th className="py-2.5 ps-3 font-medium text-right whitespace-nowrap no-print">PCB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
              {BOM_ITEMS.map((item) => {
                const refs = expandBomDesignators(item.designators);
                const matchesScreenFilter = filteredBomIdSet.has(item.id);
                return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors align-top ${
                      matchesScreenFilter ? '' : 'hidden print:table-row'
                    }`}
                  >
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

      {/* ==================== CHAPTER 09: PROJECT CONTRIBUTORS ==================== */}
      <section id={CHAPTERS[8].id} className="scroll-mt-24 flex flex-col gap-5">
        <ChapterHeader
          chapter={CHAPTERS[8]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        <div className="flex flex-col gap-2">
          {showEn && (
            <p dir="ltr" className="text-sm text-slate-700 dark:text-slate-300 print-muted leading-relaxed">
              Hardware design, schematic capture, 2-layer plated PCB layout, lab assembly, and project documentation prepared by the Modern Academy engineering team ({PROJECT_CONTRIBUTORS.length} members).
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-sm text-slate-700 dark:text-slate-300 print-muted font-arabic leading-relaxed">
              أسماء الطلاب المشاركين في تصميم الدائرة، رسم اللوحة ثنائية الطبقات، التجميع العملي، وإعداد التقرير الهندسي لمشروع العدّاد الرقمي <span dir="ltr" className="tech-ltr">0/100 BCD</span> ({PROJECT_CONTRIBUTORS.length} مشاركين).
            </p>
          )}
        </div>

        <div className="overflow-x-auto print:overflow-visible border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent print-avoid-break">
          <table className="w-full text-start border-collapse text-xs sm:text-sm" dir="rtl">
            <thead className="bg-slate-50/95 dark:bg-[#0D1119]/95 border-b border-slate-200 dark:border-slate-800">
              <tr className="text-[11px] font-arabic text-slate-600 dark:text-slate-400">
                <th className="py-2.5 pe-3 font-medium text-right whitespace-nowrap">#</th>
                <th className="py-2.5 px-3 font-medium text-right">
                  {isPureAr ? 'اسم الطالب' : 'Contributor Name · اسم الطالب'}
                </th>
                <th className="py-2.5 px-3 font-medium text-right whitespace-nowrap">
                  {isPureAr ? 'السكشن' : 'Section · السكشن'}
                </th>
                <th className="py-2.5 ps-3 font-medium text-left whitespace-nowrap">
                  {isPureAr ? 'الكود / اللائحة' : 'Student ID · الكود'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/60">
              {PROJECT_CONTRIBUTORS.map((member) => (
                <tr key={`${member.num}-${member.nameAr}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors">
                  <td className="py-2.5 pe-3 font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums text-right whitespace-nowrap">
                    {member.num}
                  </td>
                  <td className="py-2.5 px-3 font-arabic font-medium text-slate-900 dark:text-slate-100 print-ink text-right">
                    {member.nameAr}
                  </td>
                  <td className="py-2.5 px-3 font-arabic text-slate-700 dark:text-slate-300 print-muted text-right whitespace-nowrap">
                    {member.sectionAr}
                  </td>
                  <td
                    dir={/[\u0600-\u06FF]/.test(member.idCode) ? 'rtl' : 'ltr'}
                    className={`py-2.5 ps-3 tabular-nums text-left text-slate-800 dark:text-slate-200 print-ink whitespace-nowrap ${
                      /[\u0600-\u06FF]/.test(member.idCode) ? 'font-arabic font-medium' : 'font-mono'
                    }`}
                  >
                    {member.idCode}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ==================== CHAPTER 10: REFERENCES, JOURNALS & BLUEPRINTS ==================== */}
      <section id={CHAPTERS[9].id} className="scroll-mt-24 flex flex-col gap-6 pb-12">
        <ChapterHeader
          chapter={CHAPTERS[9]}
          showEn={showEn}
          showAr={showAr}
          isPureAr={isPureAr}
          compact={isDocked}
        />

        <div className="flex flex-col gap-2">
          {showEn && (
            <p dir="ltr" className="text-sm text-slate-700 dark:text-slate-300 print-muted leading-relaxed">
              Primary semiconductor datasheets, peer-reviewed engineering textbooks, application notes, industry standards, and CAD hardware blueprints used to design, route, verify, and document the 0/100 BCD Counter.
            </p>
          )}
          {showAr && (
            <p dir="rtl" className="text-sm text-slate-700 dark:text-slate-300 print-muted font-arabic leading-relaxed">
              أوراق البيانات الرسمية للشرائح الإلكترونية، والكتب والمجلات والتقارير الهندسية المعتمدة، وملفات المخططات واللوحة المطبوعة المستخدمة في البحث والتصميم والتحقق العملي للمشروع.
            </p>
          )}
        </div>

        {(
          [
            {
              key: 'datasheets',
              headingEn: '10.1 Semiconductor & Optoelectronic Datasheets',
              headingAr: '10.1 أوراق البيانات الرسمية للشرائح والمكونات (Datasheets)',
              items: REFERENCE_DATASHEETS,
            },
            {
              key: 'journals',
              headingEn: '10.2 Technical Journals, Application Reports & Textbooks',
              headingAr: '10.2 المجلات الهندسية وتقارير التطبيقات والمراجع الأكاديمية',
              items: REFERENCE_JOURNALS,
            },
            {
              key: 'blueprints',
              headingEn: '10.3 Project Schematic, 2-Layer PCB & Simulation Blueprints',
              headingAr: '10.3 مخططات الدائرة واللوحة المطبوعة وملفات المحاكاة',
              items: REFERENCE_BLUEPRINTS,
            },
          ] as Array<{
            key: string;
            headingEn: string;
            headingAr: string;
            items: ReferenceEntry[];
          }>
        ).map((group) => (
          <div key={group.key} className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                {showEn && (
                  <h3 dir="ltr" className="text-[13px] font-mono font-semibold text-amber-800 dark:text-amber-300 print-ink">
                    {group.headingEn}
                  </h3>
                )}
                {showAr && (
                  <h3 dir="rtl" className="text-xs font-semibold text-amber-800 dark:text-amber-300 print-ink font-arabic">
                    {group.headingAr}
                  </h3>
                )}
              </div>

              {group.key === 'blueprints' && (
                <button
                  type="button"
                  onClick={() => onLaunchScenario('open_kicad')}
                  className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline cursor-pointer whitespace-nowrap"
                >
                  <span>{isPureAr ? 'فتح حزمة المخططات وKiCad' : 'Open KiCad & Blueprints'}</span>
                  <ArrowRight className={`w-3 h-3 ${isPureAr ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800/80">
              {group.items.map((ref) => (
                <div key={ref.code} className="py-3 flex flex-col gap-1.5 print-avoid-break">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2.5 min-w-0 flex-1">
                      <span className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                        [{ref.code}]
                      </span>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        {showEn && (
                          <h4 dir="ltr" className="text-xs sm:text-[13.5px] font-semibold text-slate-900 dark:text-slate-100 print-ink">
                            {ref.titleEn}
                          </h4>
                        )}
                        {showAr && (
                          <h4
                            dir="rtl"
                            className={`text-xs sm:text-[13.5px] font-semibold font-arabic ${
                              showEn ? 'text-slate-700 dark:text-slate-300 print-muted' : 'text-slate-900 dark:text-slate-100 print-ink'
                            }`}
                          >
                            {ref.titleAr}
                          </h4>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-0.5 text-[11px]">
                    {showEn && (
                      <div dir="ltr" className="font-mono text-slate-500 dark:text-slate-400 print-muted">
                        {ref.sourceEn}
                      </div>
                    )}
                    {showAr && (
                      <div dir="rtl" className="font-arabic text-slate-500 dark:text-slate-400 print-muted">
                        {ref.sourceAr}
                      </div>
                    )}
                  </div>

                  {showEn && (
                    <p dir="ltr" className="text-xs text-slate-600 dark:text-slate-400 print-muted leading-relaxed">
                      {ref.noteEn}
                    </p>
                  )}
                  {showAr && (
                    <p dir="rtl" className="text-xs text-slate-600 dark:text-slate-400 print-muted font-arabic leading-relaxed">
                      {ref.noteAr}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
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
      className={`max-w-[1180px] mx-auto px-4 sm:px-8 py-5 sm:py-8 print:max-w-none print:px-0 print:py-0 ${isPureAr ? 'font-arabic' : ''}`}
    >
      <div className="flex flex-col lg:flex-row items-start gap-7 lg:gap-14">
        <aside className="no-print w-full lg:w-[240px] shrink-0 lg:sticky lg:top-[76px] flex flex-col gap-4 lg:gap-6">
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
              {isPureAr ? '10 فصول · المواصفات الهندسية' : '10 chapters · Rev 1.0'}
            </div>
          </div>

          <nav aria-label="Manual chapters" className="grid grid-cols-2 sm:grid-cols-4 lg:flex lg:flex-col gap-x-2 lg:gap-x-0 lg:border-s border-slate-200 dark:border-slate-800">
            {CHAPTERS.map((ch) => {
              const active = activeChapterId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => scrollToChapter(ch.id)}
                  className={`lg:-ms-px ps-2.5 lg:ps-3.5 py-2 text-start text-xs transition-colors border-s-2 flex items-baseline gap-2 lg:gap-2.5 min-w-0 cursor-pointer ${
                    active
                      ? 'border-amber-600 dark:border-amber-400 text-slate-900 dark:text-slate-100 font-semibold'
                      : 'border-slate-200/80 dark:border-slate-800/80 lg:border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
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

          <div className="pt-3 lg:pt-4 border-t border-slate-200 dark:border-slate-800/80 flex flex-col gap-2">
            <button
              type="button"
              onClick={onToggleDock}
              className="hidden lg:inline-flex w-full items-center justify-center gap-2 px-3 py-2 rounded-[3px] text-xs font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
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
