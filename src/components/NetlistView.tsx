import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, Search } from 'lucide-react';
import { NETLIST_PINS, generateNetlistText } from '../data/hardwareData';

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

export const NetlistView: React.FC = () => {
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
    <div className="max-w-[1360px] mx-auto px-6 py-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-semibold text-slate-100">Pin-by-Pin Hardware Netlist</h1>
          <p className="mt-1 text-sm text-slate-400">
            Exact pin numbers and net interconnections for breadboard assembly or schematic capture in KiCad / EasyEDA.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[#111620] border border-slate-700 text-slate-200 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Netlist' : 'Copy Text'}
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Netlist TXT
          </button>
        </div>
      </div>

      {/* IC Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111620] border border-slate-800 rounded-md">
          {IC_FILTERS.map((ic) => (
            <button
              key={ic}
              type="button"
              onClick={() => setSelectedIc(ic)}
              className={`px-2.5 py-1.5 text-xs font-mono font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedIc === ic
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {ic}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search net name or pin..."
            className="pl-8 pr-3 py-1.5 w-60 rounded-md bg-[#111620] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Netlist Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#111620]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0D1119] text-slate-400 font-medium">
              <th className="py-3 px-4 whitespace-nowrap">IC / Device</th>
              <th className="py-3 px-4 whitespace-nowrap">Pin #</th>
              <th className="py-3 px-4 whitespace-nowrap">Pin Name</th>
              <th className="py-3 px-4 whitespace-nowrap">Net Name</th>
              <th className="py-3 px-4">Connected To</th>
              <th className="py-3 px-4">Function / Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.map((row, idx) => (
              <tr key={`${row.ic}-${row.pin}-${idx}`} className="hover:bg-slate-800/30 transition-colors">
                <td className="py-2.5 px-4 whitespace-nowrap">
                  <span className="font-mono font-semibold text-amber-400">{row.ic}</span>
                  <span className="ml-2 text-slate-500 font-mono text-[11px]">{row.icPart}</span>
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-200 whitespace-nowrap">{row.pin}</td>
                <td className="py-2.5 px-4 font-mono text-slate-300 whitespace-nowrap">{row.pinName}</td>
                <td className="py-2.5 px-4 font-mono font-semibold text-sky-300 whitespace-nowrap">{row.net}</td>
                <td className="py-2.5 px-4 font-mono text-slate-200">{row.connectedTo}</td>
                <td className="py-2.5 px-4 text-slate-400">{row.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
