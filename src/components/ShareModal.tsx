import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Share2, Copy, Check, Smartphone, Send, MessageCircle } from 'lucide-react';
import type { DailyPrayerTimes } from '../types';
import { formatGregorianArabic, formatHijriArabic } from '../utils/format';
import { safeExternalUrl } from '../utils/validation';

interface ShareModalProps {
  theme: 'dark' | 'light';
  prayerTimes: DailyPrayerTimes | null;
  hijriOffset: number;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  theme,
  prayerTimes,
  hijriOffset,
  onClose,
}) => {
  const isDark = theme === 'dark';
  const [copiedType, setCopiedType] = useState<'app' | 'prayers' | null>(null);
  const [mobileTab, setMobileTab] = useState<'android' | 'iphone'>('android');

  const publicUrl =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? window.location.origin
      : '';

  const appShareText =
    '🌙 تطبيق نور (Noor) — مواقيت الصلاة الدقيقة والمنبه الذكي\n' +
    '✅ حساب دقيق لمواقيت الصلاة يعمل بدون إنترنت\n' +
    '✅ منبه ذكي وتنبيهات أذان مخصصة\n' +
    '✅ متاح على أندرويد وآيفون والكمبيوتر' +
    (publicUrl ? `\n🔗 ${publicUrl}` : '');

  const now = new Date();
  const prayersShareText = prayerTimes
    ? `🕌 مواقيت الصلاة ليوم ${formatGregorianArabic(now)} (${formatHijriArabic(now, hijriOffset)})\n` +
      `📍 المدينة: ${prayerTimes.city.nameAr}\n\n` +
      prayerTimes.prayers.map((p) => `• ${p.nameAr}: ${p.formattedTime}`).join('\n') +
      '\n\n— تمت المشاركة عبر تطبيق نور (Noor)'
    : appShareText;

  const copyText = async (text: string, type: 'app' | 'prayers') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const nativeShare = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'نور — Noor', text });
      } catch {
        // cancelled
      }
    } else {
      await copyText(text, 'app');
    }
  };

  const openExternal = (url: string) => {
    const safe = safeExternalUrl(url);
    if (safe) window.open(safe, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl p-6 border shadow-2xl space-y-5 ${
          isDark ? 'bg-navy-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">مشاركة التطبيق والهاتف</h3>
              <p className="text-xs text-slate-400">شارك نور مع أصدقائك أو ثبّته على أندرويد وآيفون</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/10 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Share App Section */}
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'bg-navy-950/50 border-white/5' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="text-xs font-bold text-emerald-400">مشاركة رابط ودعوة التطبيق</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              onClick={() => copyText(appShareText, 'app')}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-semibold"
            >
              {copiedType === 'app' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'app' ? 'تم النسخ!' : 'نسخ النص'}</span>
            </button>

            <button
              onClick={() => openExternal(`https://wa.me/?text=${encodeURIComponent(appShareText)}`)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-green-500/15 hover:bg-green-500/25 border border-green-500/30 text-green-400 text-xs font-semibold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>واتساب</span>
            </button>

            <button
              onClick={() =>
                openExternal(
                  `https://t.me/share/url?url=${encodeURIComponent(publicUrl || 'https://vercel.com')}&text=${encodeURIComponent(appShareText)}`
                )
              }
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-400 text-xs font-semibold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>تيليجرام</span>
            </button>

            <button
              onClick={() => nativeShare(appShareText)}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold ${
                isDark ? 'bg-white/5 hover:bg-white/10 border-white/10' : 'bg-white hover:bg-slate-100 border-slate-200'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>
          </div>
        </div>

        {/* Share Today's Prayer Times */}
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'bg-navy-950/50 border-white/5' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gold-400">مشاركة مواقيت الصلاة اليوم</span>
            <button
              onClick={() => copyText(prayersShareText, 'prayers')}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gold-500/15 text-gold-400 border border-gold-500/30 text-xs font-semibold"
            >
              {copiedType === 'prayers' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'prayers' ? 'تم النسخ!' : 'نسخ المواقيت'}</span>
            </button>
          </div>
          <pre
            className={`text-xs whitespace-pre-wrap font-sans leading-relaxed p-3 rounded-xl ${
              isDark ? 'bg-navy-900/80 text-slate-300' : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            {prayersShareText}
          </pre>
        </div>

        {/* Android & iPhone Installation Section */}
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'bg-navy-950/50 border-white/5' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
              <Smartphone className="w-4 h-4" />
              <span>تشغيل التطبيق على أندرويد وآيفون</span>
            </div>
            <div className="flex gap-1.5">
              {(['android', 'iphone'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setMobileTab(t)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    mobileTab === t
                      ? 'bg-emerald-500 text-white'
                      : isDark
                      ? 'bg-white/5 text-slate-400'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {t === 'android' ? 'Android' : 'iPhone (iOS)'}
                </button>
              ))}
            </div>
          </div>

          {mobileTab === 'android' ? (
            <div className={`text-xs space-y-1.5 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <p>1. افتح رابط الويب الخاص بالتطبيق في متصفح <strong>Chrome</strong> على أندرويد، ثم اختر <strong>إضافة إلى الشاشة الرئيسية (Install App)</strong> ليعمل كتطبيق مستقل دون إنترنت (PWA).</p>
              <p>2. لبناء ملف <strong>APK</strong> أصلي: تم تجهيز إعدادات Capacitor في المشروع (`capacitor.config.ts`) — نفّذ `npx cap add android` ثم `npx cap open android`.</p>
            </div>
          ) : (
            <div className={`text-xs space-y-1.5 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <p>1. افتح التطبيق في متصفح <strong>Safari</strong> على الآيفون، اضغط على زر <strong>المشاركة</strong> بالأسفل، ثم اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</p>
              <p>2. لبناء تطبيق <strong>iOS (IPA)</strong> أصلي: نفّذ `npx cap add ios` ثم `npx cap open ios` على جهاز Mac مع Xcode.</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
