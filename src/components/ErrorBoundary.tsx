import {Component, type ErrorInfo, type ReactNode} from 'react';
import {AlertTriangle, Download, RotateCw} from 'lucide-react';
import {exportBackupJson, loadAppState} from '../utils/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MedShelf unexpected error:', error, info);
  }

  handleDownloadBackup = () => {
    const state = loadAppState();
    exportBackupJson(state.medicines, state.usageLogs);
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-amber-50 flex items-center justify-center">
            <AlertTriangle className="h-6 w-6 text-amber-600" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-lg font-semibold text-slate-900">
              Something went wrong
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Your saved inventory data is still safely stored in this browser. You can reload the
              app or download a backup file first.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleDownloadBackup}
              className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Save Backup</span>
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              <span>Reload App</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
