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

export type DistrictBlock =
  | 'Block Udaygarh'
  | 'Block Sondwa'
  | 'Block Kathiwada'
  | 'Block Jobat'
  | 'Block Alirajpur';

export const DISTRICT_BLOCKS: DistrictBlock[] = [
  'Block Udaygarh',
  'Block Sondwa',
  'Block Kathiwada',
  'Block Jobat',
  'Block Alirajpur',
];

export type BlockStockMap = Record<DistrictBlock, number>;

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export type ActiveTab = 'inventory' | 'history' | 'reports';

export type SortField = 'srNo' | 'name' | 'remaining' | 'used' | 'expiryDate' | 'category';
export type SortDirection = 'asc' | 'desc';

export interface Medicine {
  id: string;
  srNo?: number;
  name: string;
  category: MedicineCategory;
  totalStock: number;
  usedQuantity: number;
  lowStockThreshold: number;
  expiryDate: string; // YYYY-MM-DD or ''
  blockStocks?: Partial<BlockStockMap>;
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
  block?: DistrictBlock;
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
