'use client';

import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { AIHealthPlan, UserProfile } from '@/types/health';
import { calculateBMI, calculateRecommendedCalories, getBMICategory } from '@/lib/healthUtils';

interface HealthPlanDiagramProps {
  user: Pick<
    UserProfile,
    | 'gender'
    | 'age'
    | 'heightCm'
    | 'weightKg'
    | 'targetWeightKg'
    | 'activityLevel'
    | 'goal'
    | 'dailyCalorieTarget'
    | 'dailyWaterTargetMl'
  >;
  plan: AIHealthPlan;
  onEditGoal?: () => void;
  compact?: boolean;
}

export default function HealthPlanDiagram({
  user,
  plan,
  onEditGoal,
  compact = false,
}: HealthPlanDiagramProps) {
  const [showRawText, setShowRawText] = useState(false);

  const bmi = calculateBMI(user.weightKg, user.heightCm);
  const bmiInfo = getBMICategory(bmi);
  const calc = calculateRecommendedCalories({
    gender: user.gender,
    age: user.age,
    heightCm: user.heightCm,
    weightKg: user.weightKg,
    activityLevel: user.activityLevel,
    goal: user.goal,
  });

  const bmiPercent = Math.max(4, Math.min(96, ((bmi - 15) / (38 - 15)) * 100));
  const targetWeight = user.targetWeightKg || user.weightKg;
  const diffKg = Number((targetWeight - user.weightKg).toFixed(1));

  const pKcal = (plan.recommendedProteinG || 0) * 4;
  const cKcal = (plan.recommendedCarbsG || 0) * 4;
  const fKcal = (plan.recommendedFatG || 0) * 9;
  const totalMacroKcal = Math.max(1, pKcal + cKcal + fKcal);
  const pPct = Math.round((pKcal / totalMacroKcal) * 100);
  const cPct = Math.round((cKcal / totalMacroKcal) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  const dailyCal = user.dailyCalorieTarget || plan.recommendedCalories;
  const dailyWater = user.dailyWaterTargetMl || plan.recommendedWaterMl;

  return (
    <div className={compact ? 'space-y-3' : 'pastel-card rounded-[26px] p-5 space-y-4'}>
      {/* Header */}
      {!compact && (
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#EEF4FF] text-[#4B7BF5] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 leading-tight truncate">แผนสุขภาพของคุณ</p>
              <p className="text-[11px] text-slate-400 truncate">
                {plan.estimatedWeeklyChange || 'เป้าหมายที่คำนวณจากร่างกายของคุณ'}
              </p>
            </div>
          </div>
          {onEditGoal && (
            <button
              type="button"
              onClick={onEditGoal}
              className="text-xs font-semibold text-[#4B7BF5] bg-[#EEF4FF] hover:bg-[#DCEAFF] px-3.5 py-1.5 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              ปรับเป้าหมาย
            </button>
          )}
        </div>
      )}

      {/* Priority 1: Core Daily Targets (Uniform Calm Surface) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="p-3 rounded-2xl bg-[#EEF4FF]/80 border border-[#DCEAFF]">
          <p className="text-[10px] font-semibold text-[#4B7BF5]">เป้าแคล/วัน</p>
          <p className="text-base sm:text-xl font-bold text-slate-900 mt-0.5 leading-tight">
            {dailyCal.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400">kcal สูงสุด</p>
        </div>

        <div className="p-3 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF]">
          <p className="text-[10px] font-semibold text-slate-500">เป้าหมายน้ำหนัก</p>
          <p className="text-sm sm:text-lg font-bold text-slate-900 mt-0.5 leading-tight flex items-center gap-1 flex-wrap">
            <span>{user.weightKg}</span>
            <ArrowRight className="w-3 h-3 text-[#4B7BF5] shrink-0" />
            <span className="text-[#3563E9]">{targetWeight}</span>
          </p>
          <p className="text-[10px] text-slate-400">
            {diffKg < 0 ? `ลด ${Math.abs(diffKg)} กก.` : diffKg > 0 ? `เพิ่ม +${diffKg} กก.` : 'คงน้ำหนัก'}
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF]">
          <p className="text-[10px] font-semibold text-slate-500">น้ำดื่ม/วัน</p>
          <p className="text-base sm:text-xl font-bold text-slate-900 mt-0.5 leading-tight">
            {(dailyWater / 1000).toFixed(1)} <span className="text-xs font-medium text-slate-500">ล.</span>
          </p>
          <p className="text-[10px] text-slate-400">~{Math.round(dailyWater / 250)} แก้ว</p>
        </div>
      </div>

      {/* Priority 2: Compact Visual Bars (Muted Soft Pastel, Side-by-Side) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* BMI Soft Spectrum */}
        <div className="p-3.5 rounded-2xl bg-[#FAFBFD] border border-[#EDF2FA] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">ดัชนีมวลกาย (BMI)</span>
            <span className="font-bold text-slate-800">
              {bmi}{' '}
              <span className="text-[11px] font-medium text-slate-500">• {bmiInfo.label}</span>
            </span>
          </div>
          <div className="relative pt-1.5 pb-0.5">
            <div className="h-2 w-full rounded-full overflow-hidden flex opacity-85">
              <div className="h-full bg-[#BAE0FF]" style={{ width: '16%' }} />
              <div className="h-full bg-[#A8E6CE]" style={{ width: '20%' }} />
              <div className="h-full bg-[#FCE0A2]" style={{ width: '14%' }} />
              <div className="h-full bg-[#F8B4C4]" style={{ width: '50%' }} />
            </div>
            <div
              style={{ left: `${bmiPercent}%` }}
              className="absolute top-0.5 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-[2.5px] border-[#4B7BF5] shadow-sm"
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>ผอม</span>
            <span>ปกติ</span>
            <span>ท้วม</span>
            <span>อ้วน</span>
          </div>
        </div>

        {/* Macro Soft Ratio Bar */}
        <div className="p-3.5 rounded-2xl bg-[#FAFBFD] border border-[#EDF2FA] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">สัดส่วนสารอาหาร/วัน</span>
            <span className="text-[11px] text-slate-400">
              P {pPct}% • C {cPct}% • F {fPct}%
            </span>
          </div>
          <div className="pt-1.5 pb-0.5">
            <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-100">
              <div className="h-full bg-[#7ECBA9]" style={{ width: `${pPct}%` }} />
              <div className="h-full bg-[#92B8FA]" style={{ width: `${cPct}%` }} />
              <div className="h-full bg-[#C9B8FA]" style={{ width: `${fPct}%` }} />
            </div>
          </div>
          <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#7ECBA9]" /> โปรตีน {plan.recommendedProteinG}g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#92B8FA]" /> คาร์บ {plan.recommendedCarbsG}g
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#C9B8FA]" /> ไขมัน {plan.recommendedFatG}g
            </span>
          </div>
        </div>
      </div>

      {/* Priority 3: Secondary Meta & Collapsible Note in 1 Clean Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
        <span>
          เผาผลาญปกติ TDEE {calc.tdee.toLocaleString()} • BMR {calc.bmr.toLocaleString()} kcal
        </span>
        {plan.summary && (
          <button
            type="button"
            onClick={() => setShowRawText((s) => !s)}
            className="font-semibold text-slate-400 hover:text-[#4B7BF5] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            {showRawText ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {showRawText ? 'ซ่อนรายละเอียด' : 'รายละเอียด AI'}
          </button>
        )}
      </div>

      {showRawText && plan.summary && (
        <p className="p-3 rounded-2xl bg-[#F6F9FF] text-xs text-slate-600 leading-relaxed border border-[#E6EEFF]">
          {plan.summary}
        </p>
      )}
    </div>
  );
}
