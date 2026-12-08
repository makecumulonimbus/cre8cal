'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Trash2,
  Plus,
  TrendingDown,
  TrendingUp,
  Scale,
  CheckCircle2,
  Activity,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import AppShell from '@/components/AppShell';
import PastelDatePicker from '@/components/PastelDatePicker';
import PastelInput from '@/components/PastelInput';
import Toast from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';
import { deleteBodyMetric, getAllDailyLogs, getBodyMetrics, saveBodyMetric } from '@/lib/storage';
import { BodyMetric, DailyLog } from '@/types/health';
import {
  calculateBMI,
  formatThaiDate,
  formatThaiMonthYear,
  generateId,
  getBMICategory,
  getMonthKey,
  getTodayStr,
  getTotalCaloriesBurned,
  getTotalCaloriesIn,
  isDayComplete,
} from '@/lib/healthUtils';

interface CustomTooltipPayload {
  name?: string;
  value?: number;
  color?: string;
}

function PastelChartTooltip({
  active,
  payload,
  label,
  unitMap,
}: {
  active?: boolean;
  payload?: CustomTooltipPayload[];
  label?: string;
  unitMap: Record<string, string>;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl bg-white/95 backdrop-blur-xl border border-[#DCEAFF] shadow-xl px-3.5 py-2.5 text-xs">
      <p className="font-bold text-slate-700 mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-500">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: entry.color || '#4B7BF5' }}
              />
              {entry.name}
            </span>
            <span className="font-bold text-slate-800">
              {entry.value?.toLocaleString()} {unitMap[entry.name || ''] || ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProgressPage() {
  const { user, updateUserProfile } = useAuth();

  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(0);
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [logsByDate, setLogsByDate] = useState<Record<string, DailyLog>>({});
  const [toast, setToast] = useState<string | null>(null);

  const [mDate, setMDate] = useState('2026-01-01');
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [muscleMass, setMuscleMass] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const now = new Date();
    const tStr = getTodayStr();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setMDate(tStr);
  }, []);

  useEffect(() => {
    if (!user) return;
    setHeightCm(String(user.heightCm || 170));
    getBodyMetrics(user.uid).then(setMetrics);
    getAllDailyLogs(user.uid).then(setLogsByDate);
  }, [user]);

  const selectedMonth = useMemo(() => getMonthKey(viewYear, viewMonth), [viewYear, viewMonth]);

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

  const handleSaveMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weightKg || !heightCm) return;

    const item: BodyMetric = {
      id: generateId(),
      date: mDate,
      weightKg: Number(weightKg),
      heightCm: Number(heightCm),
      bodyFatPercent: bodyFat ? Number(bodyFat) : undefined,
      muscleMassKg: muscleMass ? Number(muscleMass) : undefined,
      waistCm: waistCm ? Number(waistCm) : undefined,
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    await saveBodyMetric(user.uid, item);
    setMetrics(await getBodyMetrics(user.uid));
    await updateUserProfile({
      ...user,
      weightKg: item.weightKg,
      heightCm: item.heightCm,
      bodyFatPercent: item.bodyFatPercent ?? user.bodyFatPercent,
    });

    setWeightKg('');
    setBodyFat('');
    setMuscleMass('');
    setWaistCm('');
    setNotes('');
    setToast('บันทึกค่าสัดส่วนร่างกายเรียบร้อยแล้ว! ⚖️');
  };

  const handleDeleteMetric = async (id: string) => {
    if (!user) return;
    await deleteBodyMetric(user.uid, id);
    setMetrics(await getBodyMetrics(user.uid));
    setToast('ลบรายการบันทึกแล้ว');
  };

  const latestMetric = metrics[metrics.length - 1];
  const monthMetrics = useMemo(
    () => metrics.filter((m) => m.date.startsWith(selectedMonth)),
    [metrics, selectedMonth]
  );

  const compareBase = monthMetrics.length >= 2 ? monthMetrics[0] : metrics[0];
  const compareEnd = monthMetrics.length >= 2 ? monthMetrics[monthMetrics.length - 1] : latestMetric;

  const weightDiff =
    compareBase && compareEnd ? Number((compareEnd.weightKg - compareBase.weightKg).toFixed(1)) : 0;
  const fatDiff =
    compareBase?.bodyFatPercent != null && compareEnd?.bodyFatPercent != null
      ? Number((compareEnd.bodyFatPercent - compareBase.bodyFatPercent).toFixed(1))
      : null;
  const waistDiff =
    compareBase?.waistCm != null && compareEnd?.waistCm != null
      ? Number((compareEnd.waistCm - compareBase.waistCm).toFixed(1))
      : null;

  const currentWeight = latestMetric?.weightKg || user?.weightKg || 0;
  const currentHeight = latestMetric?.heightCm || user?.heightCm || 170;
  const currentBmi = calculateBMI(currentWeight, currentHeight);
  const bmiCat = getBMICategory(currentBmi);

  const monthLogs = useMemo(
    () =>
      Object.values(logsByDate)
        .filter((l) => l.date.startsWith(selectedMonth))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [logsByDate, selectedMonth]
  );

  const calTarget = user?.dailyCalorieTarget || 2000;

  const monthlyStats = useMemo(() => {
    const completedDays = monthLogs.filter((l) => isDayComplete(l)).length;
    const workoutDays = monthLogs.filter((l) => l.exercises.length > 0).length;
    const logsWithMeals = monthLogs.filter((l) => l.meals.length > 0);
    const totalCalIn = logsWithMeals.reduce((s, l) => s + getTotalCaloriesIn(l), 0);
    const avgCalIn = logsWithMeals.length ? Math.round(totalCalIn / logsWithMeals.length) : 0;
    const withinTargetDays = logsWithMeals.filter((l) => getTotalCaloriesIn(l) <= calTarget).length;
    const totalBurned = monthLogs.reduce((s, l) => s + getTotalCaloriesBurned(l), 0);
    return { completedDays, workoutDays, avgCalIn, withinTargetDays, totalBurned };
  }, [monthLogs, calTarget]);

  const weightChartData = useMemo(
    () =>
      metrics.map((m) => ({
        date: m.date.slice(5),
        น้ำหนัก: m.weightKg,
        ไขมัน: m.bodyFatPercent ?? null,
      })),
    [metrics]
  );

  const calorieChartData = useMemo(
    () =>
      monthLogs.map((l) => ({
        date: `วันที่ ${Number(l.date.slice(8))}`,
        แคลอรี่ที่กิน: getTotalCaloriesIn(l),
        เผาผลาญ: getTotalCaloriesBurned(l),
      })),
    [monthLogs]
  );

  return (
    <AppShell>
      {/* Hero Banner */}
      <div className="relative rounded-[28px] overflow-hidden mb-6 shadow-[0_14px_38px_-14px_rgba(75,123,245,0.22)] border-2 border-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/fitness-banner.jpg"
          alt="Monthly Progress"
          className="w-full h-40 sm:h-48 object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1E293B]/80 via-[#3563E9]/45 to-transparent flex flex-col sm:flex-row sm:items-end justify-between p-5 sm:p-6 gap-3">
          <div className="text-white">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-[11px] font-semibold mb-2">
              <Activity className="w-3.5 h-3.5" /> Monthly Body Analytics
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">สรุปผลประกอบการร่างกายรายเดือน</h1>
            <p className="text-xs sm:text-sm text-white/85 mt-0.5">
              ติดตามน้ำหนัก ไขมัน BMI และวินัยการกิน-ออกกำลังกายแบบเห็นภาพชัด
            </p>
          </div>

          {/* Sleek Pastel Month Stepper Pill */}
          <div className="self-start sm:self-end inline-flex items-center gap-1 bg-white/95 backdrop-blur-md rounded-full px-2 py-1.5 shadow-lg">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-full hover:bg-[#EEF4FF] text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-bold text-slate-800 whitespace-nowrap">
              {formatThaiMonthYear(viewYear, viewMonth)}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-full hover:bg-[#EEF4FF] text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Body Change KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
        <motion.div whileHover={{ y: -3 }} className="pastel-card rounded-[24px] p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-400">น้ำหนักล่าสุด</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">
            {currentWeight} <span className="text-xs font-medium text-slate-400">กก.</span>
          </p>
          <p
            className={`text-xs font-bold flex items-center gap-1 mt-1.5 ${
              weightDiff <= 0 ? 'text-[#159A6E]' : 'text-[#B87D28]'
            }`}
          >
            {weightDiff <= 0 ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
            {weightDiff > 0 ? `+${weightDiff}` : weightDiff} กก. เทียบช่วงต้น
          </p>
        </motion.div>

        <motion.div whileHover={{ y: -3 }} className="pastel-card rounded-[24px] p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-400">เปอร์เซ็นต์ไขมัน</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">
            {latestMetric?.bodyFatPercent ?? user?.bodyFatPercent ?? '-'}{' '}
            <span className="text-xs font-medium text-slate-400">%</span>
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {fatDiff !== null ? `เปลี่ยน ${fatDiff > 0 ? `+${fatDiff}` : fatDiff}%` : 'บันทึก ≥2 ครั้งเพื่อเทียบ'}
          </p>
        </motion.div>

        <motion.div whileHover={{ y: -3 }} className="pastel-card rounded-[24px] p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-400">ดัชนีมวลกาย (BMI)</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">{currentBmi || '-'}</p>
          <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E1F7EC] text-[#0F825C]">
            {bmiCat.label}
          </span>
        </motion.div>

        <motion.div whileHover={{ y: -3 }} className="pastel-card rounded-[24px] p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-400">รอบเอวล่าสุด</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-1">
            {latestMetric?.waistCm ?? '-'} <span className="text-xs font-medium text-slate-400">ซม.</span>
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {waistDiff !== null
              ? `เปลี่ยน ${waistDiff > 0 ? `+${waistDiff}` : waistDiff} ซม.`
              : `ส่วนสูง ${currentHeight} ซม.`}
          </p>
        </motion.div>
      </div>

      {/* Monthly Habits Summary */}
      <div className="pastel-card rounded-[26px] p-5 mb-6">
        <h3 className="text-sm font-bold text-slate-800 mb-3">
          📊 ภาพรวมวินัยประจำเดือน {formatThaiMonthYear(viewYear, viewMonth)}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl bg-[#EFFBF5] border border-[#D7F5E5]">
            <p className="text-[11px] text-[#0F825C] font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> เช็กอินครบ
            </p>
            <p className="text-xl font-bold text-slate-800 mt-0.5">{monthlyStats.completedDays} วัน</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F1F6FF] border border-[#DCEAFF]">
            <p className="text-[11px] text-[#3B68D8] font-semibold">เฉลี่ยแคลอรี่/วัน</p>
            <p className="text-xl font-bold text-slate-800 mt-0.5">
              {monthlyStats.avgCalIn.toLocaleString()} kcal
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FDF8EE] border border-[#F7E8CC]">
            <p className="text-[11px] text-[#9A641A] font-semibold">ออกกำลังกายรวม</p>
            <p className="text-xl font-bold text-slate-800 mt-0.5">{monthlyStats.workoutDays} วัน</p>
            <p className="text-[10px] text-[#B87D28]">เบิร์น {monthlyStats.totalBurned.toLocaleString()} kcal</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#F6F2FF] border border-[#EAE1FF]">
            <p className="text-[11px] text-[#6B4CE6] font-semibold">คุมแคลไม่เกินเป้า</p>
            <p className="text-xl font-bold text-slate-800 mt-0.5">{monthlyStats.withinTargetDays} วัน</p>
          </div>
        </div>
      </div>

      {/* ==================== UPGRADED APPLE-HEALTH PASTEL CHARTS ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Chart 1: Smooth Pastel AreaChart (Weight & Body Fat) */}
        <div className="pastel-card rounded-[28px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">แนวโน้มน้ำหนัก &amp; ไขมัน</h3>
              <p className="text-[11px] text-slate-400">เปรียบเทียบพัฒนาการสัดส่วนร่างกาย</p>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF4FF] text-[#3B68D8]">
                <span className="w-2 h-2 rounded-full bg-[#4B7BF5]" /> น้ำหนัก (กก.)
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F6F2FF] text-[#6B4CE6]">
                <span className="w-2 h-2 rounded-full bg-[#8B6CF6]" /> ไขมัน (%)
              </span>
            </div>
          </div>

          {weightChartData.length > 0 ? (
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weightChartData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4B7BF5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4B7BF5" stopOpacity={0.01} />
                    </linearGradient>
                    <linearGradient id="fatAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B6CF6" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#8B6CF6" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#EDF2FA" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={['dataMin - 0.8', 'dataMax + 0.8']}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    width={44}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={['dataMin - 0.8', 'dataMax + 0.8']}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#A78BFA', fontSize: 11 }}
                    width={36}
                  />
                  <RechartsTooltip
                    content={<PastelChartTooltip unitMap={{ น้ำหนัก: 'กก.', ไขมัน: '%' }} />}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="น้ำหนัก"
                    stroke="#4B7BF5"
                    strokeWidth={3}
                    fill="url(#weightAreaGrad)"
                    dot={{ r: 4, fill: '#FFFFFF', stroke: '#4B7BF5', strokeWidth: 2.5 }}
                    activeDot={{ r: 6, fill: '#4B7BF5', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="ไขมัน"
                    stroke="#8B6CF6"
                    strokeWidth={2.5}
                    fill="url(#fatAreaGrad)"
                    dot={{ r: 3.5, fill: '#FFFFFF', stroke: '#8B6CF6', strokeWidth: 2 }}
                    activeDot={{ r: 5.5, fill: '#8B6CF6', stroke: '#FFFFFF', strokeWidth: 2 }}
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-14">ยังไม่มีข้อมูลสัดส่วนร่างกาย</p>
          )}
        </div>

        {/* Chart 2: Sleek Pastel BarChart (Daily Calories vs Max Target) */}
        <div className="pastel-card rounded-[28px] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">แคลอรี่รายวันเทียบเป้าหมาย</h3>
              <p className="text-[11px] text-slate-400">เส้นประแดง = เป้าสูงสุด {calTarget.toLocaleString()} kcal</p>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EEF4FF] text-[#3B68D8]">
                <span className="w-2 h-2 rounded-full bg-[#4B7BF5]" /> กินเข้า
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FDF8EE] text-[#9A641A]">
                <span className="w-2 h-2 rounded-full bg-[#F0A840]" /> เผาผลาญ
              </span>
            </div>
          </div>

          {calorieChartData.length > 0 ? (
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={calorieChartData} margin={{ top: 14, right: 8, left: -10, bottom: 0 }} barGap={6}>
                  <defs>
                    <linearGradient id="calInBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4B7BF5" />
                      <stop offset="100%" stopColor="#7DA6FF" />
                    </linearGradient>
                    <linearGradient id="calBurnBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F0A840" />
                      <stop offset="100%" stopColor="#FCD34D" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#EDF2FA" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    domain={[0, (dataMax: number) => Math.ceil(Math.max(dataMax, calTarget) / 200) * 200 + 200]}
                    width={46}
                  />
                  <RechartsTooltip
                    cursor={{ fill: '#EEF4FF', opacity: 0.45 }}
                    content={<PastelChartTooltip unitMap={{ แคลอรี่ที่กิน: 'kcal', เผาผลาญ: 'kcal' }} />}
                  />
                  <ReferenceLine
                    y={calTarget}
                    stroke="#F87171"
                    strokeDasharray="5 5"
                    strokeWidth={1.75}
                    label={{
                      value: `Max ${calTarget.toLocaleString()}`,
                      position: 'insideTopRight',
                      fill: '#E15B78',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                  <Bar dataKey="แคลอรี่ที่กิน" fill="url(#calInBar)" radius={[10, 10, 4, 4]} maxBarSize={30} />
                  <Bar dataKey="เผาผลาญ" fill="url(#calBurnBar)" radius={[10, 10, 4, 4]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-xs text-slate-400 text-center py-14">ยังไม่มีบันทึกแคลอรี่ในเดือนที่เลือก</p>
          )}
        </div>
      </div>

      {/* Add Body Metric Form (with Custom PastelDatePicker) + History Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSaveMetric} className="lg:col-span-5 pastel-card rounded-[28px] p-5 sm:p-6 space-y-3.5">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#4B7BF5]" /> บันทึกสัดส่วนร่างกายใหม่
          </h3>

          <PastelDatePicker value={mDate} onChange={setMDate} label="วันที่ชั่ง / วัดสัดส่วน" />

          <div className="grid grid-cols-2 gap-3">
            <PastelInput
              label="น้ำหนัก (กก.) *"
              type="number"
              step="0.1"
              required
              placeholder="เช่น 68.5"
              value={weightKg}
              onChange={setWeightKg}
            />
            <PastelInput
              label="ส่วนสูง (ซม.) *"
              type="number"
              step="0.5"
              required
              placeholder="เช่น 170"
              value={heightCm}
              onChange={setHeightCm}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <PastelInput
              label="ไขมัน (%)"
              type="number"
              step="0.1"
              placeholder="เช่น 20.5"
              value={bodyFat}
              onChange={setBodyFat}
            />
            <PastelInput
              label="กล้ามเนื้อ (กก.)"
              type="number"
              step="0.1"
              placeholder="เช่น 54.0"
              value={muscleMass}
              onChange={setMuscleMass}
            />
          </div>
          <PastelInput
            label="รอบเอว (ซม.)"
            type="number"
            step="0.1"
            placeholder="เช่น 82"
            value={waistCm}
            onChange={setWaistCm}
          />
          <PastelInput
            label="บันทึกเพิ่มเติม"
            placeholder="เช่น วัดตอนเช้าหลังตื่นนอน"
            value={notes}
            onChange={setNotes}
          />
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-[#4B7BF5]/25 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> บันทึกข้อมูลร่างกาย
          </motion.button>
        </form>

        <div className="lg:col-span-7 pastel-card rounded-[28px] p-5 sm:p-6 overflow-x-auto">
          <h3 className="text-sm font-bold text-slate-800 mb-3">ประวัติการวัดสัดส่วน ({metrics.length} ครั้ง)</h3>
          <table className="w-full text-xs sm:text-sm text-left">
            <thead>
              <tr className="border-b border-[#EDF2FA] text-slate-400 text-xs">
                <th className="py-2.5 pr-3">วันที่</th>
                <th className="py-2.5 px-2 text-right">น้ำหนัก</th>
                <th className="py-2.5 px-2 text-right">ไขมัน</th>
                <th className="py-2.5 px-2 text-right">เอว</th>
                <th className="py-2.5 px-2 text-right">BMI</th>
                <th className="py-2.5 pl-2 text-center">ลบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5FD]">
              {[...metrics].reverse().map((m) => (
                <tr key={m.id} className="hover:bg-[#F6F9FF]">
                  <td className="py-2.5 pr-3 text-slate-700">{formatThaiDate(m.date)}</td>
                  <td className="py-2.5 px-2 text-right font-bold text-slate-800">{m.weightKg} กก.</td>
                  <td className="py-2.5 px-2 text-right text-slate-600">
                    {m.bodyFatPercent != null ? `${m.bodyFatPercent}%` : '-'}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-600">
                    {m.waistCm != null ? `${m.waistCm} ซม.` : '-'}
                  </td>
                  <td className="py-2.5 px-2 text-right text-[#4B7BF5] font-semibold">
                    {calculateBMI(m.weightKg, m.heightCm)}
                  </td>
                  <td className="py-2.5 pl-2 text-center">
                    <button
                      onClick={() => handleDeleteMetric(m.id)}
                      className="p-1.5 rounded-full hover:bg-[#FFF3F5] text-slate-400 hover:text-[#E15B78] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {metrics.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    ยังไม่มีประวัติการบันทึก
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Toast message={toast} type="success" onClose={() => setToast(null)} />
    </AppShell>
  );
}
