'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Droplets,
  Flame,
  Scale,
  Sparkles,
  Zap,
} from 'lucide-react';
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

  // Map BMI 15..38 to 0..100% along the spectrum bar
  const bmiPercent = Math.max(3, Math.min(97, ((bmi - 15) / (38 - 15)) * 100));

  const targetWeight = user.targetWeightKg || user.weightKg;
  const diffKg = Number((targetWeight - user.weightKg).toFixed(1));

  // Macro kcal split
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
    <div className={compact ? 'space-y-3.5' : 'pastel-card rounded-[28px] p-5 sm:p-6 space-y-4'}>
      {/* Header */}
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/chibi-avo.jpg"
              alt="Chibi Avo AI Coach"
              className="w-11 h-11 rounded-2xl object-cover shadow-sm border-2 border-white shrink-0"
            />
            <div>
              <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#4B7BF5]" />
                แผนสุขภาพส่วนตัวสำหรับคุณ
              </p>
              <p className="text-[11px] text-slate-500">
                {plan.estimatedWeeklyChange || 'แผนคำนวณจากร่างกายและเป้าหมายของคุณ'}
              </p>
            </div>
          </div>
          {onEditGoal && (
            <button
              type="button"
              onClick={onEditGoal}
              className="text-xs font-semibold text-[#4B7BF5] bg-[#EEF4FF] hover:bg-[#DCEAFF] px-3.5 py-2 rounded-full transition-colors cursor-pointer"
            >
              ปรับเป้าหมายใหม่
            </button>
          )}
        </div>
      )}

      {/* Row 1: BMI Visual Gauge + Weight Goal Flow */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* BMI Spectrum Diagram */}
        <div className="p-3.5 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600">ดัชนีมวลกาย (BMI)</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                bmiInfo.color === 'success'
                  ? 'bg-[#E1F7EC] text-[#0F825C]'
                  : bmiInfo.color === 'warning'
                  ? 'bg-[#FFF3DC] text-[#B86A14]'
                  : bmiInfo.color === 'error'
                  ? 'bg-[#FFE7EC] text-[#C94160]'
                  : 'bg-[#E5F0FF] text-[#3563E9]'
              }`}
            >
              {bmi} • {bmiInfo.label}
            </span>
          </div>

          {/* 4-zone color bar with marker */}
          <div className="relative pt-2 pb-1">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex">
              <div className="h-full bg-sky-300" style={{ width: '16%' }} />
              <div className="h-full bg-emerald-400" style={{ width: '20%' }} />
              <div className="h-full bg-amber-300" style={{ width: '14%' }} />
              <div className="h-full bg-rose-400" style={{ width: '50%' }} />
            </div>
            <div
              style={{ left: `${bmiPercent}%` }}
              className="absolute top-0.5 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-[3px] border-[#4B7BF5] shadow-md"
              title={`BMI ${bmi}`}
            />
          </div>
          <div className="flex justify-between text-[10px] font-semibold text-slate-400">
            <span>ผอม</span>
            <span>ปกติ (18.5–22.9)</span>
            <span>ท้วม</span>
            <span>อ้วน (25+)</span>
          </div>
        </div>

        {/* Weight Journey Diagram */}
        <div className="p-3.5 rounded-2xl bg-[#F4FBF8] border border-[#D4F2E4] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
              <Scale className="w-3.5 h-3.5 text-[#159A6E]" /> เส้นทางน้ำหนัก
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white text-[#0F825C] text-[10px] font-bold border border-[#CBEFD9]">
              {diffKg < 0
                ? `ลด ${Math.abs(diffKg)} กก.`
                : diffKg > 0
                ? `เพิ่ม +${diffKg} กก.`
                : 'คงน้ำหนัก'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 bg-white/85 rounded-xl px-3.5 py-2.5 border border-[#DDF5E9]">
            <div>
              <p className="text-[10px] text-slate-400">ปัจจุบัน</p>
              <p className="text-lg font-bold text-slate-800 leading-tight">
                {user.weightKg} <span className="text-xs font-medium text-slate-500">กก.</span>
              </p>
            </div>
            <div className="flex items-center gap-1 text-[#22C58B]">
              <span className="w-6 h-0.5 bg-[#8CE0BE] rounded-full" />
              <ArrowRight className="w-4 h-4" />
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-400">เป้าหมาย</p>
              <p className="text-lg font-bold text-[#0F825C] leading-tight">
                {targetWeight} <span className="text-xs font-medium text-[#159A6E]">กก.</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: 4 Clean Energy & Water Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-2xl bg-[#EEF4FF] border border-[#DCEAFF]">
          <p className="text-[10px] font-semibold text-[#3B68D8] flex items-center gap-1">
            <Flame className="w-3 h-3" /> เป้าแคล/วัน
          </p>
          <p className="text-lg font-bold text-[#2E5AAC] mt-0.5 leading-tight">
            {dailyCal.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-500">kcal สูงสุด</p>
        </div>

        <div className="p-3 rounded-2xl bg-[#F5F1FF] border border-[#E5DCFF]">
          <p className="text-[10px] font-semibold text-[#6D47D8] flex items-center gap-1">
            <Zap className="w-3 h-3" /> เผาผลาญปกติ
          </p>
          <p className="text-lg font-bold text-[#5936BA] mt-0.5 leading-tight">
            {calc.tdee.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-500">TDEE (BMR {calc.bmr.toLocaleString()})</p>
        </div>

        <div className="p-3 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9]">
          <p className="text-[10px] font-semibold text-[#0F825C]">โปรตีนแนะนำ</p>
          <p className="text-lg font-bold text-[#0D6E4E] mt-0.5 leading-tight">
            {plan.recommendedProteinG} ก.
          </p>
          <p className="text-[10px] text-slate-500">ต่อวัน ({pPct}%)</p>
        </div>

        <div className="p-3 rounded-2xl bg-[#ECFAFF] border border-[#C7ECFF]">
          <p className="text-[10px] font-semibold text-[#0B77B5] flex items-center gap-1">
            <Droplets className="w-3 h-3" /> น้ำดื่มแนะนำ
          </p>
          <p className="text-lg font-bold text-[#096296] mt-0.5 leading-tight">
            {(dailyWater / 1000).toFixed(1)} ลิตร
          </p>
          <p className="text-[10px] text-slate-500">~{Math.round(dailyWater / 250)} แก้ว/วัน</p>
        </div>
      </div>

      {/* Row 3: Visual Macro Ratio Bar */}
      <div className="p-3.5 rounded-2xl bg-white border border-[#E6EEFF] space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700">สัดส่วนสารอาหารแนะนำต่อวัน</span>
          <span className="text-[11px] text-slate-400">
            P {pPct}% • C {cPct}% • F {fPct}%
          </span>
        </div>
        <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100">
          <div className="h-full bg-emerald-400" style={{ width: `${pPct}%` }} />
          <div className="h-full bg-amber-400" style={{ width: `${cPct}%` }} />
          <div className="h-full bg-indigo-400" style={{ width: `${fPct}%` }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5 text-emerald-700">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            โปรตีน {plan.recommendedProteinG}g
          </span>
          <span className="flex items-center gap-1.5 text-amber-700">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
            คาร์บ {plan.recommendedCarbsG}g
          </span>
          <span className="flex items-center gap-1.5 text-indigo-700">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
            ไขมัน {plan.recommendedFatG}g
          </span>
        </div>
      </div>

      {/* Collapsible Full AI Note */}
      {plan.summary && (
        <div>
          <button
            type="button"
            onClick={() => setShowRawText((s) => !s)}
            className="text-[11px] font-semibold text-slate-400 hover:text-[#4B7BF5] flex items-center gap-1 cursor-pointer transition-colors"
          >
            {showRawText ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {showRawText ? 'ซ่อนคำอธิบายแบบข้อความ' : 'ดูคำอธิบายเพิ่มเติมจาก AI'}
          </button>
          {showRawText && (
            <p className="mt-2 p-3 rounded-2xl bg-[#F6F9FF] text-xs text-slate-600 leading-relaxed border border-[#E6EEFF]">
              {plan.summary}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
