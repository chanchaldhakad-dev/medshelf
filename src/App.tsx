import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';
import {
  type ActiveTab,
  type DistrictBlock,
  type Medicine,
  type ToastMessage,
  type UsageEntry,
} from './types';
import {createAlirajpurMedicines} from './data/alirajpurMedicines';
import {loadAppState, saveAppState, type LoadedState} from './utils/storage';
import {formatNumber, generateId, getRemainingStock} from './utils/formatters';
import {Header} from './components/Header';
import {DashboardSummary} from './components/DashboardSummary';
import {InventoryView, type StatusFilter} from './components/InventoryView';
import {UsageHistoryView} from './components/UsageHistoryView';
import {ReportsView} from './components/ReportsView';
import {
  MedicineFormModal,
  type MedicineFormValues,
} from './components/modals/MedicineFormModal';
import {RestockModal} from './components/modals/RestockModal';
import {LogUsageModal, type LogUsageValues} from './components/modals/LogUsageModal';
import {ConfirmModal} from './components/modals/ConfirmModal';

type ActiveModal =
  | {type: 'add-medicine'}
  | {type: 'edit-medicine'; medicine: Medicine}
  | {type: 'restock'; medicine: Medicine}
  | {type: 'log-usage'; medicineId?: string}
  | {type: 'confirm-delete-medicine'; medicine: Medicine}
  | {type: 'confirm-undo-usage'; entry: UsageEntry}
  | {type: 'confirm-clear-sample'}
  | {type: 'confirm-reset-all'}
  | {type: 'confirm-restore'; backup: LoadedState}
  | null;

export default function App() {
  const initialState = useMemo(() => loadAppState(), []);
  const [medicines, setMedicines] = useState<Medicine[]>(initialState.medicines);
  const [usageLogs, setUsageLogs] = useState<UsageEntry[]>(initialState.usageLogs);
  const [activeTab, setActiveTab] = useState<ActiveTab>('inventory');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);
  const toastTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const result = saveAppState(medicines, usageLogs);
    setStorageError(result.ok ? null : (result.error ?? 'Could not save data on this device.'));
  }, [medicines, usageLogs]);

  useEffect(() => {
    return () => {
      for (const timer of toastTimersRef.current) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-2), {id, type, text}]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
    toastTimersRef.current.push(timer);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const hasSampleData = useMemo(
    () => medicines.some((m) => m.isSample) || usageLogs.some((l) => l.isSample),
    [medicines, usageLogs],
  );

  const personSuggestions = useMemo(() => {
    const counts = new Map<string, {name: string; lastUsed: string}>();
    for (const log of usageLogs) {
      const key = log.usedBy.toLowerCase();
      const existing = counts.get(key);
      if (!existing || log.usedAt > existing.lastUsed) {
        counts.set(key, {name: log.usedBy, lastUsed: log.usedAt});
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.lastUsed.localeCompare(a.lastUsed))
      .map((item) => item.name);
  }, [usageLogs]);

  const handleAddMedicine = (values: MedicineFormValues) => {
    const now = new Date().toISOString();
    const newMed: Medicine = {
      id: generateId('med'),
      name: values.name,
      category: values.category,
      totalStock: values.totalStock,
      usedQuantity: 0,
      lowStockThreshold: values.lowStockThreshold,
      expiryDate: values.expiryDate,
      ...(values.blockStocks ? {blockStocks: values.blockStocks} : {}),
      note: values.note,
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };
    setMedicines((prev) => [newMed, ...prev]);
    setActiveModal(null);
    notify('success', `Added ${newMed.name} (${formatNumber(newMed.totalStock)} units).`);
  };

  const handleEditMedicine = (medicineId: string, values: MedicineFormValues) => {
    const now = new Date().toISOString();
    setMedicines((prev) =>
      prev.map((med) =>
        med.id === medicineId
          ? {
              ...med,
              name: values.name,
              category: values.category,
              totalStock: values.totalStock,
              lowStockThreshold: values.lowStockThreshold,
              expiryDate: values.expiryDate,
              blockStocks: values.blockStocks,
              note: values.note,
              isSample: false,
              updatedAt: now,
            }
          : med,
      ),
    );
    // Keep historical logs in sync with renamed medicine
    setUsageLogs((prev) =>
      prev.map((log) =>
        log.medicineId === medicineId ? {...log, medicineName: values.name} : log,
      ),
    );
    setActiveModal(null);
    notify('success', `Updated ${values.name}.`);
  };

  const handleRestockMedicine = (
    medicine: Medicine,
    quantityToAdd: number,
    newExpiryDate?: string,
    block?: DistrictBlock,
  ) => {
    const now = new Date().toISOString();
    setMedicines((prev) =>
      prev.map((med) => {
        if (med.id !== medicine.id) return med;
        const nextBlockStocks = block
          ? {
              ...(med.blockStocks ?? {}),
              [block]: (med.blockStocks?.[block] ?? 0) + quantityToAdd,
            }
          : med.blockStocks;
        return {
          ...med,
          totalStock: med.totalStock + quantityToAdd,
          expiryDate: newExpiryDate !== undefined ? newExpiryDate : med.expiryDate,
          ...(nextBlockStocks ? {blockStocks: nextBlockStocks} : {}),
          updatedAt: now,
        };
      }),
    );
    setActiveModal(null);
    const updatedRemaining = getRemainingStock(medicine) + quantityToAdd;
    notify(
      'success',
      block
        ? `Restocked ${medicine.name} in ${block} by +${formatNumber(quantityToAdd)} (${formatNumber(updatedRemaining)} left).`
        : `Restocked ${medicine.name} by +${formatNumber(quantityToAdd)} (${formatNumber(updatedRemaining)} left).`,
    );
  };

  const handleLogUsage = (values: LogUsageValues) => {
    const targetMed = medicines.find((m) => m.id === values.medicineId);
    if (!targetMed) {
      notify('error', 'Selected medicine could not be found.');
      return;
    }

    const available = getRemainingStock(targetMed);
    if (values.quantity > available) {
      notify(
        'error',
        `Only ${formatNumber(available)} units left for ${targetMed.name}.`,
      );
      return;
    }

    const now = new Date().toISOString();
    const newEntry: UsageEntry = {
      id: generateId('log'),
      medicineId: targetMed.id,
      medicineName: targetMed.name,
      quantity: values.quantity,
      usedBy: values.usedBy,
      usedAt: values.usedAt,
      ...(values.block ? {block: values.block} : {}),
      note: values.note,
      isSample: false,
      createdAt: now,
    };

    setMedicines((prev) =>
      prev.map((med) =>
        med.id === targetMed.id
          ? {
              ...med,
              usedQuantity: med.usedQuantity + values.quantity,
              updatedAt: now,
            }
          : med,
      ),
    );
    setUsageLogs((prev) => [newEntry, ...prev]);
    setActiveModal(null);
    notify(
      'success',
      `Logged ${formatNumber(values.quantity)} ${targetMed.name} for ${values.usedBy}.`,
    );
  };

  const handleDeleteMedicine = (medicine: Medicine) => {
    setMedicines((prev) => prev.filter((m) => m.id !== medicine.id));
    setActiveModal(null);
    notify('info', `Deleted ${medicine.name} from inventory.`);
  };

  const handleUndoUsageEntry = (entry: UsageEntry) => {
    const linkedExists = medicines.some((m) => m.id === entry.medicineId);
    setUsageLogs((prev) => prev.filter((l) => l.id !== entry.id));

    if (linkedExists) {
      const now = new Date().toISOString();
      setMedicines((prev) =>
        prev.map((med) =>
          med.id === entry.medicineId
            ? {
                ...med,
                usedQuantity: Math.max(0, med.usedQuantity - entry.quantity),
                updatedAt: now,
              }
            : med,
        ),
      );
      notify(
        'success',
        `Undid entry and restored ${formatNumber(entry.quantity)} units to ${entry.medicineName}.`,
      );
    } else {
      notify('info', `Removed usage entry for ${entry.medicineName}.`);
    }
    setActiveModal(null);
  };

  const handleClearSampleData = () => {
    setMedicines((prev) => prev.filter((m) => !m.isSample));
    setUsageLogs((prev) => prev.filter((l) => !l.isSample));
    setStatusFilter('All');
    setActiveModal(null);
    notify('info', 'Sample data cleared.');
  };

  const handleLoadAlirajpurData = () => {
    const alirajpurMeds = createAlirajpurMedicines();
    setMedicines((prev) => {
      const existingIds = new Set(prev.map((m) => m.id));
      const existingNames = new Set(prev.map((m) => m.name.trim().toLowerCase()));
      return [
        ...prev,
        ...alirajpurMeds.filter(
          (m) => !existingIds.has(m.id) && !existingNames.has(m.name.trim().toLowerCase()),
        ),
      ];
    });
    notify('success', 'Loaded District Alirajpur medicine list (139 items).');
  };

  const handleResetAllData = () => {
    setMedicines([]);
    setUsageLogs([]);
    setStatusFilter('All');
    setActiveModal(null);
    notify('info', 'All inventory and usage data cleared.');
  };

  const handleRestoreBackup = (backup: LoadedState) => {
    setMedicines(backup.medicines);
    setUsageLogs(backup.usageLogs);
    setStatusFilter('All');
    setActiveModal(null);
    notify(
      'success',
      `Restored ${formatNumber(backup.medicines.length)} medicines and ${formatNumber(backup.usageLogs.length)} usage entries.`,
    );
  };

  const handleFilterAlertsFromSummary = () => {
    setActiveTab('inventory');
    setStatusFilter('Needs Attention');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenLogUsage={() => setActiveModal({type: 'log-usage'})}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {storageError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
            <span>{storageError}</span>
          </div>
        )}
        {activeTab === 'inventory' && (
          <>
            <DashboardSummary
              medicines={medicines}
              onFilterAlerts={handleFilterAlertsFromSummary}
            />
            <InventoryView
              medicines={medicines}
              hasSampleData={hasSampleData}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onAddMedicine={() => setActiveModal({type: 'add-medicine'})}
              onEditMedicine={(medicine) =>
                setActiveModal({type: 'edit-medicine', medicine})
              }
              onRestockMedicine={(medicine) =>
                setActiveModal({type: 'restock', medicine})
              }
              onLogUsage={(medicine) =>
                setActiveModal({type: 'log-usage', medicineId: medicine.id})
              }
              onDeleteMedicine={(medicine) =>
                setActiveModal({type: 'confirm-delete-medicine', medicine})
              }
              onClearSampleData={() => setActiveModal({type: 'confirm-clear-sample'})}
              onLoadSampleData={handleLoadAlirajpurData}
            />
          </>
        )}

        {activeTab === 'history' && (
          <UsageHistoryView
            usageLogs={usageLogs}
            medicines={medicines}
            onOpenLogUsage={() => setActiveModal({type: 'log-usage'})}
            onUndoEntry={(entry) =>
              setActiveModal({type: 'confirm-undo-usage', entry})
            }
          />
        )}

        {activeTab === 'reports' && (
          <ReportsView
            medicines={medicines}
            usageLogs={usageLogs}
            hasSampleData={hasSampleData}
            onRestockMedicine={(medicine) =>
              setActiveModal({type: 'restock', medicine})
            }
            onRequestRestore={(backup) =>
              setActiveModal({type: 'confirm-restore', backup})
            }
            onClearSampleData={() => setActiveModal({type: 'confirm-clear-sample'})}
            onResetAllData={() => setActiveModal({type: 'confirm-reset-all'})}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>MedShelf · Local browser storage</span>
          <span>Data persists automatically on this device.</span>
        </div>
      </footer>

      {/* Active Modals */}
      {activeModal?.type === 'add-medicine' && (
        <MedicineFormModal
          mode="add"
          onSave={handleAddMedicine}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'edit-medicine' && (
        <MedicineFormModal
          mode="edit"
          initialMedicine={activeModal.medicine}
          onSave={(values) => handleEditMedicine(activeModal.medicine.id, values)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'restock' && (
        <RestockModal
          medicine={activeModal.medicine}
          onRestock={(qty, newExpiry, block) =>
            handleRestockMedicine(activeModal.medicine, qty, newExpiry, block)
          }
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'log-usage' && (
        <LogUsageModal
          medicines={medicines}
          initialMedicineId={activeModal.medicineId}
          personSuggestions={personSuggestions}
          onLog={handleLogUsage}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'confirm-delete-medicine' && (
        <ConfirmModal
          title="Delete Medicine"
          message={`Remove "${activeModal.medicine.name}" from your inventory? Any past usage logs for this medicine will remain in your Usage Log history.`}
          confirmLabel="Delete Medicine"
          variant="danger"
          onConfirm={() => handleDeleteMedicine(activeModal.medicine)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'confirm-undo-usage' && (
        <ConfirmModal
          title={
            medicines.some((m) => m.id === activeModal.entry.medicineId)
              ? 'Undo Usage Entry'
              : 'Delete Usage Entry'
          }
          message={
            medicines.some((m) => m.id === activeModal.entry.medicineId)
              ? `Remove this entry for ${formatNumber(activeModal.entry.quantity)} units of "${activeModal.entry.medicineName}" used by ${activeModal.entry.usedBy}? The quantity will be restored back to remaining stock.`
              : `Delete this historical entry for ${formatNumber(activeModal.entry.quantity)} units of "${activeModal.entry.medicineName}" used by ${activeModal.entry.usedBy}?`
          }
          confirmLabel={
            medicines.some((m) => m.id === activeModal.entry.medicineId)
              ? 'Undo & Restore'
              : 'Delete Entry'
          }
          variant="danger"
          onConfirm={() => handleUndoUsageEntry(activeModal.entry)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'confirm-clear-sample' && (
        <ConfirmModal
          title="Clear Sample Data"
          message="Remove the pre-loaded sample medicines and sample usage entries? Any medicines or logs you added yourself will be kept."
          confirmLabel="Clear Sample Data"
          variant="primary"
          onConfirm={handleClearSampleData}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'confirm-reset-all' && (
        <ConfirmModal
          title="Reset All Data"
          message="This will permanently clear all medicines and usage history stored in this browser. Consider downloading a JSON backup first."
          confirmLabel="Reset Everything"
          variant="danger"
          onConfirm={handleResetAllData}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'confirm-restore' && (
        <ConfirmModal
          title="Restore JSON Backup"
          message={`Replace your current data with ${formatNumber(activeModal.backup.medicines.length)} medicines and ${formatNumber(activeModal.backup.usageLogs.length)} usage entries from the selected backup file?`}
          confirmLabel="Restore Backup"
          variant="primary"
          onConfirm={() => handleRestoreBackup(activeModal.backup)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="animate-toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white text-sm rounded-xl shadow-lg max-w-sm sm:min-w-[260px] ml-auto"
            >
              {toast.type === 'success' && (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              )}
              {toast.type === 'error' && (
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0" aria-hidden="true" />
              )}
              {toast.type === 'info' && (
                <Info className="h-4 w-4 text-teal-300 shrink-0" aria-hidden="true" />
              )}
              <span className="flex-1 text-[13px] leading-snug">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-0.5 text-slate-400 hover:text-white rounded transition-colors shrink-0"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
