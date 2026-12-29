import {AlertTriangle} from 'lucide-react';
import type {Medicine} from '../types';
import {formatNumber, getRemainingStock, getStockStatus} from '../utils/formatters';

interface DashboardSummaryProps {
  medicines: Medicine[];
  onFilterAlerts: () => void;
}

export function DashboardSummary({medicines, onFilterAlerts}: DashboardSummaryProps) {
  const totalUnique = medicines.length;
  const totalRemaining = medicines.reduce((sum, med) => sum + getRemainingStock(med), 0);
  const totalUsed = medicines.reduce((sum, med) => sum + med.usedQuantity, 0);

  let lowStockCount = 0;
  let outOfStockCount = 0;
  for (const med of medicines) {
    const status = getStockStatus(med);
    if (status === 'Low Stock') lowStockCount += 1;
    if (status === 'Out of Stock') outOfStockCount += 1;
  }
  const alertTotal = lowStockCount + outOfStockCount;

  return (
    <section
      aria-label="Inventory summary"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-2 lg:grid-cols-4"
    >
      <div className="p-5 sm:p-6 border-b border-r lg:border-b-0 border-slate-200">
        <p className="text-xs font-medium text-slate-500">Total Medicines</p>
        <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {formatNumber(totalUnique)}
        </p>
        <p className="mt-1 text-xs text-slate-500">Unique items tracked</p>
      </div>

      <div className="p-5 sm:p-6 border-b lg:border-b-0 lg:border-r border-slate-200">
        <p className="text-xs font-medium text-slate-500">Remaining Units</p>
        <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-teal-800 tabular-nums">
          {formatNumber(totalRemaining)}
        </p>
        <p className="mt-1 text-xs text-slate-500">Available stock left</p>
      </div>

      <div className="p-5 sm:p-6 border-r border-slate-200">
        <p className="text-xs font-medium text-slate-500">Units Used</p>
        <p className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
          {formatNumber(totalUsed)}
        </p>
        <p className="mt-1 text-xs text-slate-500">Total dispensed to date</p>
      </div>

      <button
        type="button"
        onClick={onFilterAlerts}
        disabled={alertTotal === 0}
        className={`p-5 sm:p-6 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
          alertTotal > 0 ? 'hover:bg-amber-50/50' : 'cursor-default'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500">Low Stock Alerts</p>
          {alertTotal > 0 && (
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
          )}
        </div>
        <p
          className={`mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${
            outOfStockCount > 0
              ? 'text-red-700'
              : lowStockCount > 0
                ? 'text-amber-700'
                : 'text-emerald-700'
          }`}
        >
          {formatNumber(alertTotal)}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {alertTotal === 0
            ? 'All items well stocked'
            : [
                lowStockCount > 0 ? `${lowStockCount} low` : null,
                outOfStockCount > 0 ? `${outOfStockCount} out` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
        </p>
      </button>
    </section>
  );
}
