import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  MapPin,
  Calendar,
  Sparkles,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  CloudSun,
  AlarmClock,
  ChevronLeft,
  Share2,
  BookOpen,
} from 'lucide-react';
import type { Alarm, AppSettings, DailyPrayerTimes, PrayerId, PrayerTimeItem } from '../types';
import { formatCountdown, formatGregorianArabic, formatHijriArabic, getGreeting } from '../utils/format';
import type { NavTab } from './Sidebar';

interface DashboardProps {
  settings: AppSettings;
  prayerTimes: DailyPrayerTimes | null;
  alarms: Alarm[];
  onNavigate: (tab: NavTab) => void;
  onSelectPrayer: (prayer: PrayerTimeItem) => void;
  onOpenShare: () => void;
}

const PRAYER_ICONS: Record<PrayerId, React.FC<{ className?: string }>> = {
  fajr: Moon,
  sunrise: Sunrise,
  dhuhr: Sun,
  asr: CloudSun,
  maghrib: Sunset,
  isha: Sparkles,
};

export const Dashboard: React.FC<DashboardProps> = ({
  settings,
  prayerTimes,
  alarms,
  onNavigate,
  onSelectPrayer,
  onOpenShare,
}) => {
  const [now, setNow] = useState(() => new Date());
  const isDark = settings.theme === 'dark';

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const greeting = getGreeting(now);
  const timeString = now.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: !settings.use24Hour,
  });

  const gregorianStr = formatGregorianArabic(now);
  const hijriStr = formatHijriArabic(now, settings.hijriOffset);
  const countdown = formatCountdown(prayerTimes?.remainingMs ?? 0);
  const activeAlarmsCount = alarms.filter((a) => a.enabled).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      {/* Top Greeting & Location Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {greeting.main}
          </h2>
          <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {greeting.sub}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenShare}
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-sm font-semibold transition-all ${
              isDark
                ? 'bg-navy-800/80 border-white/10 text-slate-200 hover:bg-navy-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Share2 className="w-4 h-4 text-gold-400" />
            <span>مشاركة</span>
          </button>

          <button
            onClick={() => onNavigate('prayers')}
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl border text-sm font-semibold transition-all ${
              isDark
                ? 'bg-navy-800/80 border-emerald-500/25 text-emerald-300 hover:bg-navy-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <MapPin className="w-4 h-4 text-emerald-500" />
            <span>
              {prayerTimes?.city.nameAr ?? settings.city.nameAr}
              {settings.city.countryAr ? `، ${settings.city.countryAr}` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Hero Row: Digital Clock + Next Prayer Countdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Digital Clock & Dates Card */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-7 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -left-16 -top-16 w-56 h-56 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -right-12 -bottom-12 w-44 h-44 rounded-full bg-gold-500/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              الوقت المحلي الآن
            </span>
            <button
              onClick={() => onNavigate('alarms')}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full transition-colors ${
                isDark ? 'bg-white/5 text-slate-300 hover:bg-white/10' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <AlarmClock className="w-3.5 h-3.5 text-gold-400" />
              <span>{activeAlarmsCount} منبّه مفعّل</span>
            </button>
          </div>

          <div className="relative z-10 my-6">
            <div
              dir="ltr"
              className={`text-5xl sm:text-6xl font-extrabold tracking-tight font-mono ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {timeString}
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span className={isDark ? 'text-slate-200 font-medium' : 'text-slate-700 font-medium'}>
                {gregorianStr}
              </span>
            </div>
            <span className="opacity-30">|</span>
            <div className="flex items-center gap-2 text-sm">
              <Sparkles className="w-4 h-4 text-gold-400" />
              <span className="text-gold-400 font-semibold font-amiri text-base">{hijriStr}</span>
            </div>
          </div>
        </div>

        {/* Next Prayer Countdown Card */}
        <motion.button
          type="button"
          whileHover={{ y: -2, scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => prayerTimes?.nextPrayer && onSelectPrayer(prayerTimes.nextPrayer)}
          className="lg:col-span-5 text-right rounded-3xl p-7 relative overflow-hidden bg-gradient-to-br from-emerald-600 via-emerald-700 to-navy-900 text-white shadow-2xl shadow-emerald-950/50 border border-emerald-400/25 flex flex-col justify-between cursor-pointer"
        >
          <div className="absolute inset-0 islamic-pattern opacity-35 pointer-events-none" />
          <div className="relative z-10 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full backdrop-blur-sm">
              الصلاة القادمة
            </span>
            <span className="text-lg font-bold text-gold-400">
              {prayerTimes?.nextPrayer?.formattedTime ?? '--:--'}
            </span>
          </div>

          <div className="relative z-10 my-5">
            <h3 className="text-3xl font-extrabold font-amiri">
              {prayerTimes?.nextPrayer?.nameAr ?? 'جاري الحساب...'}
            </h3>
            <p className="text-xs text-emerald-100/80 mt-1">الوقت المتبقي على الأذان</p>
          </div>

          <div dir="ltr" className="relative z-10 grid grid-cols-3 gap-2.5 text-center">
            {[
              { val: countdown.hours, label: 'ساعة' },
              { val: countdown.minutes, label: 'دقيقة' },
              { val: countdown.seconds, label: 'ثانية' },
            ].map((unit) => (
              <div
                key={unit.label}
                className="bg-navy-950/40 backdrop-blur-md rounded-2xl py-2.5 border border-white/10"
              >
                <div className="text-2xl font-extrabold font-mono text-white">{unit.val}</div>
                <div className="text-[11px] text-emerald-200/85 mt-0.5">{unit.label}</div>
              </div>
            ))}
          </div>
        </motion.button>
      </div>

      {/* Today's Prayer Times Grid */}
      <div>
        <div className="flex items-center justify-between mb-3.5">
          <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            مواقيت الصلاة اليوم
          </h3>
          <button
            onClick={() => onNavigate('prayers')}
            className="flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <span>تخصيص المواقيت</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {(prayerTimes?.prayers ?? []).map((prayer, index) => {
            const Icon = PRAYER_ICONS[prayer.id];
            const isNext = prayer.isNext;
            const isPassed = prayer.isPassed;

            return (
              <motion.button
                key={prayer.id}
                type="button"
                onClick={() => onSelectPrayer(prayer)}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4, scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                transition={{ delay: index * 0.04 }}
                className={`relative text-right rounded-2xl p-4 border transition-all cursor-pointer ${
                  isNext
                    ? 'bg-gradient-to-b from-emerald-500/25 to-emerald-900/30 border-emerald-400/50 shadow-lg shadow-emerald-500/15 scale-[1.02]'
                    : isDark
                    ? 'glass-card border-white/5 hover:border-emerald-500/40'
                    : 'glass-card border-slate-200/80 hover:border-emerald-400/50'
                } ${isPassed && !isNext ? 'opacity-65 hover:opacity-100' : ''}`}
              >
                {isNext && (
                  <span className="absolute -top-2.5 left-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white shadow">
                    القادمة
                  </span>
                )}

                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform ${
                      isNext
                        ? 'bg-emerald-500 text-white'
                        : isDark
                        ? 'bg-white/5 text-emerald-400'
                        : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  {isPassed && !isNext && (
                    <span className="text-[10px] font-semibold text-slate-400">مضى</span>
                  )}
                </div>

                <div className={`text-sm font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {prayer.nameAr}
                </div>
                <div
                  className={`text-lg font-extrabold mt-1 font-mono ${
                    isNext ? 'text-emerald-400' : isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {prayer.formattedTime}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Quick Shortcut to Adhkar & Tasbih */}
      <button
        type="button"
        onClick={() => onNavigate('adhkar')}
        className={`w-full glass-card rounded-3xl p-5 border flex items-center justify-between gap-4 text-right transition-all cursor-pointer ${
          isDark
            ? 'border-emerald-500/25 hover:border-emerald-400/50'
            : 'border-emerald-200 hover:border-emerald-400'
        }`}
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-gold-300 shadow-lg shadow-emerald-500/25 shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h4 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              الأذكار والتسابيح (حصن المسلم)
            </h4>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              مسبحة إلكترونية تفاعلية + أذكار الصباح والمساء والنوم والصلاة والسفر وغيرها (تعمل أوفلاين)
            </p>
          </div>
        </div>
        <ChevronLeft className="w-5 h-5 text-emerald-400 shrink-0" />
      </button>
    </motion.div>
  );
};
