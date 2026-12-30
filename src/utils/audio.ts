import { getPlatformAPI } from './webFallback';

const MP3_SOUNDS: ReadonlySet<string> = new Set([
  'athan-makkah',
  'athan-abdulbaset',
  'athan-refaat',
  'athan-minshawi',
]);

export function getSoundFilename(soundId: string): string {
  const ext = MP3_SOUNDS.has(soundId) ? 'mp3' : 'wav';
  return `sounds/${soundId}.${ext}`;
}

class AudioController {
  private currentAudio: HTMLAudioElement | null = null;

  async play(soundId: string, volumePercent: number, loop: boolean): Promise<void> {
    this.stop();
    try {
      const api = getPlatformAPI();
      const url = await api.getAssetPath(getSoundFilename(soundId));
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, volumePercent / 100));
      audio.loop = loop;
      this.currentAudio = audio;
      await audio.play();
    } catch (err) {
      console.error('Audio playback failed:', err);
    }
  }

  stop(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
  }
}

export const audioPlayer = new AudioController();

export const SOUND_OPTIONS: Array<{ id: string; label: string; category: 'alarm' | 'athan' }> = [
  { id: 'athan-makkah', label: 'أذان الحرم المكي (حقيقي)', category: 'athan' },
  { id: 'athan-abdulbaset', label: 'الشيخ عبد الباسط عبد الصمد (حقيقي)', category: 'athan' },
  { id: 'athan-refaat', label: 'الشيخ محمد رفعت (حقيقي)', category: 'athan' },
  { id: 'athan-minshawi', label: 'الشيخ محمد صديق المنشاوي (حقيقي)', category: 'athan' },
  { id: 'alarm-noor', label: 'نغمة نور الهادئة', category: 'alarm' },
  { id: 'alarm-chime', label: 'جرس كلاسيكي واضح', category: 'alarm' },
  { id: 'alarm-gentle', label: 'إشراقة الفجر الناعمة', category: 'alarm' },
  { id: 'athan-fajr', label: 'نغمة فجر هادئة (بديلة)', category: 'athan' },
];

export const ATHAN_OPTIONS = SOUND_OPTIONS.filter(
  (s) => s.category === 'athan' && s.id !== 'athan-fajr'
);
