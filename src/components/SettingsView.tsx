import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon, Power, MonitorDown, Clock, Calendar, Database, Laptop, RefreshCw, Download } from 'lucide-react';
import type { AppSettings } from '../types';
import { checkForAppUpdate, type UpdateInfo } from '../utils/updateChecker';
import {
  applyOtaUpdate,
  checkAndDownloadOtaUpdate,
  getActiveOtaVersion,
  type OtaUpdateReady,
} from '../utils/otaUpdater';
import { isNativeApp } from '../utils/mobileScheduler';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings }) => {
  const isDark = settings.theme === 'dark';
  const isDesktop = typeof window !== 'undefined' && !!window.noorAPI;
  const [wakeStatus, setWakeStatus] = useState<{ ok: boolean; count: number; nextEvents: string[] } | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [otaReady, setOtaReady] = useState<OtaUpdateReady | null>(null);
  const [updateResult, setUpdateResult] = useState<{ status: 'idle' | 'latest' | 'available' | 'error'; info?: UpdateInfo }>({ status: 'idle' });
  const activeVersion = getActiveOtaVersion();
  const isNative = isNativeApp();

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateResult({ status: 'idle' });
    setOtaReady(null);

    if (isNative) {
      const ota = await checkAndDownloadOtaUpdate();
      setCheckingUpdate(false);
      if (ota.status === 'downloaded' && ota.update) {
        setOtaReady(ota.update);
        setUpdateResult({ status: 'available' });
      } else if (ota.status === 'up-to-date') {
        setUpdateResult({ status: 'latest' });
      } else {
        setUpdateResult({ status: 'error' });
      }
      return;
    }

    const info = await checkForAppUpdate();
    setCheckingUpdate(false);
    if (!info) {
      setUpdateResult({ status: 'error' });
    } else if (info.hasUpdate) {
      setUpdateResult({ status: 'available', info });
    } else {
      setUpdateResult({ status: 'latest', info });
    }
  };

  useEffect(() => {
    if (!window.noorAPI?.getWakeStatus) return;
    const load = () => window.noorAPI?.getWakeStatus?.().then(setWakeStatus).catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [settings.wakeFromSleep]);

  const ToggleRow: React.FC<{
    icon: React.FC<{ className?: string }>;
    title: string;
    description: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }> = ({ icon: Icon, title, description, checked, onChange }) => (
    <div className="flex items-center justify-between py-4 border-b border-white/10 last:border-b-0">
      <div className="flex items-center gap-3.5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            isDark ? 'bg-white/5 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {title}
          </div>
          <div className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {description}
          </div>
        </div>
      </div>

      <button
        onClick={() => onChange(!checked)}
        className={`relative w-12 h-7 rounded-full transition-colors p-1 ${
          checked ? 'bg-emerald-500' : isDark ? 'bg-navy-700' : 'bg-slate-300'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? '-translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6 max-w-4xl"
    >
      <div>
        <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
          الإعدادات العامة
        </h2>
        <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          تخصيص المظهر وسلوك التطبيق وتشغيله مع نظام ويندوز
        </p>
      </div>

      {/* Appearance & System */}
      <div className="glass-card rounded-3xl p-6">
        <h3 className={`text-base font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
          المظهر والنظام
        </h3>

        <ToggleRow
          icon={isDark ? Moon : Sun}
          title="المظهر الداكن (الوضع الليلي)"
          description="واجهة مريحة للعين بدرجات الكحلي العميق والأخضر الزمردي"
          checked={isDark}
          onChange={(val) => onUpdateSettings({ theme: val ? 'dark' : 'light' })}
        />

        <ToggleRow
          icon={Power}
          title="التشغيل التلقائي مع ويندوز"
          description="فتح تطبيق نور تلقائياً عند بدء تشغيل جهاز الكمبيوتر"
          checked={settings.autoStart}
          onChange={(val) => onUpdateSettings({ autoStart: val })}
        />

        <ToggleRow
          icon={MonitorDown}
          title="التصغير إلى شريط النظام (System Tray)"
          description="استمرار عمل المنبهات وتنبيهات الأذان في الخلفية عند إغلاق النافذة"
          checked={settings.minimizeToTray}
          onChange={(val) => onUpdateSettings({ minimizeToTray: val })}
        />

        <ToggleRow
          icon={Clock}
          title="نظام 24 ساعة"
          description="عرض الساعة ومواقيت الصلاة بنظام 24 ساعة بدلاً من 12 ساعة"
          checked={settings.use24Hour}
          onChange={(val) => onUpdateSettings({ use24Hour: val })}
        />

        {isDesktop && (
          <ToggleRow
            icon={Laptop}
            title="إيقاظ اللاب من السكون للمنبه والأذان"
            description="حتى لو الغطا مقفول (Sleep) — ويندوز يصحّي الجهاز قبل المنبه بدقيقة ونصف"
            checked={settings.wakeFromSleep ?? true}
            onChange={(val) => onUpdateSettings({ wakeFromSleep: val })}
          />
        )}
        {isDesktop && settings.wakeFromSleep && wakeStatus && (
          <div className="text-xs pt-3 text-emerald-400 font-semibold">
            {wakeStatus.ok
              ? `✓ تمت جدولة ${wakeStatus.count} موعد إيقاظ خلال الـ 48 ساعة القادمة`
              : '⚠ تعذّر جدولة الإيقاظ — تأكد من تفعيل Wake Timers في إعدادات الطاقة'}
          </div>
        )}
      </div>

      {/* Calendar & Offline Storage */}
      <div className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isDark ? 'bg-white/5 text-gold-400' : 'bg-amber-50 text-amber-600'
              }`}
            >
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                تعديل التاريخ الهجري
              </div>
              <div className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                تقديم أو تأخير التاريخ الهجري حسب رؤية الهلال المحلية
              </div>
            </div>
          </div>

          <select
            value={settings.hijriOffset}
            onChange={(e) => onUpdateSettings({ hijriOffset: Number(e.target.value) })}
            className={`px-4 py-2 rounded-xl border text-sm outline-none ${
              isDark
                ? 'bg-navy-950 border-white/10 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {[-2, -1, 0, 1, 2].map((d) => (
              <option key={d} value={d}>
                {d === 0 ? 'تلقائي (0 يوم)' : d > 0 ? `+${d} يوم` : `${d} يوم`}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
            <Database className="w-4 h-4 shrink-0" />
            <span>
              {isDesktop
                ? 'قاعدة البيانات المحلية (SQLite) نشطة — جميع الإعدادات والمواقيت محفوظة للعمل دون إنترنت'
                : 'التخزين المحلي نشط — التطبيق والأصوات متاحة للعمل دون إنترنت'}
            </span>
          </div>
          <span className="text-slate-400 font-mono">v{activeVersion}</span>
        </div>

        {/* App Updates Checker (Live OTA inside APK + GitHub Releases) */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className={`text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {isNative ? 'التحديث التلقائي المباشر' : 'تحديثات التطبيق (أندرويد APK)'}
            </div>
            <div className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {updateResult.status === 'latest'
                ? `✓ أنت تستخدم أحدث إصدار (v${activeVersion})`
                : otaReady
                ? `🎉 تم تنزيل الإصدار v${otaReady.version} — اضغط لإعادة التشغيل`
                : updateResult.status === 'available' && updateResult.info
                ? `🎉 يتوفر إصدار جديد: v${updateResult.info.latestVersion}`
                : updateResult.status === 'error'
                ? 'تعذر التحقق من التحديثات الآن — تأكد من الاتصال بالإنترنت'
                : isNative
                ? 'تنزل التحديثات تلقائياً داخل نفس التطبيق بدون تحميل APK جديد'
                : 'تحقق تلقائياً من وجود إصدار أحدث لتنزيله'}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {otaReady && (
              <button
                onClick={() => applyOtaUpdate(otaReady)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث وإعادة التشغيل</span>
              </button>
            )}
            {updateResult.status === 'available' && updateResult.info && !otaReady && (
              <button
                onClick={() =>
                  window.open(
                    updateResult.info!.apkUrl || updateResult.info!.releaseUrl,
                    '_blank',
                    'noopener,noreferrer'
                  )
                }
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تنزيل التحديث</span>
              </button>
            )}
            <button
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors disabled:opacity-60 ${
                isDark
                  ? 'bg-navy-800 border-white/10 text-slate-200 hover:bg-navy-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
              <span>التحقق من التحديثات</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
