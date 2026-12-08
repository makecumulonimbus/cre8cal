'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Sparkles,
  Flame,
  Dumbbell,
  CheckCircle2,
  Circle,
  Loader2,
} from 'lucide-react';
import { DailyLog, UserProfile } from '@/types/health';
import {
  getDailyGoalStatus,
  getTotalCaloriesBurned,
  getTotalCaloriesIn,
  getTotalMacros,
} from '@/lib/healthUtils';

interface CalorieRingCardProps {
  log?: DailyLog | null;
  user: UserProfile;
  onQuickSnap: () => void;
  onOpenSummary: () => void;
  summarizing?: boolean;
  canSummarize?: boolean;
}

export default function CalorieRingCard({
  log,
  user,
  onQuickSnap,
  onOpenSummary,
  summarizing = false,
  canSummarize = true,
}: CalorieRingCardProps) {
  const calTarget = user.dailyCalorieTarget || 2000;
  const calIn = getTotalCaloriesIn(log);
  const calBurned = getTotalCaloriesBurned(log);
  const macros = getTotalMacros(log);

  const proteinTarget = user.aiHealthPlan?.recommendedProteinG || Math.round((calTarget * 0.3) / 4);
  const carbsTarget = user.aiHealthPlan?.recommendedCarbsG || Math.round((calTarget * 0.45) / 4);
  const fatTarget = user.aiHealthPlan?.recommendedFatG || Math.round((calTarget * 0.25) / 9);

  const remaining = calTarget - calIn;
  const isOver = remaining < 0;
  const pct = Math.min(100, Math.round((calIn / calTarget) * 100));

  const size = 164;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const goal = getDailyGoalStatus(log, user);
  const hasAiSummary = Boolean(log?.aiSummary);
  const completedMissions = goal.completedCount;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="pastel-card rounded-[28px] p-5 sm:p-6 mb-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Soft Periwinkle / Coral SVG Calorie Ring */}
        <div className="lg:col-span-4 flex flex-col items-center">
          <div className="relative" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90">
              <defs>
                <linearGradient id="pastelRingOk" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4B7BF5" />
                  <stop offset="100%" stopColor="#7C5CFC" />
                </linearGradient>
                <linearGradient id="pastelRingOver" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F43F5E" />
                  <stop offset="100%" stopColor="#FB923C" />
                </linearGradient>
              </defs>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#EAF1FF"
                strokeWidth={strokeWidth}
              />
              <motion.circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={isOver ? 'url(#pastelRingOver)' : 'url(#pastelRingOk)'}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.85, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
              <span className={`text-xs font-semibold ${isOver ? 'text-rose-500' : 'text-slate-400'}`}>
                {isOver ? 'เกินเป้าหมาย' : 'เหลือโควต้า'}
              </span>
              <span
                className={`text-3xl font-bold tracking-tight leading-none my-1 ${
                  isOver ? 'text-rose-600' : 'text-slate-800'
                }`}
              >
                {Math.abs(remaining).toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                kcal / {calTarget.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 mt-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#3B68D8] bg-[#F1F6FF] px-3 py-1.5 rounded-full">
              <Flame className="w-3.5 h-3.5 text-[#4B7BF5]" />
              กิน <strong>{calIn.toLocaleString()}</strong>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#9A641A] bg-[#FDF8EE] px-3 py-1.5 rounded-full">
              <Dumbbell className="w-3.5 h-3.5 text-[#B87D28]" />
              เบิร์น <strong>{calBurned.toLocaleString()}</strong>
            </div>
          </div>
        </div>

        {/* Center: Pastel Macro Bars */}
        <div className="lg:col-span-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">สารอาหารวันนี้เทียบเป้า AI</h3>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                isOver ? 'bg-[#FFF3F5] text-[#C94160]' : 'bg-[#EEF4FF] text-[#3B68D8]'
              }`}
            >
              {pct}%
            </span>
          </div>

          {[
            {
              label: 'โปรตีน (Protein)',
              val: macros.proteinG,
              target: proteinTarget,
              bar: 'bg-[#22C58B]',
              bg: 'bg-[#E6FAF2]',
            },
            {
              label: 'คาร์บ (Carbs)',
              val: macros.carbsG,
              target: carbsTarget,
              bar: 'bg-[#F0A840]',
              bg: 'bg-[#FDF4E3]',
            },
            {
              label: 'ไขมัน (Fat)',
              val: macros.fatG,
              target: fatTarget,
              bar: 'bg-[#8B6CF6]',
              bg: 'bg-[#F2ECFF]',
            },
          ].map((m, i) => {
            const mpct = Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100));
            return (
              <div key={m.label}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-600">{m.label}</span>
                  <span className="font-semibold text-slate-800">
                    {m.val} <span className="text-slate-400 font-normal">/ {m.target} ก.</span>
                  </span>
                </div>
                <div className={`h-2.5 w-full rounded-full overflow-hidden ${m.bg}`}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${mpct}%` }}
                    transition={{ duration: 0.7, delay: 0.1 * i, ease: 'easeOut' }}
                    className={`h-full rounded-full ${m.bar}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Soft Periwinkle 3-Step Mission Box */}
        <div className="lg:col-span-4 rounded-[22px] bg-[#F1F6FF] border border-[#E0ECFF] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-bold text-slate-800">ภารกิจรับเช็กถูก ✓ วันนี้</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white text-[#4B7BF5] shadow-2xs">
              {completedMissions}/3
            </span>
          </div>

          <div className="space-y-2.5 mb-4">
            {[
              { done: goal.foodOk, label: `อาหาร ≥ ${goal.minCal.toLocaleString()} kcal (ไม่เกิน Max)` },
              { done: goal.exerciseOk, label: `ออกกำลัง ≥ ${goal.minExerciseMin} นาที หรือวันพัก` },
              { done: goal.waterOk, label: `ดื่มน้ำ ≥ ${goal.minWaterMl.toLocaleString()} มล.` },
            ].map((step) => (
              <div key={step.label} className="flex items-center gap-2 text-xs">
                {step.done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#22C58B] shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-[#B8CEF8] shrink-0" />
                )}
                <span className={step.done ? 'text-slate-400 line-through' : 'text-slate-700 font-medium'}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={onQuickSnap}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#4B7BF5] hover:bg-[#3563E9] text-white text-xs font-semibold shadow-md shadow-[#4B7BF5]/25 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              ถ่ายรูปอาหาร
            </motion.button>
            <motion.button
              whileHover={canSummarize || hasAiSummary ? { scale: 1.02 } : undefined}
              whileTap={canSummarize || hasAiSummary ? { scale: 0.96 } : undefined}
              disabled={summarizing || (!canSummarize && !hasAiSummary)}
              onClick={onOpenSummary}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                !canSummarize && !hasAiSummary
                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-white hover:bg-[#F8FAFF] border-[#D8E6FF] text-[#3B68D8] cursor-pointer disabled:opacity-60'
              }`}
            >
              {summarizing ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#7C5CFC]" />
              ) : (
                <Sparkles className="w-4 h-4 text-[#7C5CFC]" />
              )}
              {summarizing ? 'กำลังสรุป...' : hasAiSummary ? 'ดูผล AI ✓' : 'AI สรุปวัน'}
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
