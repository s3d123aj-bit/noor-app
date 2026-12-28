import React from 'react';
import { motion } from 'framer-motion';
import { AlarmClock, BellOff, Clock } from 'lucide-react';
import type { RingingAlarmPayload } from '../types';

interface AlarmRingingOverlayProps {
  alarm: RingingAlarmPayload;
  onDismiss: () => void;
  onSnooze: () => void;
}

export const AlarmRingingOverlay: React.FC<AlarmRingingOverlayProps> = ({
  alarm,
  onDismiss,
  onSnooze,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-navy-950/95 backdrop-blur-2xl islamic-pattern p-6 text-white select-none"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/20 via-transparent to-gold-500/15 pointer-events-none" />

      {/* Pulsing rings */}
      <div className="relative flex items-center justify-center mb-8">
        <span className="absolute w-44 h-44 rounded-full bg-emerald-500/20 animate-ping" />
        <span className="absolute w-36 h-36 rounded-full bg-emerald-500/30 animate-pulse" />
        <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-2xl shadow-emerald-500/40 border border-emerald-300/40">
          <AlarmClock className="w-14 h-14 text-white animate-bounce" />
        </div>
      </div>

      <div dir="ltr" className="text-6xl font-extrabold font-mono tracking-tight text-white mb-3">
        {alarm.time}
      </div>

      <h2 className="text-3xl font-bold font-amiri text-gold-400 mb-2">{alarm.name}</h2>
      <p className="text-sm text-slate-300 mb-10">حان وقت الاستيقاظ — بارك الله لك في يومك</p>

      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={onSnooze}
          className="flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-base font-bold transition-all backdrop-blur-md"
        >
          <Clock className="w-5 h-5 text-gold-400" />
          <span>غفوة ({alarm.snoozeMinutes} دقائق)</span>
        </button>

        <button
          onClick={onDismiss}
          className="flex items-center gap-2.5 px-10 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-base font-bold shadow-xl shadow-emerald-500/30 transition-all"
        >
          <BellOff className="w-5 h-5" />
          <span>إيقاف المنبّه</span>
        </button>
      </div>
    </motion.div>
  );
};
