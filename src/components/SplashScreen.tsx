import React from 'react';
import { motion } from 'framer-motion';
import { Moon } from 'lucide-react';

export const SplashScreen: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03 }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-navy-950 islamic-pattern select-none"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-transparent to-gold-500/10 pointer-events-none" />

      <motion.div
        initial={{ scale: 0.75, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="relative flex items-center justify-center w-28 h-28 rounded-3xl overflow-hidden shadow-2xl shadow-emerald-500/30 border border-emerald-400/30 mb-6"
      >
        <img src="./assets/icon-192.png" alt="نور" className="w-full h-full object-cover" />
      </motion.div>

      <motion.h1
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="text-4xl font-bold tracking-wide text-white font-amiri"
      >
        نُور
      </motion.h1>

      <motion.p
        initial={{ y: 10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.5 }}
        className="mt-2 text-sm text-emerald-300/80 font-medium"
      >
        مواقيت الصلاة والمنبه الذكي
      </motion.p>

      <motion.div
        initial={{ width: 0 }}
        animate={{ width: 160 }}
        transition={{ delay: 0.4, duration: 1.0, ease: 'easeInOut' }}
        className="mt-8 h-1 rounded-full bg-gradient-to-l from-emerald-400 to-gold-400"
      />
    </motion.div>
  );
};
