import React, { useMemo, useRef, useState } from 'react';
import {
  Clock,
  Download,
  FileUp,
  Search,
  Trash2,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { SavedEstimate } from '../types';
import { formatCurrency, formatDateTime, formatInteger } from '../utils/format';

interface HistoryDrawerProps {
  open: boolean;
  onClose: () => void;
  estimates: SavedEstimate[];
  onLoad: (estimate: SavedEstimate) => void;
  onDelete: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  open,
  onClose,
  estimates,
  onLoad,
  onDelete,
  onExportBackup,
  onImportBackup,
}) => {
  const [query, setQuery] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return estimates;
    return estimates.filter(
      (e) =>
        e.summary.description.toLowerCase().includes(q) ||
        e.referenceNo.toLowerCase().includes(q) ||
        e.input.articleType.toLowerCase().includes(q) ||
        e.input.gemType.toLowerCase().includes(q)
    );
  }, [estimates, query]);

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-stone-950/40 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl border-l border-stone-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-stone-900">
                Saved Costing History
              </h2>
              <p className="text-xs text-stone-500">
                {estimates.length} saved offline on this device
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg p-1.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
            aria-label="Close history"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search + Backup bar */}
        <div className="border-b border-stone-200 bg-stone-50/70 p-4 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by article, gem, or ref #..."
              className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 outline-none focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100"
            >
              <Download className="h-3.5 w-3.5" />
              Export Backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100"
            >
              <FileUp className="h-3.5 w-3.5" />
              Import Backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportBackup(file);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Clock className="h-9 w-9 text-stone-300 mb-3" />
              <p className="text-sm font-medium text-stone-700">
                {estimates.length === 0
                  ? 'No saved estimates yet'
                  : 'No matching estimates'}
              </p>
              <p className="mt-1 text-xs text-stone-500 max-w-xs">
                Click &ldquo;Save&rdquo; in the toolbar to store any costing sheet
                locally for quick future reference.
              </p>
            </div>
          ) : (
            filtered.map((est) => (
              <div
                key={est.id}
                className="group rounded-xl border border-stone-200 bg-white p-3.5 transition-all hover:border-amber-700/40 hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          est.summary.mode === 'gold'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {est.summary.mode}
                      </span>
                      <span className="font-mono text-xs text-stone-500">
                        {est.referenceNo}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-stone-900">
                      {est.summary.description || est.input.articleType}
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {formatDateTime(est.savedAt)} •{' '}
                      {formatInteger(est.summary.numberOfArticles)} article(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete(est.id)}
                    className="cursor-pointer rounded-md p-1 text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    title="Delete saved estimate"
                    aria-label="Delete saved estimate"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-stone-50 p-2.5 text-xs tabular-nums">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-stone-500">
                      Lot w/ Profit
                    </div>
                    <div className="font-mono font-semibold text-stone-900">
                      Rs. {formatCurrency(est.summary.costWithProfit, 0)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-stone-500">
                      Each Selling
                    </div>
                    <div className="font-mono font-semibold text-amber-800">
                      Rs. {formatCurrency(est.summary.eachArticleCostWithProfit, 0)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onLoad(est);
                    onClose();
                  }}
                  className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-stone-800"
                >
                  Open in Calculator
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
