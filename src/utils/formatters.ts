import type {Medicine, StockStatus} from '../types';

export function getRemainingStock(medicine: Pick<Medicine, 'totalStock' | 'usedQuantity'>): number {
  return Math.max(0, medicine.totalStock - medicine.usedQuantity);
}

export function getStockStatus(medicine: Pick<Medicine, 'totalStock' | 'usedQuantity' | 'lowStockThreshold'>): StockStatus {
  const remaining = getRemainingStock(medicine);
  if (remaining === 0) {
    return 'Out of Stock';
  }
  if (remaining <= medicine.lowStockThreshold) {
    return 'Low Stock';
  }
  return 'In Stock';
}

export function getExpiryState(expiryDate: string): 'none' | 'expired' | 'soon' | 'valid' {
  if (!expiryDate) return 'none';
  const parsed = new Date(`${expiryDate}T23:59:59`);
  if (Number.isNaN(parsed.getTime())) return 'none';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((parsed.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return 'expired';
  if (diffDays <= 30) return 'soon';
  return 'valid';
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(dateTimeStr: string): {date: string; time: string} {
  if (!dateTimeStr) return {date: '—', time: ''};
  const parsed = new Date(dateTimeStr);
  if (Number.isNaN(parsed.getTime())) return {date: dateTimeStr, time: ''};
  return {
    date: parsed.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    time: parsed.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export function getCurrentDateTimeLocal(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function getTodayDateInput(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString();
}
