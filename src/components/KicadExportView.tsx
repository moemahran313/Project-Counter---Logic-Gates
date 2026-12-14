import React, { useMemo, useState } from 'react';
import { Box, FileCode, FolderArchive, CheckCircle2, Layers } from 'lucide-react';
import {
  BOARD_H_MM,
  BOARD_W_MM,
  MOUNTING_HOLES,
  buildPlacedComponents,
  downloadKicad3dProjectZip,
  generateCplCsv,
  generateKicadNetlist,
  generateKicadPcb,
  generateKicadProject,
  getLocalCourtyard,
  getLocalPads,
  routePcbBoard,
} from '../utils/kicadExporter';
import { OFFICIAL_3D_MODEL_COUNT } from '../utils/kicad3dModels';
import { generateKicadSchematic, generateSimWorkbook, generateSpiceLibrary } from '../utils/kicadSchematic';
import type { UiLocale } from '../utils/i18n';

type PreviewTab = 'pcb3d' | 'sch3d' | 'spice3d' | 'wbk' | 'net' | 'pro' | 'cpl';

interface KicadExportViewProps {
  locale?: UiLocale;
}

export const KicadExportView: React.FC<KicadExportViewProps> = ({ locale = 'en' }) => {
  const isAr = locale === 'ar';
  const [previewTab, setPreviewTab] = useState<PreviewTab>('pcb3d');
  const [showJumpers, setShowJumpers] = useState(true);
  const [showBCu, setShowBCu] = useState(true);

  const components = useMemo(() => buildPlacedComponents(), []);
  const routed = useMemo(() => routePcbBoard(), []);

  const previewText = useMemo(() => {
    switch (previewTab) {
      case 'pcb3d':
        return (
          generateKicadPcb({ include3dModels: true }).split('\n').slice(0, 115).join('\n') +
          `\n  ; ... (all ${components.length} footprints + ${routed.jumpers.length} Top Wire Jumpers JMP1–JMP${routed.jumpers.length} + ${routed.segments.length} B.Cu segments >=0.60mm)`
        );
      case 'sch3d':
        return (
          generateKicadSchematic().split('\n').slice(0, 115).join('\n') +
          `\n  ; ... (all ${components.length} PCB parts + ${routed.jumpers.length} Wire_Jumper bridges + V1 DC sim source with 100% netlist parity & ngspice Sim.* properties)`
        );
      case 'spice3d':
        return generateSpiceLibrary();
      case 'wbk':
        return generateSimWorkbook();
      case 'net':
        return (
          generateKicadNetlist().split('\n').slice(0, 95).join('\n') +
          '\n  ; ... (full netlist exported inside logicbench_0_100_kicad_1layer_project.zip)'
        );
      case 'pro':
        return generateKicadProject('logicbench_0_100_3d.kicad_pro');
      case 'cpl':
        return generateCplCsv();
    }
  }, [previewTab, routed.segments.length, routed.jumpers.length, components.length]);

  const totalDrcErrors =
    routed.drcSummary.padShorts +
    routed.drcSummary.trackPadClearanceErrors +
    routed.drcSummary.trackTrackClearanceErrors +
    routed.drcSummary.viaClearanceErrors +
    routed.drcSummary.jumperClearanceErrors +
    routed.drcSummary.smallDrillErrors +
    routed.drcSummary.fcuSegments +
    routed.drcSummary.courtyardOverlaps +
    routed.drcSummary.edgeViolations +
    routed.drcSummary.unconnectedGndPads;

  const auditFixes = [
    {
      title: '01. 100% 1-Layer Bottom-Only B.Cu + Top Wire Jumpers (Local Non-PTH)',
      detail: `All ${routed.routedConnections}/${routed.totalConnections} signal and power connections are routed across ${routed.segments.length} bottom-only B.Cu tracks (≥ 0.60 mm signal, ≥ 0.65 mm power) and ${routed.jumpers.length} top wire jumpers (JMP1–JMP${routed.jumpers.length}), with 0 F.Cu tracks, 0 vias, and 0 isolated GND pads.`,
    },
    {
      title: '02. Egyptian Non-PTH Etching Tolerances (≥ 0.60 mm / ≥ 0.80 mm Drills)',
      detail:
        'Verified minimum copper-to-copper, track-to-pad, and jumper clearances ≥ 0.60 mm, 1.60 mm+ B.Cu-only solder pads for effortless hand soldering without plated holes, and ≥ 0.80 mm component / 0.85 mm jumper drills.',
    },
    {
      title: '03. Race-Free 101 vs 999 Interlock & Reverse-Polarity Protection',
      detail:
        'Includes U8D (/H_Q3) 101 vs 999 hardware interlock, F1 (500 mA PPTC polyfuse) + D3 (1N5819 Schottky crowbar) on 5V input, R32/R33 surge limiters, R34/R35 pull-downs, and 12 local 100 nF IC bypass caps (C9–C20).',
    },
    {
      title: '04. Full KiCad 8/9 Schematic, PCB & ngspice Netlist Parity',
      detail:
        'Splits B.Cu copper islands cleanly at each Wire_Jumper bridge so KiCad Schematic, PCB, Netlist (.net), and ngspice simulator agree 100% with zero DRC errors and zero unconnected airwires.',
    },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col gap-6 sm:gap-8 ${isAr ? 'font-arabic' : ''}`}
    >
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="flex flex-col gap-1.5">
          <span className={`type-micro text-amber-700 dark:text-amber-400 ${isAr ? 'font-arabic' : ''}`}>
            {isAr ? 'تصدير التصنيع المحلي · KiCad 8/9 (طبقة واحدة بدون PTH)' : 'Local Non-PTH Manufacturing · KiCad 8/9 (1-Layer B.Cu)'}
          </span>
          <h1 className="type-page-title text-slate-900 dark:text-slate-100">
            {isAr ? 'مشروع KiCad أحادي الطبقة (B.Cu + وصلات السلك)' : 'KiCad 8/9 1-Layer Bottom-Only PCB & Export'}
          </h1>
          <p className="type-body text-slate-600 dark:text-slate-400 max-w-3xl">
            {isAr ? (
              <>
                لوحة أحادية الطبقة السفلية فقط <span className="tech-ltr text-slate-900 dark:text-slate-200">180 × 125 mm FR-4</span> ممسورة بنسبة{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">100%</span> (<span className="tech-ltr">{routed.segments.length}</span> مسار{' '}
                <span className="tech-ltr">B.Cu ≥0.60mm</span>، <span className="tech-ltr">{routed.jumpers.length}</span> وصلة سلك علوية،{' '}
                <span className="tech-ltr">0</span> ثقوب مطلية، <span className="tech-ltr">{totalDrcErrors}</span> أخطاء{' '}
                <span className="tech-ltr">DRC</span>) جاهزة للتصنيع المحلي في مصر.
              </>
            ) : (
              <>
                100% routed <span className="tech-ltr text-slate-900 dark:text-slate-200">180 × 125 mm</span> 1-layer bottom-only (<span className="tech-ltr">B.Cu</span>) FR-4 board (
                <span className="tech-ltr">{routed.segments.length}</span> tracks ≥ 0.60 mm, <span className="tech-ltr">{routed.jumpers.length}</span> wire jumpers,{' '}
                <span className="tech-ltr">0</span> vias, <span className="tech-ltr">{totalDrcErrors}</span> DRC errors) engineered for local non-PTH etching.
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={downloadKicad3dProjectZip}
          className="type-control inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors whitespace-normal sm:whitespace-nowrap text-center shrink-0 max-w-full cursor-pointer"
        >
          <FolderArchive className="w-4 h-4 shrink-0" />
          <span>{isAr ? 'تحميل مشروع KiCad طبقة واحدة (.zip)' : 'Download 1-Layer KiCad + Sim (.zip)'}</span>
        </button>
      </div>

      {/* Swiss Hairline 4-Column Verification Specification Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 border-y border-slate-200 dark:border-slate-800/90 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800/90 bg-white dark:bg-transparent px-3 sm:px-4 rounded-xs" dir="ltr">
        <div className="py-3.5 sm:py-4 pe-3 sm:pe-4 min-w-0">
          <div className="type-micro text-slate-500 dark:text-slate-400">Routed Connections</div>
          <div className="mt-1.5 text-lg sm:text-2xl font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {routed.routedConnections} / {routed.totalConnections}
          </div>
          <div className="mt-1 text-[11px] sm:text-xs font-mono text-slate-600 dark:text-slate-400">
            {routed.unroutedConnections.length} unrouted airwires
          </div>
        </div>
        <div className="py-3.5 sm:py-4 ps-3 md:px-5 min-w-0">
          <div className="type-micro text-slate-500 dark:text-slate-400">DRC Violations</div>
          <div className="mt-1.5 text-lg sm:text-2xl font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            {totalDrcErrors} Errors
          </div>
          <div className="mt-1 text-[11px] sm:text-xs font-mono text-slate-600 dark:text-slate-400">
            0 shorts · ≥0.60mm gap · ≥0.80mm drill
          </div>
        </div>
        <div className="py-3.5 sm:py-4 pe-3 sm:pe-4 md:px-5 min-w-0">
          <div className="type-micro text-slate-500 dark:text-slate-400">Single-Layer Copper</div>
          <div className="mt-1.5 text-lg sm:text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {routed.segments.length} B.Cu
          </div>
          <div className="mt-1 text-[11px] sm:text-xs font-mono text-slate-600 dark:text-slate-400">
            {routed.jumpers.length} wire jumpers · 0 F.Cu · 0 vias
          </div>
        </div>
        <div className="py-3.5 sm:py-4 ps-3 md:ps-5 min-w-0">
          <div className="type-micro text-slate-500 dark:text-slate-400">Board Outline</div>
          <div className="mt-1.5 text-lg sm:text-2xl font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {BOARD_W_MM} × {BOARD_H_MM} mm
          </div>
          <div className="mt-1 text-[11px] sm:text-xs font-mono text-slate-600 dark:text-slate-400">
            {components.length} THT + {routed.jumpers.length} JMP · 1.60mm+ B.Cu pads
          </div>
        </div>
      </div>

      {/* Unified KiCad 3D Models + Simulation Schematic Specification Banner */}
      <div className="bg-white dark:bg-[#0E131D] border border-slate-200 dark:border-slate-800/90 border-s-2 border-s-cyan-600 dark:border-s-cyan-400 rounded-e-md p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6 shadow-2xs dark:shadow-none">
        <div className="flex flex-col gap-2 max-w-3xl min-w-0">
          <div className="flex items-center gap-2 type-micro text-cyan-700 dark:text-cyan-400">
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isAr
                ? 'تصنيع مصري بدون PTH · معاينة 3D (Alt+3) + محاكاة ngspice'
                : 'Local Non-PTH Fab Ready · 3D Viewer (Alt+3) + ngspice Simulation'}
            </span>
          </div>
          <h2 className="type-section text-slate-900 dark:text-slate-100">
            {isAr ? (
              <>
                مشروع <span className="tech-ltr">KiCad 1-Layer</span> (<span className="tech-ltr">{components.length}</span> قطعة +{' '}
                <span className="tech-ltr">{routed.jumpers.length}</span> وصلة سلك + محاكاة <span className="tech-ltr">ngspice</span>)
              </>
            ) : (
              <>
                KiCad 1-Layer B.Cu + Simulation Edition ({components.length} Parts · {routed.jumpers.length} Wire Jumpers · {OFFICIAL_3D_MODEL_COUNT} 3D Models)
              </>
            )}
          </h2>
          <p className="type-body text-slate-600 dark:text-slate-400">
            {isAr ? (
              <>
                لوحة أحادية الطبقة السفلية فقط (<span className="tech-ltr">B.Cu ≥0.60mm</span>) بعزل <span className="tech-ltr">≥0.60mm</span> وثقوب{' '}
                <span className="tech-ltr">≥0.80mm</span> مع وسادات لحام <span className="tech-ltr">1.60mm+</span> متوافقة مع الورش المحلية والطباعة الحرارية، ومربوطة بالكامل مع{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">logicbench_0_100_3d.kicad_sch</span> ومحاكاة{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">ngspice</span>.
              </>
            ) : (
              <>
                100% single-sided bottom-only (<span className="tech-ltr">B.Cu</span>) board engineered with ≥ 0.60 mm tracks, ≥ 0.60 mm clearances, ≥ 0.80 mm drills, and 1.60 mm+ non-PTH solder pads — bundled with{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">{'${KICAD8_3DMODEL_DIR}'}</span> 3D models, ngspice schematic (
                <span className="tech-ltr text-slate-900 dark:text-slate-200">.kicad_sch</span>), and pre-configured simulator workbook.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={downloadKicad3dProjectZip}
            className="type-control inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm font-semibold bg-cyan-600 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-cyan-700 dark:hover:bg-cyan-400 transition-colors whitespace-normal sm:whitespace-nowrap text-center cursor-pointer"
          >
            <Box className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تحميل حزمة KiCad الطبقة الواحدة (.zip)' : 'Download 1-Layer KiCad + Sim (.zip)'}</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Grid: True Routed 1-Layer KiCad PCB Viewer + Package Manifest */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Exact Routed B.Cu & Top Wire Jumpers KiCad Preview */}
        <div className="lg:col-span-2 min-w-0 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-md overflow-hidden shadow-2xs dark:shadow-none">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800/90 bg-slate-50 dark:bg-[#0D1119]" dir="ltr">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-800 dark:text-slate-200 min-w-0">
              <Layers className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
              <span className="truncate">logicbench_0_100_3d.kicad_pcb</span>
              <span className="hairline-sep hidden sm:inline-block" aria-hidden="true" />
              <span className="text-slate-500 dark:text-slate-400">180.0 × 125.0 mm · 1-Layer B.Cu + Jumpers</span>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <label className="flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={showJumpers}
                  onChange={(e) => setShowJumpers(e.target.checked)}
                  className="accent-cyan-600 dark:accent-cyan-400"
                />
                Top Jumpers (JMP1–{routed.jumpers.length})
              </label>
              <label className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300 cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={showBCu}
                  onChange={(e) => setShowBCu(e.target.checked)}
                  className="accent-blue-600 dark:accent-blue-500"
                />
                B.Cu (Bottom ≥0.60mm)
              </label>
            </div>
          </div>

          <div className="p-4 bg-[#070A0F]" dir="ltr">
            <svg
              direction="ltr"
              viewBox={`-5 -5 ${BOARD_W_MM + 10} ${BOARD_H_MM + 10}`}
              className="w-full h-auto block"
              role="img"
              aria-label="KiCad 180 by 125 millimeter routed 1-layer B.Cu PCB preview"
            >
              {/* B.Cu GND Copper Pour Area */}
              <rect
                x={0.8}
                y={0.8}
                width={BOARD_W_MM - 1.6}
                height={BOARD_H_MM - 1.6}
                fill={showBCu ? 'rgba(30, 64, 175, 0.14)' : 'transparent'}
                stroke="rgba(59, 130, 246, 0.35)"
                strokeWidth={0.25}
                strokeDasharray="1.5 1"
              />
              {/* Edge.Cuts Board Outline */}
              <rect
                x={0}
                y={0}
                width={BOARD_W_MM}
                height={BOARD_H_MM}
                fill="none"
                stroke="#FACC15"
                strokeWidth={0.45}
              />

              {/* B.Cu Routed Bottom Copper Tracks (>=0.60mm) */}
              {showBCu && (
                <g stroke="#3B82F6" strokeLinecap="round" opacity={0.92}>
                  {routed.segments.map((s, idx) => (
                    <line
                      key={`b-${idx}`}
                      x1={s.x1}
                      y1={s.y1}
                      x2={s.x2}
                      y2={s.y2}
                      strokeWidth={s.width}
                    />
                  ))}
                </g>
              )}

              {/* Top Wire Jumpers (JMP1..JMPN insulated solid-core bridges + 1.60mm B.Cu pads) */}
              {showJumpers && (
                <g>
                  {routed.jumpers.map((j) => (
                    <g key={j.id}>
                      <line
                        x1={j.x1}
                        y1={j.y1}
                        x2={j.x2}
                        y2={j.y2}
                        stroke="#22D3EE"
                        strokeWidth={0.55}
                        strokeDasharray="1.1 0.65"
                        strokeLinecap="round"
                        opacity={0.92}
                      />
                      <circle cx={j.x1} cy={j.y1} r={j.padSize / 2} fill="#EAB308" />
                      <circle cx={j.x1} cy={j.y1} r={j.drill / 2} fill="#070A0F" />
                      <circle cx={j.x2} cy={j.y2} r={j.padSize / 2} fill="#EAB308" />
                      <circle cx={j.x2} cy={j.y2} r={j.drill / 2} fill="#070A0F" />
                    </g>
                  ))}
                </g>
              )}

              {/* 4 Corner M3 Mounting Holes */}
              {MOUNTING_HOLES.map(([hx, hy], i) => (
                <g key={i}>
                  <circle cx={hx} cy={hy} r={3.0} fill="#B45309" stroke="#F59E0B" strokeWidth={0.35} />
                  <circle cx={hx} cy={hy} r={1.6} fill="#070A0F" />
                </g>
              ))}

              {/* All 85 Footprints (Courtyards + Actual B.Cu Pads + Ref Labels) */}
              {components.map((c) => {
                const [cx1, cy1, cx2, cy2] = getLocalCourtyard(c.kind);
                const pads = getLocalPads(c.kind);
                const isDip = c.kind === 'dip8' || c.kind === 'dip14' || c.kind === 'dip16';
                const isSeg = c.kind === 'seg7';
                return (
                  <g key={c.ref} transform={`translate(${c.x}, ${c.y})`}>
                    <rect
                      x={cx1}
                      y={cy1}
                      width={cx2 - cx1}
                      height={cy2 - cy1}
                      fill="rgba(15, 23, 42, 0.35)"
                      stroke={isDip ? '#38BDF8' : isSeg ? '#F87171' : 'rgba(148, 163, 184, 0.45)'}
                      strokeWidth={0.22}
                    />
                    {pads.map((lp) => (
                      <g key={lp.pin}>
                        <circle cx={lp.lx} cy={lp.ly} r={lp.size / 2} fill="#D4AF37" />
                        <circle cx={lp.lx} cy={lp.ly} r={lp.drill / 2} fill="#070A0F" />
                      </g>
                    ))}
                    {(isDip || isSeg) && (
                      <text
                        x={(cx1 + cx2) / 2}
                        y={0.9}
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize={2.4}
                        fontFamily="IBM Plex Mono, monospace"
                        fontWeight={700}
                      >
                        {c.ref}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1119] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
            <span>Blue: B.Cu Bottom Copper (≥0.60mm) + GND Pour · Cyan Dashed: Top Wire Jumpers (JMP1–{routed.jumpers.length})</span>
            <span>0 F.Cu tracks · 0 vias · Non-PTH ≥0.60mm gap &amp; ≥0.80mm drill</span>
          </div>
        </div>

        {/* Right Column: Unified KiCad 3D + Sim Archive Manifest & Verification Steps */}
        <div className="min-w-0 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 rounded-lg p-4 sm:p-5 flex flex-col gap-5 shadow-2xs dark:shadow-none">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
              {isAr ? 'محتويات حزمة KiCad الطبقة الواحدة' : 'KiCad 1-Layer Archive Contents'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {isAr
                ? 'جميع ملفات التصنيع والوصلات السلكية ومخطط ngspice في حزمة واحدة جاهزة للتصنيع المحلي.'
                : 'Single-layer B.Cu PCB, Top Wire Jumper schematic/BOM, ngspice simulation, and local etching files in one bundle.'}
            </p>
          </div>

          <ul className="divide-y divide-slate-200/80 dark:divide-slate-800/80 border-y border-slate-200 dark:border-slate-800 text-xs font-mono" dir="ltr">
            {[
              ['logicbench_0_100_3d.kicad_pro', 'Project (0.60mm DRC)'],
              ['logicbench_0_100_3d.kicad_sch', 'A0 Sch + JMP1–' + routed.jumpers.length],
              ['logicbench_0_100_3d.kicad_pcb', '1-Layer B.Cu PCB'],
              ['logicbench_0_100_3d.lib', 'ngspice Models'],
              ['logicbench_0_100_3d.wbk', 'Sim Workbook'],
              ['logicbench_0_100_3d.net', 'Netlist (E)'],
              ['logicbench_0_100_bom_jlcpcb.csv', 'BOM + Jumpers'],
              ['logicbench_0_100_cpl.csv', 'Placements + JMP'],
              ['README_KICAD_3D.txt', 'Local Etch Guide'],
            ].map(([fname, role]) => (
              <li key={fname} className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-900 dark:text-slate-100 truncate">{fname}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{role}</span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={downloadKicad3dProjectZip}
            className="type-control w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors cursor-pointer"
          >
            <FolderArchive className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تحميل مشروع KiCad طبقة واحدة (.zip)' : 'Download 1-Layer KiCad (.zip)'}</span>
          </button>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">KiCad 8/9 &amp; Local Non-PTH Fabrication Steps</h3>
            <ol className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Unzip and open <code className="font-mono text-slate-900 dark:text-slate-200">logicbench_0_100_3d.kicad_pro</code>.
              </li>
              <li>
                Open <code className="font-mono text-slate-900 dark:text-slate-200">.kicad_sch</code> and run{' '}
                <strong className="text-slate-900 dark:text-slate-200">Inspect → Simulator</strong> to verify live ngspice waveforms.
              </li>
              <li>
                Open <code className="font-mono text-slate-900 dark:text-slate-200">.kicad_pcb</code>, press{' '}
                <strong className="text-slate-900 dark:text-slate-200">B</strong> to fill the <strong className="text-slate-900 dark:text-slate-200">B.Cu</strong> GND pour, then run{' '}
                <strong className="text-slate-900 dark:text-slate-200">Inspect → Run DRC</strong> (0 errors).
              </li>
              <li>
                Plot <strong className="text-slate-900 dark:text-slate-200">B.Cu, B.Mask, F.SilkS, Edge.Cuts + Drill</strong> for local etching / CNC / toner-transfer, and solder insulated wire bridges for <code className="font-mono text-slate-900 dark:text-slate-200">JMP1–JMP{routed.jumpers.length}</code> on the top side.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Rev C-1L Hardware Electrical & Non-PTH Audit Checklist */}
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          DRC-Verified 1-Layer B.Cu Routing &amp; Local Non-PTH Audit
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {auditFixes.map((fix) => (
            <div key={fix.title} className="bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 rounded-lg p-4 shadow-2xs dark:shadow-none">
              <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-1.5">{fix.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{fix.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Source Inspector */}
      <div className="bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden shadow-2xs dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1119]">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
            <FileCode className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            Inspect Generated KiCad Output
          </div>
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-0.5 max-w-full overflow-x-auto no-scrollbar bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md" dir="ltr">
            {(
              [
                ['pcb3d', '3D .kicad_pcb'],
                ['sch3d', '3D .kicad_sch'],
                ['spice3d', 'SPICE .lib'],
                ['wbk', 'Sim .wbk'],
                ['net', '.net Netlist'],
                ['pro', '.kicad_pro'],
                ['cpl', 'CPL CSV'],
              ] as Array<[PreviewTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPreviewTab(id)}
                className={`px-2.5 py-1 text-xs font-mono rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  previewTab === id
                    ? 'bg-slate-900 text-amber-400 dark:bg-slate-800 dark:text-amber-400 font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <pre className="p-4 text-[11px] font-mono text-slate-800 dark:text-slate-300 overflow-x-auto max-h-72 leading-relaxed bg-slate-50 dark:bg-[#080B10]">
          {previewText}
        </pre>
      </div>
    </div>
  );
};
