import {useState, type FormEvent} from 'react';
import {
  DISTRICT_BLOCKS,
  MEDICINE_CATEGORIES,
  type BlockStockMap,
  type DistrictBlock,
  type Medicine,
  type MedicineCategory,
} from '../../types';
import {getShortBlockName} from '../../utils/storage';
import {ModalShell} from './ModalShell';

export interface MedicineFormValues {
  name: string;
  category: MedicineCategory;
  totalStock: number;
  lowStockThreshold: number;
  expiryDate: string;
  blockStocks?: Partial<BlockStockMap>;
  note: string;
}

interface MedicineFormModalProps {
  mode: 'add' | 'edit';
  initialMedicine?: Medicine;
  onSave: (values: MedicineFormValues) => void;
  onClose: () => void;
}

export function MedicineFormModal({
  mode,
  initialMedicine,
  onSave,
  onClose,
}: MedicineFormModalProps) {
  const [name, setName] = useState(initialMedicine?.name ?? '');
  const [category, setCategory] = useState<MedicineCategory>(initialMedicine?.category ?? 'Tablet');
  const [totalStock, setTotalStock] = useState(
    initialMedicine ? String(initialMedicine.totalStock) : '',
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    initialMedicine ? String(initialMedicine.lowStockThreshold) : '5',
  );
  const [expiryDate, setExpiryDate] = useState(initialMedicine?.expiryDate ?? '');
  const [blockInputs, setBlockInputs] = useState<Record<DistrictBlock, string>>(() => {
    const initial = {} as Record<DistrictBlock, string>;
    for (const block of DISTRICT_BLOCKS) {
      const val = initialMedicine?.blockStocks?.[block];
      initial[block] = val !== undefined ? String(val) : '';
    }
    return initial;
  });
  const [note, setNote] = useState(initialMedicine?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  const usedAlready = initialMedicine?.usedQuantity ?? 0;

  const handleBlockChange = (block: DistrictBlock, value: string) => {
    const next = {...blockInputs, [block]: value};
    setBlockInputs(next);
    const hasAny = DISTRICT_BLOCKS.some((b) => next[b].trim() !== '');
    if (hasAny) {
      const sum = DISTRICT_BLOCKS.reduce((acc, b) => {
        const parsed = Number(next[b]);
        return acc + (Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0);
      }, 0);
      setTotalStock(String(sum));
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a medicine name.');
      return;
    }

    const parsedTotal = Number(totalStock);
    if (totalStock.trim() === '' || !Number.isInteger(parsedTotal) || parsedTotal < 0) {
      setError('Total stock must be a whole number of 0 or more.');
      return;
    }

    if (mode === 'edit' && parsedTotal < usedAlready) {
      setError(
        `Total stock cannot be lower than the ${usedAlready} units already used. Undo usage entries first if needed.`,
      );
      return;
    }

    const parsedThreshold = Number(lowStockThreshold);
    if (
      lowStockThreshold.trim() === '' ||
      !Number.isInteger(parsedThreshold) ||
      parsedThreshold < 0
    ) {
      setError('Low stock threshold must be a whole number of 0 or more.');
      return;
    }

    const hasAnyBlock = DISTRICT_BLOCKS.some((b) => blockInputs[b].trim() !== '');
    let blockStocks: Partial<BlockStockMap> | undefined;
    if (hasAnyBlock) {
      blockStocks = {};
      for (const block of DISTRICT_BLOCKS) {
        const raw = blockInputs[block].trim();
        if (raw === '') {
          blockStocks[block] = 0;
          continue;
        }
        const parsed = Number(raw);
        if (!Number.isInteger(parsed) || parsed < 0) {
          setError(`${block} stock must be a whole number of 0 or more.`);
          return;
        }
        blockStocks[block] = parsed;
      }
    }

    onSave({
      name: trimmedName,
      category,
      totalStock: parsedTotal,
      lowStockThreshold: parsedThreshold,
      expiryDate,
      blockStocks,
      note: note.trim(),
    });
  };

  return (
    <ModalShell
      title={mode === 'add' ? 'Add New Medicine' : 'Edit Medicine'}
      description={
        mode === 'add'
          ? 'Enter initial stock details and set when low-stock alerts trigger.'
          : `${usedAlready} units already recorded as used.`
      }
      onClose={onClose}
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

        <div>
          <label htmlFor="med-name" className="block text-xs font-medium text-slate-700 mb-1.5">
            Medicine Name <span className="text-red-600">*</span>
          </label>
          <input
            id="med-name"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Paracetamol 500mg"
            className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="med-category"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Category
            </label>
            <select
              id="med-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as MedicineCategory)}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            >
              {MEDICINE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="med-expiry" className="block text-xs font-medium text-slate-700 mb-1.5">
              Expiry Date
            </label>
            <input
              id="med-expiry"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="med-total" className="block text-xs font-medium text-slate-700 mb-1.5">
              {mode === 'add' ? 'Initial / Total Stock' : 'Total Stock'}{' '}
              <span className="text-red-600">*</span>
            </label>
            <input
              id="med-total"
              type="number"
              min={mode === 'edit' ? usedAlready : 0}
              step={1}
              inputMode="numeric"
              value={totalStock}
              onChange={(e) => setTotalStock(e.target.value)}
              placeholder="0"
              className="w-full h-10 px-3 font-mono text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </div>

          <div>
            <label
              htmlFor="med-threshold"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Low Stock Threshold <span className="text-red-600">*</span>
            </label>
            <input
              id="med-threshold"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              placeholder="5"
              className="w-full h-10 px-3 font-mono text-sm bg-white border border-slate-200 rounded-lg text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
            />
          </div>
        </div>

        <div className="p-3.5 bg-slate-50/80 border border-slate-200 rounded-lg space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-xs font-medium text-slate-700">
              Block-wise Stock (District Alirajpur)
            </p>
            <span className="text-[11px] text-slate-500">Auto-sums Total Stock</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {DISTRICT_BLOCKS.map((block) => (
              <div key={block}>
                <label
                  htmlFor={`med-block-${block}`}
                  className="block text-[11px] font-medium text-slate-600 mb-1 truncate"
                >
                  {getShortBlockName(block)}
                </label>
                <input
                  id={`med-block-${block}`}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={blockInputs[block]}
                  onChange={(e) => handleBlockChange(block, e.target.value)}
                  placeholder="0"
                  className="w-full h-9 px-2.5 font-mono text-xs bg-white border border-slate-200 rounded-md text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600"
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="med-note" className="block text-xs font-medium text-slate-700 mb-1.5">
            Optional Note
          </label>
          <input
            id="med-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Dosage, shelf location, or bottle size"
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
            className="h-10 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
          >
            {mode === 'add' ? 'Add Medicine' : 'Save Changes'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
