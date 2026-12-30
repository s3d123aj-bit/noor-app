export type PrayerId = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type CalculationMethodId =
  | 'Egyptian'
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'NorthAmerica'
  | 'Karachi'
  | 'Dubai'
  | 'Qatar'
  | 'Kuwait'
  | 'Singapore'
  | 'Turkey';

export type MadhabId = 'Shafi' | 'Hanafi';

export interface CityLocation {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export interface PrayerTimeItem {
  id: PrayerId;
  nameAr: string;
  timeISO: string;
  formattedTime: string;
  isNext: boolean;
  isPassed: boolean;
}

export interface DailyPrayerTimes {
  dateKey: string; // YYYY-MM-DD
  city: CityLocation;
  method: CalculationMethodId;
  prayers: PrayerTimeItem[];
  nextPrayer: PrayerTimeItem | null;
  remainingMs: number;
  fromCache?: boolean;
}

export interface PrayerOffsets {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface PrayerNotificationConfig {
  prayerId: PrayerId;
  notifyBeforeMinutes: number; // 0 = disabled
  notifyAtTime: boolean;
  playAthan: boolean;
  athanSound: string;
}

export type AlarmSoundId =
  | 'alarm-noor'
  | 'alarm-chime'
  | 'alarm-gentle'
  | 'athan-makkah'
  | 'athan-abdulbaset'
  | 'athan-refaat'
  | 'athan-minshawi'
  | 'athan-fajr';

export interface Alarm {
  id: string;
  name: string;
  time: string; // HH:mm (24h)
  enabled: boolean;
  days: number[]; // 0 = Sunday .. 6 = Saturday. Empty = one-time
  sound: AlarmSoundId;
  snoozeMinutes: number;
  volume: number; // 0..100
  createdAt: string;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  autoStart: boolean;
  minimizeToTray: boolean;
  wakeFromSleep: boolean;
  calculationMethod: CalculationMethodId;
  madhab: MadhabId;
  hijriOffset: number;
  use24Hour: boolean;
  athanVolume: number; // 0..100
  city: CityLocation;
  offsets: PrayerOffsets;
}

export interface RingingAlarmPayload {
  alarmId: string;
  name: string;
  time: string;
  sound: AlarmSoundId;
  snoozeMinutes: number;
  volume: number;
  isPrayerAthan?: boolean;
}

export interface ElectronAPI {
  getAppState: () => Promise<{
    settings: AppSettings;
    alarms: Alarm[];
    notifications: PrayerNotificationConfig[];
    prayerTimes: DailyPrayerTimes;
  }>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<AppSettings>;
  getPrayerTimes: (dateKey?: string) => Promise<DailyPrayerTimes>;
  detectLocation: () => Promise<{ success: boolean; city?: CityLocation; error?: string }>;
  saveAlarm: (alarm: Omit<Alarm, 'id' | 'createdAt'> & { id?: string }) => Promise<Alarm[]>;
  deleteAlarm: (id: string) => Promise<Alarm[]>;
  toggleAlarm: (id: string, enabled: boolean) => Promise<Alarm[]>;
  updatePrayerNotification: (config: PrayerNotificationConfig) => Promise<PrayerNotificationConfig[]>;
  dismissRingingAlarm: (alarmId: string) => Promise<void>;
  snoozeRingingAlarm: (alarmId: string, minutes: number) => Promise<void>;
  testAlarmOverlay: () => Promise<void>;
  getWakeStatus?: () => Promise<{ ok: boolean; count: number; error?: string; at: string; nextEvents: string[] }>;
  windowMinimize: () => void;
  windowMaximize: () => void;
  windowClose: () => void;
  getAssetPath: (relativePath: string) => Promise<string>;
  onPrayerTick: (cb: (data: DailyPrayerTimes) => void) => () => void;
  onAlarmRing: (cb: (payload: RingingAlarmPayload) => void) => () => void;
  onPlayAthan: (cb: (payload: { prayerId: PrayerId; prayerNameAr: string; sound: string; volume: number }) => void) => () => void;
  onStopAudio: (cb: () => void) => () => void;
}

declare global {
  interface Window {
    noorAPI?: ElectronAPI;
  }
}
