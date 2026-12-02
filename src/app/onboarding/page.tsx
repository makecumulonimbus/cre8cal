'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HeartPulse,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Utensils,
  Droplets,
  TrendingUp,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/context/AuthContext';
import { saveBodyMetric } from '@/lib/storage';
import {
  AIHealthPlan,
  ActivityLevel,
  BodyMetric,
  Gender,
  HealthGoal,
} from '@/types/health';
import {
  calculateBMI,
  formatDateKey,
  formatThaiDate,
  generateId,
  getBMICategory,
  getTodayStr,
} from '@/lib/healthUtils';

const STEPS = ['ข้อมูลร่างกาย', 'เป้าหมาย & ไลฟ์สไตล์', 'AI วิเคราะห์ & สร้างแผน'];

const DIET_OPTIONS = [
  'ทานปกติ (สมดุลทุกหมู่)',
  'เน้นโปรตีนสูง (High Protein)',
  'โลว์คาร์บ (Low Carb)',
  'คีโต (Keto)',
  'IF (Intermittent Fasting)',
  'มังสวิรัติ / แพลนต์เบส',
];

export default function OnboardingPage() {
  const { user, loading, updateUserProfile } = useAuth();
  const router = useRouter();

  const [activeStep, setActiveStep] = useState(0);
  const [mountedToday, setMountedToday] = useState('2026-01-01');

  // Step 1
  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('28');
  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('70');
  const [bodyFatPercent, setBodyFatPercent] = useState('');
  const [waistCm, setWaistCm] = useState('');

  // Step 2
  const [goal, setGoal] = useState<HealthGoal>('lose');
  const [targetWeightKg, setTargetWeightKg] = useState('65');
  const [targetTimelineWeeks, setTargetTimelineWeeks] = useState('12');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('light');
  const [dietPreference, setDietPreference] = useState(DIET_OPTIONS[0]);
  const [healthConditions, setHealthConditions] = useState('');

  // Step 3
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<AIHealthPlan | null>(null);
  const [customCalories, setCustomCalories] = useState('');
  const [customWater, setCustomWater] = useState('');

  useEffect(() => {
    setMountedToday(getTodayStr());
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
      return;
    }
    if (user) {
      setDisplayName(user.displayName || '');
      setGender(user.gender || 'male');
      setAge(String(user.age || 28));
      setHeightCm(String(user.heightCm || 170));
      setWeightKg(String(user.weightKg || 70));
      if (user.bodyFatPercent) setBodyFatPercent(String(user.bodyFatPercent));
      if (user.waistCm) setWaistCm(String(user.waistCm));
      setGoal(user.goal || 'lose');
      setTargetWeightKg(
        String(
          user.targetWeightKg ||
            (user.goal === 'lose'
              ? Math.max(45, (user.weightKg || 70) - 5)
              : user.goal === 'gain'
              ? (user.weightKg || 70) + 4
              : user.weightKg || 70)
        )
      );
      if (user.targetTimelineWeeks) setTargetTimelineWeeks(String(user.targetTimelineWeeks));
      setActivityLevel(user.activityLevel || 'light');
      if (user.dietPreference) setDietPreference(user.dietPreference);
      if (user.healthConditions) setHealthConditions(user.healthConditions);
    }
  }, [user, loading, router]);

  const bmi = useMemo(
    () => calculateBMI(Number(weightKg) || 0, Number(heightCm) || 0),
    [weightKg, heightCm]
  );
  const bmiInfo = useMemo(() => getBMICategory(bmi), [bmi]);

  const projection = useMemo(() => {
    const startW = Number(weightKg) || 70;
    const endW = Number(targetWeightKg) || startW;
    const weeks = Math.max(4, Math.min(52, Number(targetTimelineWeeks) || 12));
    const points: { week: string; น้ำหนักคาดการณ์: number }[] = [];
    const step = Math.max(1, Math.floor(weeks / 6));

    for (let w = 0; w <= weeks; w += step) {
      const ratio = w / weeks;
      const eased = 1 - Math.pow(1 - ratio, 1.35);
      points.push({
        week: w === 0 ? 'วันนี้' : `W${w}`,
        น้ำหนักคาดการณ์: Number((startW + (endW - startW) * eased).toFixed(1)),
      });
    }
    if (points[points.length - 1]?.week !== `W${weeks}`) {
      points.push({ week: `W${weeks}`, น้ำหนักคาดการณ์: Number(endW.toFixed(1)) });
    }

    const [y, m, d] = mountedToday.split('-').map(Number);
    const etaDate = new Date(y || 2026, (m || 1) - 1, (d || 1) + weeks * 7);
    return {
      points,
      etaLabel: formatThaiDate(formatDateKey(etaDate)),
      startW,
      endW,
    };
  }, [weightKg, targetWeightKg, targetTimelineWeeks, mountedToday]);

  const runAiAnalysis = async () => {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch('/api/analyze-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim() || user?.displayName,
          gender,
          age: Number(age) || 28,
          heightCm: Number(heightCm) || 170,
          weightKg: Number(weightKg) || 70,
          bodyFatPercent: bodyFatPercent ? Number(bodyFatPercent) : undefined,
          waistCm: waistCm ? Number(waistCm) : undefined,
          goal,
          targetWeightKg: targetWeightKg ? Number(targetWeightKg) : undefined,
          targetTimelineWeeks: targetTimelineWeeks ? Number(targetTimelineWeeks) : undefined,
          activityLevel,
          dietPreference,
          healthConditions: healthConditions.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error('ไม่สามารถวิเคราะห์แผนสุขภาพได้');
      const plan = (await res.json()) as AIHealthPlan;
      setAiPlan(plan);
      setCustomCalories(String(plan.recommendedCalories));
      setCustomWater(String(plan.recommendedWaterMl));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเรียก AI');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleNext = async () => {
    setError(null);
    if (activeStep === 0) {
      if (!Number(weightKg) || !Number(heightCm) || !Number(age)) {
        setError('กรุณากรอกอายุ ส่วนสูง และน้ำหนักให้ครบถ้วน');
        return;
      }
      setActiveStep(1);
    } else if (activeStep === 1) {
      setActiveStep(2);
      await runAiAnalysis();
    }
  };

  const handleConfirm = async () => {
    if (!user || !aiPlan) return;
    setSaving(true);
    try {
      const finalCalories = Math.max(1200, Number(customCalories) || aiPlan.recommendedCalories);
      const finalWater = Math.max(1200, Number(customWater) || aiPlan.recommendedWaterMl);

      await updateUserProfile({
        ...user,
        displayName: displayName.trim() || user.displayName,
        gender,
        age: Number(age) || 28,
        heightCm: Number(heightCm) || 170,
        weightKg: Number(weightKg) || 70,
        bodyFatPercent: bodyFatPercent ? Number(bodyFatPercent) : undefined,
        waistCm: waistCm ? Number(waistCm) : undefined,
        goal,
        targetWeightKg: targetWeightKg ? Number(targetWeightKg) : undefined,
        targetTimelineWeeks: targetTimelineWeeks ? Number(targetTimelineWeeks) : undefined,
        activityLevel,
        dietPreference,
        healthConditions: healthConditions.trim() || undefined,
        dailyCalorieTarget: finalCalories,
        dailyWaterTargetMl: finalWater,
        onboardingCompleted: true,
        aiHealthPlan: {
          ...aiPlan,
          recommendedCalories: finalCalories,
          recommendedWaterMl: finalWater,
        },
      });

      const initialMetric: BodyMetric = {
        id: generateId(),
        date: getTodayStr(),
        weightKg: Number(weightKg) || 70,
        heightCm: Number(heightCm) || 170,
        bodyFatPercent: bodyFatPercent ? Number(bodyFatPercent) : undefined,
        waistCm: waistCm ? Number(waistCm) : undefined,
        notes: 'ข้อมูลเริ่มต้น (Day 1 — วิเคราะห์แผนด้วย AI)',
        createdAt: new Date().toISOString(),
      };
      await saveBodyMetric(user.uid, initialMetric);
      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f7f6]">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#f3f7f6] py-8 px-4 sm:px-6">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="animate-aurora-1 absolute -top-28 -left-20 w-[460px] h-[460px] rounded-full bg-emerald-300/30 blur-3xl" />
        <div className="animate-aurora-2 absolute bottom-0 -right-24 w-[460px] h-[460px] rounded-full bg-teal-300/25 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-center gap-3 mb-6 text-center">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div className="text-left">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              ตั้งค่าเริ่มต้น & วิเคราะห์แผนด้วย AI
            </h1>
            <p className="text-xs text-slate-500">
              กรอกข้อมูล 1 นาที เพื่อสร้างแผนแคลอรี่ สารอาหาร และเส้นทางสู่เป้าหมายเฉพาะคุณ
            </p>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-2 mb-6">
          {STEPS.map((label, i) => {
            const done = i < activeStep;
            const current = i === activeStep;
            return (
              <div
                key={label}
                className={`p-3 rounded-2xl border transition-all ${
                  current
                    ? 'bg-white shadow-md border-emerald-400'
                    : done
                    ? 'bg-emerald-50/80 border-emerald-200'
                    : 'bg-white/50 border-white/80'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      done || current
                        ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  <span
                    className={`text-xs font-semibold truncate ${
                      current ? 'text-slate-900' : done ? 'text-emerald-800' : 'text-slate-400'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Card */}
        <div className="glass-card rounded-[2rem] p-6 sm:p-8 shadow-2xl">
          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* STEP 0: BODY INFO */}
            {activeStep === 0 && (
              <motion.div
                key="step0"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-lg font-bold text-slate-900">1. ข้อมูลร่างกายปัจจุบันของคุณ</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    ระบบจะคำนวณ BMI, BMR และบันทึกเป็นข้อมูลเริ่มต้น (Day 1) ในกราฟรายเดือนให้อัตโนมัติ
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ชื่อเล่น</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 outline-none text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">เพศ</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    >
                      <option value="male">ชาย</option>
                      <option value="female">หญิง</option>
                      <option value="other">ไม่ระบุ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">อายุ (ปี)</label>
                    <input
                      type="number"
                      required
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">ส่วนสูง (ซม.)</label>
                    <input
                      type="number"
                      required
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">น้ำหนัก (กก.)</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">ไขมัน % (ถ้าทราบ)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="เช่น 21.5"
                      value={bodyFatPercent}
                      onChange={(e) => setBodyFatPercent(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">รอบเอว ซม. (ถ้าทราบ)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="เช่น 82"
                      value={waistCm}
                      onChange={(e) => setWaistCm(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                {bmi > 0 && (
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                    <span className="text-sm text-slate-700">
                      ค่า BMI ปัจจุบันของคุณ: <strong className="text-emerald-800 text-base">{bmi}</strong>
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white text-emerald-700 shadow-xs">
                      {bmiInfo.label}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-2">
                  {user.onboardingCompleted ? (
                    <button
                      type="button"
                      onClick={() => router.push('/dashboard')}
                      className="text-sm font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      ยกเลิก / กลับหน้าหลัก
                    </button>
                  ) : (
                    <div />
                  )}
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleNext}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold text-sm shadow-lg shadow-emerald-500/25 flex items-center gap-2 cursor-pointer"
                  >
                    ถัดไป: ตั้งเป้าหมาย
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* STEP 1: GOAL & LIFESTYLE */}
            {activeStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-lg font-bold text-slate-900">2. เป้าหมาย & ไลฟ์สไตล์</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    AI จะนำข้อมูลเหล่านี้ไปคำนวณแคลอรี่และแนวทางการกิน/ออกกำลังกายที่เหมาะที่สุด
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { value: 'lose', emoji: '🔥', title: 'ลดน้ำหนัก / ลดไขมัน', desc: 'คุมแคลต่ำกว่าที่ใช้จริง' },
                    { value: 'maintain', emoji: '⚖️', title: 'คงน้ำหนัก / สุขภาพดี', desc: 'กินสมดุล รักษาหุ่น' },
                    { value: 'gain', emoji: '💪', title: 'เพิ่มกล้ามเนื้อ', desc: 'เน้นโปรตีนและพลังงาน' },
                  ].map((opt) => {
                    const selected = goal === opt.value;
                    return (
                      <motion.button
                        key={opt.value}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setGoal(opt.value as HealthGoal)}
                        className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? 'border-emerald-500 bg-emerald-50/70 shadow-md shadow-emerald-500/10'
                            : 'border-slate-200 bg-white hover:border-emerald-200'
                        }`}
                      >
                        <div className="text-2xl mb-1">{opt.emoji}</div>
                        <p className="text-sm font-bold text-slate-900">{opt.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">น้ำหนักเป้าหมาย (กก.)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={targetWeightKg}
                      onChange={(e) => setTargetWeightKg(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">ระยะเวลาที่ตั้งใจ (สัปดาห์)</label>
                    <input
                      type="number"
                      value={targetTimelineWeeks}
                      onChange={(e) => setTargetTimelineWeeks(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">ระดับกิจกรรมประจำวัน</label>
                  <select
                    value={activityLevel}
                    onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                  >
                    <option value="sedentary">นั่งทำงานเป็นหลัก (ไม่ออกกำลังกาย)</option>
                    <option value="light">ออกกำลังกายเบาๆ (1–3 วัน/สัปดาห์)</option>
                    <option value="moderate">ออกกำลังกายปานกลาง (3–5 วัน/สัปดาห์)</option>
                    <option value="active">ออกกำลังกายหนัก (6–7 วัน/สัปดาห์)</option>
                    <option value="very_active">นักกีฬา / หนักมากทุกวัน</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">แนวทางการทานอาหาร</label>
                  <select
                    value={dietPreference}
                    onChange={(e) => setDietPreference(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                  >
                    {DIET_OPTIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    ข้อจำกัดสุขภาพ / แพ้อาหาร (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น เจ็บเข่า, แพ้นมวัว, นอนดึก"
                    value={healthConditions}
                    onChange={(e) => setHealthConditions(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-white border border-slate-200 focus:border-emerald-500 outline-none text-sm"
                  />
                </div>

                <div className="flex justify-between items-center pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveStep(0)}
                    className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" /> ย้อนกลับ
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleNext}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white font-semibold text-sm shadow-xl shadow-emerald-500/30 flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    ให้ AI วิเคราะห์ & สร้างแผน
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: AI ANALYSIS & PROJECTED CURVE */}
            {activeStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                {analyzing ? (
                  <div className="py-12 flex flex-col items-center text-center gap-4">
                    <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 flex items-center justify-center text-white shadow-2xl shadow-emerald-500/40 animate-pulse">
                      <Sparkles className="w-9 h-9" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      AI กำลังวิเคราะห์ร่างกายและออกแบบแผนสุขภาพให้คุณ...
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm">
                      กำลังคำนวณแคลอรี่ Max ต่อวัน สัดส่วนโปรตีน-คาร์บ-ไขมัน และเส้นทางสู่น้ำหนักเป้าหมาย
                    </p>
                  </div>
                ) : aiPlan ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-emerald-600" />
                        <h2 className="text-lg font-bold text-slate-900">แผนสุขภาพส่วนตัวจาก AI พร้อมแล้ว!</h2>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        {aiPlan.isMock ? 'สูตรมาตรฐาน AI (Demo)' : 'วิเคราะห์โดย Google Gemini'}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80">
                      <p className="text-sm text-slate-800 leading-relaxed">{aiPlan.summary}</p>
                      <p className="text-xs font-semibold text-emerald-700 mt-1.5">
                        ✨ {aiPlan.estimatedWeeklyChange}
                      </p>
                    </div>

                    {/* Macro KPI Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-3.5 rounded-2xl bg-slate-900 text-white">
                        <p className="text-[11px] text-slate-400">Max แคลอรี่/วัน</p>
                        <p className="text-xl font-bold text-emerald-400">
                          {Number(customCalories || aiPlan.recommendedCalories).toLocaleString()}
                        </p>
                        <p className="text-[10px] text-slate-400">kcal</p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/70">
                        <p className="text-[11px] text-slate-500">โปรตีนแนะนำ</p>
                        <p className="text-xl font-bold text-emerald-800">{aiPlan.recommendedProteinG} ก.</p>
                        <p className="text-[10px] text-emerald-600">ต่อวัน</p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/70">
                        <p className="text-[11px] text-slate-500">คาร์บ / ไขมัน</p>
                        <p className="text-lg font-bold text-amber-800">
                          {aiPlan.recommendedCarbsG}g / {aiPlan.recommendedFatG}g
                        </p>
                        <p className="text-[10px] text-amber-600">ต่อวัน</p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200/70">
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Droplets className="w-3 h-3 text-sky-500" /> น้ำดื่มแนะนำ
                        </p>
                        <p className="text-xl font-bold text-sky-800">
                          {(Number(customWater || aiPlan.recommendedWaterMl) / 1000).toFixed(1)} ลิตร
                        </p>
                        <p className="text-[10px] text-sky-600">ต่อวัน</p>
                      </div>
                    </div>

                    {/* Projected Weight Curve */}
                    <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-emerald-600" />
                          เส้นทางคาดการณ์น้ำหนัก ({projection.startW} → {projection.endW} กก.)
                        </span>
                        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                          ถึงเป้าประมาณ {projection.etaLabel}
                        </span>
                      </div>
                      <div className="w-full h-44">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={projection.points}>
                            <defs>
                              <linearGradient id="onboardProjGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                                <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="week" fontSize={11} />
                            <YAxis domain={['dataMin - 1', 'dataMax + 1']} fontSize={11} width={36} />
                            <RechartsTooltip />
                            <Area
                              type="monotone"
                              dataKey="น้ำหนักคาดการณ์"
                              stroke="#10B981"
                              strokeWidth={3}
                              fill="url(#onboardProjGrad)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Workout & Nutrition Tips */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                          <Dumbbell className="w-4 h-4 text-emerald-600" /> แผนออกกำลังกายแนะนำ
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {aiPlan.workoutPlan.map((w, i) => (
                            <li key={i}>• {w}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2">
                          <Utensils className="w-4 h-4 text-amber-500" /> คำแนะนำโภชนาการ
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {aiPlan.nutritionTips.map((t, i) => (
                            <li key={i}>• {t}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Final Tweak */}
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          ปรับ Max แคลอรี่/วัน (kcal)
                        </label>
                        <input
                          type="number"
                          value={customCalories}
                          onChange={(e) => setCustomCalories(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          ปรับเป้าน้ำดื่ม/วัน (มล.)
                        </label>
                        <input
                          type="number"
                          value={customWater}
                          onChange={(e) => setCustomWater(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row justify-between gap-2.5 pt-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveStep(1)}
                          className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> แก้ข้อมูล
                        </button>
                        <button
                          type="button"
                          onClick={runAiAnalysis}
                          className="px-4 py-3 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> วิเคราะห์ใหม่
                        </button>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        disabled={saving}
                        onClick={handleConfirm}
                        className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white font-semibold text-sm shadow-xl shadow-emerald-500/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        {saving ? 'กำลังสร้างข้อมูลเริ่มต้น...' : 'ยืนยันแผนและเริ่มใช้งานเลย'}
                      </motion.button>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
