import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Volume2, Play, Square } from 'lucide-react';
import type { AppSettings, PrayerId, PrayerNotificationConfig } from '../types';
import { audioPlayer, ATHAN_OPTIONS } from '../utils/audio';

interface NotificationsViewProps {
  notifications: PrayerNotificationConfig[];
  settings: AppSettings;
  onUpdateNotification: (config: PrayerNotificationConfig) => Promise<void>;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
}

const PRAYER_LABELS: Record<PrayerId, string> = {
  fajr: 'صلاة الفجر',
  sunrise: 'الشروق',
  dhuhr: 'صلاة الظهر',
  asr: 'صلاة العصر',
  maghrib: 'صلاة المغرب',
  isha: 'صلاة العشاء',
};

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  settings,
  onUpdateNotification,
  onUpdateSettings,
}) => {
  const isDark = settings.theme === 'dark';
  const [playingId, setPlayingId] = useState<string | null>(null);
  const isWeb = typeof window !== 'undefined' && !window.noorAPI;
  const supportsNotif = typeof window !== 'undefined' && 'Notification' in window;
  const [permStatus, setPermStatus] = useState<NotificationPermission>(
    supportsNotif ? Notification.permission : 'default'
  );

  const requestNotifPermission = async () => {
    if (!supportsNotif) return;
    try {
      const res = await Notification.requestPermission();
      setPermStatus(res);
    } catch {
      // ignore
    }
  };

  const togglePreview = async (key: string, soundId: string) => {
    if (playingId === key) {
      audioPlayer.stop();
      setPlayingId(null);
    } else {
      setPlayingId(key);
      await audioPlayer.play(soundId, settings.athanVolume, false);
    }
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
            تنبيهات الصلاة والأذان
          </h2>
          <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            تحكم في إشعارات ما قبل الصلاة وصوت الأذان لكل صلاة على حدة
          </p>
        </div>

        {/* Master Athan Volume */}
        <div className="glass-card rounded-2xl px-4 py-3 flex items-center gap-4 min-w-[260px]">
          <Volume2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div className="flex-1">
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>مستوى صوت الأذان</span>
              <span className="text-emerald-400 font-mono">{settings.athanVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.athanVolume}
              onChange={(e) => onUpdateSettings({ athanVolume: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
          </div>
        </div>
      </div>

      {isWeb && supportsNotif && (
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm">
            <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              إشعارات المتصفح والهاتف
            </div>
            <div className={isDark ? 'text-slate-400' : 'text-slate-600'}>
              {permStatus === 'granted'
                ? '✓ الإشعارات مفعّلة بنجاح'
                : permStatus === 'denied'
                ? '⚠ الإشعارات محظورة — فعّلها من إعدادات المتصفح'
                : 'اسمح بالإشعارات لتصلك تنبيهات الصلاة والمنبه'}
            </div>
          </div>
          {permStatus !== 'granted' && permStatus !== 'denied' && (
            <button
              onClick={requestNotifPermission}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow"
            >
              تفعيل الإشعارات
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {notifications.map((cfg) => {
          const isSunrise = cfg.prayerId === 'sunrise';
          return (
            <div
              key={cfg.prayerId}
              className="glass-card rounded-3xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {PRAYER_LABELS[cfg.prayerId]}
                    </h3>
                    <p className="text-xs text-slate-400">تعمل التنبيهات في الخلفية</p>
                  </div>
                </div>

                {!isSunrise && (
                  <button
                    onClick={() => togglePreview(cfg.prayerId, cfg.athanSound)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      playingId === cfg.prayerId
                        ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                        : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                    }`}
                  >
                    {playingId === cfg.prayerId ? (
                      <Square className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    <span>{playingId === cfg.prayerId ? 'إيقاف' : 'سماع الأذان'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10 text-sm">
                {/* Notify at time */}
                <label className="flex items-center justify-between cursor-pointer">
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    إشعار سطح المكتب عند دخول الوقت
                  </span>
                  <input
                    type="checkbox"
                    checked={cfg.notifyAtTime}
                    onChange={(e) =>
                      onUpdateNotification({ ...cfg, notifyAtTime: e.target.checked })
                    }
                    className="w-4 h-4 accent-emerald-500 rounded"
                  />
                </label>

                {/* Play Athan + Muezzin selector */}
                {!isSunrise && (
                  <>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                        تشغيل صوت الأذان تلقائياً
                      </span>
                      <input
                        type="checkbox"
                        checked={cfg.playAthan}
                        onChange={(e) =>
                          onUpdateNotification({ ...cfg, playAthan: e.target.checked })
                        }
                        className="w-4 h-4 accent-emerald-500 rounded"
                      />
                    </label>

                    <div className="flex items-center justify-between gap-2">
                      <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                        صوت المؤذن
                      </span>
                      <select
                        value={cfg.athanSound}
                        onChange={(e) =>
                          onUpdateNotification({
                            ...cfg,
                            athanSound: e.target.value,
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs outline-none max-w-[60%] ${
                          isDark
                            ? 'bg-navy-950 border-white/10 text-white'
                            : 'bg-white border-slate-200 text-slate-900'
                        }`}
                      >
                        {ATHAN_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                {/* Notify before minutes */}
                <div className="flex items-center justify-between">
                  <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
                    تنبيه قبل الصلاة بـ
                  </span>
                  <select
                    value={cfg.notifyBeforeMinutes}
                    onChange={(e) =>
                      onUpdateNotification({
                        ...cfg,
                        notifyBeforeMinutes: Number(e.target.value),
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl border text-xs outline-none ${
                      isDark
                        ? 'bg-navy-950 border-white/10 text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value={0}>معطّل</option>
                    <option value={5}>5 دقائق</option>
                    <option value={10}>10 دقائق</option>
                    <option value={15}>15 دقيقة</option>
                    <option value={20}>20 دقيقة</option>
                    <option value={30}>30 دقيقة</option>
                  </select>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
