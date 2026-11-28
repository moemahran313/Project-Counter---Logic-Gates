import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { BOM_ITEMS, BomItem, generateBomCsv } from '../data/hardwareData';
import type { UiLocale } from '../utils/i18n';

const CATEGORIES: Array<'All' | BomItem['category']> = [
  'All',
  'IC',
  'Display & LED',
  'Resistor',
  'Capacitor',
  'Switch & Control',
  'Diode & Power',
];

interface BomViewProps {
  locale?: UiLocale;
}

export const BomView: React.FC<BomViewProps> = ({ locale = 'en' }) => {
  const isAr = locale === 'ar';
  const [category, setCategory] = useState<'All' | BomItem['category']>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BOM_ITEMS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.designators.toLowerCase().includes(q) ||
        item.partNumber.toLowerCase().includes(q) ||
        item.valueSpec.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const totalParts = useMemo(
    () => filtered.reduce((acc, item) => acc + item.qty, 0),
    [filtered]
  );

  const handleDownloadCsv = () => {
    const csv = generateBomCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '0-100-counter-bom.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className={`max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-8 flex flex-col gap-5 sm:gap-6 ${isAr ? 'font-arabic' : ''}`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800/90">
        <div className="flex flex-col gap-1.5">
          <span className={`type-micro text-amber-700 dark:text-amber-400 ${isAr ? 'font-arabic' : ''}`}>
            {isAr ? 'وثيقة التصنيع · 85 قطعة THT' : 'Manufacturing Datasheet · 85 THT Parts'}
          </span>
          <h1 className="type-page-title text-slate-900 dark:text-slate-100">
            {isAr ? 'قائمة المكونات الكاملة (BOM)' : 'Bill of Materials (BOM)'}
          </h1>
          <p className="type-body text-slate-600 dark:text-slate-400 max-w-2xl">
            {isAr ? (
              <>
                قائمة القطع الجاهزة للتصنيع لدائرة <span className="tech-ltr text-slate-900 dark:text-slate-200">5V 74HC CMOS</span> بالكميات الدقيقة وأنماط التغليف ومكثفات العزل.
              </>
            ) : (
              'Production-ready discrete 5V 74HC CMOS parts list with exact quantities, packages, and local decoupling capacitors.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="type-control inline-flex items-center gap-2 px-4 py-2 rounded-sm font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isAr ? 'تحميل ملف BOM CSV' : 'Download BOM CSV'}</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 min-w-0">
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 max-w-full overflow-x-auto no-scrollbar bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-sm">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`type-control px-3 py-1.5 rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-slate-900 text-amber-400 dark:bg-slate-800 dark:text-amber-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'ابحث برمز القطعة أو القيمة...' : 'Filter designator or part...'}
              className="ps-8 pe-3 py-1.5 w-full sm:w-60 rounded-sm bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
            />
          </div>
          <span className="tech-ltr text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
            {filtered.length} lines <span className="hairline-sep mx-1.5" aria-hidden="true" /> {totalParts} parts
          </span>
        </div>
      </div>

      {/* Hairline Sticky-Header Datasheet Table (LTR technical grid) */}
      <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent rounded-xs" dir="ltr">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
            <tr className="type-micro text-slate-600 dark:text-slate-400">
              <th className="py-3 ps-2 pe-4 font-medium whitespace-nowrap">Designators</th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">Part Number</th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">Value / Specification</th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">Package</th>
              <th className="py-3 px-4 text-right font-medium whitespace-nowrap">Qty</th>
              <th className="py-3 ps-4 pe-2 font-medium">Engineering Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/70">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors">
                <td className="py-3 ps-2 pe-4 font-mono font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                  {item.designators}
                </td>
                <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {item.partNumber}
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{item.valueSpec}</td>
                <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">{item.packageType}</td>
                <td className="py-3 px-4 font-mono font-semibold tabular-nums text-right text-slate-900 dark:text-slate-100">
                  {item.qty}
                </td>
                <td className="py-3 ps-4 pe-2 text-slate-600 dark:text-slate-400 leading-relaxed">{item.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
