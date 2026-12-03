import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Cpu,
  Download,
  FolderArchive,
  Grid3X3,
  Moon,
  Sun,
  TableProperties,
} from 'lucide-react';
import {
  CircuitState,
  ScopeSample,
  createInitialScopeHistory,
  deriveCircuitSignals,
  stepCounterHardware,
} from './engine/circuitEngine';
import { PcbCanvas } from './components/PcbCanvas';
import { ControlDeck } from './components/ControlDeck';
import type { ManualScenarioId } from './components/ProjectManualView';
import { UiLocale, readStoredLocale, writeStoredLocale } from './utils/i18n';
import {
  ThemeMode,
  applyThemeToDom,
  readInitialTheme,
  writeStoredTheme,
} from './utils/theme';

const INTRO_SEEN_KEY = 'bcd_intro_3d_seen_v1';

const IntroSequence3D = lazy(() =>
  import('./components/IntroSequence3D').then((m) => ({ default: m.IntroSequence3D }))
);
const ProjectManualView = lazy(() =>
  import('./components/ProjectManualView').then((m) => ({ default: m.ProjectManualView }))
);
const LogicProbeView = lazy(() =>
  import('./components/LogicProbeView').then((m) => ({ default: m.LogicProbeView }))
);
const BomView = lazy(() =>
  import('./components/BomView').then((m) => ({ default: m.BomView }))
);
const NetlistView = lazy(() =>
  import('./components/NetlistView').then((m) => ({ default: m.NetlistView }))
);
const KicadExportView = lazy(() =>
  import('./components/KicadExportView').then((m) => ({ default: m.KicadExportView }))
);
const ProtoBoardView = lazy(() =>
  import('./components/ProtoBoardView').then((m) => ({ default: m.ProtoBoardView }))
);

type WorkspaceTab = 'simulator' | 'prototype' | 'manual' | 'probe' | 'docs' | 'kicad';

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        if (window.innerWidth < 768) return false;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
      }
      return window.localStorage.getItem(INTRO_SEEN_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulator');
  const [docsSubTab, setDocsSubTab] = useState<'bom' | 'netlist'>('bom');
  const [showTraces, setShowTraces] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [manualDocked, setManualDocked] = useState<boolean>(false);
  const [rackVisible, setRackVisible] = useState<boolean>(true);
  const [rackDockMode, setRackDockMode] = useState<'bottom' | 'right'>('bottom');
  const [deckScopeOpen, setDeckScopeOpen] = useState<boolean>(false);
  const [pcbSpotlight, setPcbSpotlight] = useState<{ refs: string[]; label: string } | null>(null);
  const [pcbTraceRequest, setPcbTraceRequest] = useState<{
    netName: string;
    sourcePin?: string;
    seq: number;
  } | null>(null);
  const [locale, setLocale] = useState<UiLocale>(() => readStoredLocale());
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialTheme());

  // Disable desktop split-dock manual mode on viewports < 1024px
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const handleNarrow = () => {
      if (mq.matches) setManualDocked(false);
    };
    handleNarrow();
    mq.addEventListener?.('change', handleNarrow);
    return () => mq.removeEventListener?.('change', handleNarrow);
  }, []);

  useEffect(() => {
    if (!showIntro) return;
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  }, [showIntro]);

  const handleIntroComplete = useCallback(() => {
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    setShowIntro(false);
  }, []);

  const handleSetLocale = useCallback((next: UiLocale) => {
    setLocale(next);
    writeStoredLocale(next);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      writeStoredTheme(next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  useEffect(() => {
    applyThemeToDom(theme);
  }, [theme]);

  const [state, setState] = useState<CircuitState>(() => ({
    powerOn: true,
    modeAuto: true,
    dirUp: true,
    freqHz: 1.5,
    displayColor: 'red',
    btnClkPressed: false,
    btnRstPressed: false,
    hundreds: 0,
    tens: 0,
    units: 0,
    clkAutoLevel: false,
    clkManualLevel: false,
    clkMainLevel: false,
    mrPulseActive: false,
    plPulseActive: false,
    lastEvent: 'Power-On Reset (R5/C6 → U2B) initialized 000',
    bounceSuppressCount: 0,
    scopeHistory: createInitialScopeHistory(72),
  }));

  // Refs to coordinate pulse timers cleanly without stale closures
  const bounceQueueRef = useRef<number[]>([]);
  const mrTimeoutRef = useRef<number | null>(null);
  const plTimeoutRef = useRef<number | null>(null);
  const manualReleaseTimeoutRef = useRef<number | null>(null);
  const resetReleaseTimeoutRef = useRef<number | null>(null);

  const triggerWrapFlash = useCallback((type: 'mr' | 'pl') => {
    if (type === 'mr') {
      if (mrTimeoutRef.current) window.clearTimeout(mrTimeoutRef.current);
      mrTimeoutRef.current = window.setTimeout(() => {
        setState((prev) => ({ ...prev, mrPulseActive: false }));
      }, 220);
    } else {
      if (plTimeoutRef.current) window.clearTimeout(plTimeoutRef.current);
      plTimeoutRef.current = window.setTimeout(() => {
        setState((prev) => ({ ...prev, plPulseActive: false }));
      }, 220);
    }
  }, []);

  // NE555 Astable Auto Clock Generator (runs continuously whenever power is ON)
  useEffect(() => {
    if (!state.powerOn) return;
    const halfPeriodMs = Math.max(45, Math.round(500 / state.freqHz));

    const intervalId = window.setInterval(() => {
      setState((prev) => {
        if (!prev.powerOn) return prev;
        const nextAuto = !prev.clkAutoLevel;

        // In Auto mode, active clock pulse is clkAutoLevel.
        // Counter advances on trailing edge of CLK_MAIN (rising edge of idle-HIGH CPU_IN / CPD_IN).
        if (prev.modeAuto && prev.clkAutoLevel && !nextAuto) {
          const step = stepCounterHardware(prev.hundreds, prev.tens, prev.units, prev.dirUp);
          if (step.firedMrWrap) triggerWrapFlash('mr');
          if (step.firedPlWrap) triggerWrapFlash('pl');
          return {
            ...prev,
            clkAutoLevel: nextAuto,
            clkMainLevel: nextAuto,
            hundreds: step.hundreds,
            tens: step.tens,
            units: step.units,
            mrPulseActive: step.firedMrWrap ? true : prev.mrPulseActive,
            plPulseActive: step.firedPlWrap ? true : prev.plPulseActive,
            lastEvent: step.eventText,
          };
        }

        return {
          ...prev,
          clkAutoLevel: nextAuto,
          clkMainLevel: prev.modeAuto ? nextAuto : prev.clkManualLevel,
        };
      });
    }, halfPeriodMs);

    return () => window.clearInterval(intervalId);
  }, [state.powerOn, state.freqHz, triggerWrapFlash]);

  const [scopeHistory, setScopeHistory] = useState<ScopeSample[]>(() => createInitialScopeHistory(72));
  const stateRef = useRef<CircuitState>(state);
  stateRef.current = state;

  // Decoupled 55ms oscilloscope sampler: only runs when scope tray or Logic Probe tab is actively open.
  // Isolated from CircuitState so PcbCanvas & PcbBoardInspector3D never re-render 18x/sec unnecessarily.
  const scopeActive =
    state.powerOn &&
    (activeTab === 'probe' ||
      ((activeTab === 'simulator' || activeTab === 'prototype') && deckScopeOpen));
  useEffect(() => {
    if (!scopeActive) return;
    const scopeId = window.setInterval(() => {
      const cur = stateRef.current;
      if (!cur.powerOn) return;
      const clkMain = cur.modeAuto ? cur.clkAutoLevel : cur.clkManualLevel;
      const cpuIn = clkMain && cur.dirUp ? 0 : 1;
      const cpdIn = clkMain && !cur.dirUp ? 0 : 1;

      // Inject realistic mechanical switch bounce chatter on CH1 when BTN_CLK was pressed
      const queuedBounce = bounceQueueRef.current.shift();
      const btnRaw =
        queuedBounce !== undefined ? queuedBounce : cur.btnClkPressed ? 0 : 1;

      const nextSample: ScopeSample = {
        btnRaw,
        clkMain: clkMain ? 1 : 0,
        cpuIn,
        cpdIn,
        mrPulse: cur.mrPulseActive || cur.btnRstPressed ? 1 : 0,
        plPulse: cur.plPulseActive ? 0 : 1,
      };

      setScopeHistory((prev) => [...prev.slice(1), nextSample]);
    }, 55);

    return () => window.clearInterval(scopeId);
  }, [scopeActive]);

  // Handlers
  const handleTogglePower = useCallback(() => {
    setState((prev) => {
      const nextPower = !prev.powerOn;
      if (!nextPower) {
        return {
          ...prev,
          powerOn: false,
          clkAutoLevel: false,
          clkManualLevel: false,
          clkMainLevel: false,
          mrPulseActive: false,
          plPulseActive: false,
          lastEvent: 'SW1 OFF — 5V rail disconnected',
        };
      }
      // Power-On Reset via R5 (10k) + C6 (100nF) -> U2B (74HC14)
      triggerWrapFlash('mr');
      return {
        ...prev,
        powerOn: true,
        hundreds: 0,
        tens: 0,
        units: 0,
        clkAutoLevel: false,
        clkManualLevel: false,
        clkMainLevel: false,
        mrPulseActive: true,
        plPulseActive: false,
        lastEvent: 'SW1 ON — Power-On Reset (R5/C6 → U2B) cleared counters to 000',
      };
    });
  }, [triggerWrapFlash]);

  const handleToggleMode = useCallback(() => {
    setState((prev) => {
      const nextAuto = !prev.modeAuto;
      return {
        ...prev,
        modeAuto: nextAuto,
        clkManualLevel: false,
        clkMainLevel: nextAuto ? prev.clkAutoLevel : false,
        lastEvent: nextAuto
          ? 'SW2 → AUTO (U3 74HC157 routes NE555 Pin 3)'
          : 'SW2 → MANUAL (U3 74HC157 routes U2A debounced BTN_CLK)',
      };
    });
  }, []);

  const handleToggleDir = useCallback(() => {
    setState((prev) => {
      const nextUp = !prev.dirUp;
      return {
        ...prev,
        dirUp: nextUp,
        lastEvent: nextUp
          ? 'SW3 → UP (HIGH · LED4 ON · 000 → 100 wrap)'
          : 'SW3 → DOWN (LOW · LED4 OFF · 100 → 000 wrap)',
      };
    });
  }, []);

  const handleManualStepPress = useCallback(() => {
    // Queue realistic contact bounce chatter for CH1 BTN_RAW oscilloscope visualization
    bounceQueueRef.current = [0.2, 0.85, 0.12, 0.65, 0.05, 0];
    setState((prev) => {
      if (!prev.powerOn) return prev;
      return {
        ...prev,
        btnClkPressed: true,
        clkManualLevel: true,
        clkMainLevel: prev.modeAuto ? prev.clkAutoLevel : true,
        bounceSuppressCount: prev.bounceSuppressCount + 1,
        lastEvent: prev.modeAuto
          ? 'BTN_CLK pressed (ignored by U3 mux while SW2 is in AUTO mode)'
          : 'BTN_CLK pressed — U2A Schmitt trigger suppressed contact bounce (CLK_MAIN HIGH)',
      };
    });
  }, []);

  const handleManualStepRelease = useCallback(() => {
    bounceQueueRef.current = [0.75, 0.35, 0.92, 1];
    setState((prev) => {
      if (!prev.powerOn) {
        return { ...prev, btnClkPressed: false, clkManualLevel: false };
      }
      if (!prev.modeAuto && prev.clkManualLevel) {
        const step = stepCounterHardware(prev.hundreds, prev.tens, prev.units, prev.dirUp);
        if (step.firedMrWrap) triggerWrapFlash('mr');
        if (step.firedPlWrap) triggerWrapFlash('pl');
        return {
          ...prev,
          btnClkPressed: false,
          clkManualLevel: false,
          clkMainLevel: false,
          hundreds: step.hundreds,
          tens: step.tens,
          units: step.units,
          mrPulseActive: step.firedMrWrap ? true : prev.mrPulseActive,
          plPulseActive: step.firedPlWrap ? true : prev.plPulseActive,
          lastEvent: step.eventText,
        };
      }
      return {
        ...prev,
        btnClkPressed: false,
        clkManualLevel: false,
        clkMainLevel: prev.modeAuto ? prev.clkAutoLevel : false,
      };
    });
  }, [triggerWrapFlash]);

  const handleManualStepClick = useCallback(() => {
    handleManualStepPress();
    if (manualReleaseTimeoutRef.current) window.clearTimeout(manualReleaseTimeoutRef.current);
    manualReleaseTimeoutRef.current = window.setTimeout(() => {
      handleManualStepRelease();
    }, 115);
  }, [handleManualStepPress, handleManualStepRelease]);

  const handleResetPress = useCallback(() => {
    setState((prev) => {
      if (!prev.powerOn) return prev;
      return {
        ...prev,
        btnRstPressed: true,
        mrPulseActive: true,
        hundreds: 0,
        tens: 0,
        units: 0,
        lastEvent: 'BTN_RST → U2B → U9A MR_ALL forced U4, U5, U6 to 000',
      };
    });
  }, []);

  const handleResetRelease = useCallback(() => {
    setState((prev) => ({
      ...prev,
      btnRstPressed: false,
      mrPulseActive: false,
    }));
  }, []);

  const handleResetClick = useCallback(() => {
    handleResetPress();
    if (resetReleaseTimeoutRef.current) window.clearTimeout(resetReleaseTimeoutRef.current);
    resetReleaseTimeoutRef.current = window.setTimeout(() => {
      handleResetRelease();
    }, 160);
  }, [handleResetPress, handleResetRelease]);

  const handleJumpToValue = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    const h = Math.floor(clamped / 100);
    const t = Math.floor((clamped % 100) / 10);
    const u = clamped % 10;
    setState((prev) => {
      if (!prev.powerOn) return prev;
      return {
        ...prev,
        hundreds: h,
        tens: t,
        units: u,
        lastEvent: `Test preset loaded ${String(clamped).padStart(3, '0')} for boundary wrap inspection`,
      };
    });
  }, []);

  const handleChangeFreq = useCallback((hz: number) => {
    setState((prev) => ({
      ...prev,
      freqHz: Math.max(0.5, Math.min(10.0, Math.round(hz * 10) / 10)),
    }));
  }, []);

  const handleChangeDisplayColor = useCallback((color: 'red' | 'green') => {
    setState((prev) => ({ ...prev, displayColor: color }));
  }, []);

  const handleDownloadKicadZip = useCallback(() => {
    void import('./utils/kicadExporter').then((m) => m.downloadKicad3dProjectZip());
  }, []);

  const handleToggleTraces = useCallback(() => setShowTraces((v) => !v), []);
  const handleToggleLabels = useCallback(() => setShowLabels((v) => !v), []);
  const handleClearSpotlight = useCallback(() => setPcbSpotlight(null), []);
  const handleToggleRackDock = useCallback(
    () => setRackDockMode((m) => (m === 'bottom' ? 'right' : 'bottom')),
    []
  );
  const handleToggleRackVisible = useCallback(() => setRackVisible((v) => !v), []);
  const handleToggleDeckScope = useCallback(() => setDeckScopeOpen((v) => !v), []);

  const handleSpotlightRefs = useCallback((refs: string[], label: string) => {
    setPcbSpotlight({ refs, label });
    setActiveTab((prev) => {
      if (prev === 'manual' && window.innerWidth >= 1024) {
        setManualDocked(true);
      }
      return 'simulator';
    });
  }, []);

  const handleTraceNet = useCallback((netName: string, sourcePin?: string) => {
    setPcbSpotlight(null);
    setPcbTraceRequest((prev) => ({
      netName,
      sourcePin,
      seq: (prev?.seq ?? 0) + 1,
    }));
    setActiveTab((prev) => {
      if (prev === 'manual' && window.innerWidth >= 1024) {
        setManualDocked(true);
      }
      return 'simulator';
    });
  }, []);

  const handleToggleManualDock = useCallback(() => {
    if (window.innerWidth < 1024) {
      setManualDocked(false);
      setActiveTab('manual');
      return;
    }
    if (activeTab === 'manual') {
      setManualDocked(true);
      setActiveTab('simulator');
    } else if (manualDocked) {
      setManualDocked(false);
      setActiveTab('manual');
    } else {
      setManualDocked(true);
      setActiveTab('simulator');
    }
  }, [activeTab, manualDocked]);

  const handleLaunchManualScenario = useCallback(
    (scenario: ManualScenarioId) => {
      if (scenario === 'open_probe') {
        setActiveTab('probe');
        return;
      }
      if (scenario === 'open_kicad') {
        setActiveTab('kicad');
        return;
      }
      setActiveTab('simulator');
      if (scenario === 'power_on_reset') {
        setState((prev) => ({ ...prev, powerOn: true }));
        handleResetClick();
      } else if (scenario === 'manual_debounce') {
        setState((prev) => ({
          ...prev,
          powerOn: true,
          modeAuto: false,
          clkManualLevel: false,
          clkMainLevel: false,
          lastEvent: 'Manual Step Mode active — press BTN_CLK or Spacebar to watch U2A Schmitt debounce',
        }));
      } else if (scenario === 'up_wrap_100') {
        setState((prev) => ({
          ...prev,
          powerOn: true,
          modeAuto: true,
          dirUp: true,
          freqHz: 1.5,
          hundreds: 0,
          tens: 9,
          units: 9,
          lastEvent: 'Preset 099 (UP + AUTO) — watch 099 → 100 → OVER_100 MR_ALL → 000',
        }));
      } else if (scenario === 'down_wrap_000') {
        setState((prev) => ({
          ...prev,
          powerOn: true,
          modeAuto: true,
          dirUp: false,
          freqHz: 1.5,
          hundreds: 0,
          tens: 0,
          units: 0,
          lastEvent: 'Preset 000 (DOWN + AUTO) — watch 000 → /PL_ALL → 100 → 099',
        }));
      }
    },
    [handleResetClick]
  );

  // Keyboard shortcuts (paused while 3D opening sequence is playing)
  useEffect(() => {
    if (showIntro) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleManualStepClick();
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetClick();
      } else if (e.key === 't' || e.key === 'T') {
        setShowTraces((v) => !v);
      } else if (e.key === 'l' || e.key === 'L') {
        setShowLabels((v) => !v);
      } else if (e.key === 'h' || e.key === 'H') {
        setRackVisible((v) => !v);
      } else if (e.key === 'p' || e.key === 'P') {
        handleTogglePower();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIntro, handleManualStepClick, handleResetClick, handleTogglePower]);

  const signals = useMemo(() => deriveCircuitSignals(state), [state]);

  const isAr = locale === 'ar';

  const navItems: Array<{
    id: WorkspaceTab;
    labelEn: string;
    labelAr: string;
    shortEn: string;
    shortAr: string;
    Icon: typeof Cpu;
  }> = [
    { id: 'simulator', labelEn: 'PCB Simulator', labelAr: 'محاكي اللوحة', shortEn: 'Sim', shortAr: 'المحاكاة', Icon: Cpu },
    { id: 'prototype', labelEn: 'Prototype', labelAr: 'النموذج الأولي', shortEn: 'Proto', shortAr: 'تجريبي', Icon: Grid3X3 },
    { id: 'manual', labelEn: 'Project Manual', labelAr: 'دليل المشروع', shortEn: 'Manual', shortAr: 'الدليل', Icon: BookOpen },
    { id: 'probe', labelEn: 'Logic Probe', labelAr: 'فاحص المنطق', shortEn: 'Probe', shortAr: 'الفاحص', Icon: Activity },
    { id: 'docs', labelEn: 'BOM & Netlist', labelAr: 'المكونات والشبكة', shortEn: 'BOM', shortAr: 'المكونات', Icon: TableProperties },
    { id: 'kicad', labelEn: 'KiCad Export', labelAr: 'تصدير KiCad', shortEn: 'KiCad', shortAr: 'KiCad', Icon: FolderArchive },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`min-h-screen flex flex-col overflow-x-clip workbench-grid text-slate-900 dark:text-slate-100 transition-colors duration-200 ${
        isAr ? 'font-arabic' : ''
      }`}
    >
      {/* Cinematic 3D Hardware-Launch Opening Sequence (Always Dark Obsidian Stage) */}
      {showIntro && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#06090F] flex items-center justify-center">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-500">
                Initializing 3D Stage…
              </span>
            </div>
          }
        >
          <IntroSequence3D onComplete={handleIntroComplete} />
        </Suspense>
      )}

      {/* Swiss Industrial 3-Zone Top Bar (Compact 1-row on mobile, identical on desktop >= md) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 md:gap-6 lg:gap-8 px-3 py-2 md:px-6 md:py-3 bg-white/95 dark:bg-[#0E131D]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/90 transition-colors duration-200">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className="flex items-center text-start group min-w-0 shrink cursor-pointer"
        >
          <span className="flex flex-col items-start leading-tight min-w-0">
            <span className="font-display text-[13.5px] md:text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors whitespace-nowrap truncate">
              <span className="md:hidden">{isAr ? 'العدّاد 0/100' : '0/100 BCD Counter'}</span>
              <span className="hidden md:inline">{isAr ? 'مشروع العدّاد العشري' : 'BCD Counter Project'}</span>
            </span>
            <span className="hidden sm:block text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {isAr ? (
                <>
                  محمد مهران <span className="tech-ltr">(TH-3)</span>
                </>
              ) : (
                'Muhammad Mahran · TH-3'
              )}
            </span>
          </span>
        </button>

        {/* Zone 2: 5 clean single-line navigation links (Desktop >= md; Mobile uses fixed bottom tab bar) */}
        <nav aria-label="Primary sections" className="hidden md:flex items-center gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`type-control py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-amber-700 dark:text-amber-400 border-amber-600 dark:border-amber-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {isAr ? item.labelAr : item.labelEn}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Switcher + Language Switch + Primary Action */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {/* Sun / Moon Theme Switcher */}
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={
              theme === 'dark'
                ? isAr
                  ? 'التبديل إلى الوضع النهاري'
                  : 'Switch to Light Mode'
                : isAr
                  ? 'التبديل إلى الوضع الليلي'
                  : 'Switch to Dark Mode'
            }
            title={
              theme === 'dark'
                ? isAr
                  ? 'تفعيل الوضع النهاري الفاتح'
                  : 'Switch to Light Mode'
                : isAr
                  ? 'تفعيل الوضع الليلي الداكن'
                  : 'Switch to Dark Mode'
            }
            className="inline-flex items-center justify-center w-8 h-8 md:w-7 md:h-7 rounded-[3px] border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300 transition-colors shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <span className="hairline-sep h-4" aria-hidden="true" />

          <div className="flex items-center gap-1.5 md:gap-2 text-xs" role="group" aria-label="Interface language">
            <button
              type="button"
              onClick={() => handleSetLocale('en')}
              className={`type-control py-1 md:py-0 transition-colors cursor-pointer whitespace-nowrap ${
                !isAr
                  ? 'text-amber-700 dark:text-amber-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              EN
            </button>
            <span className="hairline-sep" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleSetLocale('ar')}
              className={`type-control font-arabic py-1 md:py-0 transition-colors cursor-pointer whitespace-nowrap ${
                isAr
                  ? 'text-amber-700 dark:text-amber-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              عربي
            </button>
          </div>

          <span className="hairline-sep h-5 hidden sm:inline-block" aria-hidden="true" />

          <button
            type="button"
            onClick={handleDownloadKicadZip}
            title={isAr ? 'تحميل KiCad 3D + المحاكاة (.zip)' : 'Download KiCad 3D + Sim ZIP'}
            className="type-control inline-flex items-center gap-1.5 md:gap-2 px-2.5 py-1.5 md:px-4 md:py-2 rounded-md font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="md:hidden text-[11.5px]">KiCad</span>
            <span className="hidden md:inline">{isAr ? 'تحميل KiCad 3D + المحاكاة' : 'KiCad 3D + Sim ZIP'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace (pb-16 on mobile for fixed bottom tab bar; unchanged on md+) */}
      <main className="flex-1 w-full pb-16 md:pb-0">
        {activeTab === 'simulator' && (() => {
          const effectiveRackDock: 'bottom' | 'right' = manualDocked ? 'bottom' : rackDockMode;
          const useRowShell = manualDocked || (rackVisible && effectiveRackDock === 'right');
          const expandedHeight = !manualDocked && (!rackVisible || effectiveRackDock === 'right');

          return (
            <div
              className={`w-full max-w-[1920px] mx-auto px-2 sm:px-3 py-2 flex flex-col gap-2.5 ${
                useRowShell ? 'xl:flex-row items-start' : ''
              }`}
            >
              {/* Primary Visual Anchor: Hardware Photography Stage + Bottom Instrument Strip */}
              <div className="flex-1 min-w-0 w-full flex flex-col gap-2.5">
                <PcbCanvas
                  state={state}
                  signals={signals}
                  showTraces={showTraces}
                  onToggleTraces={handleToggleTraces}
                  showLabels={showLabels}
                  onToggleLabels={handleToggleLabels}
                  locale={locale}
                  theme={theme}
                  spotlightRefs={pcbSpotlight?.refs}
                  spotlightLabel={pcbSpotlight?.label ?? null}
                  onClearSpotlight={handleClearSpotlight}
                  externalTraceRequest={pcbTraceRequest}
                  rackDockMode={effectiveRackDock}
                  rackVisible={rackVisible}
                  onToggleRackDock={manualDocked ? undefined : handleToggleRackDock}
                  onToggleRackVisible={handleToggleRackVisible}
                  expandedHeight={expandedHeight}
                  onTogglePower={handleTogglePower}
                  onToggleMode={handleToggleMode}
                  onToggleDir={handleToggleDir}
                  onManualStepPress={handleManualStepPress}
                  onManualStepRelease={handleManualStepRelease}
                  onResetPress={handleResetPress}
                  onResetRelease={handleResetRelease}
                  onChangeFreq={handleChangeFreq}
                />

                {rackVisible && effectiveRackDock === 'bottom' && (
                  <ControlDeck
                    state={state}
                    signals={signals}
                    scopeHistory={scopeHistory}
                    scopeOpen={deckScopeOpen}
                    onToggleScope={handleToggleDeckScope}
                    showTraces={showTraces}
                    showLabels={showLabels}
                    compact={manualDocked}
                    layoutMode="bottom"
                    locale={locale}
                    theme={theme}
                    onToggleTraces={handleToggleTraces}
                    onToggleLabels={handleToggleLabels}
                    onTogglePower={handleTogglePower}
                    onToggleMode={handleToggleMode}
                    onToggleDir={handleToggleDir}
                    onChangeFreq={handleChangeFreq}
                    onManualStepPress={handleManualStepPress}
                    onManualStepRelease={handleManualStepRelease}
                    onManualStepClick={handleManualStepClick}
                    onResetPress={handleResetPress}
                    onResetRelease={handleResetRelease}
                    onResetClick={handleResetClick}
                    onJumpToValue={handleJumpToValue}
                    onChangeDisplayColor={handleChangeDisplayColor}
                  />
                )}
              </div>

              {/* Optional Right-Docked Slim Instrument Inspector Rail */}
              {!manualDocked && rackVisible && effectiveRackDock === 'right' && (
                <div className="w-full xl:w-[296px] shrink-0">
                  <ControlDeck
                    state={state}
                    signals={signals}
                    scopeHistory={scopeHistory}
                    scopeOpen={deckScopeOpen}
                    onToggleScope={handleToggleDeckScope}
                    showTraces={showTraces}
                    showLabels={showLabels}
                    compact={false}
                    layoutMode="right"
                    locale={locale}
                    theme={theme}
                    onToggleTraces={handleToggleTraces}
                    onToggleLabels={handleToggleLabels}
                    onTogglePower={handleTogglePower}
                    onToggleMode={handleToggleMode}
                    onToggleDir={handleToggleDir}
                    onChangeFreq={handleChangeFreq}
                    onManualStepPress={handleManualStepPress}
                    onManualStepRelease={handleManualStepRelease}
                    onManualStepClick={handleManualStepClick}
                    onResetPress={handleResetPress}
                    onResetRelease={handleResetRelease}
                    onResetClick={handleResetClick}
                    onJumpToValue={handleJumpToValue}
                    onChangeDisplayColor={handleChangeDisplayColor}
                  />
                </div>
              )}

              {/* Optional Docked 420px Split-View Project Monograph (Desktop >= 1024px only) */}
              {manualDocked && (
                <Suspense
                  fallback={
                    <div className="w-full xl:w-[420px] shrink-0 p-6 type-micro text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-[#0D1119]">
                      {isAr ? 'جارٍ تحميل الدليل…' : 'Loading docked monograph…'}
                    </div>
                  }
                >
                  <ProjectManualView
                    mode="docked"
                    liveState={state}
                    locale={locale}
                    onChangeLocale={handleSetLocale}
                    onLaunchScenario={handleLaunchManualScenario}
                    onSpotlightRefs={handleSpotlightRefs}
                    onTraceNet={handleTraceNet}
                    onToggleDock={handleToggleManualDock}
                    onCloseDock={() => setManualDocked(false)}
                  />
                </Suspense>
              )}
            </div>
          );
        })()}

        {activeTab !== 'simulator' && (
          <Suspense
            fallback={
              <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 type-micro text-slate-500 dark:text-slate-400">
                {isAr ? 'جارٍ تحميل وحدة العمل…' : 'Loading workspace module…'}
              </div>
            }
          >
            {activeTab === 'prototype' && (
              <div className="flex flex-col gap-2.5">
                <ProtoBoardView
                  state={state}
                  signals={signals}
                  locale={locale}
                  theme={theme}
                  onTogglePower={handleTogglePower}
                  onToggleMode={handleToggleMode}
                  onToggleDir={handleToggleDir}
                  onManualStepPress={handleManualStepPress}
                  onManualStepRelease={handleManualStepRelease}
                  onResetPress={handleResetPress}
                  onResetRelease={handleResetRelease}
                  onChangeFreq={handleChangeFreq}
                />
                <div className="w-full max-w-[1920px] mx-auto px-2 sm:px-3 pb-2">
                  <ControlDeck
                    state={state}
                    signals={signals}
                    scopeHistory={scopeHistory}
                    scopeOpen={deckScopeOpen}
                    onToggleScope={handleToggleDeckScope}
                    showTraces={showTraces}
                    showLabels={showLabels}
                    compact={false}
                    layoutMode="bottom"
                    locale={locale}
                    theme={theme}
                    onToggleTraces={handleToggleTraces}
                    onToggleLabels={handleToggleLabels}
                    onTogglePower={handleTogglePower}
                    onToggleMode={handleToggleMode}
                    onToggleDir={handleToggleDir}
                    onChangeFreq={handleChangeFreq}
                    onManualStepPress={handleManualStepPress}
                    onManualStepRelease={handleManualStepRelease}
                    onManualStepClick={handleManualStepClick}
                    onResetPress={handleResetPress}
                    onResetRelease={handleResetRelease}
                    onResetClick={handleResetClick}
                    onJumpToValue={handleJumpToValue}
                    onChangeDisplayColor={handleChangeDisplayColor}
                  />
                </div>
              </div>
            )}
            {activeTab === 'manual' && (
              <ProjectManualView
                mode="full"
                liveState={state}
                locale={locale}
                onChangeLocale={handleSetLocale}
                onLaunchScenario={handleLaunchManualScenario}
                onSpotlightRefs={handleSpotlightRefs}
                onTraceNet={handleTraceNet}
                onToggleDock={handleToggleManualDock}
              />
            )}
            {activeTab === 'probe' && <LogicProbeView state={state} signals={signals} locale={locale} />}
            {activeTab === 'docs' && (
              <div>
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 flex items-center gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-3 overflow-x-auto no-scrollbar">
                  <div
                    role="tablist"
                    aria-label="Hardware documentation view"
                    className="inline-flex items-center gap-5 sm:gap-6"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={docsSubTab === 'bom'}
                      onClick={() => setDocsSubTab('bom')}
                      className={`type-control pb-2 -mb-3.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                        docsSubTab === 'bom'
                          ? 'border-amber-600 dark:border-amber-400 text-amber-700 dark:text-amber-400 font-semibold'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {isAr ? (
                        <>
                          قائمة المكونات (<span className="tech-ltr">85</span> قطعة)
                        </>
                      ) : (
                        'Bill of Materials (85 Parts)'
                      )}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={docsSubTab === 'netlist'}
                      onClick={() => setDocsSubTab('netlist')}
                      className={`type-control pb-2 -mb-3.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                        docsSubTab === 'netlist'
                          ? 'border-amber-600 dark:border-amber-400 text-amber-700 dark:text-amber-400 font-semibold'
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {isAr ? 'شبكة التوصيلات طرفاً بطرف' : 'Pin-by-Pin Netlist'}
                    </button>
                  </div>
                </div>
                {docsSubTab === 'bom' ? <BomView locale={locale} /> : <NetlistView locale={locale} />}
              </div>
            )}
            {activeTab === 'kicad' && <KicadExportView locale={locale} />}
          </Suspense>
        )}
      </main>

      {/* Fixed Thumb-Zone Mobile Bottom Tab Bar (< 768px only; desktop unchanged) */}
      <nav
        aria-label={isAr ? 'التنقل السريع للهاتف' : 'Mobile bottom navigation'}
        className="md:hidden no-print fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#0E131D]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.45)]"
      >
        <div className="grid grid-cols-6 h-[52px]">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.Icon;
            return (
              <button
                key={`mob-${item.id}`}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-[2px] rounded-b-full bg-amber-600 dark:bg-amber-400"
                  />
                )}
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2.25 : 1.75} />
                <span className={`text-[10px] leading-tight tracking-tight truncate max-w-full ${isAr ? 'font-arabic' : ''}`}>
                  {isAr ? item.shortAr : item.shortEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
