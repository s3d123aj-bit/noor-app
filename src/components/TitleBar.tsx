import React from 'react';
import { Minus, Square, X, Moon } from 'lucide-react';

interface TitleBarProps {
  theme: 'dark' | 'light';
}

export const TitleBar: React.FC<TitleBarProps> = ({ theme }) => {
  if (typeof window !== 'undefined' && !window.noorAPI) {
    return null;
  }
  const isDark = theme === 'dark';

  return (
    <header
      className={`h-10 flex items-center justify-between px-4 select-none app-drag border-b transition-colors ${
        isDark
          ? 'bg-navy-950/90 border-white/5 text-slate-300'
          : 'bg-white/90 border-slate-200/80 text-slate-700'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-sm">
          <Moon className="w-3.5 h-3.5 text-gold-400" />
        </div>
        <span className="text-xs font-bold tracking-wide">نُور — Noor Desktop</span>
      </div>

      <div className="flex items-center gap-1 app-no-drag">
        <button
          onClick={() => window.noorAPI?.windowMinimize()}
          title="تصغير"
          className={`w-8 h-7 rounded-md flex items-center justify-center transition-colors ${
            isDark ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-500 hover:text-slate-900'
          }`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => window.noorAPI?.windowMaximize()}
          title="تكبير / استعادة"
          className={`w-8 h-7 rounded-md flex items-center justify-center transition-colors ${
            isDark ? 'hover:bg-white/10 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-500 hover:text-slate-900'
          }`}
        >
          <Square className="w-3 h-3" />
        </button>
        <button
          onClick={() => window.noorAPI?.windowClose()}
          title="إغلاق"
          className="w-8 h-7 rounded-md flex items-center justify-center transition-colors hover:bg-rose-500 hover:text-white text-slate-400"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
