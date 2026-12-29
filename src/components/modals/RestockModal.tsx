import {useState, type FormEvent} from 'react';
import {DISTRICT_BLOCKS, type DistrictBlock, type Medicine} from '../../types';
import {formatNumber, getRemainingStock} from '../../utils/formatters';
import {ModalShell} from './ModalShell';

interface RestockModalProps {
  medicine: Medicine;
  onRestock: (quantityToAdd: number, newExpiryDate?: string, block?: DistrictBlock) => void;
  onClose: () => void;
}

const QUICK_ADD_OPTIONS = [5, 10, 20, 50];

export function RestockModal({medicine, onRestock, onClose}: RestockModalProps) {
  const [quantityToAdd, setQuantityToAdd] = useState('10');
  const [expiryDate, setExpiryDate] = useState(medicine.expiryDate);
  const [block, setBlock] = useState<DistrictBlock | ''>('Block Jobat');
  const [error, setError] = useState<string | null>(null);

  const currentRemaining = getRemainingStock(medicine);
  const parsedAdd = Number(quantityToAdd);
  const isValidPreview = Number.isInteger(parsedAdd) && parsedAdd > 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (quantityToAdd.trim() === '' || !Number.isInteger(parsedAdd) || parsedAdd <= 0) {
      setError('Please enter a whole number greater than 0 to add.');
      return;
    }

    onRestock(parsedAdd, expiryDate, block || undefined);
  };

  return (
    <ModalShell
      title={`Restock ${medicine.name}`}
      description={`${medicine.category} · Currently ${formatNumber(currentRemaining)} remaining`}
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {error && (
          <div
            role="alert"
            className="px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-center">
          <div>
            <p className="text-[11px] text-slate-500">Current Total</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-800 tabular-nums">
              {formatNumber(medicine.totalStock)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Used</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-slate-800 tabular-nums">
              {formatNumber(medicine.usedQuantity)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500">Remaining</p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-teal-800 tabular-nums">
              {formatNumber(currentRemaining)}
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="restock-qty"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Quantity to Add <span className="text-red-600">*</span>
          </label>
          <input
            id="restock-qty"
            type="number"
            autoFocus
            min={1}
            step={1}
            inputMode="numeric"
            value={quantityToAdd}
            onChange={(e) => setQuantityToAdd(e.target.value)}
            className="w-full h-10 px-3 font-mono text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {QUICK_ADD_OPTIONS.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => {
                  setQuantityToAdd(String(amount));
                  setError(null);
                }}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md border transition-colors ${
                  quantityToAdd === String(amount)
                    ? 'bg-teal-50 border-teal-300 text-teal-800'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                +{amount}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="restock-block"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Add to Block (Optional)
          </label>
          <select
            id="restock-block"
            value={block}
            onChange={(e) => setBlock(e.target.value as DistrictBlock | '')}
            className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          >
            <option value="">General (no block)</option>
            {DISTRICT_BLOCKS.map((b) => (
              <option key={b} value={b}>
                {b} ({formatNumber(medicine.blockStocks?.[b] ?? 0)} currently)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="restock-expiry"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            Updated Expiry Date (Optional)
          </label>
          <input
            id="restock-expiry"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
        </div>

        {isValidPreview && (
          <p className="text-xs text-slate-600 tabular-nums">
            After restock: <span className="font-mono font-semibold text-slate-900">{formatNumber(medicine.totalStock + parsedAdd)}</span> total ·{' '}
            <span className="font-mono font-semibold text-teal-800">{formatNumber(currentRemaining + parsedAdd)}</span> remaining
          </p>
        )}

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
            className="h-10 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
          >
            Add Stock
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
