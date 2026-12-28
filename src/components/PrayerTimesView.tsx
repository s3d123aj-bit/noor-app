import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Compass, SlidersHorizontal, CheckCircle2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import type { AppSettings, CalculationMethodId, CityLocation, DailyPrayerTimes, MadhabId, PrayerId } from '../types';
import { CALCULATION_METHODS, PRESET_CITIES } from '../utils/format';
import { getPlatformAPI } from '../utils/webFallback';

interface PrayerTimesViewProps {
  settings: AppSettings;
  prayerTimes: DailyPrayerTimes | null;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
}

const PRAYER_LIST: Array<{ id: PrayerId; label: string }> = [
  { id: 'fajr', label: 'الفجر' },
  { id: 'sunrise', label: 'الشروق' },
  { id: 'dhuhr', label: 'الظهر' },
  { id: 'asr', label: 'العصر' },
  { id: 'maghrib', label: 'المغرب' },
  { id: 'isha', label: 'العشاء' },
];

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = ({
  settings,
  prayerTimes,
  onUpdateSettings,
}) => {
  const isDark = settings.theme === 'dark';
  const [detecting, setDetecting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [citySearch, setCitySearch] = useState('');

  const filteredCities = PRESET_CITIES.filter(
    (c) =>
      c.nameAr.includes(citySearch.trim()) ||
      c.nameEn.toLowerCase().includes(citySearch.trim().toLowerCase()) ||
      c.countryAr.includes(citySearch.trim())
  );

  const handleAutoDetect = async () => {
    setDetecting(true);
    setStatusMsg(null);
    const res = await getPlatformAPI().detectLocation();
    setDetecting(false);
    if (res.success && res.city) {
      await onUpdateSettings({ city: res.city });
      setStatusMsg({ type: 'success', text: `تم تحديد موقعك: ${res.city.nameAr}` });
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'تعذر تحديد الموقع تلقائياً' });
    }
  };

  const handleSelectCity = async (city: CityLocation) => {
    await onUpdateSettings({ city });
    setStatusMsg({ type: 'success', text: `تم اختيار مدينة ${city.nameAr}، ${city.countryAr}` });
  };

  const handleOffsetChange = async (prayerId: PrayerId, delta: number) => {
    const currentVal = settings.offsets[prayerId] ?? 0;
    const nextVal = Math.max(-30, Math.min(30, currentVal + delta));
    await onUpdateSettings({
      offsets: {
        ...settings.offsets,
        [prayerId]: nextVal,
      },
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            مواقيت الصلاة والموقع
          </h2>
          <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            حساب دقيق لمواقيت الصلاة مع دعم العمل دون اتصال بالإنترنت
          </p>
        </div>

        <button
          onClick={handleAutoDetect}
          disabled={detecting}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 transition-all disabled:opacity-60"
        >
          {detecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />}
          <span>تحديد الموقع تلقائياً</span>
        </button>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border text-sm font-medium ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/15 border-rose-500/30 text-rose-400'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* City Selection */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className={`text-base font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              <MapPin className="w-5 h-5 text-emerald-400" />
              اختيار المدينة يدوياً
            </h3>
            <span className="text-xs text-emerald-400 font-semibold">
              الحالي: {settings.city.nameAr}
            </span>
          </div>

          <input
            type="text"
            value={citySearch}
            onChange={(e) => setCitySearch(e.target.value)}
            placeholder="ابحث عن مدينة (مثلاً: كفر الشيخ، القاهرة، مكة...)"
            className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none transition-colors ${
              isDark
                ? 'bg-navy-950/70 border-white/10 text-white placeholder-slate-500 focus:border-emerald-500'
                : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500'
            }`}
          />

          <div className="grid grid-cols-2 gap-2 max-h-60 overflow-y-auto pl-1">
            {filteredCities.map((city) => {
              const selected = city.id === settings.city.id;
              return (
                <button
                  key={city.id}
                  onClick={() => handleSelectCity(city)}
                  className={`text-right px-3.5 py-2.5 rounded-xl border text-xs transition-all ${
                    selected
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300 font-bold'
                      : isDark
                      ? 'bg-navy-950/40 border-white/5 text-slate-300 hover:bg-white/5'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div>{city.nameAr}</div>
                  <div className="text-[10px] opacity-65 mt-0.5">{city.countryAr}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Calculation Method & Madhab */}
        <div className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-5">
          <h3 className={`text-base font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <SlidersHorizontal className="w-5 h-5 text-emerald-400" />
            طريقة الحساب والمذهب
          </h3>

          <div className="space-y-2">
            <label className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              طريقة حساب المواقيت
            </label>
            <select
              value={settings.calculationMethod}
              onChange={(e) => onUpdateSettings({ calculationMethod: e.target.value as CalculationMethodId })}
              className={`w-full px-4 py-2.5 rounded-xl border text-sm outline-none ${
                isDark
                  ? 'bg-navy-950/80 border-white/10 text-white focus:border-emerald-500'
                  : 'bg-white border-slate-200 text-slate-900 focus:border-emerald-500'
              }`}
            >
              {CALCULATION_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              المذهب الفقهي (لصلاة العصر)
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'Shafi' as MadhabId, label: 'الجمهور (الشافعي / المالكي / الحنبلي)' },
                { id: 'Hanafi' as MadhabId, label: 'الحنفي' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => onUpdateSettings({ madhab: m.id })}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    settings.madhab === m.id
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : isDark
                      ? 'bg-navy-950/40 border-white/5 text-slate-400 hover:bg-white/5'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
            <span>خط العرض: {settings.city.latitude.toFixed(4)}</span>
            <span>خط الطول: {settings.city.longitude.toFixed(4)}</span>
          </div>
        </div>
      </div>

      {/* Manual Offsets Table */}
      <div className="glass-card rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              تعديل المواقيت يدوياً (بالدقائق)
            </h3>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              يمكنك تقديم أو تأخير وقت كل صلاة بدقة حسب التقويم المحلي لمسجدك
            </p>
          </div>
          <button
            onClick={() =>
              onUpdateSettings({
                offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
              })
            }
            className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>إعادة تعيين الكل</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {PRAYER_LIST.map((p) => {
            const currentPrayer = prayerTimes?.prayers.find((item) => item.id === p.id);
            const offset = settings.offsets[p.id] ?? 0;

            return (
              <div
                key={p.id}
                className={`flex items-center justify-between p-4 rounded-2xl border ${
                  isDark ? 'bg-navy-950/50 border-white/5' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {p.label}
                  </div>
                  <div className="text-xs text-emerald-400 font-mono mt-0.5">
                    {currentPrayer?.formattedTime ?? '--:--'}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOffsetChange(p.id, -1)}
                    className={`w-8 h-8 rounded-lg font-bold text-sm border transition-colors ${
                      isDark
                        ? 'bg-navy-800 border-white/10 text-slate-200 hover:bg-navy-700'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    -
                  </button>
                  <span className="w-12 text-center text-xs font-mono font-bold text-gold-400" dir="ltr">
                    {offset > 0 ? `+${offset}` : offset} د
                  </span>
                  <button
                    onClick={() => handleOffsetChange(p.id, 1)}
                    className={`w-8 h-8 rounded-lg font-bold text-sm border transition-colors ${
                      isDark
                        ? 'bg-navy-800 border-white/10 text-slate-200 hover:bg-navy-700'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
