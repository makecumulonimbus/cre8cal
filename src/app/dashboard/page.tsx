'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Utensils,
  Sparkles,
  Heart,
  Trophy,
  Camera,
  CalendarDays,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import CalorieRingCard from '@/components/CalorieRingCard';
import { useAuth } from '@/context/AuthContext';
import { getAllDailyLogs } from '@/lib/storage';
import { DailyLog } from '@/types/health';
import {
  THAI_SHORT_DAYS,
  calculateStreak,
  formatThaiDate,
  formatThaiMonthYear,
  getCalendarCells,
  getDailyGoalStatus,
  getMonthKey,
  getTodayStr,
  getTotalCaloriesBurned,
  isDayComplete,
} from '@/lib/healthUtils';

export default function CalendarHomePage() {
  const { user } = useAuth();
  const router = useRouter();

  const [todayStr, setTodayStr] = useState('2026-01-01');
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(0);
  const [selectedDate, setSelectedDate] = useState('2026-01-01');
  const [logsByDate, setLogsByDate] = useState<Record<string, DailyLog>>({});

  useEffect(() => {
    const now = new Date();
    const tStr = getTodayStr();
    setTodayStr(tStr);
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(tStr);
  }, []);

  useEffect(() => {
    if (!user) return;
    getAllDailyLogs(user.uid).then(setLogsByDate);
  }, [user]);

  const cells = useMemo(() => getCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const monthKey = useMemo(() => getMonthKey(viewYear, viewMonth), [viewYear, viewMonth]);

  const selectedLog = logsByDate[selectedDate];
  const calTarget = user?.dailyCalorieTarget || 2000;

  const streak = useMemo(() => calculateStreak(logsByDate, todayStr, user), [logsByDate, todayStr, user]);

  const monthlyCompletedCount = useMemo(() => {
    return Object.entries(logsByDate).filter(
      ([date, log]) => date.startsWith(monthKey) && isDayComplete(log, user)
    ).length;
  }, [logsByDate, monthKey, user]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setSelectedDate(todayStr);
  };

  const selectedGoal = getDailyGoalStatus(selectedLog, user);
  const selectedCalIn = selectedGoal.calIn;
  const selectedCalBurned = getTotalCaloriesBurned(selectedLog);
  const selectedOver = selectedGoal.calOver;
  const selectedComplete = selectedGoal.allDone;

  // Direct quick-action buttons bound to the SELECTED calendar date
  const selectedDateActions = [
    {
      title: 'อาหาร & สแกนรูป',
      sub: `${selectedLog?.meals?.length || 0} มื้อ`,
      icon: Camera,
      cardBg: 'bg-[#F1F6FF] hover:bg-[#E5F0FF] border-[#DCEAFF]',
      iconBg: 'bg-[#DCEAFF] text-[#4B7BF5]',
      onClick: () => router.push(`/daily?date=${selectedDate}&tab=0`),
    },
    {
      title: 'ออกกำลังกาย',
      sub: `${selectedLog?.exercises?.length || 0} กิจกรรม`,
      icon: Dumbbell,
      cardBg: 'bg-[#FDF8EE] hover:bg-[#FAF0DC] border-[#F7E8CC]',
      iconBg: 'bg-[#F7E8CC] text-[#B87D28]',
      onClick: () => router.push(`/daily?date=${selectedDate}&tab=1`),
    },
    {
      title: 'น้ำดื่ม & IF',
      sub: `${selectedLog?.waterMl || 0} มล.`,
      icon: Droplets,
      cardBg: 'bg-[#EFFBF5] hover:bg-[#E3F7ED] border-[#CBEFD9]',
      iconBg: 'bg-[#D7F5E5] text-[#159A6E]',
      onClick: () => router.push(`/daily?date=${selectedDate}&tab=2`),
    },
    {
      title: 'AI สรุปรายวัน',
      sub: selectedLog?.aiSummary ? `${selectedLog.aiSummary.score}/100 ✓` : 'กดให้ AI สรุป',
      icon: Sparkles,
      cardBg: 'bg-[#F6F2FF] hover:bg-[#EFE8FF] border-[#E5DCFF]',
      iconBg: 'bg-[#EAE1FF] text-[#7C5CFC]',
      onClick: () => router.push(`/daily?date=${selectedDate}&tab=3`),
    },
  ];

  return (
    <AppShell>
      {/* ==================== COMPACT PASTEL GREETING BAR ==================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/chibi-avo.jpg"
            alt="Chibi Avo — Cre8Cal Mascot"
            className="w-12 h-12 rounded-2xl object-cover shadow-sm border-2 border-white shrink-0"
          />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
              สวัสดีคุณ {user?.displayName}
              <Heart className="w-5 h-5 text-[#9B8AFB]" />
            </h1>
            <p className="text-xs text-slate-500">
              เลือกวันที่บนปฏิทินด้านล่างเพื่อบันทึกอาหาร ออกกำลังกาย หรือดูสรุป AI ได้เลยค่ะ
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#D8E9FF]/90 text-[#2E5AAC] text-xs font-bold">
            <Trophy className="w-3.5 h-3.5 text-[#4B7BF5]" />
            Streak {streak} วัน • เดือนนี้ {monthlyCompletedCount} ✓
          </div>
        </div>
      </div>

      {/* ==================== #1 PRIORITY: CALENDAR + SELECTED DAY ACTION HUB ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-6">
        {/* Left: Primary Interactive Calendar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-7 pastel-card rounded-[28px] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-2xl bg-[#EEF4FF] text-[#4B7BF5] flex items-center justify-center">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-800 leading-tight">
                  {formatThaiMonthYear(viewYear, viewMonth)}
                </h2>
                <p className="text-[11px] text-slate-400">แตะวันที่เพื่อเลือกและทำรายการ</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={handleGoToday}
                className="px-3 py-1.5 rounded-full bg-[#EEF4FF] hover:bg-[#DCEAFF] text-[#3B68D8] text-xs font-semibold transition-colors cursor-pointer"
              >
                วันนี้
              </button>
              <button
                onClick={handlePrevMonth}
                className="p-2 rounded-full hover:bg-[#F1F6FF] text-slate-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-2 rounded-full hover:bg-[#F1F6FF] text-slate-600 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
            {THAI_SHORT_DAYS.map((d, i) => (
              <div
                key={d}
                className={`text-center text-xs font-semibold ${i === 0 ? 'text-rose-400' : 'text-slate-400'}`}
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {cells.map((dateStr, idx) => {
              if (!dateStr) return <div key={`e-${idx}`} className="h-[52px] sm:h-[74px]" />;

              const dayNum = Number(dateStr.split('-')[2]);
              const log = logsByDate[dateStr];
              const g = getDailyGoalStatus(log, user);
              const hasAnyLog = g.calIn > 0 || g.exerciseMin > 0 || g.isRestDay || g.waterMl > 0;
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;

              return (
                <motion.button
                  key={dateStr}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setSelectedDate(dateStr)}
                  className={`w-full min-w-0 h-[52px] sm:h-[74px] p-1 sm:p-2 rounded-xl sm:rounded-2xl flex flex-col justify-between items-center transition-all cursor-pointer border overflow-hidden ${
                    isSelected
                      ? 'bg-[#E5F0FF] border-[#4B7BF5] ring-2 ring-[#4B7BF5]/25 shadow-sm'
                      : isToday
                      ? 'bg-[#FDF8EE] border-[#F0B85A]'
                      : g.allDone
                      ? 'bg-[#EFFBF5] border-[#CBEFD9] hover:border-[#22C58B]'
                      : 'bg-[#FAFBFD] border-[#EDF2FA] hover:border-[#BFD6FF]'
                  }`}
                >
                  <div className="w-full flex items-center justify-between">
                    <span
                      className={`text-[11px] sm:text-xs font-bold leading-none ${
                        isToday ? 'text-[#9A641A]' : isSelected ? 'text-[#3563E9]' : 'text-slate-700'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {g.allDone && (
                      <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#22C58B] shrink-0" />
                    )}
                  </div>

                  {/* Desktop compact kcal badge */}
                  {g.calIn > 0 && (
                    <span
                      className={`hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full truncate max-w-full leading-none ${
                        g.calOver ? 'bg-[#FFE7EC] text-[#C94160]' : 'bg-[#E5F0FF] text-[#3B68D8]'
                      }`}
                    >
                      {g.calIn.toLocaleString()}
                    </span>
                  )}

                  {/* 3-Goal Micro-Dots (Food / Exercise / Water) — Super clean on Mobile & Desktop */}
                  {hasAnyLog ? (
                    <div className="flex items-center justify-center gap-1 pb-0.5" title="อาหาร / ออกกำลังกาย / น้ำดื่ม">
                      <span
                        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                          g.calOver ? 'bg-rose-500' : g.foodOk ? 'bg-emerald-500' : 'bg-slate-200'
                        }`}
                      />
                      <span
                        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                          g.exerciseOk ? 'bg-amber-400' : 'bg-slate-200'
                        }`}
                      />
                      <span
                        className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                          g.waterOk ? 'bg-sky-400' : 'bg-slate-200'
                        }`}
                      />
                    </div>
                  ) : (
                    <span className="h-2" />
                  )}
                </motion.button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 mt-4 pt-3.5 border-t border-[#EDF2FA] text-[11px] text-slate-500">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#22C58B]" /> ครบ 3 เป้า
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> อาหาร ≥ ขั้นต่ำ
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400" /> ออกกำลังกาย
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-400" /> น้ำดื่ม
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> แคลเกิน Max
            </span>
          </div>
        </motion.div>

        {/* Right: Selected Date Action Hub */}
        <motion.div
          key={selectedDate}
          initial={{ opacity: 0.7, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-5 pastel-card rounded-[28px] p-5 sm:p-6"
        >
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EEF4FF] text-[#3B68D8] text-[10px] font-bold mb-1">
                {selectedDate === todayStr ? 'วันนี้' : 'ดู / กรอกย้อนหลัง'}
              </span>
              <h3 className="text-lg font-bold text-slate-800">{formatThaiDate(selectedDate)}</h3>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${
                selectedComplete ? 'bg-[#E1F7EC] text-[#0F825C]' : 'bg-[#EEF4FF] text-[#3B68D8]'
              }`}
            >
              {selectedComplete && <CheckCircle2 className="w-3.5 h-3.5" />}
              {selectedComplete ? 'ครบ 3 เป้า ✓' : `${selectedGoal.completedCount}/3 เป้าขั้นต่ำ`}
            </span>
          </div>

          {/* 3-Goal Minimum Checklist (Food / Exercise / Water) */}
          <div className="space-y-2 mb-4">
            <button
              type="button"
              onClick={() => router.push(`/daily?date=${selectedDate}&tab=0`)}
              className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                selectedGoal.calOver
                  ? 'bg-[#FFF3F5] border-[#FCD6DF]'
                  : selectedGoal.foodOk
                  ? 'bg-[#EFFBF5] border-[#CBEFD9]'
                  : 'bg-[#F6F9FF] border-[#E6EEFF] hover:bg-[#EEF4FF]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedGoal.calOver
                      ? 'bg-[#FFE1E8] text-[#C94160]'
                      : selectedGoal.foodOk
                      ? 'bg-[#D7F5E5] text-[#0F825C]'
                      : 'bg-[#DCEAFF] text-[#4B7BF5]'
                  }`}
                >
                  <Utensils className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800">อาหาร (ขั้นต่ำ {selectedGoal.minCal.toLocaleString()}–{selectedGoal.maxCal.toLocaleString()} kcal)</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    กินแล้ว {selectedGoal.calIn.toLocaleString()} kcal
                    {selectedCalBurned > 0 ? ` • เผาผลาญ -${selectedCalBurned}` : ''}
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 flex items-center gap-1 ${
                  selectedGoal.calOver
                    ? 'bg-rose-100 text-rose-700'
                    : selectedGoal.foodOk
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                {selectedGoal.calOver ? 'เกิน Max' : selectedGoal.foodOk ? '✓ ผ่าน' : 'ยังไม่ถึง'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => router.push(`/daily?date=${selectedDate}&tab=1`)}
              className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                selectedGoal.exerciseOk
                  ? 'bg-[#FFF9ED] border-[#F8DFB1]'
                  : 'bg-[#F6F9FF] border-[#E6EEFF] hover:bg-[#EEF4FF]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedGoal.exerciseOk ? 'bg-[#FDE4B4] text-[#B86A14]' : 'bg-[#F7E8CC]/70 text-[#B87D28]'
                  }`}
                >
                  <Dumbbell className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800">ออกกำลังกาย (ขั้นต่ำ {selectedGoal.minExerciseMin} นาที)</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {selectedGoal.isRestDay
                      ? 'บันทึกเป็นวันพักผ่อนแล้ว'
                      : `ทำแล้ว ${selectedGoal.exerciseMin} นาที`}
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  selectedGoal.exerciseOk
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                {selectedGoal.exerciseOk ? '✓ ผ่าน' : 'ยังไม่ถึง'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => router.push(`/daily?date=${selectedDate}&tab=2`)}
              className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                selectedGoal.waterOk
                  ? 'bg-[#ECFAFF] border-[#C7ECFF]'
                  : 'bg-[#F6F9FF] border-[#E6EEFF] hover:bg-[#EEF4FF]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    selectedGoal.waterOk ? 'bg-[#CFEFFF] text-[#0B77B5]' : 'bg-[#E2F4FF] text-[#0EA5E9]'
                  }`}
                >
                  <Droplets className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800">ดื่มน้ำ (ขั้นต่ำ {selectedGoal.minWaterMl.toLocaleString()} มล.)</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    ดื่มแล้ว {selectedGoal.waterMl.toLocaleString()} มล.
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  selectedGoal.waterOk
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                {selectedGoal.waterOk ? '✓ ผ่าน' : 'ยังไม่ถึง'}
              </span>
            </button>
          </div>

          {/* 4 Pastel Quick-Action Tiles for THIS Selected Date */}
          <p className="text-xs font-bold text-slate-500 mb-2">ทำรายการสำหรับวันที่เลือก:</p>
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            {selectedDateActions.map((act) => {
              const Icon = act.icon;
              return (
                <motion.button
                  key={act.title}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={act.onClick}
                  className={`text-left p-3.5 rounded-2xl border transition-colors cursor-pointer ${act.cardBg}`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${act.iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-bold text-slate-800 leading-tight">{act.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{act.sub}</p>
                </motion.button>
              );
            })}
          </div>

          {/* AI Summary Preview */}
          {selectedLog?.aiSummary ? (
            <div className="p-3.5 rounded-2xl bg-[#F6F2FF] border border-[#E5DCFF] mb-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-[#6B4CE6] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> สรุปจาก AI
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white text-[#6B4CE6]">
                  {selectedLog.aiSummary.score}/100
                </span>
              </div>
              <p className="text-xs font-bold text-slate-800">{selectedLog.aiSummary.headline}</p>
            </div>
          ) : null}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push(`/daily?date=${selectedDate}`)}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm shadow-lg shadow-[#4B7BF5]/25 cursor-pointer flex items-center justify-center gap-2"
          >
            <Utensils className="w-4 h-4" />
            {selectedDate === todayStr
              ? 'เปิดหน้าบันทึกทั้งหมดของวันนี้'
              : 'เปิดหน้าบันทึก / กรอกย้อนหลังวันนี้'}
          </motion.button>
        </motion.div>
      </div>

      {/* ==================== RING DASHBOARD FOR SELECTED DATE ==================== */}
      {user && (
        <CalorieRingCard
          log={selectedLog}
          user={user}
          onQuickSnap={() => router.push(`/daily?date=${selectedDate}&tab=0`)}
          onOpenSummary={() => router.push(`/daily?date=${selectedDate}&tab=3`)}
        />
      )}

      {/* ==================== AI PERSONALIZED PLAN ("สำหรับคุณ") ==================== */}
      {user?.aiHealthPlan && (
        <div className="pastel-card rounded-[26px] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/chibi-avo.jpg"
              alt="Chibi Avo AI Coach"
              className="w-12 h-12 rounded-2xl object-cover shadow-sm border-2 border-white shrink-0"
            />
            <div>
              <p className="text-xs font-bold text-[#4B7BF5]">แผนสุขภาพส่วนตัวจาก AI สำหรับคุณ</p>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                {user.aiHealthPlan.summary}
              </p>
            </div>
          </div>
          <button
            onClick={() => router.push('/onboarding')}
            className="self-start sm:self-center shrink-0 text-xs font-semibold text-[#4B7BF5] bg-[#EEF4FF] hover:bg-[#DCEAFF] px-4 py-2 rounded-full transition-colors cursor-pointer"
          >
            ปรับเป้าหมายใหม่
          </button>
        </div>
      )}
    </AppShell>
  );
}
