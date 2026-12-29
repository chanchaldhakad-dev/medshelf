import {useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  PackagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DISTRICT_BLOCKS,
  MEDICINE_CATEGORIES,
  type DistrictBlock,
  type Medicine,
  type SortDirection,
  type SortField,
  type StockStatus,
} from '../types';
import {getShortBlockName} from '../utils/storage';
import {
  formatNumber,
  formatShortDate,
  getExpiryState,
  getRemainingStock,
  getStockStatus,
} from '../utils/formatters';
import {StatusBadge} from './StatusBadge';

export type StatusFilter = 'All' | 'Needs Attention' | StockStatus;

interface InventoryViewProps {
  medicines: Medicine[];
  hasSampleData: boolean;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  onAddMedicine: () => void;
  onEditMedicine: (medicine: Medicine) => void;
  onRestockMedicine: (medicine: Medicine) => void;
  onLogUsage: (medicine: Medicine) => void;
  onDeleteMedicine: (medicine: Medicine) => void;
  onClearSampleData: () => void;
  onLoadSampleData: () => void;
}

export function InventoryView({
  medicines,
  hasSampleData,
  statusFilter,
  onStatusFilterChange,
  onAddMedicine,
  onEditMedicine,
  onRestockMedicine,
  onLogUsage,
  onDeleteMedicine,
  onClearSampleData,
  onLoadSampleData,
}: InventoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [blockFilter, setBlockFilter] = useState<DistrictBlock | 'All'>('All');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection(field === 'used' ? 'desc' : 'asc');
    }
  };

  const filteredMedicines = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = medicines.filter((med) => {
      if (query) {
        const matchesName = med.name.toLowerCase().includes(query);
        const matchesNote = (med.note || '').toLowerCase().includes(query);
        if (!matchesName && !matchesNote) return false;
      }

      if (categoryFilter !== 'All' && med.category !== categoryFilter) {
        return false;
      }

      if (blockFilter !== 'All' && (med.blockStocks?.[blockFilter] ?? 0) <= 0) {
        return false;
      }

      if (statusFilter !== 'All') {
        const status = getStockStatus(med);
        if (statusFilter === 'Needs Attention') {
          if (status === 'In Stock') return false;
        } else if (status !== statusFilter) {
          return false;
        }
      }

      return true;
    });

    filtered.sort((a, b) => {
      const multiplier = sortDirection === 'asc' ? 1 : -1;
      switch (sortField) {
        case 'srNo': {
          const aVal = a.srNo ?? Number.MAX_SAFE_INTEGER;
          const bVal = b.srNo ?? Number.MAX_SAFE_INTEGER;
          return (aVal - bVal) * multiplier;
        }
        case 'name':
          return a.name.localeCompare(b.name) * multiplier;
        case 'category':
          return a.category.localeCompare(b.category) * multiplier;
        case 'remaining':
          return (getRemainingStock(a) - getRemainingStock(b)) * multiplier;
        case 'used':
          return (a.usedQuantity - b.usedQuantity) * multiplier;
        case 'expiryDate': {
          const aVal = a.expiryDate || '9999-12-31';
          const bVal = b.expiryDate || '9999-12-31';
          return aVal.localeCompare(bVal) * multiplier;
        }
        default:
          return 0;
      }
    });

    return filtered;
  }, [medicines, searchQuery, categoryFilter, blockFilter, statusFilter, sortField, sortDirection]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'All' ||
    blockFilter !== 'All' ||
    statusFilter !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setBlockFilter('All');
    onStatusFilterChange('All');
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
    );
  };

  return (
    <div className="space-y-4">
      {hasSampleData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 bg-teal-50/70 border border-teal-200/80 rounded-xl text-sm">
          <p className="text-teal-950">
            Sample medicines and usage records are loaded so you can explore right away.
          </p>
          <button
            type="button"
            onClick={onClearSampleData}
            className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium text-teal-800 bg-white border border-teal-200 hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Clear Sample Data
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medicine name..."
                aria-label="Search medicine name"
                className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2.5">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="h-10 px-3 py-0 leading-normal text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              >
                <option value="All">All Categories</option>
                {MEDICINE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <select
                value={blockFilter}
                onChange={(e) => setBlockFilter(e.target.value as DistrictBlock | 'All')}
                aria-label="Filter by block"
                className="h-10 px-3 py-0 leading-normal text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              >
                <option value="All">All Blocks</option>
                {DISTRICT_BLOCKS.map((block) => (
                  <option key={block} value={block}>
                    {block}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => onStatusFilterChange(e.target.value as StatusFilter)}
                aria-label="Filter by stock status"
                className="col-span-2 sm:col-span-1 h-10 px-3 py-0 leading-normal text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              >
                <option value="All">All Statuses</option>
                <option value="Needs Attention">Low &amp; Out of Stock</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onAddMedicine}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Add New Medicine</span>
            </button>
          </div>
        </div>

        {/* Empty states */}
        {medicines.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              Your medicine inventory is empty
            </p>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Add your first medicine to track stock levels, low-stock thresholds, expiry dates, and
              who used each dose.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onAddMedicine}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add First Medicine</span>
              </button>
              <button
                type="button"
                onClick={onLoadSampleData}
                className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
              >
                Load Alirajpur List (139)
              </button>
            </div>
          </div>
        ) : filteredMedicines.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              No medicines match your filters
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search term, category, or stock status filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() => handleSort('name')}
                        className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                      >
                        <span>Medicine</span>
                        {renderSortIcon('name')}
                      </button>
                    </th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort('category')}
                        className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                      >
                        <span>Category</span>
                        {renderSortIcon('category')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right">Total</th>
                    <th className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('used')}
                        className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 transition-colors ml-auto"
                      >
                        <span>Used</span>
                        {renderSortIcon('used')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('remaining')}
                        className="inline-flex items-center justify-end gap-1.5 hover:text-slate-900 transition-colors ml-auto"
                      >
                        <span>Remaining</span>
                        {renderSortIcon('remaining')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right">Threshold</th>
                    <th className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => handleSort('expiryDate')}
                        className="inline-flex items-center gap-1.5 hover:text-slate-900 transition-colors"
                      >
                        <span>Expiry</span>
                        {renderSortIcon('expiryDate')}
                      </button>
                    </th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredMedicines.map((med) => {
                    const remaining = getRemainingStock(med);
                    const status = getStockStatus(med);
                    const expiryState = getExpiryState(med.expiryDate);

                    return (
                      <tr
                        key={med.id}
                        className="hover:bg-slate-50/70 transition-colors align-middle"
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <div className="font-medium text-slate-900">{med.name}</div>
                          {med.note && (
                            <div className="text-xs text-slate-500 mt-0.5 max-w-xs truncate">
                              {med.note}
                            </div>
                          )}
                          {med.blockStocks && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {DISTRICT_BLOCKS.filter((b) => (med.blockStocks?.[b] ?? 0) > 0).map(
                                (b) => (
                                  <span
                                    key={b}
                                    className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums ${
                                      blockFilter === b
                                        ? 'bg-teal-100 text-teal-900 font-medium'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {getShortBlockName(b)}: {formatNumber(med.blockStocks?.[b] ?? 0)}
                                  </span>
                                ),
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {med.category}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[13px] text-slate-600 tabular-nums whitespace-nowrap">
                          {formatNumber(med.totalStock)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[13px] text-slate-600 tabular-nums whitespace-nowrap">
                          {formatNumber(med.usedQuantity)}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap ${
                            status === 'Out of Stock'
                              ? 'text-red-700'
                              : status === 'Low Stock'
                                ? 'text-amber-700'
                                : 'text-slate-900'
                          }`}
                        >
                          {formatNumber(remaining)}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[13px] text-slate-500 tabular-nums whitespace-nowrap">
                          {formatNumber(med.lowStockThreshold)}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="font-mono text-[12px] text-slate-700 tabular-nums">
                            {formatShortDate(med.expiryDate)}
                          </div>
                          {expiryState === 'expired' && (
                            <div className="text-[11px] font-medium text-red-700 mt-0.5">
                              Expired
                            </div>
                          )}
                          {expiryState === 'soon' && (
                            <div className="text-[11px] font-medium text-amber-700 mt-0.5">
                              Expiring soon
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge status={status} />
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onLogUsage(med)}
                              disabled={remaining === 0}
                              title={remaining === 0 ? 'Out of stock' : `Log usage for ${med.name}`}
                              className="px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 disabled:text-slate-400 disabled:bg-slate-100 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
                            >
                              Log Usage
                            </button>
                            <button
                              type="button"
                              onClick={() => onRestockMedicine(med)}
                              title={`Restock ${med.name}`}
                              aria-label={`Restock ${med.name}`}
                              className="p-1.5 text-slate-600 hover:text-teal-800 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <PackagePlus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditMedicine(med)}
                              title={`Edit ${med.name}`}
                              aria-label={`Edit ${med.name}`}
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteMedicine(med)}
                              title={`Delete ${med.name}`}
                              aria-label={`Delete ${med.name}`}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet List */}
            <div className="lg:hidden divide-y divide-slate-200">
              {filteredMedicines.map((med) => {
                const remaining = getRemainingStock(med);
                const status = getStockStatus(med);
                const expiryState = getExpiryState(med.expiryDate);

                return (
                  <div key={med.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-[15px] font-semibold text-slate-900 leading-snug">
                          {med.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{med.category}</span>
                          {med.expiryDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span
                                className={`inline-flex items-center gap-1 tabular-nums ${
                                  expiryState === 'expired'
                                    ? 'text-red-700 font-medium'
                                    : expiryState === 'soon'
                                      ? 'text-amber-700 font-medium'
                                      : 'text-slate-500'
                                }`}
                              >
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                <span>
                                  Exp {formatShortDate(med.expiryDate)}
                                  {expiryState === 'expired'
                                    ? ' (Expired)'
                                    : expiryState === 'soon'
                                      ? ' (Soon)'
                                      : ''}
                                </span>
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <StatusBadge status={status} />
                    </div>

                    {med.note && <p className="text-xs text-slate-600">{med.note}</p>}

                    {med.blockStocks &&
                      DISTRICT_BLOCKS.some((b) => (med.blockStocks?.[b] ?? 0) > 0) && (
                        <div className="flex flex-wrap gap-1.5">
                          {DISTRICT_BLOCKS.filter((b) => (med.blockStocks?.[b] ?? 0) > 0).map(
                            (b) => (
                              <span
                                key={b}
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums ${
                                  blockFilter === b
                                    ? 'bg-teal-100 text-teal-900 font-medium'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {getShortBlockName(b)}: {formatNumber(med.blockStocks?.[b] ?? 0)}
                              </span>
                            ),
                          )}
                        </div>
                      )}

                    <div className="grid grid-cols-4 gap-2 pt-1 text-xs">
                      <div>
                        <p className="text-slate-500">Total</p>
                        <p className="mt-0.5 font-mono font-medium text-slate-800 tabular-nums">
                          {formatNumber(med.totalStock)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Used</p>
                        <p className="mt-0.5 font-mono font-medium text-slate-800 tabular-nums">
                          {formatNumber(med.usedQuantity)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Left</p>
                        <p
                          className={`mt-0.5 font-mono font-semibold tabular-nums ${
                            status === 'Out of Stock'
                              ? 'text-red-700'
                              : status === 'Low Stock'
                                ? 'text-amber-700'
                                : 'text-teal-800'
                          }`}
                        >
                          {formatNumber(remaining)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Alert ≤</p>
                        <p className="mt-0.5 font-mono font-medium text-slate-600 tabular-nums">
                          {formatNumber(med.lowStockThreshold)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onLogUsage(med)}
                        disabled={remaining === 0}
                        className="flex-1 h-10 px-3 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {remaining === 0 ? 'Out of Stock' : 'Log Usage'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRestockMedicine(med)}
                        aria-label={`Restock ${med.name}`}
                        className="h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <PackagePlus className="h-4 w-4" aria-hidden="true" />
                        <span>Restock</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditMedicine(med)}
                        aria-label={`Edit ${med.name}`}
                        className="h-10 w-10 inline-flex items-center justify-center text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors shrink-0"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMedicine(med)}
                        aria-label={`Delete ${med.name}`}
                        className="h-10 w-10 inline-flex items-center justify-center text-slate-500 border border-slate-200 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500 flex items-center justify-between">
              <span className="tabular-nums">
                Showing {filteredMedicines.length} of {medicines.length}{' '}
                {medicines.length === 1 ? 'medicine' : 'medicines'}
              </span>
              {(statusFilter !== 'All' || blockFilter !== 'All') && (
                <span>
                  Filtered by:{' '}
                  {[blockFilter !== 'All' ? blockFilter : null, statusFilter !== 'All' ? statusFilter : null]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
