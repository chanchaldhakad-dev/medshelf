export type MedicineCategory =
  | 'Tablet'
  | 'Capsule'
  | 'Syrup'
  | 'Injection'
  | 'Ointment'
  | 'Drops'
  | 'Inhaler'
  | 'Other';

export const MEDICINE_CATEGORIES: MedicineCategory[] = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Ointment',
  'Drops',
  'Inhaler',
  'Other',
];

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export type ActiveTab = 'inventory' | 'history' | 'reports';

export type SortField = 'name' | 'remaining' | 'used' | 'expiryDate' | 'category';
export type SortDirection = 'asc' | 'desc';

export interface Medicine {
  id: string;
  name: string;
  category: MedicineCategory;
  totalStock: number;
  usedQuantity: number;
  lowStockThreshold: number;
  expiryDate: string; // YYYY-MM-DD or ''
  note?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UsageEntry {
  id: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  usedBy: string;
  usedAt: string; // YYYY-MM-DDTHH:mm
  note?: string;
  isSample?: boolean;
  createdAt: string;
}

export interface BackupPayload {
  app: 'MedShelf';
  version: number;
  exportedAt: string;
  medicines: Medicine[];
  usageLogs: UsageEntry[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}
