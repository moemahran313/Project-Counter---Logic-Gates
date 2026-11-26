import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { BOM_ITEMS, BomItem, generateBomCsv } from '../data/hardwareData';

const CATEGORIES: Array<'All' | BomItem['category']> = [
  'All',
  'IC',
  'Display & LED',
  'Resistor',
  'Capacitor',
  'Switch & Control',
  'Diode & Power',
];

export const BomView: React.FC = () => {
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
    <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">Bill of Materials (BOM)</h1>
          <p className="mt-1 text-sm text-slate-400">
            Production-ready discrete 5V 74HC CMOS parts list with exact quantities, packages, and decoupling capacitors.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download BOM CSV
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111620] border border-slate-800 rounded-md">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter designator or part..."
              className="pl-8 pr-3 py-1.5 w-60 rounded-md bg-[#111620] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
            {filtered.length} line items · {totalParts} components
          </span>
        </div>
      </div>

      {/* BOM Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#111620]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0D1119] text-slate-400 font-medium">
              <th className="py-3 px-4 whitespace-nowrap">Designators</th>
              <th className="py-3 px-4 whitespace-nowrap">Part Number</th>
              <th className="py-3 px-4 whitespace-nowrap">Value / Specification</th>
              <th className="py-3 px-4 whitespace-nowrap">Package</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Qty</th>
              <th className="py-3 px-4">Engineering Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                <td className="py-3 px-4 font-mono font-semibold text-amber-400 whitespace-nowrap">
                  {item.designators}
                </td>
                <td className="py-3 px-4 font-mono font-medium text-slate-100 whitespace-nowrap">
                  {item.partNumber}
                </td>
                <td className="py-3 px-4 text-slate-300">{item.valueSpec}</td>
                <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">{item.packageType}</td>
                <td className="py-3 px-4 font-mono font-semibold tabular-nums text-right text-slate-100">
                  {item.qty}
                </td>
                <td className="py-3 px-4 text-slate-400">{item.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
