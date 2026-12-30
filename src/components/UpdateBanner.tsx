import React from 'react';
import { motion } from 'framer-motion';
import { Download, RefreshCw, Sparkles, X } from 'lucide-react';
import type { UpdateInfo } from '../utils/updateChecker';
import type { OtaUpdateReady } from '../utils/otaUpdater';

interface UpdateBannerProps {
  update?: UpdateInfo | null;
  otaUpdate?: OtaUpdateReady | null;
  theme: 'dark' | 'light';
  onApplyOta?: () => void;
  onDismiss: () => void;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({
  update,
  otaUpdate,
  theme,
  onApplyOta,
  onDismiss,
}) => {
  const isDark = theme === 'dark';

  const isOta = Boolean(otaUpdate);
  const version = otaUpdate?.version ?? update?.latestVersion ?? '';
  const notes = otaUpdate?.notes ?? update?.notes ?? '';
  const downloadHref = update?.apkUrl || update?.releaseUrl || '';

  const handleAction = () => {
    if (isOta && onApplyOta) {
      onApplyOta();
    } else if (downloadHref) {
      window.open(downloadHref, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className={`mb-4 rounded-2xl p-4 border shadow-lg flex flex-wrap items-center justify-between gap-3 ${
        isDark
          ? 'bg-gradient-to-l from-gold-500/20 via-emerald-600/20 to-navy-900 border-gold-400/40 text-white'
          : 'bg-amber-50 border-amber-300 text-slate-900'
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 shrink-0 rounded-xl bg-gradient-to-br from-gold-400 to-amber-500 flex items-center justify-center text-navy-950 shadow">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold">
            {isOta
              ? `تم تنزيل تحديث جديد (v${version}) — جاهز للتطبيق!`
              : `يتوفر إصدار جديد من نور (v${version})`}
          </div>
          <div className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {notes
              ? notes
              : isOta
              ? 'اضغط لتطبيق التحديث وإعادة تشغيل التطبيق فوراً بدون تنزيل APK جديد.'
              : 'اضغط لتنزيل أحدث إصدار APK من نور.'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleAction}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-500/25 transition-colors"
        >
          {isOta ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>تحديث وإعادة التشغيل</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>{update?.apkUrl ? 'تنزيل الـ APK' : 'عرض التحديث'}</span>
            </>
          )}
        </button>
        <button
          onClick={onDismiss}
          aria-label="إغلاق إشعار التحديث"
          className="p-2 rounded-xl opacity-70 hover:opacity-100 hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};
