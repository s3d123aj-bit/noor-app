import { CalculationMethod, CalculationParameters, Coordinates, Madhab, PrayerTimes } from 'adhan';
import type {
  Alarm,
  AppSettings,
  CalculationMethodId,
  CityLocation,
  DailyPrayerTimes,
  ElectronAPI,
  PrayerId,
  PrayerNotificationConfig,
  PrayerTimeItem,
  RingingAlarmPayload,
} from '../types';
import {
  clamp,
  isValidCoordinates,
  sanitizeAlarmInput,
  sanitizeCity,
  sanitizeOffsets,
  sanitizeText,
} from './validation';

const DEFAULT_CITY: CityLocation = {
  id: 'kafr-el-sheikh',
  nameAr: 'كفر الشيخ',
  nameEn: 'Kafr El-Sheikh',
  countryAr: 'مصر',
  latitude: 31.1107,
  longitude: 30.9388,
};

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  autoStart: false,
  minimizeToTray: true,
  wakeFromSleep: true,
  calculationMethod: 'Egyptian',
  madhab: 'Shafi',
  hijriOffset: 0,
  use24Hour: false,
  athanVolume: 85,
  city: DEFAULT_CITY,
  offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
};

const DEFAULT_NOTIFICATIONS: PrayerNotificationConfig[] = [
  { prayerId: 'fajr', notifyBeforeMinutes: 10, notifyAtTime: true, playAthan: true, athanSound: 'athan-makkah' },
  { prayerId: 'sunrise', notifyBeforeMinutes: 10, notifyAtTime: true, playAthan: false, athanSound: 'pre-prayer' },
  { prayerId: 'dhuhr', notifyBeforeMinutes: 10, notifyAtTime: true, playAthan: true, athanSound: 'athan-makkah' },
  { prayerId: 'asr', notifyBeforeMinutes: 10, notifyAtTime: true, playAthan: true, athanSound: 'athan-makkah' },
  { prayerId: 'maghrib', notifyBeforeMinutes: 10, notifyAtTime: true, playAthan: true, athanSound: 'athan-makkah' },
  { prayerId: 'isha', notifyBeforeMinutes: 10, notifyAtTime: true, playAthan: true, athanSound: 'athan-makkah' },
];

const PRAYER_NAMES_AR: Record<PrayerId, string> = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

function getAdhanParams(methodId: CalculationMethodId, madhabId: AppSettings['madhab']): CalculationParameters {
  let params: CalculationParameters;
  switch (methodId) {
    case 'UmmAlQura': params = CalculationMethod.UmmAlQura(); break;
    case 'MuslimWorldLeague': params = CalculationMethod.MuslimWorldLeague(); break;
    case 'NorthAmerica': params = CalculationMethod.NorthAmerica(); break;
    case 'Karachi': params = CalculationMethod.Karachi(); break;
    case 'Dubai': params = CalculationMethod.Dubai(); break;
    case 'Qatar': params = CalculationMethod.Qatar(); break;
    case 'Kuwait': params = CalculationMethod.Kuwait(); break;
    case 'Singapore': params = CalculationMethod.Singapore(); break;
    case 'Turkey': params = CalculationMethod.Turkey(); break;
    default: params = CalculationMethod.Egyptian();
  }
  params.madhab = madhabId === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function calcPrayersWeb(date: Date, settings: AppSettings): DailyPrayerTimes {
  const coords = new Coordinates(settings.city.latitude, settings.city.longitude);
  const params = getAdhanParams(settings.calculationMethod, settings.madhab);
  const pt = new PrayerTimes(coords, date, params);
  const addMin = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);
  const fmt = (d: Date) =>
    d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: !settings.use24Hour });

  const raw: Array<{ id: PrayerId; d: Date }> = [
    { id: 'fajr', d: addMin(pt.fajr, settings.offsets.fajr) },
    { id: 'sunrise', d: addMin(pt.sunrise, settings.offsets.sunrise) },
    { id: 'dhuhr', d: addMin(pt.dhuhr, settings.offsets.dhuhr) },
    { id: 'asr', d: addMin(pt.asr, settings.offsets.asr) },
    { id: 'maghrib', d: addMin(pt.maghrib, settings.offsets.maghrib) },
    { id: 'isha', d: addMin(pt.isha, settings.offsets.isha) },
  ];

  const nowMs = Date.now();
  let nextPrayer: PrayerTimeItem | null = null;
  let remainingMs = 0;

  const prayers: PrayerTimeItem[] = raw.map((item) => {
    const tMs = item.d.getTime();
    const isPassed = tMs <= nowMs;
    const isNext = !isPassed && !nextPrayer;
    const obj: PrayerTimeItem = {
      id: item.id,
      nameAr: PRAYER_NAMES_AR[item.id],
      timeISO: item.d.toISOString(),
      formattedTime: fmt(item.d),
      isNext,
      isPassed,
    };
    if (isNext) {
      nextPrayer = obj;
      remainingMs = tMs - nowMs;
    }
    return obj;
  });

  if (!nextPrayer) {
    const tomorrow = new Date(date);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const ptTom = new PrayerTimes(coords, tomorrow, params);
    const fajrTom = addMin(ptTom.fajr, settings.offsets.fajr);
    remainingMs = Math.max(0, fajrTom.getTime() - nowMs);
    nextPrayer = {
      id: 'fajr',
      nameAr: 'الفجر (غداً)',
      timeISO: fajrTom.toISOString(),
      formattedTime: fmt(fajrTom),
      isNext: true,
      isPassed: false,
    };
  }

  return {
    dateKey: date.toISOString().slice(0, 10),
    city: settings.city,
    method: settings.calculationMethod,
    prayers,
    nextPrayer,
    remainingMs,
  };
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

function showWebNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  const options: NotificationOptions = {
    body,
    icon: './assets/icon-192.png',
    badge: './assets/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
  };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => reg.showNotification(title, options))
      .catch(() => {
        try {
          new Notification(title, options);
        } catch {
          // ignore
        }
      });
  } else {
    try {
      new Notification(title, options);
    } catch {
      // ignore
    }
  }
}

export function createWebFallbackAPI(): ElectronAPI {
  const tickListeners = new Set<(d: DailyPrayerTimes) => void>();
  const ringListeners = new Set<(p: RingingAlarmPayload) => void>();
  const athanListeners = new Set<
    (p: { prayerId: PrayerId; prayerNameAr: string; sound: string; volume: number }) => void
  >();
  const fired = new Set<string>();
  const snoozed = new Map<string, { until: number; alarm: Alarm }>();

  setInterval(() => {
    const settings = readJSON<AppSettings>('noor_settings', DEFAULT_SETTINGS);
    const pt = calcPrayersWeb(new Date(), settings);
    tickListeners.forEach((cb) => cb(pt));

    // In-app ringing while the app is open (phone background is handled natively)
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dayKey = now.toDateString();
    for (const alarm of readJSON<Alarm[]>('noor_alarms', [])) {
      if (!alarm.enabled || alarm.time !== hhmm) continue;
      if (alarm.days.length > 0 && !alarm.days.includes(now.getDay())) continue;
      const key = `${alarm.id}_${dayKey}_${hhmm}`;
      if (fired.has(key)) continue;
      fired.add(key);
      showWebNotification(`⏰ ${alarm.name}`, 'حان وقت المنبّه — بارك الله في يومك');
      ringListeners.forEach((cb) =>
        cb({ alarmId: alarm.id, name: alarm.name, time: alarm.time, sound: alarm.sound, snoozeMinutes: alarm.snoozeMinutes, volume: alarm.volume })
      );
    }
    for (const [id, s] of snoozed) {
      if (Date.now() >= s.until) {
        snoozed.delete(id);
        showWebNotification(`⏰ ${s.alarm.name} (غفوة)`, 'حان وقت المنبّه');
        ringListeners.forEach((cb) =>
          cb({ alarmId: id, name: `${s.alarm.name} (غفوة)`, time: hhmm, sound: s.alarm.sound, snoozeMinutes: s.alarm.snoozeMinutes, volume: s.alarm.volume })
        );
      }
    }
    const notifs = readJSON<PrayerNotificationConfig[]>('noor_notifs', DEFAULT_NOTIFICATIONS);
    for (const p of pt.prayers) {
      const pMs = new Date(p.timeISO).getTime();
      const diff = Date.now() - pMs;
      const cfg = notifs.find((n) => n.prayerId === p.id);
      if (!cfg) continue;

      if (cfg.notifyBeforeMinutes > 0) {
        const diffBefore = Date.now() - (pMs - cfg.notifyBeforeMinutes * 60_000);
        const beforeKey = `${p.id}_before_${cfg.notifyBeforeMinutes}_${dayKey}`;
        if (diffBefore >= 0 && diffBefore < 30_000 && !fired.has(beforeKey)) {
          fired.add(beforeKey);
          showWebNotification(
            `اقترب موعد صلاة ${p.nameAr}`,
            `متبقي ${cfg.notifyBeforeMinutes} دقيقة على الأذان (${p.formattedTime})`
          );
        }
      }

      const key = `${p.id}_${dayKey}`;
      if (diff >= 0 && diff < 30_000 && !fired.has(key)) {
        fired.add(key);
        if (cfg.notifyAtTime) {
          showWebNotification(
            `حان الآن موعد صلاة ${p.nameAr}`,
            `حسب التوقيت المحلي لمدينة ${settings.city.nameAr} (${p.formattedTime})`
          );
        }
        if (cfg.playAthan) {
          athanListeners.forEach((cb) =>
            cb({ prayerId: p.id, prayerNameAr: p.nameAr, sound: cfg.athanSound, volume: settings.athanVolume })
          );
        }
      }
    }
  }, 1000);

  return {
    getAppState: async () => {
      const settings = readJSON<AppSettings>('noor_settings', DEFAULT_SETTINGS);
      const alarms = readJSON<Alarm[]>('noor_alarms', []);
      const notifications = readJSON<PrayerNotificationConfig[]>('noor_notifs', DEFAULT_NOTIFICATIONS);
      const prayerTimes = calcPrayersWeb(new Date(), settings);
      return { settings, alarms, notifications, prayerTimes };
    },
    updateSettings: async (partial) => {
      const current = readJSON<AppSettings>('noor_settings', DEFAULT_SETTINGS);
      const next: AppSettings = {
        ...current,
        ...partial,
        hijriOffset: clamp(partial.hijriOffset ?? current.hijriOffset, -2, 2, 0),
        athanVolume: clamp(partial.athanVolume ?? current.athanVolume, 0, 100, 85),
        city: partial.city ? sanitizeCity(partial.city, current.city) : current.city,
        offsets: partial.offsets ? sanitizeOffsets(partial.offsets, current.offsets) : current.offsets,
      };
      writeJSON('noor_settings', next);
      const pt = calcPrayersWeb(new Date(), next);
      tickListeners.forEach((cb) => cb(pt));
      return next;
    },
    getPrayerTimes: async (dateKey) => {
      const settings = readJSON<AppSettings>('noor_settings', DEFAULT_SETTINGS);
      return calcPrayersWeb(dateKey ? new Date(dateKey) : new Date(), settings);
    },
    detectLocation: async () => {
      // 1. Prefer accurate browser GPS geolocation (HTTPS required on mobile)
      if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        const gpsResult = await new Promise<CityLocation | null>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const { latitude, longitude } = pos.coords;
              if (isValidCoordinates(latitude, longitude)) {
                resolve({
                  id: `gps-${Date.now()}`,
                  nameAr: 'موقعك الحالي (GPS)',
                  nameEn: 'Current Location (GPS)',
                  countryAr: '',
                  latitude,
                  longitude,
                });
              } else {
                resolve(null);
              }
            },
            () => resolve(null),
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 }
          );
        });
        if (gpsResult) return { success: true, city: gpsResult };
      }

      // 2. Fallback to HTTPS IP geolocation with strict timeout & validation
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) {
          return { success: false, error: 'تعذر الوصول إلى خدمة تحديد الموقع' };
        }
        const json = await res.json();
        if (isValidCoordinates(json?.latitude, json?.longitude)) {
          return {
            success: true,
            city: {
              id: `auto-${Date.now()}`,
              nameAr: sanitizeText(json.city, 80, 'موقعك الحالي'),
              nameEn: sanitizeText(json.city, 80, 'Current Location'),
              countryAr: sanitizeText(json.country_name, 80, ''),
              latitude: Number(json.latitude),
              longitude: Number(json.longitude),
            },
          };
        }
      } catch {
        // offline or blocked
      }
      return { success: false, error: 'يرجى السماح بصلاحية الموقع أو اختيار مدينتك يدوياً' };
    },
    saveAlarm: async (alarm) => {
      const safe = sanitizeAlarmInput(alarm);
      const list = readJSON<Alarm[]>('noor_alarms', []);
      const id = safe.id || `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextItem: Alarm = { ...safe, id, createdAt: new Date().toISOString() };
      const idx = list.findIndex((a) => a.id === id);
      if (idx >= 0) list[idx] = nextItem;
      else list.push(nextItem);
      writeJSON('noor_alarms', list);
      return list;
    },
    deleteAlarm: async (id) => {
      const list = readJSON<Alarm[]>('noor_alarms', []).filter((a) => a.id !== id);
      writeJSON('noor_alarms', list);
      return list;
    },
    toggleAlarm: async (id, enabled) => {
      const list = readJSON<Alarm[]>('noor_alarms', []).map((a) => (a.id === id ? { ...a, enabled } : a));
      writeJSON('noor_alarms', list);
      return list;
    },
    updatePrayerNotification: async (cfg) => {
      const list = readJSON<PrayerNotificationConfig[]>('noor_notifs', DEFAULT_NOTIFICATIONS).map((n) =>
        n.prayerId === cfg.prayerId ? cfg : n
      );
      writeJSON('noor_notifs', list);
      return list;
    },
    dismissRingingAlarm: async () => {},
    snoozeRingingAlarm: async (alarmId, minutes) => {
      const alarm = readJSON<Alarm[]>('noor_alarms', []).find((a) => a.id === alarmId);
      if (alarm) snoozed.set(alarmId, { until: Date.now() + minutes * 60_000, alarm });
    },
    testAlarmOverlay: async () => {
      const now = new Date();
      ringListeners.forEach((cb) =>
        cb({
          alarmId: 'test-alarm',
          name: 'تجربة المنبه الذكي',
          time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
          sound: 'alarm-noor',
          snoozeMinutes: 5,
          volume: 80,
        })
      );
    },
    windowMinimize: () => {},
    windowMaximize: () => {},
    windowClose: () => {},
    getAssetPath: async (rel) => `./assets/${rel}`,
    onPrayerTick: (cb) => {
      tickListeners.add(cb);
      return () => tickListeners.delete(cb);
    },
    onAlarmRing: (cb) => {
      ringListeners.add(cb);
      return () => ringListeners.delete(cb);
    },
    onPlayAthan: (cb) => {
      athanListeners.add(cb);
      return () => athanListeners.delete(cb);
    },
    onStopAudio: () => () => {},
  };
}

export function getPlatformAPI(): ElectronAPI {
  if (typeof window !== 'undefined' && window.noorAPI) {
    return window.noorAPI;
  }
  return createWebFallbackAPI();
}
