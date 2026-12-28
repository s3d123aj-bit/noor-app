import React, { useEffect, useState } from 'react';
import { Download, Share, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const MobileInstallBanner: React.FC<{ theme: 'dark' | 'light' }> = ({ theme }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || window.noorAPI) return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) && !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIOS(ios);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (dismissed || isStandalone || (!deferredPrompt && !isIOS)) return null;

  const isDark = theme === 'dark';

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setDismissed(true);
  };

  return (
    <div
      className={`md:hidden mb-4 flex items-center justify-between gap-3 p-3.5 rounded-2xl border shadow-lg ${
        isDark
          ? 'bg-gradient-to-l from-emerald-600/25 to-navy-900 border-emerald-400/30 text-white'
          : 'bg-emerald-50 border-emerald-200 text-slate-900'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow">
          <Smartphone className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-bold">ثبّت تطبيق نور على موبايلك</div>
          {isIOS && !deferredPrompt ? (
            <div className="text-[11px] opacity-80 flex items-center gap-1 mt-0.5 flex-wrap">
              <span>اضغط</span>
              <Share className="w-3 h-3 text-emerald-400 inline" />
              <span>ثم «إضافة إلى الشاشة الرئيسية»</span>
            </div>
          ) : (
            <div className="text-[11px] opacity-80 mt-0.5">يفتح بأيقونة مستقلة ويعمل بدون إنترنت</div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredPrompt && (
          <button
            onClick={handleInstall}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تثبيت</span>
          </button>
        )}
        <button
          onClick={() => setDismissed(true)}
          aria-label="إغلاق"
          className="p-1.5 rounded-lg opacity-60 hover:opacity-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
