import {MoreVertical, PlusSquare, Share} from 'lucide-react';
import {ModalShell} from './ModalShell';

interface InstallAppModalProps {
  isIos: boolean;
  onClose: () => void;
}

export function InstallAppModal({isIos, onClose}: InstallAppModalProps) {
  return (
    <ModalShell
      title="Install MedShelf on your device"
      description="Add MedShelf to your home screen for one-tap access and offline use."
      onClose={onClose}
      maxWidthClass="max-w-md"
    >
      <div className="p-5 space-y-4">
        {isIos ? (
          <ol className="space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">
                1
              </span>
              <span className="pt-0.5 leading-snug">
                Tap the{' '}
                <span className="inline-flex items-center gap-1 font-medium text-slate-900">
                  <Share className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  Share
                </span>{' '}
                button at the bottom of Safari.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">
                2
              </span>
              <span className="pt-0.5 leading-snug">
                Scroll down and tap{' '}
                <span className="inline-flex items-center gap-1 font-medium text-slate-900">
                  <PlusSquare className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  Add to Home Screen
                </span>
                .
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">
                3
              </span>
              <span className="pt-0.5 leading-snug">
                Tap <strong className="font-semibold text-slate-900">Add</strong> in the top-right
                corner.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">
                1
              </span>
              <span className="pt-0.5 leading-snug">
                Open your browser menu{' '}
                <span className="inline-flex items-center gap-0.5 font-medium text-slate-900">
                  <MoreVertical className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                </span>{' '}
                (top right corner in Chrome or Edge).
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">
                2
              </span>
              <span className="pt-0.5 leading-snug">
                Tap <strong className="font-semibold text-slate-900">Install app</strong> or{' '}
                <strong className="font-semibold text-slate-900">Add to Home screen</strong>.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-800">
                3
              </span>
              <span className="pt-0.5 leading-snug">
                Confirm by tapping <strong className="font-semibold text-slate-900">Install</strong>.
              </span>
            </li>
          </ol>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
