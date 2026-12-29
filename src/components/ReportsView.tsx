import {useMemo, useRef, useState, type ChangeEvent} from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  PackagePlus,
  Trash2,
  Upload,
} from 'lucide-react';
import {DISTRICT_BLOCKS, type Medicine, type UsageEntry} from '../types';
import {formatNumber, getRemainingStock, getStockStatus} from '../utils/formatters';
import {
  exportBackupJson,
  exportInventoryToCsv,
  exportUsageLogsToCsv,
  getLastBackupAt,
  getShortBlockName,
  parseBackupJson,
  type LoadedState,
} from '../utils/storage';
import {StatusBadge} from './StatusBadge';

interface ReportsViewProps {
  medicines: Medicine[];
  usageLogs: UsageEntry[];
  hasSampleData: boolean;
  onRestockMedicine: (medicine: Medicine) => void;
  onRequestRestore: (backup: LoadedState) => void;
  onClearSampleData: () => void;
  onResetAllData: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function ReportsView({
  medicines,
  usageLogs,
  hasSampleData,
  onRestockMedicine,
  onRequestRestore,
  onClearSampleData,
  onResetAllData,
  onNotify,
}: ReportsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() => getLastBackupAt());

  const reorderItems = useMemo(() => {
    return medicines
      .filter((med) => getStockStatus(med) !== 'In Stock')
      .sort((a, b) => getRemainingStock(a) - getRemainingStock(b));
  }, [medicines]);

  const categorySummary = useMemo(() => {
    const map = new Map<string, {count: number; remaining: number; used: number}>();
    for (const med of medicines) {
      const existing = map.get(med.category) || {count: 0, remaining: 0, used: 0};
      existing.count += 1;
      existing.remaining += getRemainingStock(med);
      existing.used += med.usedQuantity;
      map.set(med.category, existing);
    }
    return Array.from(map.entries())
      .map(([category, stats]) => ({category, ...stats}))
      .sort((a, b) => b.remaining - a.remaining || a.category.localeCompare(b.category));
  }, [medicines]);

  const maxCategoryRemaining = useMemo(
    () => Math.max(1, ...categorySummary.map((item) => item.remaining)),
    [categorySummary],
  );

  const blockSummary = useMemo(() => {
    return DISTRICT_BLOCKS.map((block) => {
      let itemCount = 0;
      let totalAllocated = 0;
      for (const med of medicines) {
        const qty = med.blockStocks?.[block] ?? 0;
        if (qty > 0) {
          itemCount += 1;
          totalAllocated += qty;
        }
      }
      const usedInBlock = usageLogs
        .filter((entry) => entry.block === block)
        .reduce((sum, entry) => sum + entry.quantity, 0);
      return {block, itemCount, totalAllocated, usedInBlock};
    });
  }, [medicines, usageLogs]);

  const maxBlockAllocated = useMemo(
    () => Math.max(1, ...blockSummary.map((item) => item.totalAllocated)),
    [blockSummary],
  );

  const handleExportInventory = () => {
    exportInventoryToCsv(medicines);
    onNotify('success', `Exported ${medicines.length} medicines to CSV.`);
  };

  const handleExportUsage = () => {
    exportUsageLogsToCsv(usageLogs);
    onNotify('success', `Exported ${usageLogs.length} usage records to CSV.`);
  };

  const handleExportBackup = () => {
    const exportedAt = exportBackupJson(medicines, usageLogs);
    setLastBackupAt(exportedAt);
    onNotify('success', 'Downloaded JSON backup file.');
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setRestoreError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseBackupJson(content);
      if (!result.ok) {
        setRestoreError(result.error);
        return;
      }
      onRequestRestore(result.data);
    };
    reader.onerror = () => {
      setRestoreError('Failed to read the selected file.');
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900">
          Reports &amp; Data Backup
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Export spreadsheets for Excel or Google Sheets, and keep safe JSON backups of your data.
        </p>
      </div>

      {/* Exports & Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Export to CSV
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Download UTF-8 CSV files ready to open directly in Microsoft Excel or Google Sheets.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">Medicine Inventory</p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {formatNumber(medicines.length)}{' '}
                  {medicines.length === 1 ? 'medicine' : 'medicines'} · All 5 blocks, stock &amp; expiry
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportInventory}
                disabled={medicines.length === 0}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 disabled:bg-slate-100 disabled:text-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-t border-slate-100">
              <div>
                <p className="text-sm font-medium text-slate-900">Usage History Log</p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {formatNumber(usageLogs.length)}{' '}
                  {usageLogs.length === 1 ? 'entry' : 'entries'} · Dates, quantities, names &amp; notes
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportUsage}
                disabled={usageLogs.length === 0}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 disabled:bg-slate-100 disabled:text-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Backup &amp; Restore (JSON)
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              All records are saved automatically in this browser. Download a backup file to move
              data between devices or keep an archive.
            </p>
          </div>

          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              {lastBackupAt ? (
                <>
                  Last backup:{' '}
                  <span className="font-medium text-slate-700">
                    {new Date(lastBackupAt).toLocaleString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              ) : (
                <span className="text-amber-700 font-medium">
                  No backup downloaded yet on this device — download one regularly to keep data safe.
                </span>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Download Backup</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRestoreError(null);
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Restore from JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Restore backup JSON file"
              />
            </div>

            {restoreError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg"
              >
                {restoreError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
              {hasSampleData && (
                <button
                  type="button"
                  onClick={onClearSampleData}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 transition-colors"
                >
                  Clear Sample Data
                </button>
              )}
              <button
                type="button"
                onClick={onResetAllData}
                disabled={medicines.length === 0 && usageLogs.length === 0}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset All Data</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Block-wise Summary (District Alirajpur) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              District Alirajpur — Block Summary
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stock allocated and dispensed across all 5 blocks.
            </p>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">5 blocks</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
          {blockSummary.map((item) => {
            const widthPct = Math.round((item.totalAllocated / maxBlockAllocated) * 100);
            return (
              <div key={item.block} className="p-4 sm:p-5 space-y-2">
                <p className="text-xs font-medium text-slate-600">{getShortBlockName(item.block)}</p>
                <p className="font-display text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                  {formatNumber(item.totalAllocated)}
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {item.itemCount} {item.itemCount === 1 ? 'item' : 'items'} · {formatNumber(item.usedInBlock)} used
                </p>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all duration-300"
                    style={{width: `${item.totalAllocated === 0 ? 0 : Math.max(4, widthPct)}%`}}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Operational Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Reorder Checklist
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {reorderItems.length} {reorderItems.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          {reorderItems.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              {medicines.length === 0
                ? 'Add medicines to see reorder alerts here.'
                : 'Everything is above its low-stock threshold.'}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {reorderItems.map((med) => {
                const remaining = getRemainingStock(med);
                const status = getStockStatus(med);
                return (
                  <li
                    key={med.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{med.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <StatusBadge status={status} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatNumber(remaining)} left (alert ≤ {formatNumber(med.lowStockThreshold)})
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRestockMedicine(med)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <PackagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restock</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Stock by Category
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {categorySummary.length}{' '}
              {categorySummary.length === 1 ? 'category' : 'categories'}
            </span>
          </div>

          {categorySummary.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              Category totals will appear once medicines are added.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {categorySummary.map((item) => {
                const widthPct = Math.round((item.remaining / maxCategoryRemaining) * 100);
                return (
                  <li key={item.category} className="px-5 py-3.5 space-y-2">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-900">{item.category}</span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {formatNumber(item.count)} {item.count === 1 ? 'item' : 'items'} ·{' '}
                        <span className="font-mono font-medium text-slate-800">
                          {formatNumber(item.remaining)}
                        </span>{' '}
                        left ·{' '}
                        <span className="font-mono">{formatNumber(item.used)}</span> used
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-600 rounded-full transition-all duration-300"
                        style={{width: `${item.remaining === 0 ? 0 : Math.max(4, widthPct)}%`}}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {reorderItems.some((m) => getRemainingStock(m) === 0) && (
            <div className="px-5 py-3 bg-amber-50/60 border-t border-slate-100 flex items-center gap-2 text-xs text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>One or more medicines are completely out of stock.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
