import React, { useState } from 'react';
import { X, Play, Square, Volume2 } from 'lucide-react';
import type { Alarm, AlarmSoundId } from '../types';
import { DAYS_AR } from '../utils/format';
import { audioPlayer, SOUND_OPTIONS } from '../utils/audio';

interface AlarmModalProps {
  theme: 'dark' | 'light';
  initialAlarm: Alarm | null;
  onClose: () => void;
  onSave: (alarm: Omit<Alarm, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
}

export const AlarmModal: React.FC<AlarmModalProps> = ({ theme, initialAlarm, onClose, onSave }) => {
  const isDark = theme === 'dark';
  const [name, setName] = useState(initialAlarm?.name ?? 'منبّه جديد');
  const [time, setTime] = useState(initialAlarm?.time ?? '05:30');
  const [days, setDays] = useState<number[]>(initialAlarm?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  const [sound, setSound] = useState<AlarmSoundId>(initialAlarm?.sound ?? 'alarm-noor');
  const [snoozeMinutes, setSnoozeMinutes] = useState(initialAlarm?.snoozeMinutes ?? 5);
  const [volume, setVolume] = useState(initialAlarm?.volume ?? 85);
  const [previewing, setPreviewing] = useState(false);

  const toggleDay = (dayId: number) => {
    setDays((prev) => (prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]));
  };

  const handlePreview = async () => {
    if (previewing) {
      audioPlayer.stop();
      setPreviewing(false);
    } else {
      setPreviewing(true);
      await audioPlayer.play(sound, volume, false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    audioPlayer.stop();
    await onSave({
      id: initialAlarm?.id,
      name: name.trim() || 'منبّه',
      time,
      enabled: initialAlarm ? initialAlarm.enabled : true,
      days,
      sound,
      snoozeMinutes,
      volume,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-lg rounded-3xl p-6 border shadow-2xl ${
          isDark ? 'bg-navy-900 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold">
            {initialAlarm ? 'تعديل المنبّه' : 'إضافة منبّه جديد'}
          </h3>
          <button
            onClick={() => {
              audioPlayer.stop();
              onClose();
            }}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">اسم المنبّه</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
                  isDark
                    ? 'bg-navy-950 border-white/10 text-white focus:border-emerald-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">الوقت</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                dir="ltr"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono outline-none ${
                  isDark
                    ? 'bg-navy-950 border-white/10 text-white focus:border-emerald-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500'
                }`}
              />
            </div>
          </div>

          {/* Days of week */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-400">أيام التكرار</label>
              <div className="flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}
                  className="text-emerald-400 hover:underline"
                >
                  كل يوم
                </button>
                <button
                  type="button"
                  onClick={() => setDays([])}
                  className="text-slate-400 hover:underline"
                >
                  مرة واحدة
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAYS_AR.map((d) => {
                const active = days.includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleDay(d.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                      active
                        ? 'bg-emerald-500 text-white border-emerald-400'
                        : isDark
                        ? 'bg-navy-950 border-white/10 text-slate-400'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sound & Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-8">
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">نغمة المنبّه</label>
              <select
                value={sound}
                onChange={(e) => setSound(e.target.value as AlarmSoundId)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
                  isDark
                    ? 'bg-navy-950 border-white/10 text-white focus:border-emerald-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-emerald-500'
                }`}
              >
                {SOUND_OPTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <button
                type="button"
                onClick={handlePreview}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold ${
                  previewing
                    ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                }`}
              >
                {previewing ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{previewing ? 'إيقاف' : 'معاينة'}</span>
              </button>
            </div>
          </div>

          {/* Snooze & Volume */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">مدة الغفوة (دقائق)</label>
              <select
                value={snoozeMinutes}
                onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
                  isDark
                    ? 'bg-navy-950 border-white/10 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                {[3, 5, 10, 15, 20].map((m) => (
                  <option key={m} value={m}>
                    {m} دقائق
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-1.5">
                <span className="flex items-center gap-1">
                  <Volume2 className="w-3.5 h-3.5" />
                  مستوى الصوت
                </span>
                <span className="text-emerald-400 font-mono">{volume}%</span>
              </label>
              <input
                type="range"
                min={10}
                max={100}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-full accent-emerald-500 mt-2"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                audioPlayer.stop();
                onClose();
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                isDark ? 'text-slate-300 hover:bg-white/5' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25"
            >
              حفظ المنبّه
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
