import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { Alarm, AppSettings, PrayerNotificationConfig } from '../types';
import { calcPrayersWeb } from './webFallback';

/**
 * Native phone scheduling (Android / iPhone app built with Capacitor).
 * Notifications are handed to the OS (AlarmManager on Android, UNUserNotificationCenter
 * on iOS), so they fire while the screen is locked and the app is fully closed.
 */

const ALARM_CHANNEL = 'noor-alarm-v2';
const ATHAN_CHANNEL = 'noor-athan-v2';
const REMINDER_CHANNEL = 'noor-reminder';
const MAX_PENDING = 60; // iOS keeps at most 64 pending notifications
const PRAYER_DAYS = 6;

let channelsReady = false;

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

async function ensurePermissionsAndChannels(): Promise<boolean> {
  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') {
    perm = await LocalNotifications.requestPermissions();
  }
  if (perm.display !== 'granted') return false;

  if (Capacitor.getPlatform() === 'android') {
    // Android 12+: exact alarms need the "Alarms & reminders" permission
    try {
      const exact = await LocalNotifications.checkExactNotificationSetting();
      if (exact.exact_alarm !== 'granted') {
        await LocalNotifications.changeExactNotificationSetting();
      }
    } catch {
      // older Android versions: not needed
    }

    if (!channelsReady) {
      await LocalNotifications.createChannel({
        id: ALARM_CHANNEL,
        name: 'المنبه',
        description: 'منبهات نور',
        importance: 5,
        visibility: 1,
        sound: 'alarm_noor_long',
        vibration: true,
        lights: true,
        lightColor: '#10b981',
      });
      await LocalNotifications.createChannel({
        id: ATHAN_CHANNEL,
        name: 'الأذان',
        description: 'تنبيه دخول وقت الصلاة مع صوت الأذان الحقيقي',
        importance: 5,
        visibility: 1,
        sound: 'athan_real',
        vibration: true,
      });
      await LocalNotifications.createChannel({
        id: REMINDER_CHANNEL,
        name: 'تذكير قبل الصلاة',
        importance: 4,
        visibility: 1,
        vibration: true,
      });
      channelsReady = true;
    }
  }
  return true;
}

function soundFor(kind: 'alarm' | 'athan'): string {
  if (kind === 'athan') {
    return Capacitor.getPlatform() === 'ios' ? 'athan_real.mp3' : 'athan_real';
  }
  return Capacitor.getPlatform() === 'ios' ? 'alarm_noor_long.wav' : 'alarm_noor_long';
}

export async function syncMobileNotifications(
  settings: AppSettings,
  alarms: Alarm[],
  notifications: PrayerNotificationConfig[]
): Promise<void> {
  if (!isNativeApp()) return;
  if (!(await ensurePermissionsAndChannels())) return;

  // Clear everything we scheduled before, then rebuild
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length > 0) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  }

  const list: LocalNotificationSchema[] = [];
  let nextId = 1000;

  // 1. Alarms (highest priority)
  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    const [hour, minute] = alarm.time.split(':').map(Number);
    const base = {
      title: `⏰ ${alarm.name}`,
      body: 'حان وقت المنبه — بارك الله في يومك',
      channelId: ALARM_CHANNEL,
      sound: soundFor('alarm'),
      extra: { alarmId: alarm.id },
    };

    if (alarm.days.length === 0) {
      const at = new Date();
      at.setHours(hour, minute, 0, 0);
      if (at.getTime() <= Date.now()) at.setDate(at.getDate() + 1);
      list.push({ ...base, id: nextId++, schedule: { at, allowWhileIdle: true } });
    } else {
      for (const day of alarm.days) {
        list.push({
          ...base,
          id: nextId++,
          // Capacitor weekday: 1 = Sunday ... 7 = Saturday
          schedule: { on: { weekday: day + 1, hour, minute }, allowWhileIdle: true },
        });
      }
    }
  }

  // 2. Prayers for the next few days
  const now = Date.now();
  for (let d = 0; d < PRAYER_DAYS; d++) {
    const date = new Date();
    date.setDate(date.getDate() + d);
    date.setHours(12, 0, 0, 0);
    const day = calcPrayersWeb(date, settings);

    for (const p of day.prayers) {
      const cfg = notifications.find((n) => n.prayerId === p.id);
      if (!cfg) continue;
      const at = new Date(p.timeISO);

      if (cfg.notifyBeforeMinutes > 0) {
        const before = new Date(at.getTime() - cfg.notifyBeforeMinutes * 60_000);
        if (before.getTime() > now) {
          list.push({
            id: nextId++,
            title: `اقترب موعد صلاة ${p.nameAr}`,
            body: `متبقي ${cfg.notifyBeforeMinutes} دقيقة على الأذان (${p.formattedTime})`,
            channelId: REMINDER_CHANNEL,
            schedule: { at: before, allowWhileIdle: true },
          });
        }
      }

      if ((cfg.notifyAtTime || cfg.playAthan) && at.getTime() > now) {
        list.push({
          id: nextId++,
          title: `🕌 حان الآن موعد صلاة ${p.nameAr}`,
          body: `${settings.city.nameAr} — ${p.formattedTime}`,
          channelId: cfg.playAthan ? ATHAN_CHANNEL : REMINDER_CHANNEL,
          sound: cfg.playAthan ? soundFor('athan') : undefined,
          schedule: { at, allowWhileIdle: true },
        });
      }
    }
  }

  await LocalNotifications.schedule({ notifications: list.slice(0, MAX_PENDING) });
}
