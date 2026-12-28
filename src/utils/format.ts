import type { CalculationMethodId, CityLocation } from '../types';

export function formatGregorianArabic(date: Date): string {
  return date.toLocaleDateString('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatHijriArabic(date: Date, offsetDays = 0): string {
  const adjusted = new Date(date.getTime() + offsetDays * 86_400_000);
  try {
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(adjusted);
  } catch {
    return new Intl.DateTimeFormat('ar-EG-u-ca-islamic', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(adjusted);
  }
}

export function formatCountdown(ms: number): { hours: string; minutes: string; seconds: string } {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return {
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
  };
}

export function getGreeting(date: Date): { main: string; sub: string } {
  const h = date.getHours();
  if (h >= 4 && h < 12) {
    return { main: 'السلام عليكم ورحمة الله', sub: 'صباح الخير والبركة، طاب يومكم بذكر الله' };
  }
  if (h >= 12 && h < 17) {
    return { main: 'السلام عليكم ورحمة الله', sub: 'طابت أوقاتكم، لا تنسَ ذكر الله في كل حين' };
  }
  if (h >= 17 && h < 21) {
    return { main: 'السلام عليكم ورحمة الله', sub: 'مساء السكينة والطمأنينة' };
  }
  return { main: 'السلام عليكم ورحمة الله', sub: 'ليلة هادئة ومباركة بإذن الله' };
}

export const DAYS_AR = [
  { id: 6, short: 'سبت', full: 'السبت' },
  { id: 0, short: 'أحد', full: 'الأحد' },
  { id: 1, short: 'إثنين', full: 'الإثنين' },
  { id: 2, short: 'ثلاثاء', full: 'الثلاثاء' },
  { id: 3, short: 'أربعاء', full: 'الأربعاء' },
  { id: 4, short: 'خميس', full: 'الخميس' },
  { id: 5, short: 'جمعة', full: 'الجمعة' },
];

export const CALCULATION_METHODS: Array<{ id: CalculationMethodId; label: string }> = [
  { id: 'Egyptian', label: 'الهيئة المصرية العامة للمساحة' },
  { id: 'UmmAlQura', label: 'جامعة أم القرى — مكة المكرمة' },
  { id: 'MuslimWorldLeague', label: 'رابطة العالم الإسلامي' },
  { id: 'Dubai', label: 'دائرة الشؤون الإسلامية — دبي' },
  { id: 'Qatar', label: 'التقويم القطري' },
  { id: 'Kuwait', label: 'وزارة الأوقاف — الكويت' },
  { id: 'Turkey', label: 'رئاسة الشؤون الدينية — تركيا' },
  { id: 'Karachi', label: 'جامعة العلوم الإسلامية — كراتشي' },
  { id: 'NorthAmerica', label: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)' },
  { id: 'Singapore', label: 'مجلس أوغاما الإسلامي — سنغافورة' },
];

export const PRESET_CITIES: CityLocation[] = [
  { id: 'kafr-el-sheikh', nameAr: 'كفر الشيخ', nameEn: 'Kafr El-Sheikh', countryAr: 'مصر', latitude: 31.1107, longitude: 30.9388 },
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', countryAr: 'مصر', latitude: 30.0444, longitude: 31.2357 },
  { id: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria', countryAr: 'مصر', latitude: 31.2001, longitude: 29.9187 },
  { id: 'giza', nameAr: 'الجيزة', nameEn: 'Giza', countryAr: 'مصر', latitude: 30.0131, longitude: 31.2089 },
  { id: 'mansoura', nameAr: 'المنصورة', nameEn: 'Mansoura', countryAr: 'مصر', latitude: 31.0409, longitude: 31.3785 },
  { id: 'tanta', nameAr: 'طنطا', nameEn: 'Tanta', countryAr: 'مصر', latitude: 30.7865, longitude: 31.0004 },
  { id: 'zagazig', nameAr: 'الزقازيق', nameEn: 'Zagazig', countryAr: 'مصر', latitude: 30.5877, longitude: 31.502 },
  { id: 'aswan', nameAr: 'أسوان', nameEn: 'Aswan', countryAr: 'مصر', latitude: 24.0889, longitude: 32.8998 },
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', countryAr: 'السعودية', latitude: 21.4225, longitude: 39.8262 },
  { id: 'madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah', countryAr: 'السعودية', latitude: 24.5247, longitude: 39.5692 },
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', countryAr: 'السعودية', latitude: 24.7136, longitude: 46.6753 },
  { id: 'jeddah', nameAr: 'جدة', nameEn: 'Jeddah', countryAr: 'السعودية', latitude: 21.4858, longitude: 39.1925 },
  { id: 'dubai', nameAr: 'دبي', nameEn: 'Dubai', countryAr: 'الإمارات', latitude: 25.2048, longitude: 55.2708 },
  { id: 'abu-dhabi', nameAr: 'أبو ظبي', nameEn: 'Abu Dhabi', countryAr: 'الإمارات', latitude: 24.4539, longitude: 54.3773 },
  { id: 'doha', nameAr: 'الدوحة', nameEn: 'Doha', countryAr: 'قطر', latitude: 25.2854, longitude: 51.531 },
  { id: 'kuwait', nameAr: 'مدينة الكويت', nameEn: 'Kuwait City', countryAr: 'الكويت', latitude: 29.3759, longitude: 47.9774 },
  { id: 'amman', nameAr: 'عمّان', nameEn: 'Amman', countryAr: 'الأردن', latitude: 31.9454, longitude: 35.9284 },
  { id: 'jerusalem', nameAr: 'القدس', nameEn: 'Jerusalem', countryAr: 'فلسطين', latitude: 31.7683, longitude: 35.2137 },
  { id: 'casablanca', nameAr: 'الدار البيضاء', nameEn: 'Casablanca', countryAr: 'المغرب', latitude: 33.5731, longitude: -7.5898 },
  { id: 'tunis', nameAr: 'تونس', nameEn: 'Tunis', countryAr: 'تونس', latitude: 36.8065, longitude: 10.1815 },
  { id: 'istanbul', nameAr: 'إسطنبول', nameEn: 'Istanbul', countryAr: 'تركيا', latitude: 41.0082, longitude: 28.9784 },
  { id: 'london', nameAr: 'لندن', nameEn: 'London', countryAr: 'المملكة المتحدة', latitude: 51.5072, longitude: -0.1276 },
];
