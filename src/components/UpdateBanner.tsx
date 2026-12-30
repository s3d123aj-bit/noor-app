import React from 'react';
import { motion } from 'framer-motion';
import { Download, Sparkles, X } from 'lucide-react';
import type { UpdateInfo } from '../utils/updateChecker';

interface UpdateBannerProps {
  update: UpdateInfo;
  theme: 'dark' | 'light';
  onDismiss: () => void;
}

export const UpdateBanner: React.FC<UpdateBannerProps> = ({ update, theme, onDismiss }) => {
  const isDark = theme === 'dark';
  const downloadHref = update.apkUrl || update.releaseUrl;

  const handleDownload = () => {
    window.open(downloadHref, '_blank', 'noopener,noreferrer');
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
            يتوفر إصدار جديد من نور (v{update.latestVersion})
          </div>
          <div className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {update.notes
              ? update.notes
              : 'اضغط لتنزيل ملف الـ APK الجديد وتثبيته فوق النسخة الحالية بدون فقدان منبهاتك.'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={handleDownload}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-lg shadow-emerald-500/25 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{update.apkUrl ? 'تنزيل الـ APK' : 'عرض التحديث'}</span>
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
