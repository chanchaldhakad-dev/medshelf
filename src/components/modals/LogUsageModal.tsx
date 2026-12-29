import {useMemo, useState, type FormEvent} from 'react';
import {AlertCircle} from 'lucide-react';
import {DISTRICT_BLOCKS, type DistrictBlock, type Medicine} from '../../types';
import {
  formatNumber,
  getCurrentDateTimeLocal,
  getRemainingStock,
} from '../../utils/formatters';
import {ModalShell} from './ModalShell';

export interface LogUsageValues {
  medicineId: string;
  quantity: number;
  usedBy: string;
  usedAt: string;
  block?: DistrictBlock;
  note: string;
}

interface LogUsageModalProps {
  medicines: Medicine[];
  initialMedicineId?: string;
  personSuggestions: string[];
  onLog: (values: LogUsageValues) => void;
  onClose: () => void;
}

export function LogUsageModal({
  medicines,
  initialMedicineId,
  personSuggestions,
  onLog,
  onClose,
}: LogUsageModalProps) {
  const defaultMedId = useMemo(() => {
    if (initialMedicineId && medicines.some((m) => m.id === initialMedicineId)) {
      return initialMedicineId;
    }
    const firstAvailable = medicines.find((m) => getRemainingStock(m) > 0);
    return firstAvailable?.id ?? medicines[0]?.id ?? '';
  }, [initialMedicineId, medicines]);

  const [medicineId, setMedicineId] = useState(defaultMedId);
  const [quantity, setQuantity] = useState('1');
  const [usedBy, setUsedBy] = useState('');
  const [usedAt, setUsedAt] = useState(getCurrentDateTimeLocal);
  const [block, setBlock] = useState<DistrictBlock | ''>('Block Jobat');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedMedicine = medicines.find((m) => m.id === medicineId);
  const available = selectedMedicine ? getRemainingStock(selectedMedicine) : 0;
  const parsedQty = Number(quantity);
  const exceedsStock =
    selectedMedicine !== undefined &&
    quantity.trim() !== '' &&
    Number.isFinite(parsedQty) &&
    parsedQty > available;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!selectedMedicine) {
      setError('Please select a medicine to log usage for.');
      return;
    }

    if (available === 0) {
      setError(`${selectedMedicine.name} is out of stock. Restock it before logging usage.`);
      return;
    }

    if (quantity.trim() === '' || !Number.isInteger(parsedQty) || parsedQty <= 0) {
      setError('Quantity used must be a whole number of at least 1.');
      return;
    }

    if (parsedQty > available) {
      setError(
        `Cannot log ${formatNumber(parsedQty)} units. Only ${formatNumber(available)} remaining for ${selectedMedicine.name}.`,
      );
      return;
    }

    const trimmedPerson = usedBy.trim();
    if (!trimmedPerson) {
      setError("Please enter the person's name who used this medicine.");
      return;
    }

    if (!usedAt) {
      setError('Please select a valid date and time.');
      return;
    }

    onLog({
      medicineId: selectedMedicine.id,
      quantity: parsedQty,
      usedBy: trimmedPerson,
      usedAt,
      block: block || undefined,
      note: note.trim(),
    });
  };

  return (
    <ModalShell
      title="Log Medicine Usage"
      description="Record who used or dispensed medicine. Remaining stock updates automatically."
      onClose={onClose}
    >
      {medicines.length === 0 ? (
        <div className="p-6 text-center space-y-4">
          <p className="text-sm text-slate-600">
            Add at least one medicine to your inventory before recording usage.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
          >
            Got it
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="usage-medicine"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Select Medicine <span className="text-red-600">*</span>
            </label>
            <select
              id="usage-medicine"
              value={medicineId}
              onChange={(e) => {
                setMedicineId(e.target.value);
                setError(null);
              }}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            >
              {medicines.map((med) => {
                const rem = getRemainingStock(med);
                return (
                  <option key={med.id} value={med.id}>
                    {med.name} ({med.category}) — {formatNumber(rem)} left
                  </option>
                );
              })}
            </select>
            {selectedMedicine && (
              <p
                className={`mt-1.5 text-xs tabular-nums ${
                  available === 0
                    ? 'text-red-700 font-medium'
                    : available <= selectedMedicine.lowStockThreshold
                      ? 'text-amber-700 font-medium'
                      : 'text-slate-500'
                }`}
              >
                {available === 0
                  ? 'Out of stock — restock this medicine before logging usage.'
                  : `${formatNumber(available)} ${available === 1 ? 'unit' : 'units'} available`}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="usage-qty"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Quantity Used <span className="text-red-600">*</span>
              </label>
              <input
                id="usage-qty"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={quantity}
                onChange={(e) => {
                  setQuantity(e.target.value);
                  setError(null);
                }}
                className={`w-full h-10 px-3 font-mono text-sm bg-white border rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                  exceedsStock
                    ? 'border-red-300 focus:ring-red-500/30 focus:border-red-500'
                    : 'border-slate-200 focus:ring-teal-600/30 focus:border-teal-600'
                }`}
              />
              {exceedsStock && (
                <p className="mt-1 text-xs font-medium text-red-700 tabular-nums">
                  Exceeds available stock ({formatNumber(available)} left).
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="usage-datetime"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Date &amp; Time <span className="text-red-600">*</span>
              </label>
              <input
                id="usage-datetime"
                type="datetime-local"
                value={usedAt}
                onChange={(e) => setUsedAt(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="usage-person"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Used By (Person&apos;s Name) <span className="text-red-600">*</span>
            </label>
            <input
              id="usage-person"
              type="text"
              list="person-name-suggestions"
              autoFocus={available > 0}
              value={usedBy}
              onChange={(e) => {
                setUsedBy(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Rahul Sharma"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
            <datalist id="person-name-suggestions">
              {personSuggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>

            {personSuggestions.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {personSuggestions.slice(0, 6).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setUsedBy(name);
                      setError(null);
                    }}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                      usedBy === name
                        ? 'bg-teal-50 border-teal-300 text-teal-800 font-medium'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="usage-block"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Block (Optional)
            </label>
            <select
              id="usage-block"
              value={block}
              onChange={(e) => setBlock(e.target.value as DistrictBlock | '')}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            >
              <option value="">General / Unspecified</option>
              {DISTRICT_BLOCKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="usage-note"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Optional Note / Reason
            </label>
            <input
              id="usage-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Fever, outpatient prescription, or kit refill"
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={available === 0}
              className="h-10 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              Record Usage
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
