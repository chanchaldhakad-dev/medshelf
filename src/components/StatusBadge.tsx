import {AlertTriangle, CheckCircle2, XCircle} from 'lucide-react';
import type {StockStatus} from '../types';

interface StatusBadgeProps {
  status: StockStatus;
}

export function StatusBadge({status}: StatusBadgeProps) {
  if (status === 'In Stock') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>In Stock</span>
      </span>
    );
  }

  if (status === 'Low Stock') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Low Stock</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Out of Stock</span>
    </span>
  );
}
