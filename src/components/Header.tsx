import {Plus} from 'lucide-react';
import type {ActiveTab} from '../types';
import {InstallAppButton} from './InstallAppButton';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenLogUsage: () => void;
}

const NAV_ITEMS: {id: ActiveTab; label: string}[] = [
  {id: 'inventory', label: 'Inventory'},
  {id: 'history', label: 'Usage Log'},
  {id: 'reports', label: 'Reports'},
];

export function Header({activeTab, onTabChange, onOpenLogUsage}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <button
          type="button"
          onClick={() => onTabChange('inventory')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-md"
        >
          MedShelf
        </button>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-sm ${
                  isActive ? 'text-teal-800' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-teal-700"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <InstallAppButton />
          <button
            type="button"
            onClick={onOpenLogUsage}
            className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 active:bg-teal-900 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Log Usage</span>
          </button>
        </div>
      </div>

      <nav
        className="md:hidden border-t border-slate-100 grid grid-cols-3 bg-white"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`relative h-11 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:bg-teal-50 ${
                isActive ? 'text-teal-800' : 'text-slate-600'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  className="absolute inset-x-4 bottom-0 h-0.5 bg-teal-700"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
