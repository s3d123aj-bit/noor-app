import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlarmClock, Plus, Edit3, Trash2, Volume2, Clock, Sparkles } from 'lucide-react';
import type { Alarm } from '../types';
import { DAYS_AR } from '../utils/format';
import { SOUND_OPTIONS } from '../utils/audio';
import { AlarmModal } from './AlarmModal';

interface AlarmsViewProps {
  alarms: Alarm[];
  theme: 'dark' | 'light';
  onSaveAlarm: (alarm: Omit<Alarm, 'id' | 'createdAt'> & { id?: string }) => Promise<void>;
  onDeleteAlarm: (id: string) => Promise<void>;
  onToggleAlarm: (id: string, enabled: boolean) => Promise<void>;
}

export const AlarmsView: React.FC<AlarmsViewProps> = ({
  alarms,
  theme,
  onSaveAlarm,
  onDeleteAlarm,
  onToggleAlarm,
}) => {
  const isDark = theme === 'dark';
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<Alarm | null>(null);

  const openCreate = () => {
    setEditingAlarm(null);
    setModalOpen(true);
  };

  const openEdit = (alarm: Alarm) => {
    setEditingAlarm(alarm);
    setModalOpen(true);
  };

  const formatAlarmTime = (hhmm: string) => {
    const [hStr, mStr] = hhmm.split(':');
    const h = Number(hStr);
    const period = h >= 12 ? 'م' : 'ص';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return { main: `${String(h12).padStart(2, '0')}:${mStr}`, period };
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
            المنبه الذكي
          </h2>
          <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            منبهات متعددة تعمل في الخلفية حتى عند تصغير التطبيق
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.noorAPI?.testAlarmOverlay()}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
              isDark
                ? 'bg-navy-800 border-white/10 text-slate-200 hover:bg-navy-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-4 h-4 text-gold-400" />
            <span>تجربة شاشة الرنين</span>
          </button>

          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-lg shadow-emerald-500/25 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة منبّه جديد</span>
          </button>
        </div>
      </div>

      {alarms.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <AlarmClock className="w-12 h-12 text-emerald-400/60 mx-auto mb-3" />
          <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            لا توجد منبهات حالياً
          </h3>
          <p className={`text-sm mt-1 mb-5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            أنشئ منبهك الأول للاستيقاظ لصلاة الفجر أو المواعيد المهمة
          </p>
          <button
            onClick={openCreate}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold"
          >
            إنشاء منبّه الآن
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alarms.map((alarm) => {
            const { main, period } = formatAlarmTime(alarm.time);
            const soundLabel = SOUND_OPTIONS.find((s) => s.id === alarm.sound)?.label ?? alarm.sound;

            return (
              <motion.div
                key={alarm.id}
                layout
                className={`glass-card rounded-3xl p-5 border transition-all ${
                  alarm.enabled
                    ? 'border-emerald-500/35'
                    : isDark
                    ? 'border-white/5 opacity-70'
                    : 'border-slate-200 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span
                        dir="ltr"
                        className={`text-4xl font-extrabold font-mono ${
                          alarm.enabled
                            ? isDark
                              ? 'text-white'
                              : 'text-slate-900'
                            : 'text-slate-400'
                        }`}
                      >
                        {main}
                      </span>
                      <span className="text-sm font-bold text-emerald-400">{period}</span>
                    </div>
                    <h3
                      className={`text-base font-bold mt-1 ${
                        isDark ? 'text-slate-200' : 'text-slate-800'
                      }`}
                    >
                      {alarm.name}
                    </h3>
                  </div>

                  {/* Toggle Switch */}
                  <button
                    onClick={() => onToggleAlarm(alarm.id, !alarm.enabled)}
                    aria-label="تفعيل أو تعطيل المنبه"
                    className={`relative w-13 h-7 w-12 rounded-full transition-colors p-1 ${
                      alarm.enabled ? 'bg-emerald-500' : isDark ? 'bg-navy-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        alarm.enabled ? '-translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Days pills */}
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {alarm.days.length === 0 ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gold-500/15 text-gold-400 border border-gold-500/25">
                      مرة واحدة فقط
                    </span>
                  ) : (
                    DAYS_AR.map((d) => {
                      const active = alarm.days.includes(d.id);
                      return (
                        <span
                          key={d.id}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            active
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : isDark
                              ? 'bg-white/5 text-slate-500'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {d.short}
                        </span>
                      );
                    })
                  )}
                </div>

                {/* Meta & Actions */}
                <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-white/10 text-xs">
                  <div className={`flex items-center gap-3 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    <span className="flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                      {soundLabel} ({alarm.volume}%)
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gold-400" />
                      غفوة {alarm.snoozeMinutes} د
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEdit(alarm)}
                      title="تعديل"
                      className={`p-2 rounded-lg transition-colors ${
                        isDark
                          ? 'hover:bg-white/10 text-slate-300'
                          : 'hover:bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDeleteAlarm(alarm.id)}
                      title="حذف"
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/15 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <AlarmModal
          theme={theme}
          initialAlarm={editingAlarm}
          onClose={() => setModalOpen(false)}
          onSave={async (data) => {
            await onSaveAlarm(data);
            setModalOpen(false);
          }}
        />
      )}
    </motion.div>
  );
};
