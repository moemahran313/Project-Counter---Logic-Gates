import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, Search } from 'lucide-react';
import { NETLIST_PINS, generateNetlistText } from '../data/hardwareData';
import type { UiLocale } from '../utils/i18n';

const IC_FILTERS = [
  'All',
  'PWR/CTRL',
  'U1',
  'U2',
  'U3',
  'U4',
  'U5',
  'U6',
  'U7',
  'U8',
  'U9',
  'U10–U12',
  'DS1–DS3',
];

interface NetlistViewProps {
  locale?: UiLocale;
}

export const NetlistView: React.FC<NetlistViewProps> = ({ locale = 'en' }) => {
  const isAr = locale === 'ar';
  const [selectedIc, setSelectedIc] = useState('All');
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NETLIST_PINS.filter((row) => {
      if (selectedIc !== 'All' && row.ic !== selectedIc) return false;
      if (!q) return true;
      return (
        row.ic.toLowerCase().includes(q) ||
        row.icPart.toLowerCase().includes(q) ||
        row.pinName.toLowerCase().includes(q) ||
        row.net.toLowerCase().includes(q) ||
        row.connectedTo.toLowerCase().includes(q)
      );
    });
  }, [selectedIc, query]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generateNetlistText());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback omitted in restricted iframe
    }
  };

  const handleDownloadTxt = () => {
    const text = generateNetlistText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '0-100-counter-netlist.txt';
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
            {isAr ? 'مرجع التوصيل · جميع الأطراف والشبكات' : 'Interconnect Reference · All Pins & Nets'}
          </span>
          <h1 className="type-page-title text-slate-900 dark:text-slate-100">
            {isAr ? 'شبكة التوصيلات الهندسية (Netlist)' : 'Pin-by-Pin Hardware Netlist'}
          </h1>
          <p className="type-body text-slate-600 dark:text-slate-400 max-w-2xl">
            {isAr ? (
              <>
                أرقام الأطراف الدقيقة وتوصيلات الشبكة لتجميع لوحة التجارب أو المطابقة داخل{' '}
                <span className="tech-ltr text-slate-900 dark:text-slate-200">KiCad / EasyEDA</span>.
              </>
            ) : (
              'Exact pin numbers and net interconnections for breadboard assembly or schematic capture in KiCad / EasyEDA.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="type-control inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-white dark:bg-[#111620] border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{isAr ? (copied ? 'تم النسخ' : 'نسخ النص') : copied ? 'Copied Netlist' : 'Copy Text'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="type-control inline-flex items-center gap-1.5 px-4 py-2 rounded-sm font-semibold bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-amber-700 dark:hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isAr ? 'تحميل Netlist TXT' : 'Download Netlist TXT'}</span>
          </button>
        </div>
      </div>

      {/* IC Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 min-w-0">
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 max-w-full overflow-x-auto no-scrollbar bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-sm" dir="ltr">
          {IC_FILTERS.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={() => setSelectedIc(ic)}
              className={`type-control px-2.5 py-1.5 font-mono rounded-[2px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedIc === ic
                  ? 'bg-slate-900 text-amber-400 dark:bg-slate-800 dark:text-amber-400 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {ic}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-auto">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute start-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? 'ابحث باسم الشبكة أو الطرف...' : 'Search net name or pin...'}
            className="ps-8 pe-3 py-1.5 w-full sm:w-60 rounded-sm bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-amber-600 dark:focus:border-amber-500"
          />
        </div>
      </div>

      {/* Hairline Sticky-Header Netlist Table (Strictly LTR technical table) */}
      <div className="overflow-x-auto border-y border-slate-200 dark:border-slate-800/90 bg-white dark:bg-transparent rounded-xs" dir="ltr">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 bg-slate-50/95 dark:bg-[#0D1119]/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
            <tr className="type-micro text-slate-600 dark:text-slate-400">
              <th className="py-3 ps-2 pe-4 font-medium whitespace-nowrap">IC / Device</th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">Pin #</th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">Pin Name</th>
              <th className="py-3 px-4 font-medium whitespace-nowrap">Net Name</th>
              <th className="py-3 px-4 font-medium">Connected To</th>
              <th className="py-3 ps-4 pe-2 font-medium">Function / Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/70">
            {filtered.map((row, idx) => (
              <tr key={`${row.ic}-${row.pin}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/35 transition-colors">
                <td className="py-2.5 ps-2 pe-4 whitespace-nowrap font-mono">
                  <span className="font-semibold text-amber-700 dark:text-amber-400">{row.ic}</span>
                  <span className="hairline-sep mx-2" aria-hidden="true" />
                  <span className="text-slate-500 dark:text-slate-400 text-[11px]">{row.icPart}</span>
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900 dark:text-slate-200 whitespace-nowrap">{row.pin}</td>
                <td className="py-2.5 px-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">{row.pinName}</td>
                <td className="py-2.5 px-4 font-mono font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">{row.net}</td>
                <td className="py-2.5 px-4 font-mono text-slate-800 dark:text-slate-200">{row.connectedTo}</td>
                <td className="py-2.5 ps-4 pe-2 text-slate-600 dark:text-slate-400 leading-relaxed">{row.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
