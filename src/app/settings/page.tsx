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
import Toast from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';
import { ActivityLevel, Gender, HealthGoal, UserProfile } from '@/types/health';
import { calculateRecommendedCalories } from '@/lib/healthUtils';

export default function SettingsPage() {
  const { user, updateUserProfile, isFirebaseReady } = useAuth();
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
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">เพศ</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-emerald-500"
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
                value={form.age}
                onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">ส่วนสูง (ซม.)</label>
              <input
                type="number"
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">น้ำหนัก (กก.)</label>
              <input
                type="number"
                step="0.1"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">ระดับกิจกรรม</label>
              <select
                value={form.activityLevel}
                onChange={(e) => setForm({ ...form, activityLevel: e.target.value as ActivityLevel })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-emerald-500"
              >
                <option value="sedentary">นั่งทำงานเป็นหลัก</option>
                <option value="light">ออกกำลังกายเบาๆ (1-3 วัน/สัปดาห์)</option>
                <option value="moderate">ออกกำลังกายปานกลาง (3-5 วัน/สัปดาห์)</option>
                <option value="active">ออกกำลังกายหนัก (6-7 วัน/สัปดาห์)</option>
                <option value="very_active">นักกีฬา / หนักมากทุกวัน</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">เป้าหมาย</label>
              <select
                value={form.goal}
                onChange={(e) => setForm({ ...form, goal: e.target.value as HealthGoal })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm outline-none focus:border-emerald-500"
              >
                <option value="lose">ลดน้ำหนัก / ลดไขมัน</option>
                <option value="maintain">คงน้ำหนัก / สุขภาพดี</option>
                <option value="gain">เพิ่มน้ำหนัก / สร้างกล้ามเนื้อ</option>
              </select>
            </div>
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Max แคลอรี่ต่อวัน (kcal)</label>
              <input
                type="number"
                value={form.dailyCalorieTarget}
                onChange={(e) => setForm({ ...form, dailyCalorieTarget: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">เป้าน้ำดื่ม (มล./วัน)</label>
              <input
                type="number"
                value={form.dailyWaterTargetMl}
                onChange={(e) => setForm({ ...form, dailyWaterTargetMl: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-bold outline-none focus:border-emerald-500"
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
              className="w-full py-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> ทดสอบส่งแจ้งเตือนทันที
            </button>
          </div>

          <div className="glass-card rounded-3xl p-5">
            <h3 className="text-xs font-bold text-slate-900 mb-1.5">สถานะการเชื่อมต่อระบบ</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isFirebaseReady
                ? 'เชื่อมต่อ Firebase Authentication และ Cloud Firestore เรียบร้อยแล้ว ข้อมูลของคุณจะซิงค์อัตโนมัติทุกอุปกรณ์'
                : 'ยังไม่ได้ตั้งค่า Firebase ใน .env.local'}
            </p>
          </div>
        </div>
      </form>

      <Toast message={toast.msg} type={toast.type} onClose={() => setToast((t) => ({ ...t, msg: null }))} />
    </AppShell>
  );
}
