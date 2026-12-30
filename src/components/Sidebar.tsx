import React from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Clock,
  AlarmClock,
  Bell,
  Settings,
  Moon,
  Sun,
  MapPin,
  Share2,
  BookOpen,
} from 'lucide-react';
import type { DailyPrayerTimes } from '../types';

export type NavTab = 'dashboard' | 'prayers' | 'alarms' | 'adhkar' | 'notifications' | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenShare: () => void;
  prayerTimes: DailyPrayerTimes | null;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { id: 'prayers', label: 'مواقيت الصلاة', icon: Clock },
  { id: 'alarms', label: 'المنبه الذكي', icon: AlarmClock },
  { id: 'adhkar', label: 'الأذكار والتسابيح', icon: BookOpen },
  { id: 'notifications', label: 'تنبيهات الأذان', icon: Bell },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onOpenShare,
  prayerTimes,
}) => {
  const isDark = theme === 'dark';

  return (
    <aside
      className={`hidden md:flex w-64 shrink-0 flex-col justify-between p-4 border-l transition-colors ${
        isDark
          ? 'bg-navy-900/70 border-white/5'
          : 'bg-white/80 border-slate-200/80'
      }`}
    >
      <div>
        {/* Brand card */}
        <div className="flex items-center gap-3 px-3 py-3 mb-6 rounded-2xl bg-gradient-to-l from-emerald-500/15 to-transparent border border-emerald-500/20">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-lg shadow-emerald-500/25">
            <Moon className="w-6 h-6 text-gold-400" />
          </div>
          <div>
            <h1 className={`text-xl font-bold font-amiri leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              نُور
            </h1>
            <p className="text-[11px] text-emerald-500 font-semibold">Noor Desktop</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-all ${
                  isActive
                    ? isDark
                      ? 'text-white'
                      : 'text-emerald-950'
                    : isDark
                    ? 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className={`absolute inset-0 rounded-xl border ${
                      isDark
                        ? 'bg-gradient-to-l from-emerald-500/25 to-emerald-600/10 border-emerald-400/30 shadow-lg shadow-emerald-500/10'
                        : 'bg-emerald-50 border-emerald-200 shadow-sm'
                    }`}
                  />
                )}
                <Icon
                  className={`relative z-10 w-5 h-5 transition-colors ${
                    isActive ? 'text-emerald-400' : ''
                  }`}
                />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom status & theme toggle */}
      <div className="space-y-3">
        {prayerTimes && (
          <div
            className={`p-3.5 rounded-2xl border text-xs ${
              isDark
                ? 'bg-navy-950/60 border-white/5 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-emerald-500 font-semibold mb-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{prayerTimes.city.nameAr}</span>
            </div>
            {prayerTimes.nextPrayer && (
              <div className="flex items-center justify-between mt-1.5">
                <span className="opacity-75">الصلاة القادمة:</span>
                <span className="font-bold text-emerald-400">
                  {prayerTimes.nextPrayer.nameAr} ({prayerTimes.nextPrayer.formattedTime})
                </span>
              </div>
            )}
          </div>
        )}

        <button
          onClick={onOpenShare}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
            isDark
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/20'
              : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
          }`}
        >
          <span className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-emerald-400" />
            مشاركة التطبيق والهاتف
          </span>
        </button>

        <button
          onClick={onToggleTheme}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
            isDark
              ? 'bg-navy-950/50 border-white/10 text-slate-300 hover:bg-white/5'
              : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/70'
          }`}
        >
          <span className="flex items-center gap-2">
            {isDark ? <Sun className="w-4 h-4 text-gold-400" /> : <Moon className="w-4 h-4 text-emerald-600" />}
            {isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
          </span>
          <span className="text-[10px] opacity-60">{isDark ? 'فاتح' : 'داكن'}</span>
        </button>
      </div>
    </aside>
  );
};
