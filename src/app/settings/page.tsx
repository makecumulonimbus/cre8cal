'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Save,
  Calculator,
  Bell,
  Clock,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import PastelInput from '@/components/PastelInput';
import PastelSelect from '@/components/PastelSelect';
import PastelNumberPicker from '@/components/PastelNumberPicker';
import Toast from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';
import { ActivityLevel, Gender, HealthGoal, UserProfile } from '@/types/health';
import { calculateRecommendedCalories } from '@/lib/healthUtils';

export default function SettingsPage() {
  const { user, updateUserProfile } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<UserProfile | null>(null);
  const [newTime, setNewTime] = useState('20:30');
  const [notifPermission, setNotifPermission] = useState<string>('default');
  const [toast, setToast] = useState<{ msg: string | null; type: 'success' | 'info' | 'error' }>({
    msg: null,
    type: 'success',
  });

  useEffect(() => {
    if (user) setForm(user);
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
    }
  }, [user]);

  const calc = useMemo(() => {
    if (!form) return { bmr: 0, tdee: 0, target: 2000 };
    return calculateRecommendedCalories({
      gender: form.gender,
      age: Number(form.age) || 28,
      heightCm: Number(form.heightCm) || 170,
      weightKg: Number(form.weightKg) || 65,
      activityLevel: form.activityLevel,
      goal: form.goal,
    });
  }, [form]);

  if (!form) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfile(form);
    setToast({ msg: 'บันทึกการตั้งค่าทั้งหมดเรียบร้อยแล้ว! ✨', type: 'success' });
  };

  const handleRequestNotification = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setToast({ msg: 'เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน', type: 'error' });
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      setToast({ msg: 'เปิดสิทธิ์การแจ้งเตือนบนเบราว์เซอร์เรียบร้อย!', type: 'success' });
    }
  };

  const handleTestNotification = () => {
    const body = 'ได้เวลาอัปเดตมื้ออาหารและออกกำลังกายวันนี้แล้ว มาเก็บเช็กถูก ✓ บนปฏิทินกันครับ!';
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('Cre8Cal — ทดสอบแจ้งเตือนประจำวัน', { body });
      setToast({ msg: 'ส่งแจ้งเตือนทดสอบไปยังเบราว์เซอร์แล้ว!', type: 'info' });
    } else {
      setToast({ msg: `แจ้งเตือนในแอป: ${body}`, type: 'info' });
    }
  };

  const handleAddTime = () => {
    if (!newTime || form.reminders.times.includes(newTime)) return;
    setForm({
      ...form,
      reminders: {
        ...form.reminders,
        times: [...form.reminders.times, newTime].sort(),
      },
    });
  };

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            ตั้งค่าเป้าหมาย & การแจ้งเตือน
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            ปรับแต่งแคลอรี่ Max/วัน ด้วยสูตร TDEE และตั้งเวลาแจ้งเตือนประจำวัน
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => router.push('/onboarding')}
          className="self-start sm:self-auto px-4 py-2.5 rounded-full bg-[#EEF4FF] hover:bg-[#DCEAFF] border border-[#D6E5FF] text-[#3563E9] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#4B7BF5]" />
          ให้ AI วิเคราะห์แผนสุขภาพใหม่
        </motion.button>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Profile & TDEE */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">👤 ข้อมูลส่วนตัว & เป้าหมายแคลอรี่</h2>

          <PastelInput
            label="ชื่อที่ใช้แสดง"
            value={form.displayName}
            onChange={(v) => setForm({ ...form, displayName: v })}
          />

          <div className="grid grid-cols-2 gap-3">
            <PastelSelect
              label="เพศ"
              value={form.gender}
              onChange={(v) => setForm({ ...form, gender: v as Gender })}
              options={[
                { value: 'male', label: 'ชาย' },
                { value: 'female', label: 'หญิง' },
                { value: 'other', label: 'ไม่ระบุ' },
              ]}
            />
            <PastelInput
              label="อายุ (ปี)"
              type="number"
              value={form.age}
              onChange={(v) => setForm({ ...form, age: Number(v) })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PastelNumberPicker
              label="ส่วนสูง"
              unit="ซม."
              min={130}
              max={210}
              step={1}
              value={form.heightCm}
              onChange={(v) => setForm({ ...form, heightCm: Number(v) })}
            />
            <PastelNumberPicker
              label="น้ำหนัก"
              unit="กก."
              min={35}
              max={160}
              step={0.5}
              value={form.weightKg}
              onChange={(v) => setForm({ ...form, weightKg: Number(v) })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PastelSelect
              label="ระดับกิจกรรม"
              value={form.activityLevel}
              onChange={(v) => setForm({ ...form, activityLevel: v as ActivityLevel })}
              options={[
                { value: 'sedentary', label: 'นั่งทำงานเป็นหลัก' },
                { value: 'light', label: 'ออกกำลังกายเบาๆ (1-3 วัน/สัปดาห์)' },
                { value: 'moderate', label: 'ออกกำลังกายปานกลาง (3-5 วัน/สัปดาห์)' },
                { value: 'active', label: 'ออกกำลังกายหนัก (6-7 วัน/สัปดาห์)' },
                { value: 'very_active', label: 'นักกีฬา / หนักมากทุกวัน' },
              ]}
            />
            <PastelSelect
              label="เป้าหมาย"
              value={form.goal}
              onChange={(v) => setForm({ ...form, goal: v as HealthGoal })}
              options={[
                { value: 'lose', label: 'ลดน้ำหนัก / ลดไขมัน' },
                { value: 'maintain', label: 'คงน้ำหนัก / สุขภาพดี' },
                { value: 'gain', label: 'เพิ่มน้ำหนัก / สร้างกล้ามเนื้อ' },
              ]}
            />
          </div>

          {/* TDEE Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-emerald-800">ค่าแคลอรี่แนะนำตามร่างกายของคุณ</p>
              <p className="text-[11px] text-slate-500">
                BMR {calc.bmr.toLocaleString()} • TDEE {calc.tdee.toLocaleString()} kcal
              </p>
              <p className="text-lg font-bold text-emerald-700 mt-0.5">
                แนะนำ Max: {calc.target.toLocaleString()} kcal/วัน
              </p>
            </div>
            <button
              type="button"
              onClick={() => setForm({ ...form, dailyCalorieTarget: calc.target })}
              className="px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-100/50 cursor-pointer shrink-0"
            >
              <Calculator className="w-4 h-4" /> ใช้ค่าที่แนะนำ
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PastelNumberPicker
              label="Max แคลอรี่ต่อวัน"
              unit="kcal"
              min={1200}
              max={4000}
              step={50}
              value={form.dailyCalorieTarget}
              onChange={(v) => setForm({ ...form, dailyCalorieTarget: Number(v) })}
            />
            <PastelNumberPicker
              label="เป้าน้ำดื่มต่อวัน"
              unit="มล."
              min={1000}
              max={4500}
              step={250}
              value={form.dailyWaterTargetMl}
              onChange={(v) => setForm({ ...form, dailyWaterTargetMl: Number(v) })}
            />
          </div>

          {/* Minimum 3-Goal Thresholds for Calendar Checkmark */}
          <div className="p-4 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] space-y-3">
            <div>
              <h3 className="text-xs font-bold text-[#3563E9]">
                🎯 เกณฑ์ขั้นต่ำ 3 อย่างต่อวัน (ถึงครบขึ้นเช็กถูก ✓ บนปฏิทิน)
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                ไม่ต้องกินเต็ม Max ก็ผ่านได้ แค่กินถึงขั้นต่ำ ไม่เกิน Max + ออกกำลังกายถึงขั้นต่ำ (หรือวันพัก) + ดื่มน้ำถึงขั้นต่ำ
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <PastelNumberPicker
                label="อาหารขั้นต่ำ"
                unit="kcal"
                min={600}
                max={2500}
                step={50}
                showSlider={false}
                value={form.minCaloriesTarget ?? 1200}
                onChange={(v) => setForm({ ...form, minCaloriesTarget: Number(v) })}
              />
              <PastelNumberPicker
                label="ออกกำลังขั้นต่ำ"
                unit="นาที"
                min={5}
                max={120}
                step={5}
                showSlider={false}
                value={form.minExerciseMinutes ?? 20}
                onChange={(v) => setForm({ ...form, minExerciseMinutes: Number(v) })}
              />
              <PastelNumberPicker
                label="น้ำดื่มขั้นต่ำ"
                unit="มล."
                min={500}
                max={4000}
                step={250}
                showSlider={false}
                value={form.minWaterTargetMl ?? 1500}
                onChange={(v) => setForm({ ...form, minWaterTargetMl: Number(v) })}
              />
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#4B7BF5]/25 cursor-pointer"
          >
            <Save className="w-4 h-4" /> บันทึกการตั้งค่าทั้งหมด
          </motion.button>
        </div>

        {/* Right: Notifications */}
        <div className="lg:col-span-5 space-y-5">
          <div className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-600" /> แจ้งเตือนให้มากรอกประจำวัน
              </h2>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    reminders: { ...form.reminders, enabled: !form.reminders.enabled },
                  })
                }
                className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer ${
                  form.reminders.enabled ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    form.reminders.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              ระบบจะส่งแจ้งเตือนเมื่อถึงเวลาที่กำหนด หากวันนั้นคุณยังบันทึกข้อมูลไม่ครบ
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                  notifPermission === 'granted'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {notifPermission === 'granted'
                  ? 'สิทธิ์แจ้งเตือนเบราว์เซอร์: อนุญาตแล้ว ✓'
                  : 'สิทธิ์แจ้งเตือน: ยังไม่ได้เปิด'}
              </span>
              {notifPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={handleRequestNotification}
                  className="px-3 py-1 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  ขอสิทธิ์แจ้งเตือน
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {form.reminders.times.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold"
                >
                  <Clock className="w-3.5 h-3.5" />
                  {t} น.
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        reminders: {
                          ...form.reminders,
                          times: form.reminders.times.filter((x) => x !== t),
                        },
                      })
                    }
                    className="hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm outline-none"
              />
              <button
                type="button"
                onClick={handleAddTime}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
              >
                + เพิ่มเวลา
              </button>
            </div>

            <button
              type="button"
              onClick={handleTestNotification}
              className="w-full py-3 rounded-full bg-[#FDF8EE] hover:bg-[#FAF0DC] border border-[#F7E8CC] text-[#9A641A] font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> ทดสอบส่งแจ้งเตือนทันที
            </button>
          </div>
        </div>
      </form>

      <Toast message={toast.msg} type={toast.type} onClose={() => setToast((t) => ({ ...t, msg: null }))} />
    </AppShell>
  );
}
