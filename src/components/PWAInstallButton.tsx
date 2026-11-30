import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  HardDrive,
  Share2,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { requestPersistentDeviceStorage } from '../utils/offlineStorage';

interface AndroidAccessModalProps {
  open: boolean;
  onClose: () => void;
  onTriggerShortcut: (shortcut: 'capture' | 'today' | 'desk' | 'p1') => void;
}

export const AndroidAccessModal: React.FC<AndroidAccessModalProps> = ({
  open,
  onClose,
  onTriggerShortcut,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { isOnline, swReady, storagePersisted } = useOnlineStatus();
  const [persistedNow, setPersistedNow] = useState<boolean | null>(null);

  if (!open) return null;

  const isPersisted = persistedNow ?? storagePersisted;

  const handleRequestPersist = async () => {
    const granted = await requestPersistentDeviceStorage();
    setPersistedNow(granted);
  };

  const shortcuts: Array<{
    id: 'capture' | 'today' | 'desk' | 'p1';
    label: string;
    desc: string;
  }> = [
    {
      id: 'capture',
      label: 'Quick Capture',
      desc: 'Launches straight into the thought capture input.',
    },
    {
      id: 'today',
      label: "Today's Focus",
      desc: 'Opens only items pinned for today.',
    },
    {
      id: 'desk',
      label: 'Desk-Space',
      desc: 'Opens your piece-workable spatial workbench.',
    },
    {
      id: 'p1',
      label: 'P1 Urgent Queue',
      desc: 'Filters immediately to P1 critical operational notes.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Android, Widgets & Offline Access
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close setup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {/* 1. Install App Prompt */}
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              1. Install on Your Phone
            </h3>
            {isInstalled ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Installed and running in standalone app mode.</span>
              </div>
            ) : isInstallable ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Install Workbench Notes directly onto your Android home screen for instant offline launch without a browser bar.
                </p>
                <button
                  type="button"
                  onClick={install}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Install App Now</span>
                </button>
              </div>
            ) : isIOS ? (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                In Safari, tap the <strong>Share</strong> button, then tap{' '}
                <strong>Add to Home Screen</strong>.
              </p>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                In Chrome on Android, open the <strong>⋮ menu</strong> at the top right and tap{' '}
                <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </p>
            )}
          </div>

          {/* 2. Home Screen Shortcuts (Widget-style Quick Launchers) */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              2. Pin 1-Tap Home Screen Shortcuts
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Once installed on Android, <strong>touch and hold the Workbench app icon</strong> on your home screen or launcher to reveal quick actions. Drag any shortcut directly onto your home screen as a 1-tap widget tile:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {shortcuts.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    onTriggerShortcut(sc.id);
                    onClose();
                  }}
                  className="text-left p-2.5 rounded-md border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 transition-colors group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {sc.label}
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-blue-600" />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {sc.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* 3. Android Share Sheet */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center gap-2">
              <Share2 className="w-3.5 h-3.5 text-slate-500" />
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                3. Capture From Any Android App
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              When installed on Android, Workbench appears in your phone&apos;s{' '}
              <strong>Share</strong> sheet so you can send links, selected quotes, or thoughts straight into your Queue.
            </p>
          </div>

          {/* 4. Offline & Storage Readiness */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive className="w-3.5 h-3.5 text-slate-500" />
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  4. Offline Device Storage
                </h3>
              </div>
              {isPersisted === false && (
                <button
                  type="button"
                  onClick={handleRequestPersist}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Lock Storage
                </button>
              )}
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div>
                Connection: <span className="font-medium">{isOnline ? 'Online' : 'Offline Mode'}</span>
              </div>
              <div>
                Offline App Cache:{' '}
                <span className="font-medium">
                  {swReady ? 'Ready (cached for offline use)' : 'Initializing cache...'}
                </span>
              </div>
              <div>
                Local Database:{' '}
                <span className="font-medium">
                  IndexedDB + Local Backup
                  {isPersisted === true ? ' (Persistent lock enabled)' : ''}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PWAInstallButtonProps {
  onOpenGuide: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onOpenGuide }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        title="Install Workbench Notes to your device"
      >
        <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenGuide}
      className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
      title="Install on Android & Offline Setup"
    >
      <Smartphone className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
      <span className="hidden md:inline">Phone App</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 lg:bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/90 px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-200 shadow-sm"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Saved locally on device</span>
    </div>
  );
};
