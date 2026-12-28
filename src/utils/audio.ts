import { getPlatformAPI } from './webFallback';

class AudioController {
  private currentAudio: HTMLAudioElement | null = null;

  async play(soundId: string, volumePercent: number, loop: boolean): Promise<void> {
    this.stop();
    try {
      const api = getPlatformAPI();
      const url = await api.getAssetPath(`sounds/${soundId}.wav`);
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
  { id: 'alarm-noor', label: 'نغمة نور الهادئة', category: 'alarm' },
  { id: 'alarm-chime', label: 'جرس كلاسيكي واضح', category: 'alarm' },
  { id: 'alarm-gentle', label: 'إشراقة الفجر الناعمة', category: 'alarm' },
  { id: 'athan-makkah', label: 'نداء الأذان (مقام الحجاز)', category: 'athan' },
  { id: 'athan-fajr', label: 'نداء أذان الفجر', category: 'athan' },
];
