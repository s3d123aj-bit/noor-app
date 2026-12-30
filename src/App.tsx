import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Volume2,
  X,
  LayoutDashboard,
  Clock,
  AlarmClock,
  Bell,
  Settings,
  Moon,
  Sun,
  Share2,
  BookOpen,
} from 'lucide-react';
import type {
  Alarm,
  AppSettings,
  DailyPrayerTimes,
  PrayerNotificationConfig,
  PrayerTimeItem,
  RingingAlarmPayload,
} from './types';
import { audioPlayer } from './utils/audio';
import { getPlatformAPI } from './utils/webFallback';
import { isNativeApp, syncMobileNotifications } from './utils/mobileScheduler';
import { SplashScreen } from './components/SplashScreen';
import { TitleBar } from './components/TitleBar';
import { Sidebar, type NavTab } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { PrayerTimesView } from './components/PrayerTimesView';
import { AlarmsView } from './components/AlarmsView';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { AdhkarView } from './components/AdhkarView';
import { AlarmRingingOverlay } from './components/AlarmRingingOverlay';
import { PrayerDetailModal } from './components/PrayerDetailModal';
import { ShareModal } from './components/ShareModal';
import { UpdateBanner } from './components/UpdateBanner';
import { checkForAppUpdate, type UpdateInfo } from './utils/updateChecker';
import {
  applyOtaUpdate,
  checkAndDownloadOtaUpdate,
  notifyOtaAppReady,
  type OtaUpdateReady,
} from './utils/otaUpdater';

export function App() {
  const api = useMemo(() => getPlatformAPI(), []);
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [notifications, setNotifications] = useState<PrayerNotificationConfig[]>([]);
  const [prayerTimes, setPrayerTimes] = useState<DailyPrayerTimes | null>(null);
  const [ringingAlarm, setRingingAlarm] = useState<RingingAlarmPayload | null>(null);
  const [activeAthan, setActiveAthan] = useState<{ prayerNameAr: string } | null>(null);
  const [selectedPrayer, setSelectedPrayer] = useState<PrayerTimeItem | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [availableUpdate, setAvailableUpdate] = useState<UpdateInfo | null>(null);
  const [otaUpdate, setOtaUpdate] = useState<OtaUpdateReady | null>(null);
  const [updateBannerHidden, setUpdateBannerHidden] = useState(false);

  useEffect(() => {
    const splashTimer = setTimeout(() => setShowSplash(false), 1400);

    async function init() {
      const state = await api.getAppState();
      setSettings(state.settings);
      setAlarms(state.alarms);
      setNotifications(state.notifications);
      setPrayerTimes(state.prayerTimes);
    }
    init();

    const unsubTick = api.onPrayerTick((data) => {
      setPrayerTimes(data);
    });

    const unsubRing = api.onAlarmRing((payload) => {
      setRingingAlarm(payload);
      audioPlayer.play(payload.sound, payload.volume, true);
    });

    const unsubAthan = api.onPlayAthan((payload) => {
      setActiveAthan({ prayerNameAr: payload.prayerNameAr });
      audioPlayer.play(payload.sound, payload.volume, false);
    });

    const unsubStop = api.onStopAudio(() => {
      audioPlayer.stop();
      setActiveAthan(null);
    });

    return () => {
      clearTimeout(splashTimer);
      unsubTick?.();
      unsubRing?.();
      unsubAthan?.();
      unsubStop?.();
    };
  }, [api]);

  useEffect(() => {
    // Tell CapacitorUpdater this bundle booted properly (no rollback needed)
    notifyOtaAppReady();

    let active = true;
    const timer = setTimeout(async () => {
      // 1. On native Android/iOS app: silently download live OTA update inside the same APK
      if (isNativeApp()) {
        const ota = await checkAndDownloadOtaUpdate();
        if (active && ota.status === 'downloaded' && ota.update) {
          setOtaUpdate(ota.update);
          setUpdateBannerHidden(false);
        }
        return;
      }

      // 2. On Web / Desktop: check GitHub Releases for latest APK
      const info = await checkForAppUpdate();
      if (!active || !info || !info.hasUpdate) return;
      const dismissed = localStorage.getItem('noor_dismissed_update');
      if (dismissed === info.latestVersion) return;
      setAvailableUpdate(info);
      setUpdateBannerHidden(false);
    }, 2500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [settings?.theme]);

  // Phone app: hand alarms + prayers to the OS so they ring when locked / closed
  useEffect(() => {
    if (!settings || !isNativeApp()) return;
    const id = setTimeout(() => {
      syncMobileNotifications(settings, alarms, notifications).catch(() => {});
    }, 800);
    return () => clearTimeout(id);
  }, [settings, alarms, notifications]);

  const handleUpdateSettings = async (partial: Partial<AppSettings>) => {
    const updated = await api.updateSettings(partial);
    setSettings(updated);
  };

  const handleSaveAlarm = async (alarm: Omit<Alarm, 'id' | 'createdAt'> & { id?: string }) => {
    const updated = await api.saveAlarm(alarm);
    setAlarms(updated);
  };

  const handleDeleteAlarm = async (id: string) => {
    const updated = await api.deleteAlarm(id);
    setAlarms(updated);
  };

  const handleToggleAlarm = async (id: string, enabled: boolean) => {
    const updated = await api.toggleAlarm(id, enabled);
    setAlarms(updated);
  };

  const handleUpdateNotification = async (cfg: PrayerNotificationConfig) => {
    const updated = await api.updatePrayerNotification(cfg);
    setNotifications(updated);
  };

  const handleCreateAlarmForPrayer = async (prayer: PrayerTimeItem) => {
    const d = new Date(prayer.timeISO);
    const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    await handleSaveAlarm({
      name: `منبّه صلاة ${prayer.nameAr}`,
      time: hhmm,
      enabled: true,
      days: [0, 1, 2, 3, 4, 5, 6],
      sound: prayer.id === 'fajr' ? 'athan-makkah' : 'alarm-noor',
      snoozeMinutes: 5,
      volume: settings?.athanVolume ?? 85,
    });
    setSelectedPrayer(null);
    setActiveTab('alarms');
  };

  const handleDismissAlarm = async () => {
    if (ringingAlarm) {
      await api.dismissRingingAlarm(ringingAlarm.alarmId);
    }
    audioPlayer.stop();
    setRingingAlarm(null);
  };

  const handleSnoozeAlarm = async () => {
    if (ringingAlarm) {
      await api.snoozeRingingAlarm(ringingAlarm.alarmId, ringingAlarm.snoozeMinutes);
    }
    audioPlayer.stop();
    setRingingAlarm(null);
  };

  const isDark = (settings?.theme ?? 'dark') === 'dark';

  const mobileNavItems: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'prayers', label: 'المواقيت', icon: Clock },
    { id: 'adhkar', label: 'الأذكار', icon: BookOpen },
    { id: 'alarms', label: 'المنبّه', icon: AlarmClock },
    { id: 'notifications', label: 'الأذان', icon: Bell },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
  ];

  // Keep selectedPrayer synced with latest prayerTimes updates (e.g. offset changes)
  const liveSelectedPrayer = selectedPrayer
    ? prayerTimes?.prayers.find((p) => p.id === selectedPrayer.id) ?? selectedPrayer
    : null;

  return (
    <div
      dir="rtl"
      className={`h-[100dvh] w-screen flex flex-col overflow-hidden transition-colors duration-300 ${
        isDark
          ? 'bg-navy-950 text-slate-100 islamic-pattern'
          : 'bg-slate-100 text-slate-900'
      }`}
    >
      <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>

      <AnimatePresence>
        {ringingAlarm && (
          <AlarmRingingOverlay
            alarm={ringingAlarm}
            onDismiss={handleDismissAlarm}
            onSnooze={handleSnoozeAlarm}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {liveSelectedPrayer && settings && (
          <PrayerDetailModal
            prayer={liveSelectedPrayer}
            settings={settings}
            notificationConfig={notifications.find((n) => n.prayerId === liveSelectedPrayer.id)}
            onClose={() => setSelectedPrayer(null)}
            onUpdateSettings={handleUpdateSettings}
            onUpdateNotification={handleUpdateNotification}
            onCreateAlarmForPrayer={handleCreateAlarmForPrayer}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {shareOpen && (
          <ShareModal
            theme={settings?.theme ?? 'dark'}
            prayerTimes={prayerTimes}
            hijriOffset={settings?.hijriOffset ?? 0}
            onClose={() => setShareOpen(false)}
          />
        )}
      </AnimatePresence>

      <TitleBar theme={settings?.theme ?? 'dark'} />

      {/* Mobile Top App Bar (iPhone & Android) */}
      <header
        className={`md:hidden pt-safe pb-3 px-4 flex items-center justify-between border-b shrink-0 backdrop-blur-xl ${
          isDark
            ? 'bg-navy-900/85 border-white/10 text-white'
            : 'bg-white/90 border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <img
            src="./assets/icon-192.png"
            alt="نور"
            className="w-9 h-9 rounded-xl shadow-md border border-emerald-400/30"
          />
          <div>
            <div className="text-lg font-bold font-amiri leading-none">نُور</div>
            <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">
              {prayerTimes?.city.nameAr ?? settings?.city.nameAr ?? 'مواقيت الصلاة'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShareOpen(true)}
            aria-label="مشاركة التطبيق"
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
              isDark
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleUpdateSettings({ theme: isDark ? 'light' : 'dark' })}
            aria-label="تغيير المظهر"
            className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
              isDark
                ? 'bg-white/5 border-white/10 text-gold-400'
                : 'bg-slate-100 border-slate-200 text-emerald-700'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          theme={settings?.theme ?? 'dark'}
          onToggleTheme={() =>
            handleUpdateSettings({ theme: isDark ? 'light' : 'dark' })
          }
          onOpenShare={() => setShareOpen(true)}
          prayerTimes={prayerTimes}
        />

        <main className="flex-1 overflow-y-auto scroll-touch p-4 sm:p-6 lg:p-8 pb-28 md:pb-8 relative">
          <AnimatePresence>
            {(otaUpdate || availableUpdate) && !updateBannerHidden && (
              <UpdateBanner
                otaUpdate={otaUpdate}
                update={availableUpdate}
                theme={settings?.theme ?? 'dark'}
                onApplyOta={() => {
                  if (otaUpdate) applyOtaUpdate(otaUpdate);
                }}
                onDismiss={() => {
                  if (availableUpdate && !otaUpdate) {
                    try {
                      localStorage.setItem('noor_dismissed_update', availableUpdate.latestVersion);
                    } catch {
                      // ignore
                    }
                  }
                  setUpdateBannerHidden(true);
                }}
              />
            )}
          </AnimatePresence>
          {/* Active Athan Banner */}
          <AnimatePresence>
            {activeAthan && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="mb-5 flex items-center justify-between px-5 py-3.5 rounded-2xl bg-gradient-to-l from-emerald-600 to-emerald-800 text-white shadow-lg border border-emerald-400/30"
              >
                <div className="flex items-center gap-3">
                  <Volume2 className="w-5 h-5 text-gold-400 animate-pulse" />
                  <span className="font-bold text-sm">
                    يرفع الآن أذان صلاة {activeAthan.prayerNameAr}
                  </span>
                </div>
                <button
                  onClick={() => {
                    audioPlayer.stop();
                    setActiveAthan(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>إيقاف الأذان</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {settings && (
            <>
              {activeTab === 'dashboard' && (
                <Dashboard
                  settings={settings}
                  prayerTimes={prayerTimes}
                  alarms={alarms}
                  onNavigate={setActiveTab}
                  onSelectPrayer={(p) => setSelectedPrayer(p)}
                  onOpenShare={() => setShareOpen(true)}
                />
              )}
              {activeTab === 'prayers' && (
                <PrayerTimesView
                  settings={settings}
                  prayerTimes={prayerTimes}
                  onUpdateSettings={handleUpdateSettings}
                />
              )}
              {activeTab === 'alarms' && (
                <AlarmsView
                  alarms={alarms}
                  theme={settings.theme}
                  onSaveAlarm={handleSaveAlarm}
                  onDeleteAlarm={handleDeleteAlarm}
                  onToggleAlarm={handleToggleAlarm}
                />
              )}
              {activeTab === 'adhkar' && <AdhkarView theme={settings.theme} />}
              {activeTab === 'notifications' && (
                <NotificationsView
                  notifications={notifications}
                  settings={settings}
                  onUpdateNotification={handleUpdateNotification}
                  onUpdateSettings={handleUpdateSettings}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsView
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Android / iPhone) */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around pt-2 pb-safe px-2 border-t backdrop-blur-2xl ${
          isDark
            ? 'bg-navy-900/95 border-white/10 text-slate-400'
            : 'bg-white/95 border-slate-200 text-slate-600'
        }`}
      >
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-2xl text-[10px] font-semibold transition-all ${
                active
                  ? isDark
                    ? 'text-emerald-400 bg-emerald-500/15'
                    : 'text-emerald-700 bg-emerald-50'
                  : ''
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
