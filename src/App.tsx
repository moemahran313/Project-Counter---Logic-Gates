import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  CircuitState,
  createInitialScopeHistory,
  deriveCircuitSignals,
  stepCounterHardware,
} from './engine/circuitEngine';
import { PcbCanvas } from './components/PcbCanvas';
import { ControlDeck } from './components/ControlDeck';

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

type WorkspaceTab = 'simulator' | 'probe' | 'bom' | 'netlist' | 'kicad';

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('simulator');
  const [showTraces, setShowTraces] = useState<boolean>(true);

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
    void import('./utils/kicadExporter').then((m) => m.downloadKicadProjectZip());
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleManualStepClick();
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetClick();
      } else if (e.key === 't' || e.key === 'T') {
        setShowTraces((v) => !v);
      } else if (e.key === 'p' || e.key === 'P') {
        handleTogglePower();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleManualStepClick, handleResetClick, handleTogglePower]);

  const signals = useMemo(() => deriveCircuitSignals(state), [state]);

  const navItems: Array<{ id: WorkspaceTab; label: string }> = [
    { id: 'simulator', label: 'PCB Simulator' },
    { id: 'probe', label: 'Logic Probe' },
    { id: 'bom', label: 'Bill of Materials' },
    { id: 'netlist', label: 'Pin-by-Pin Netlist' },
    { id: 'kicad', label: 'KiCad Export' },
  ];

  return (
    <div className="min-h-screen flex flex-col workbench-grid text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 bg-[#0E131D]/95 backdrop-blur-sm border-b border-slate-800">
        {/* Zone 1: Compact stacked brand wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className="flex flex-col items-start leading-tight text-left group shrink-0 cursor-pointer"
        >
          <span className="text-sm font-bold tracking-tight text-slate-100 group-hover:text-amber-400 transition-colors whitespace-nowrap">
            BCD Counter Project
          </span>
          <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
            Muhammad Mahran (TH-3)
          </span>
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav aria-label="Primary sections" className="flex items-center gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-amber-400 border-amber-400'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadKicadZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            Download KiCad ZIP
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 w-full">
        {activeTab === 'simulator' && (
          <div className="max-w-[1520px] mx-auto px-5 py-5 flex flex-col xl:flex-row gap-5 items-start">
            {/* Primary Visual Anchor: Realistic Top-Down 2D PCB */}
            <div className="flex-1 min-w-0 w-full">
              <PcbCanvas
                state={state}
                signals={signals}
                showTraces={showTraces}
                onTogglePower={handleTogglePower}
                onToggleMode={handleToggleMode}
                onToggleDir={handleToggleDir}
                onManualStepPress={handleManualStepPress}
                onManualStepRelease={handleManualStepRelease}
                onResetPress={handleResetPress}
                onResetRelease={handleResetRelease}
                onChangeFreq={handleChangeFreq}
              />
            </div>

            {/* Right Precision Control & Telemetry Deck */}
            <ControlDeck
              state={state}
              signals={signals}
              showTraces={showTraces}
              onToggleTraces={() => setShowTraces((v) => !v)}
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

        {activeTab !== 'simulator' && (
          <Suspense
            fallback={
              <div className="max-w-[1360px] mx-auto px-6 py-12 text-xs font-mono text-slate-400">
                Loading workspace module…
              </div>
            }
          >
            {activeTab === 'probe' && <LogicProbeView state={state} signals={signals} />}
            {activeTab === 'bom' && <BomView />}
            {activeTab === 'netlist' && <NetlistView />}
            {activeTab === 'kicad' && <KicadExportView />}
          </Suspense>
        )}
      </main>
    </div>
  );
}
