import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Moon, Play, Sun } from 'lucide-react';
import {
  CircuitState,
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

const INTRO_SESSION_KEY = 'bcd_intro_3d_seen_v1';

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

type WorkspaceTab = 'simulator' | 'manual' | 'probe' | 'docs' | 'kicad';

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [introRunKey, setIntroRunKey] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulator');
  const [docsSubTab, setDocsSubTab] = useState<'bom' | 'netlist'>('bom');
  const [showTraces, setShowTraces] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(false);
  const [manualDocked, setManualDocked] = useState<boolean>(false);
  const [rackVisible, setRackVisible] = useState<boolean>(true);
  const [rackDockMode, setRackDockMode] = useState<'bottom' | 'right'>('bottom');
  const [pcbSpotlight, setPcbSpotlight] = useState<{ refs: string[]; label: string } | null>(null);
  const [locale, setLocale] = useState<UiLocale>(() => readStoredLocale());
  const [theme, setTheme] = useState<ThemeMode>(() => readInitialTheme());

  const handleIntroComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    setShowIntro(false);
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIntroRunKey((k) => k + 1);
    setShowIntro(true);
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

  // Real-time Logic Analyzer / Oscilloscope sampler (~20 Hz rolling waveform)
  useEffect(() => {
    const scopeId = window.setInterval(() => {
      setState((prev) => {
        if (!prev.powerOn) return prev;
        const clkMain = prev.modeAuto ? prev.clkAutoLevel : prev.clkManualLevel;
        const cpuIn = clkMain && prev.dirUp ? 0 : 1;
        const cpdIn = clkMain && !prev.dirUp ? 0 : 1;

        // Inject realistic mechanical switch bounce chatter on CH1 when BTN_CLK was pressed
        const queuedBounce = bounceQueueRef.current.shift();
        const btnRaw =
          queuedBounce !== undefined ? queuedBounce : prev.btnClkPressed ? 0 : 1;

        const nextSample = {
          btnRaw,
          clkMain: clkMain ? 1 : 0,
          cpuIn,
          cpdIn,
          mrPulse: prev.mrPulseActive || prev.btnRstPressed ? 1 : 0,
          plPulse: prev.plPulseActive ? 0 : 1,
        };

        return {
          ...prev,
          scopeHistory: [...prev.scopeHistory.slice(1), nextSample],
        };
      });
    }, 55);

    return () => window.clearInterval(scopeId);
  }, []);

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

  const handleSpotlightRefs = useCallback((refs: string[], label: string) => {
    setPcbSpotlight({ refs, label });
    setActiveTab((prev) => {
      if (prev === 'manual') {
        setManualDocked(true);
      }
      return 'simulator';
    });
  }, []);

  const handleToggleManualDock = useCallback(() => {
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

  const navItems: Array<{ id: WorkspaceTab; labelEn: string; labelAr: string }> = [
    { id: 'simulator', labelEn: 'PCB Simulator', labelAr: 'محاكي اللوحة' },
    { id: 'manual', labelEn: 'Project Manual', labelAr: 'دليل المشروع' },
    { id: 'probe', labelEn: 'Logic Probe', labelAr: 'فاحص المنطق' },
    { id: 'docs', labelEn: 'BOM & Netlist', labelAr: 'المكونات والشبكة' },
    { id: 'kicad', labelEn: 'KiCad Export', labelAr: 'تصدير KiCad' },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`min-h-screen flex flex-col workbench-grid text-slate-900 dark:text-slate-100 transition-colors duration-200 ${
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
          <IntroSequence3D
            key={introRunKey}
            onComplete={handleIntroComplete}
          />
        </Suspense>
      )}

      {/* Swiss Industrial 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-6 lg:gap-8 px-5 sm:px-6 py-3 bg-white/95 dark:bg-[#0E131D]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/90 transition-colors duration-200">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className="flex items-center text-start group shrink-0 cursor-pointer"
        >
          <span className="flex flex-col items-start leading-tight">
            <span className="font-display text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors whitespace-nowrap">
              {isAr ? 'مشروع العدّاد العشري' : 'BCD Counter Project'}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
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

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav aria-label="Primary sections" className="flex items-center gap-6 overflow-x-auto">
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

        {/* Zone 3: Replay 3D Intro + Theme Switcher + Language Switch + Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReplayIntro}
            title={isAr ? 'إعادة تشغيل العرض ثلاثي الأبعاد' : 'Replay 3D Hardware Launch Intro'}
            className="type-control hidden md:inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3 h-3 shrink-0" />
            <span>{isAr ? 'إعادة العرض 3D' : 'Replay 3D Intro'}</span>
          </button>

          <span className="hairline-sep h-4 hidden md:inline-block" aria-hidden="true" />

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
            className="inline-flex items-center justify-center w-7 h-7 rounded-[3px] border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300 transition-colors shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <span className="hairline-sep h-4" aria-hidden="true" />

          <div className="flex items-center gap-2 text-xs" role="group" aria-label="Interface language">
            <button
              type="button"
              onClick={() => handleSetLocale('en')}
              className={`type-control transition-colors cursor-pointer whitespace-nowrap ${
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
              className={`type-control font-arabic transition-colors cursor-pointer whitespace-nowrap ${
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
            className="type-control inline-flex items-center gap-2 px-4 py-2 rounded-md font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? 'تحميل KiCad 3D + المحاكاة' : 'KiCad 3D + Sim ZIP'}</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full">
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
                  onToggleTraces={() => setShowTraces((v) => !v)}
                  showLabels={showLabels}
                  onToggleLabels={() => setShowLabels((v) => !v)}
                  locale={locale}
                  theme={theme}
                  spotlightRefs={pcbSpotlight?.refs}
                  spotlightLabel={pcbSpotlight?.label ?? null}
                  onClearSpotlight={() => setPcbSpotlight(null)}
                  rackDockMode={effectiveRackDock}
                  rackVisible={rackVisible}
                  onToggleRackDock={
                    manualDocked
                      ? undefined
                      : () => setRackDockMode((m) => (m === 'bottom' ? 'right' : 'bottom'))
                  }
                  onToggleRackVisible={() => setRackVisible((v) => !v)}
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
                    showTraces={showTraces}
                    showLabels={showLabels}
                    compact={manualDocked}
                    layoutMode="bottom"
                    locale={locale}
                    theme={theme}
                    onToggleTraces={() => setShowTraces((v) => !v)}
                    onToggleLabels={() => setShowLabels((v) => !v)}
                    onTogglePower={handleTogglePower}
                    onToggleMode={handleToggleMode}
                    onToggleDir={handleToggleDir}
                    onChangeFreq={handleChangeFreq}
                    onManualStepClick={handleManualStepClick}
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
                    showTraces={showTraces}
                    showLabels={showLabels}
                    compact={false}
                    layoutMode="right"
                    locale={locale}
                    theme={theme}
                    onToggleTraces={() => setShowTraces((v) => !v)}
                    onToggleLabels={() => setShowLabels((v) => !v)}
                    onTogglePower={handleTogglePower}
                    onToggleMode={handleToggleMode}
                    onToggleDir={handleToggleDir}
                    onChangeFreq={handleChangeFreq}
                    onManualStepClick={handleManualStepClick}
                    onResetClick={handleResetClick}
                    onJumpToValue={handleJumpToValue}
                    onChangeDisplayColor={handleChangeDisplayColor}
                  />
                </div>
              )}

              {/* Optional Docked 420px Split-View Project Monograph */}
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
              <div className="max-w-[1360px] mx-auto px-6 py-12 type-micro text-slate-500 dark:text-slate-400">
                {isAr ? 'جارٍ تحميل وحدة العمل…' : 'Loading workspace module…'}
              </div>
            }
          >
            {activeTab === 'manual' && (
              <ProjectManualView
                mode="full"
                liveState={state}
                locale={locale}
                onChangeLocale={handleSetLocale}
                onLaunchScenario={handleLaunchManualScenario}
                onSpotlightRefs={handleSpotlightRefs}
                onToggleDock={handleToggleManualDock}
              />
            )}
            {activeTab === 'probe' && <LogicProbeView state={state} signals={signals} locale={locale} />}
            {activeTab === 'docs' && (
              <div>
                <div className="max-w-[1360px] mx-auto px-6 pt-6 flex items-center gap-4 border-b border-slate-200 dark:border-slate-800/80 pb-3">
                  <div
                    role="tablist"
                    aria-label="Hardware documentation view"
                    className="inline-flex items-center gap-6"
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
    </div>
  );
}
