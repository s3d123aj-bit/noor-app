import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  BookOpen,
  RotateCcw,
  Plus,
  Check,
  Copy,
  Share2,
  Search,
  Trash2,
  ChevronLeft,
} from 'lucide-react';
import { ADHKAR_CATEGORIES, TASBIH_LIST, type TasbihItem } from '../data/adhkarData';

interface AdhkarViewProps {
  theme: 'dark' | 'light';
  initialMode?: 'tasbih' | 'adhkar';
}

const STORAGE_STATS_KEY = 'noor_tasbih_stats_v1';
const STORAGE_CUSTOM_KEY = 'noor_tasbih_custom_v1';
const STORAGE_PROGRESS_KEY = 'noor_adhkar_progress_v1';

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function vibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

export const AdhkarView: React.FC<AdhkarViewProps> = ({ theme, initialMode = 'tasbih' }) => {
  const isDark = theme === 'dark';
  const [mode, setMode] = useState<'tasbih' | 'adhkar'>(initialMode);

  // --- Tasbih state ---
  const [customList, setCustomList] = useState<TasbihItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_KEY);
      return raw ? (JSON.parse(raw) as TasbihItem[]) : [];
    } catch {
      return [];
    }
  });
  const allTasbih = useMemo(() => [...TASBIH_LIST, ...customList], [customList]);
  const [selectedId, setSelectedId] = useState<string>(TASBIH_LIST[0].id);
  const selectedTasbih = allTasbih.find((t) => t.id === selectedId) ?? TASBIH_LIST[0];

  const [count, setCount] = useState(0);
  const [target, setTarget] = useState<number>(TASBIH_LIST[0].target);
  const [stats, setStats] = useState<{ total: number; today: number; date: string }>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === todayKey()) return parsed;
        return { total: Number(parsed.total) || 0, today: 0, date: todayKey() };
      }
    } catch {
      // ignore
    }
    return { total: 0, today: 0, date: todayKey() };
  });

  const [showAddForm, setShowAddForm] = useState(false);
  const [newText, setNewText] = useState('');
  const [newTarget, setNewTarget] = useState(33);

  // --- Adhkar state ---
  const [activeCategoryId, setActiveCategoryId] = useState<string>('sabah');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === todayKey() && parsed.counts) return parsed.counts;
      }
    } catch {
      // ignore
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(stats));
    } catch {
      // ignore
    }
  }, [stats]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(customList));
    } catch {
      // ignore
    }
  }, [customList]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_PROGRESS_KEY,
        JSON.stringify({ date: todayKey(), counts: progress })
      );
    } catch {
      // ignore
    }
  }, [progress]);

  const handleSelectTasbih = (item: TasbihItem) => {
    setSelectedId(item.id);
    setCount(0);
    setTarget(item.target);
  };

  const handleTapTasbih = () => {
    const next = count + 1;
    setCount(next);
    setStats((prev) => ({
      total: prev.total + 1,
      today: prev.date === todayKey() ? prev.today + 1 : 1,
      date: todayKey(),
    }));
    if (target > 0 && next === target) {
      vibrate([60, 40, 60]);
    } else {
      vibrate(20);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newText.trim().slice(0, 140);
    if (!cleaned) return;
    const item: TasbihItem = {
      id: `custom-${Date.now()}`,
      text: cleaned,
      target: Math.max(1, Math.min(1000, Number(newTarget) || 33)),
      virtue: 'ذكر مخصّص',
    };
    setCustomList((prev) => [...prev, item]);
    handleSelectTasbih(item);
    setNewText('');
    setShowAddForm(false);
  };

  const handleDeleteCustom = (id: string) => {
    setCustomList((prev) => prev.filter((c) => c.id !== id));
    if (selectedId === id) handleSelectTasbih(TASBIH_LIST[0]);
  };

  const ringRadius = 92;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringRatio = target > 0 ? Math.min(1, count / target) : (count % 33) / 33;
  const ringOffset = ringCircumference * (1 - ringRatio);
  const completedTarget = target > 0 && count >= target;

  // Adhkar helpers
  const activeCategory =
    ADHKAR_CATEGORIES.find((c) => c.id === activeCategoryId) ?? ADHKAR_CATEGORIES[0];

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return activeCategory.items.map((item) => ({ ...item, catTitle: activeCategory.title }));
    const results: Array<(typeof activeCategory.items)[number] & { catTitle: string }> = [];
    for (const cat of ADHKAR_CATEGORIES) {
      for (const item of cat.items) {
        if (item.text.includes(q) || item.reference.includes(q) || cat.title.includes(q)) {
          results.push({ ...item, catTitle: cat.title });
        }
      }
    }
    return results;
  }, [searchQuery, activeCategory]);

  const catCompletedCount = activeCategory.items.filter(
    (item) => (progress[item.id] ?? 0) >= item.count
  ).length;

  const handleTapDhikr = (id: string, maxCount: number) => {
    const cur = progress[id] ?? 0;
    if (cur >= maxCount) return;
    const next = cur + 1;
    setProgress((prev) => ({ ...prev, [id]: next }));
    vibrate(next >= maxCount ? [50, 30, 50] : 18);
  };

  const handleResetCategory = () => {
    setProgress((prev) => {
      const next = { ...prev };
      for (const item of activeCategory.items) delete next[item.id];
      return next;
    });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleShare = async (text: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ذكر من تطبيق نور', text });
        return;
      } catch {
        // cancelled
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            الأذكار والتسابيح
          </h2>
          <p className={`text-sm mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            المسبحة الإلكترونية وأذكار حصن المسلم كاملة — تعمل 100% بدون إنترنت
          </p>
        </div>

        <div
          className={`flex p-1 rounded-2xl border ${
            isDark ? 'bg-navy-900 border-white/10' : 'bg-slate-200/70 border-slate-200'
          }`}
        >
          <button
            onClick={() => setMode('tasbih')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'tasbih'
                ? 'bg-emerald-500 text-white shadow'
                : isDark
                ? 'text-slate-300'
                : 'text-slate-700'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>المسبحة والتسابيح</span>
          </button>
          <button
            onClick={() => setMode('adhkar')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'adhkar'
                ? 'bg-emerald-500 text-white shadow'
                : isDark
                ? 'text-slate-300'
                : 'text-slate-700'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>الأذكار الشاملة</span>
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'tasbih' ? (
          <motion.div
            key="tasbih"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5"
          >
            {/* Interactive Counter Card */}
            <div className="lg:col-span-6 glass-card rounded-3xl p-6 flex flex-col items-center justify-between text-center relative overflow-hidden">
              <div className="w-full flex items-center justify-between text-xs mb-3">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold border border-emerald-500/25">
                  اليوم: {stats.today} تسبيحة
                </span>
                <span className="px-3 py-1 rounded-full bg-gold-500/15 text-gold-400 font-semibold border border-gold-500/25">
                  الإجمالي: {stats.total}
                </span>
              </div>

              <p
                className={`text-xl sm:text-2xl font-bold font-amiri leading-relaxed my-2 px-2 ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {selectedTasbih.text}
              </p>
              <p className={`text-xs mb-5 ${isDark ? 'text-emerald-300/80' : 'text-emerald-700'}`}>
                {selectedTasbih.virtue}
              </p>

              {/* Big Circular Tap Button */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleTapTasbih}
                className="relative flex items-center justify-center w-56 h-56 rounded-full cursor-pointer select-none focus:outline-none"
                aria-label="اضغط للتسبيح"
              >
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 216 216">
                  <circle
                    cx="108"
                    cy="108"
                    r={ringRadius}
                    fill="none"
                    stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)'}
                    strokeWidth="12"
                  />
                  <motion.circle
                    cx="108"
                    cy="108"
                    r={ringRadius}
                    fill="none"
                    stroke={completedTarget ? '#fbbf24' : '#10b981'}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    animate={{ strokeDashoffset: ringOffset }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  />
                </svg>

                <div
                  className={`w-40 h-40 rounded-full flex flex-col items-center justify-center shadow-2xl border transition-colors ${
                    completedTarget
                      ? 'bg-gradient-to-br from-gold-500/30 to-emerald-700/40 border-gold-400/50'
                      : isDark
                      ? 'bg-gradient-to-br from-emerald-600/30 to-navy-900 border-emerald-400/30'
                      : 'bg-gradient-to-br from-emerald-500 to-emerald-700 border-emerald-400/40 text-white'
                  }`}
                >
                  <span className="text-5xl font-extrabold font-mono text-white drop-shadow">
                    {count}
                  </span>
                  <span className="text-xs font-semibold text-emerald-100/90 mt-1">
                    {target > 0 ? `من ${target}` : 'اضغط للتسبيح'}
                  </span>
                  {completedTarget && (
                    <span className="text-[11px] font-bold text-gold-300 mt-1 flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" />
                      ما شاء الله، أتممت العدد
                    </span>
                  )}
                </div>
              </motion.button>

              {/* Target & Reset Controls */}
              <div className="w-full flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-white/10">
                <div className="flex items-center gap-1.5">
                  {[33, 34, 99, 100, 0].map((val) => (
                    <button
                      key={val}
                      onClick={() => {
                        setTarget(val);
                        setCount(0);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        target === val
                          ? 'bg-emerald-500 text-white border-emerald-400'
                          : isDark
                          ? 'bg-white/5 border-white/10 text-slate-300'
                          : 'bg-slate-100 border-slate-200 text-slate-700'
                      }`}
                    >
                      {val === 0 ? '∞' : val}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCount(0)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    isDark
                      ? 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>تصفير</span>
                </button>
              </div>
            </div>

            {/* All Tasbih List */}
            <div className="lg:col-span-6 glass-card rounded-3xl p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  جميع التسابيح المأثورة ({allTasbih.length})
                </h3>
                <button
                  onClick={() => setShowAddForm((v) => !v)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة ذكر</span>
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleAddCustom}
                  className={`mb-3 p-3.5 rounded-2xl border space-y-2.5 ${
                    isDark ? 'bg-navy-950/70 border-white/10' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <input
                    type="text"
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    placeholder="اكتب الذكر أو التسبيح المخصّص..."
                    maxLength={140}
                    required
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                      isDark
                        ? 'bg-navy-900 border-white/10 text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="opacity-75">العدد:</span>
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={newTarget}
                        onChange={(e) => setNewTarget(Number(e.target.value))}
                        className={`w-20 px-2.5 py-1 rounded-lg border text-xs font-mono outline-none ${
                          isDark
                            ? 'bg-navy-900 border-white/10 text-white'
                            : 'bg-white border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold"
                    >
                      حفظ
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2 max-h-[430px] overflow-y-auto pl-1 scroll-touch">
                {allTasbih.map((item) => {
                  const active = item.id === selectedTasbih.id;
                  const isCustom = item.id.startsWith('custom-');
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectTasbih(item)}
                      className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        active
                          ? 'bg-emerald-500/20 border-emerald-400/50'
                          : isDark
                          ? 'bg-navy-950/40 border-white/5 hover:border-emerald-500/30'
                          : 'bg-slate-50 border-slate-200 hover:border-emerald-400/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-bold font-amiri leading-snug ${
                            active
                              ? 'text-emerald-300'
                              : isDark
                              ? 'text-white'
                              : 'text-slate-900'
                          }`}
                        >
                          {item.text}
                        </div>
                        <div className="text-[11px] opacity-70 mt-1 line-clamp-1">
                          {item.virtue}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-gold-500/15 text-gold-400">
                          {item.target}×
                        </span>
                        {isCustom && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustom(item.id);
                            }}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                            aria-label="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="adhkar"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-4"
          >
            {/* Search & Categories */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في جميع الأذكار (مثلاً: الكرسي، السفر، الرزق، النوم...)"
                className={`w-full pr-11 pl-4 py-3 rounded-2xl border text-sm outline-none ${
                  isDark
                    ? 'bg-navy-900/80 border-white/10 text-white placeholder-slate-500 focus:border-emerald-500'
                    : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500'
                }`}
              />
            </div>

            {!searchQuery && (
              <div className="flex gap-2 overflow-x-auto pb-2 scroll-touch">
                {ADHKAR_CATEGORIES.map((cat) => {
                  const active = cat.id === activeCategoryId;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategoryId(cat.id)}
                      className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                        active
                          ? 'bg-emerald-500 text-white border-emerald-400 shadow'
                          : isDark
                          ? 'bg-navy-900/70 border-white/10 text-slate-300 hover:bg-white/5'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cat.shortTitle}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Category Header + Progress */}
            {!searchQuery && (
              <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {activeCategory.title}
                  </h3>
                  <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {activeCategory.description}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-emerald-400">
                    أنجزت {catCompletedCount} / {activeCategory.items.length}
                  </span>
                  <button
                    onClick={handleResetCategory}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                      isDark
                        ? 'bg-white/5 border-white/10 text-slate-300'
                        : 'bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة</span>
                  </button>
                </div>
              </div>
            )}

            {/* Adhkar Cards */}
            <div className="space-y-3">
              {displayedItems.length === 0 ? (
                <div className="glass-card rounded-3xl p-10 text-center text-sm opacity-75">
                  لا توجد نتائج مطابقة للبحث «{searchQuery}»
                </div>
              ) : (
                displayedItems.map((item) => {
                  const done = progress[item.id] ?? 0;
                  const remaining = Math.max(0, item.count - done);
                  const finished = remaining === 0;
                  const pct = Math.min(100, (done / item.count) * 100);

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      onClick={() => handleTapDhikr(item.id, item.count)}
                      className={`glass-card rounded-3xl p-5 border cursor-pointer relative overflow-hidden transition-all select-none ${
                        finished
                          ? 'border-emerald-400/50 opacity-85'
                          : isDark
                          ? 'border-white/5 hover:border-emerald-500/35'
                          : 'border-slate-200 hover:border-emerald-400/50'
                      }`}
                    >
                      {/* Progress bar along bottom */}
                      <div
                        className="absolute bottom-0 right-0 h-1 bg-gradient-to-l from-emerald-400 to-gold-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />

                      <div className="flex items-start justify-between gap-3 mb-3">
                        <span className="text-[11px] font-semibold text-gold-400 flex items-center gap-1">
                          <ChevronLeft className="w-3.5 h-3.5" />
                          {item.catTitle}
                        </span>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold font-mono flex items-center gap-1 ${
                            finished
                              ? 'bg-emerald-500 text-white'
                              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          }`}
                        >
                          {finished ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>تم</span>
                            </>
                          ) : (
                            <span>متبقي {remaining}</span>
                          )}
                        </span>
                      </div>

                      <p
                        className={`text-lg sm:text-xl font-amiri leading-loose ${
                          isDark ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {item.text}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-white/10 text-xs">
                        <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                          {item.reference}
                        </span>

                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => handleCopy(item.id, item.text)}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                              isDark
                                ? 'bg-white/5 border-white/10 text-slate-300'
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                            }`}
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === item.id ? 'نُسخ' : 'نسخ'}</span>
                          </button>

                          <button
                            onClick={() => handleShare(`${item.text}\n\n(${item.reference})\n— تطبيق نور`)}
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                              isDark
                                ? 'bg-white/5 border-white/10 text-slate-300'
                                : 'bg-slate-100 border-slate-200 text-slate-700'
                            }`}
                          >
                            <Share2 className="w-3 h-3" />
                            <span>مشاركة</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
