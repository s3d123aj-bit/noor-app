import type { Alarm, AlarmSoundId, CityLocation, PrayerOffsets } from '../types';

const VALID_SOUNDS: ReadonlySet<AlarmSoundId> = new Set([
  'alarm-noor',
  'alarm-chime',
  'alarm-gentle',
  'athan-makkah',
  'athan-abdulbaset',
  'athan-refaat',
  'athan-minshawi',
  'athan-fajr',
]);

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function clamp(val: number, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function sanitizeText(value: unknown, maxLen: number, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  // Strip control characters and trim whitespace
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function isValidCoordinates(lat: unknown, lon: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function sanitizeCity(city: Partial<CityLocation> | undefined, fallback: CityLocation): CityLocation {
  if (!city || !isValidCoordinates(city.latitude, city.longitude)) return fallback;
  return {
    id: sanitizeText(city.id, 64, fallback.id),
    nameAr: sanitizeText(city.nameAr, 80, fallback.nameAr),
    nameEn: sanitizeText(city.nameEn, 80, fallback.nameEn),
    countryAr: sanitizeText(city.countryAr, 80, ''),
    latitude: Number(city.latitude),
    longitude: Number(city.longitude),
  };
}

export function sanitizeOffsets(offsets: Partial<PrayerOffsets> | undefined, fallback: PrayerOffsets): PrayerOffsets {
  return {
    fajr: clamp(offsets?.fajr ?? fallback.fajr, -30, 30, 0),
    sunrise: clamp(offsets?.sunrise ?? fallback.sunrise, -30, 30, 0),
    dhuhr: clamp(offsets?.dhuhr ?? fallback.dhuhr, -30, 30, 0),
    asr: clamp(offsets?.asr ?? fallback.asr, -30, 30, 0),
    maghrib: clamp(offsets?.maghrib ?? fallback.maghrib, -30, 30, 0),
    isha: clamp(offsets?.isha ?? fallback.isha, -30, 30, 0),
  };
}

export function sanitizeAlarmInput(
  alarm: Omit<Alarm, 'id' | 'createdAt'> & { id?: string }
): Omit<Alarm, 'id' | 'createdAt'> & { id?: string } {
  const safeTime = typeof alarm.time === 'string' && TIME_RE.test(alarm.time) ? alarm.time : '05:00';
  const safeDays = Array.isArray(alarm.days)
    ? Array.from(new Set(alarm.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)))
    : [];
  const safeSound: AlarmSoundId = VALID_SOUNDS.has(alarm.sound) ? alarm.sound : 'alarm-noor';

  return {
    id: alarm.id ? sanitizeText(alarm.id, 80, '') || undefined : undefined,
    name: sanitizeText(alarm.name, 60, 'منبّه'),
    time: safeTime,
    enabled: Boolean(alarm.enabled),
    days: safeDays,
    sound: safeSound,
    snoozeMinutes: clamp(alarm.snoozeMinutes, 1, 60, 5),
    volume: clamp(alarm.volume, 0, 100, 85),
  };
}

export function safeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}
