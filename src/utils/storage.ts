import {
  MEDICINE_CATEGORIES,
  type BackupPayload,
  type Medicine,
  type MedicineCategory,
  type UsageEntry,
} from '../types';
import {createAlirajpurMedicines} from '../data/alirajpurMedicines';
import {getRemainingStock, getStockStatus, getTodayDateInput} from './formatters';

const STORAGE_KEYS = {
  medicines: 'medshelf_medicines_v1',
  usageLogs: 'medshelf_usage_logs_v1',
  initialized: 'medshelf_initialized_v1',
  alirajpurSeeded: 'medshelf_alirajpur_seeded_v1',
  lastBackupAt: 'medshelf_last_backup_at_v1',
} as const;

export interface SaveResult {
  ok: boolean;
  error?: string;
}

export interface LoadedState {
  medicines: Medicine[];
  usageLogs: UsageEntry[];
}

function isValidCategory(val: unknown): val is MedicineCategory {
  return typeof val === 'string' && MEDICINE_CATEGORIES.includes(val as MedicineCategory);
}

export function sanitizeMedicines(raw: unknown): Medicine[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: Medicine[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const obj = item as Record<string, unknown>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
    if (typeof obj.name !== 'string' || !obj.name.trim()) return null;

    const totalStock = Number(obj.totalStock);
    const usedQuantity = Number(obj.usedQuantity);
    const lowStockThreshold = Number(obj.lowStockThreshold);

    if (
      !Number.isFinite(totalStock) ||
      totalStock < 0 ||
      !Number.isFinite(usedQuantity) ||
      usedQuantity < 0 ||
      !Number.isFinite(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      return null;
    }

    cleaned.push({
      id: obj.id,
      name: obj.name.trim(),
      category: isValidCategory(obj.category) ? obj.category : 'Other',
      totalStock: Math.floor(totalStock),
      usedQuantity: Math.min(Math.floor(totalStock), Math.floor(usedQuantity)),
      lowStockThreshold: Math.floor(lowStockThreshold),
      expiryDate: typeof obj.expiryDate === 'string' ? obj.expiryDate : '',
      note: typeof obj.note === 'string' ? obj.note.trim() : '',
      isSample: Boolean(obj.isSample),
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
      updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    });
  }

  return cleaned;
}

export function sanitizeUsageLogs(raw: unknown): UsageEntry[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: UsageEntry[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const obj = item as Record<string, unknown>;
    if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
    if (typeof obj.medicineId !== 'string') return null;
    if (typeof obj.medicineName !== 'string' || !obj.medicineName.trim()) return null;
    if (typeof obj.usedBy !== 'string' || !obj.usedBy.trim()) return null;

    const quantity = Number(obj.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) return null;

    cleaned.push({
      id: obj.id,
      medicineId: obj.medicineId,
      medicineName: obj.medicineName.trim(),
      quantity: Math.floor(quantity),
      usedBy: obj.usedBy.trim(),
      usedAt: typeof obj.usedAt === 'string' ? obj.usedAt : new Date().toISOString().slice(0, 16),
      note: typeof obj.note === 'string' ? obj.note.trim() : '',
      isSample: Boolean(obj.isSample),
      createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    });
  }

  return cleaned;
}

export function loadAppState(): LoadedState {
  try {
    const initialized = window.localStorage.getItem(STORAGE_KEYS.initialized);
    const alirajpurSeeded = window.localStorage.getItem(STORAGE_KEYS.alirajpurSeeded);

    if (!initialized) {
      const medicines = createAlirajpurMedicines();
      const usageLogs: UsageEntry[] = [];
      saveAppState(medicines, usageLogs);
      window.localStorage.setItem(STORAGE_KEYS.alirajpurSeeded, 'true');
      return {medicines, usageLogs};
    }

    const rawMeds = window.localStorage.getItem(STORAGE_KEYS.medicines);
    const rawLogs = window.localStorage.getItem(STORAGE_KEYS.usageLogs);

    const existingMeds = (rawMeds ? sanitizeMedicines(JSON.parse(rawMeds)) : []) ?? [];
    const existingLogs = (rawLogs ? sanitizeUsageLogs(JSON.parse(rawLogs)) : []) ?? [];

    if (!alirajpurSeeded) {
      const alirajpurMeds = createAlirajpurMedicines();
      const hasCustomMedicines = existingMeds.some((med) => !med.isSample);

      const medicines = hasCustomMedicines
        ? [
            ...existingMeds,
            ...alirajpurMeds.filter(
              (seed) =>
                !existingMeds.some(
                  (med) =>
                    med.id === seed.id ||
                    med.name.trim().toLowerCase() === seed.name.trim().toLowerCase(),
                ),
            ),
          ]
        : alirajpurMeds;

      const usageLogs = hasCustomMedicines ? existingLogs : existingLogs.filter((l) => !l.isSample);

      saveAppState(medicines, usageLogs);
      window.localStorage.setItem(STORAGE_KEYS.alirajpurSeeded, 'true');
      return {medicines, usageLogs};
    }

    return {
      medicines: existingMeds,
      usageLogs: existingLogs,
    };
  } catch {
    return {medicines: [], usageLogs: []};
  }
}

export function saveAppState(medicines: Medicine[], usageLogs: UsageEntry[]): SaveResult {
  try {
    window.localStorage.setItem(STORAGE_KEYS.medicines, JSON.stringify(medicines));
    window.localStorage.setItem(STORAGE_KEYS.usageLogs, JSON.stringify(usageLogs));
    window.localStorage.setItem(STORAGE_KEYS.initialized, 'true');
    return {ok: true};
  } catch (error) {
    const isQuotaError =
      error instanceof DOMException &&
      (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      error: isQuotaError
        ? 'Device storage is full. Download a JSON backup and free up browser space.'
        : 'Could not save changes to this browser. Please check storage permissions or private mode.',
    };
  }
}

export function getLastBackupAt(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.lastBackupAt);
  } catch {
    return null;
  }
}

function escapeCsvCell(value: string | number): string {
  if (typeof value === 'number') {
    return String(value);
  }
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], {type: mimeType});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportInventoryToCsv(medicines: Medicine[]): void {
  const headers = [
    'Medicine Name',
    'Category',
    'Total Stock',
    'Used Quantity',
    'Remaining Quantity',
    'Low Stock Threshold',
    'Expiry Date',
    'Status',
    'Notes',
  ];

  const rows = medicines.map((med) => [
    escapeCsvCell(med.name),
    escapeCsvCell(med.category),
    escapeCsvCell(med.totalStock),
    escapeCsvCell(med.usedQuantity),
    escapeCsvCell(getRemainingStock(med)),
    escapeCsvCell(med.lowStockThreshold),
    escapeCsvCell(med.expiryDate || ''),
    escapeCsvCell(getStockStatus(med)),
    escapeCsvCell(med.note || ''),
  ]);

  const csv = `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n')}`;
  triggerDownload(csv, `medshelf-inventory-${getTodayDateInput()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportUsageLogsToCsv(usageLogs: UsageEntry[]): void {
  const headers = ['Date & Time', 'Medicine Name', 'Quantity Used', 'Used By', 'Note'];

  const rows = usageLogs.map((entry) => [
    escapeCsvCell(entry.usedAt.replace('T', ' ')),
    escapeCsvCell(entry.medicineName),
    escapeCsvCell(entry.quantity),
    escapeCsvCell(entry.usedBy),
    escapeCsvCell(entry.note || ''),
  ]);

  const csv = `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n')}`;
  triggerDownload(csv, `medshelf-usage-log-${getTodayDateInput()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportBackupJson(medicines: Medicine[], usageLogs: UsageEntry[]): string {
  const exportedAt = new Date().toISOString();
  const payload: BackupPayload = {
    app: 'MedShelf',
    version: 1,
    exportedAt,
    medicines,
    usageLogs,
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `medshelf-backup-${getTodayDateInput()}.json`,
    'application/json;charset=utf-8;',
  );
  try {
    window.localStorage.setItem(STORAGE_KEYS.lastBackupAt, exportedAt);
  } catch {
    // Non-fatal; backup file was still downloaded
  }
  return exportedAt;
}

export function parseBackupJson(rawText: string): {ok: true; data: LoadedState} | {ok: false; error: string} {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return {ok: false, error: 'The selected file does not contain a valid JSON backup object.'};
    }

    const medicines = sanitizeMedicines(parsed.medicines);
    const usageLogs = sanitizeUsageLogs(parsed.usageLogs);

    if (medicines === null) {
      return {ok: false, error: 'Backup is missing a valid medicines list or contains invalid stock numbers.'};
    }
    if (usageLogs === null) {
      return {ok: false, error: 'Backup is missing a valid usageLogs list or contains invalid usage records.'};
    }

    return {ok: true, data: {medicines, usageLogs}};
  } catch {
    return {ok: false, error: 'Could not read JSON file. Please make sure the file is valid JSON.'};
  }
}
