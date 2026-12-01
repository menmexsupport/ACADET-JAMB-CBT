import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  variant?: 'header-green' | 'header-light' | 'sidebar';
}

export default function PWAInstallButton({ variant = 'header-light' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClass =
    variant === 'header-green'
      ? 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-white/20'
      : variant === 'sidebar'
      ? 'flex min-h-[40px] w-full items-center gap-2.5 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-left text-xs font-semibold text-white hover:bg-white/20'
      : 'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0B5E2E] whitespace-nowrap hover:bg-[#ECFDF5] dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-400';

  if (isInstallable) {
    return (
      <button type="button" onClick={install} className={buttonClass}>
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button type="button" onClick={() => setShowIOSGuide(true)} className={buttonClass}>
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-md border border-[#CBD5E1] bg-white p-5 text-[#111827] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-[#0B5E2E] dark:text-emerald-400">
                  Install ACADET PRE JAMB CBT
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#4B5563] hover:bg-slate-100 dark:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#374151] dark:text-slate-300">
                <li>
                  1. Tap the <strong>Share</strong> button in your Safari toolbar.
                </li>
                <li>
                  2. Scroll down and select <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  3. Open <strong>ACADET PRE JAMB CBT</strong> from your home screen for full-screen CBT mode.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[40px] w-full rounded-lg bg-[#15803D] text-xs font-bold text-white hover:bg-[#166534]"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
