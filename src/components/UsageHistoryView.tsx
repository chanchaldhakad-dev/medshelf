import {useMemo, useState} from 'react';
import {Plus, RotateCcw, Search, Undo2} from 'lucide-react';
import {DISTRICT_BLOCKS, type DistrictBlock, type Medicine, type UsageEntry} from '../types';
import {formatDateTime, formatNumber} from '../utils/formatters';
import {getShortBlockName} from '../utils/storage';

interface UsageHistoryViewProps {
  usageLogs: UsageEntry[];
  medicines: Medicine[];
  onOpenLogUsage: () => void;
  onUndoEntry: (entry: UsageEntry) => void;
}

export function UsageHistoryView({
  usageLogs,
  medicines,
  onOpenLogUsage,
  onUndoEntry,
}: UsageHistoryViewProps) {
  const [personFilter, setPersonFilter] = useState('');
  const [medicineFilter, setMedicineFilter] = useState('All');
  const [blockFilter, setBlockFilter] = useState<DistrictBlock | 'All'>('All');
  const [dateFilter, setDateFilter] = useState('');

  const medicineNameOptions = useMemo(() => {
    const names = new Set<string>();
    for (const m of medicines) names.add(m.name);
    for (const l of usageLogs) names.add(l.medicineName);
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [medicines, usageLogs]);

  const personSuggestions = useMemo(() => {
    const people = new Set<string>();
    for (const l of usageLogs) people.add(l.usedBy);
    return Array.from(people).sort((a, b) => a.localeCompare(b));
  }, [usageLogs]);

  const medicineExistsMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const m of medicines) map.set(m.id, true);
    return map;
  }, [medicines]);

  const sortedAndFiltered = useMemo(() => {
    const personQuery = personFilter.trim().toLowerCase();

    return [...usageLogs]
      .sort((a, b) => b.usedAt.localeCompare(a.usedAt) || b.createdAt.localeCompare(a.createdAt))
      .filter((entry) => {
        if (personQuery && !entry.usedBy.toLowerCase().includes(personQuery)) {
          return false;
        }
        if (medicineFilter !== 'All' && entry.medicineName !== medicineFilter) {
          return false;
        }
        if (blockFilter !== 'All' && entry.block !== blockFilter) {
          return false;
        }
        if (dateFilter && !entry.usedAt.startsWith(dateFilter)) {
          return false;
        }
        return true;
      });
  }, [usageLogs, personFilter, medicineFilter, blockFilter, dateFilter]);

  const filteredTotalUnits = useMemo(
    () => sortedAndFiltered.reduce((sum, entry) => sum + entry.quantity, 0),
    [sortedAndFiltered],
  );

  const hasFilters =
    personFilter.trim() !== '' ||
    medicineFilter !== 'All' ||
    blockFilter !== 'All' ||
    dateFilter !== '';

  const resetFilters = () => {
    setPersonFilter('');
    setMedicineFilter('All');
    setBlockFilter('All');
    setDateFilter('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900">
            Usage History Log
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Chronological record of dispensed medicines. Undo any wrong entry to restore its stock.
          </p>
        </div>
        {usageLogs.length > 0 && (
          <p className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
            {formatNumber(sortedAndFiltered.length)}{' '}
            {sortedAndFiltered.length === 1 ? 'entry' : 'entries'} ·{' '}
            <span className="font-semibold text-slate-900">
              {formatNumber(filteredTotalUnits)}
            </span>{' '}
            units dispensed
          </p>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Filters */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="relative flex-1 max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              list="history-person-suggestions"
              value={personFilter}
              onChange={(e) => setPersonFilter(e.target.value)}
              placeholder="Filter by person name..."
              aria-label="Filter by person name"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
            <datalist id="history-person-suggestions">
              {personSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-2.5">
            <select
              value={medicineFilter}
              onChange={(e) => setMedicineFilter(e.target.value)}
              aria-label="Filter by medicine name"
              className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            >
              <option value="All">All Medicines</option>
              {medicineNameOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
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

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by date"
              className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Empty states */}
        {usageLogs.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              No usage entries recorded yet
            </p>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              Log whenever someone takes or dispenses medicine to keep stock accurate and build a
              complete audit trail.
            </p>
            <button
              type="button"
              onClick={onOpenLogUsage}
              disabled={medicines.length === 0}
              className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Log First Usage</span>
            </button>
          </div>
        ) : sortedAndFiltered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              No entries match your filters
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Clear the person, medicine, or date filter to view all usage records.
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
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-5 pr-3">Date &amp; Time</th>
                    <th className="py-3 px-3">Medicine</th>
                    <th className="py-3 px-3 text-right">Quantity</th>
                    <th className="py-3 px-3">Used By</th>
                    <th className="py-3 px-3">Note / Reason</th>
                    <th className="py-3 pl-3 pr-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sortedAndFiltered.map((entry) => {
                    const {date, time} = formatDateTime(entry.usedAt);
                    const medStillExists = medicineExistsMap.has(entry.medicineId);

                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                          <div className="font-mono text-[12px] text-slate-800 tabular-nums">
                            {date}
                          </div>
                          {time && (
                            <div className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                              {time}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-medium text-slate-900">{entry.medicineName}</div>
                          {entry.block && (
                            <span className="inline-flex items-center mt-1 px-1.5 py-0.5 rounded text-[11px] bg-teal-50 text-teal-800 font-medium">
                              {getShortBlockName(entry.block)}
                            </span>
                          )}
                          {!medStillExists && (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Removed from inventory
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-[13px] font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          -{formatNumber(entry.quantity)}
                        </td>
                        <td className="py-3.5 px-3 text-slate-800 whitespace-nowrap">
                          {entry.usedBy}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 max-w-xs">
                          {entry.note ? (
                            <span className="line-clamp-2">{entry.note}</span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onUndoEntry(entry)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{medStillExists ? 'Undo' : 'Delete'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile List */}
            <div className="md:hidden divide-y divide-slate-200">
              {sortedAndFiltered.map((entry) => {
                const {date, time} = formatDateTime(entry.usedAt);
                const medStillExists = medicineExistsMap.has(entry.medicineId);

                return (
                  <div key={entry.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-semibold text-slate-900 leading-snug">
                          {entry.medicineName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {date}
                          {time ? ` · ${time}` : ''}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums shrink-0">
                        -{formatNumber(entry.quantity)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="text-slate-500">Used by:</span>
                      <span className="font-medium text-slate-800">{entry.usedBy}</span>
                      {entry.block && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] bg-teal-50 text-teal-800 font-medium">
                          {getShortBlockName(entry.block)}
                        </span>
                      )}
                      {!medStillExists && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-400">Item removed</span>
                        </>
                      )}
                    </div>

                    {entry.note && <p className="text-xs text-slate-600">{entry.note}</p>}

                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => onUndoEntry(entry)}
                        className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-600 border border-slate-200 hover:text-red-700 hover:border-red-200 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{medStillExists ? 'Undo & Restore Stock' : 'Delete Entry'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
