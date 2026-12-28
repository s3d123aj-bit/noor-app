import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  AlarmClock,
  Bell,
  Volume2,
  Play,
  Square,
  Plus,
  Minus,
  Moon,
  Sunrise,
  Sun,
  CloudSun,
  Sunset,
  Sparkles,
} from 'lucide-react';
import type { AppSettings, PrayerId, PrayerNotificationConfig, PrayerTimeItem } from '../types';
import { audioPlayer } from '../utils/audio';
import { formatCountdown } from '../utils/format';

interface PrayerDetailModalProps {
  prayer: PrayerTimeItem;
  settings: AppSettings;
  notificationConfig?: PrayerNotificationConfig;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onUpdateNotification: (cfg: PrayerNotificationConfig) => Promise<void>;
  onCreateAlarmForPrayer: (prayer: PrayerTimeItem) => void;
}

const PRAYER_ICONS: Record<PrayerId, React.FC<{ className?: string }>> = {
  fajr: Moon,
  sunrise: Sunrise,
  dhuhr: Sun,
  asr: CloudSun,
  maghrib: Sunset,
  isha: Sparkles,
};

export const PrayerDetailModal: React.FC<PrayerDetailModalProps> = ({
  prayer,
  settings,
  notificationConfig,
  onClose,
  onUpdateSettings,
  onUpdateNotification,
  onCreateAlarmForPrayer,
}) => {
  const isDark = settings.theme === 'dark';
  const Icon = PRAYER_ICONS[prayer.id];
  const [previewing, setPreviewing] = useState(false);

  const offset = settings.offsets[prayer.id] ?? 0;
  const diffMs = new Date(prayer.timeISO).getTime() - Date.now();
  const countdown = formatCountdown(Math.max(0, diffMs));
  const isSunrise = prayer.id === 'sunrise';

  const handleOffset = async (delta: number) => {
    const next = Math.max(-30, Math.min(30, offset + delta));
    await onUpdateSettings({
      offsets: { ...settings.offsets, [prayer.id]: next },
    });
  };

  const handlePreview = async () => {
    if (previewing) {
      audioPlayer.stop();
      setPreviewing(false);
    } else {
      const sound = notificationConfig?.athanSound || 'athan-makkah';
      setPreviewing(true);
      await audioPlayer.play(sound, settings.athanVolume, false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={() => {
        audioPlayer.stop();
        onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-3xl p-6 border shadow-2xl ${
          isDark ? 'bg-navy-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25">
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold font-amiri">صلاة {prayer.nameAr}</h3>
              <p className="text-xs text-emerald-400 font-semibold">
                {settings.city.nameAr} • {prayer.formattedTime}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              audioPlayer.stop();
              onClose();
            }}
            className="p-2 rounded-xl hover:bg-white/10 text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Banner */}
        <div
          className={`p-4 rounded-2xl border mb-5 flex items-center justify-between ${
            prayer.isNext
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : isDark
              ? 'bg-navy-950/60 border-white/5 text-slate-300'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <span className="text-xs font-semibold">
            {prayer.isNext
              ? 'الصلاة القادمة — المتبقي:'
              : prayer.isPassed
              ? 'مضى وقت هذه الصلاة اليوم'
              : 'موعدها لاحقاً اليوم — المتبقي:'}
          </span>
          {!prayer.isPassed && (
            <span dir="ltr" className="font-mono font-bold text-base text-emerald-400">
              {countdown.hours}:{countdown.minutes}:{countdown.seconds}
            </span>
          )}
        </div>

        {/* Quick Minute Offset */}
        <div
          className={`flex items-center justify-between p-3.5 rounded-2xl border mb-4 ${
            isDark ? 'bg-navy-950/50 border-white/5' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <span className="text-xs font-semibold">تعديل الوقت يدوياً (دقائق)</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleOffset(-1)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                isDark ? 'bg-navy-800 border-white/10 hover:bg-navy-700' : 'bg-white border-slate-200'
              }`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span dir="ltr" className="w-12 text-center font-mono text-xs font-bold text-gold-400">
              {offset > 0 ? `+${offset}` : offset} د
            </span>
            <button
              onClick={() => handleOffset(1)}
              className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                isDark ? 'bg-navy-800 border-white/10 hover:bg-navy-700' : 'bg-white border-slate-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Notification & Athan Quick Toggles */}
        {notificationConfig && (
          <div
            className={`p-4 rounded-2xl border space-y-3 mb-5 ${
              isDark ? 'bg-navy-950/50 border-white/5' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <label className="flex items-center justify-between cursor-pointer text-xs font-semibold">
              <span className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-400" />
                إشعار عند دخول وقت الصلاة
              </span>
              <input
                type="checkbox"
                checked={notificationConfig.notifyAtTime}
                onChange={(e) =>
                  onUpdateNotification({ ...notificationConfig, notifyAtTime: e.target.checked })
                }
                className="w-4 h-4 accent-emerald-500 rounded"
              />
            </label>

            {!isSunrise && (
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
                  <Volume2 className="w-4 h-4 text-gold-400" />
                  <span>تشغيل الأذان تلقائياً</span>
                  <input
                    type="checkbox"
                    checked={notificationConfig.playAthan}
                    onChange={(e) =>
                      onUpdateNotification({ ...notificationConfig, playAthan: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-500 rounded mr-2"
                  />
                </label>

                <button
                  onClick={handlePreview}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                    previewing
                      ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                      : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  }`}
                >
                  {previewing ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  <span>{previewing ? 'إيقاف' : 'سماع الأذان'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Action: Create Alarm for this prayer */}
        <button
          onClick={() => {
            audioPlayer.stop();
            onCreateAlarmForPrayer(prayer);
          }}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-l from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-sm font-bold shadow-lg shadow-emerald-500/25 transition-all"
        >
          <AlarmClock className="w-4 h-4" />
          <span>إضافة منبّه لوقت صلاة {prayer.nameAr}</span>
        </button>
      </motion.div>
    </div>
  );
};
