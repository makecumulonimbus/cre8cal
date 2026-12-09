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
  User,
  Target,
  Pencil,
  Flame,
  Droplets,
  Dumbbell,
  Utensils,
  Camera,
  Loader2,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import PastelInput from '@/components/PastelInput';
import PastelModal, { scrollToInvalidField } from '@/components/PastelModal';
import PastelNumberPicker from '@/components/PastelNumberPicker';
import PastelSelect from '@/components/PastelSelect';
import PastelTooltip from '@/components/PastelTooltip';
import Toast from '@/components/Toast';
import UserAvatar, { PRESET_AVATARS } from '@/components/UserAvatar';
import { useAuth } from '@/context/AuthContext';
import { ActivityLevel, Gender, HealthGoal, UserProfile } from '@/types/health';
import {
  calculateBMI,
  calculateRecommendedCalories,
  compressImageFile,
  getBMICategory,
} from '@/lib/healthUtils';

const GENDER_LABEL: Record<Gender, string> = {
  male: 'ชาย',
  female: 'หญิง',
  other: 'ไม่ระบุ',
};

const ACTIVITY_LABEL: Record<ActivityLevel, string> = {
  sedentary: 'นั่งทำงานเป็นหลัก',
  light: 'ออกกำลังเบา (1-3 วัน/สัปดาห์)',
  moderate: 'ปานกลาง (3-5 วัน/สัปดาห์)',
  active: 'หนัก (6-7 วัน/สัปดาห์)',
  very_active: 'นักกีฬา / ทุกวัน',
};

const GOAL_LABEL: Record<HealthGoal, string> = {
  lose: 'ลดน้ำหนัก / ลดไขมัน',
  maintain: 'คงน้ำหนัก / สุขภาพดี',
  gain: 'เพิ่มน้ำหนัก / สร้างกล้ามเนื้อ',
};

type EditModal = 'profile' | 'targets' | null;

export default function SettingsPage() {
  const { user, updateUserProfile } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<UserProfile | null>(null);
  const [draft, setDraft] = useState<UserProfile | null>(null);
  const [activeModal, setActiveModal] = useState<EditModal>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileErrors, setProfileErrors] = useState<{ displayName?: string; age?: string }>({});
  const [newTime, setNewTime] = useState('20:30');
  const [notifPermission, setNotifPermission] = useState<string>('default');
  const [toast, setToast] = useState<{ msg: string | null; type: 'success' | 'info' | 'error' }>({
    msg: null,
    type: 'success',
  });

  useEffect(() => {
    if (user) {
      setForm(user);
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setNotifPermission(Notification.permission);
    }
  }, [user]);

  const activeData = draft || form;

  const calc = useMemo(() => {
    if (!activeData) return { bmr: 0, tdee: 0, target: 2000 };
    return calculateRecommendedCalories({
      gender: activeData.gender,
      age: Number(activeData.age) || 28,
      heightCm: Number(activeData.heightCm) || 170,
      weightKg: Number(activeData.weightKg) || 65,
      activityLevel: activeData.activityLevel,
      goal: activeData.goal,
    });
  }, [activeData]);

  if (!form) return null;

  const bmi = calculateBMI(form.weightKg, form.heightCm);
  const bmiInfo = getBMICategory(bmi);

  const openModal = (which: EditModal) => {
    setDraft({ ...form });
    setProfileErrors({});
    setActiveModal(which);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !draft) return;
    setUploadingAvatar(true);
    try {
      const { dataUrl } = await compressImageFile(file, 256, 0.8);
      setDraft({ ...draft, photoURL: dataUrl });
      setToast({ msg: 'อัปโหลดรูปโปรไฟล์เรียบร้อย กดบันทึกเพื่อยืนยันครับ', type: 'info' });
    } catch {
      setToast({ msg: 'ไม่สามารถอ่านรูปภาพได้ กรุณาลองใหม่อีกครั้ง', type: 'error' });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSaveProfileModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const errs: { displayName?: string; age?: string } = {};
    if (!draft.displayName.trim()) {
      errs.displayName = 'กรุณาระบุชื่อที่ใช้แสดง';
    }
    if (!draft.age || draft.age < 10 || draft.age > 110) {
      errs.age = 'กรุณาระบุอายุระหว่าง 10–110 ปี';
    }
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      scrollToInvalidField(errs.displayName ? 'settings-display-name' : 'settings-age');
      setToast({ msg: 'กรุณาตรวจสอบช่องสีแดงก่อนบันทึกครับ', type: 'error' });
      return;
    }

    const updated = { ...draft, displayName: draft.displayName.trim() };
    await updateUserProfile(updated);
    setForm(updated);
    setActiveModal(null);
    setToast({ msg: 'บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว! ✨', type: 'success' });
  };

  const handleSaveTargetsModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    await updateUserProfile(draft);
    setForm(draft);
    setActiveModal(null);
    setToast({ msg: 'อัปเดตเป้าหมายและเกณฑ์ขั้นต่ำเรียบร้อย! 🎯', type: 'success' });
  };

  const persistReminders = async (nextReminders: UserProfile['reminders'], msg?: string) => {
    const next = { ...form, reminders: nextReminders };
    setForm(next);
    await updateUserProfile(next);
    if (msg) setToast({ msg, type: 'success' });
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
    persistReminders(
      {
        ...form.reminders,
        times: [...form.reminders.times, newTime].sort(),
      },
      `เพิ่มเวลาแจ้งเตือน ${newTime} น. แล้ว`
    );
  };

  return (
    <AppShell>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            ตั้งค่า &amp; เป้าหมาย
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            แตะปุ่มแก้ไขในแต่ละการ์ดเพื่อเปิดหน้าต่างปรับค่าได้ทันที
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => router.push('/onboarding')}
          className="self-start sm:self-auto px-4 py-2.5 rounded-full bg-[#EEF4FF] hover:bg-[#DCEAFF] border border-[#D6E5FF] text-[#3563E9] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#4B7BF5] shrink-0" />
          ให้ AI วิเคราะห์แผนสุขภาพใหม่
        </motion.button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Compact Summary Cards with Modal Edit Triggers */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card 1: Personal Profile Summary */}
          <section className="glass-card rounded-[28px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 min-w-0">
                <UserAvatar photoURL={form.photoURL} name={form.displayName} size="md" />
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">ข้อมูลส่วนตัว &amp; ร่างกาย</h2>
                  <p className="text-xs text-slate-500">{form.displayName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openModal('profile')}
                className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-[#4B7BF5] hover:bg-[#3B68E0] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm shadow-[#4B7BF5]/20 cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" /> แก้ไข
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF]">
                <p className="text-[10px] font-semibold text-slate-400">เพศ / อายุ</p>
                <p className="text-sm font-bold text-slate-800 mt-0.5">
                  {GENDER_LABEL[form.gender]} • {form.age} ปี
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF]">
                <p className="text-[10px] font-semibold text-slate-400">ส่วนสูง</p>
                <p className="text-sm font-bold text-slate-800 mt-0.5">{form.heightCm} ซม.</p>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF]">
                <p className="text-[10px] font-semibold text-slate-400">น้ำหนัก</p>
                <p className="text-sm font-bold text-slate-800 mt-0.5">{form.weightKg} กก.</p>
              </div>
              <div className="p-3 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9]">
                <PastelTooltip content="ดัชนีมวลกาย (Body Mass Index) — เกณฑ์สมส่วนสำหรับคนเอเชียอยู่ที่ 18.5–22.9">
                  <p className="text-[10px] font-semibold text-[#0F825C] cursor-help underline decoration-dotted decoration-[#86D9B3] underline-offset-2">
                    BMI
                  </p>
                </PastelTooltip>
                <p className="text-sm font-bold text-[#0D6E4E] mt-0.5 truncate">
                  {bmi} ({bmiInfo.label.split(' ')[0]})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDF2FA] flex items-center justify-between">
                <span className="text-slate-400 font-medium">กิจกรรม</span>
                <span className="font-bold text-slate-700 truncate ml-2">{ACTIVITY_LABEL[form.activityLevel]}</span>
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-[#EDF2FA] flex items-center justify-between">
                <span className="text-slate-400 font-medium">เป้าหมาย</span>
                <span className="font-bold text-[#3563E9] truncate ml-2">{GOAL_LABEL[form.goal]}</span>
              </div>
            </div>
          </section>

          {/* Card 2: Targets & 3 Minimum Daily Thresholds */}
          <section className="glass-card rounded-[28px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-[#EFFBF5] text-[#159A6E] flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">เป้าหมาย &amp; เกณฑ์ขั้นต่ำ 3 อย่าง</h2>
                  <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-1">
                    <PastelTooltip content="BMR (Basal Metabolic Rate) — พลังงานพื้นฐานที่ร่างกายเผาผลาญขณะพักต่อวัน">
                      <span className="cursor-help underline decoration-dotted decoration-slate-300 underline-offset-2">
                        BMR {calc.bmr.toLocaleString()}
                      </span>
                    </PastelTooltip>
                    <span>•</span>
                    <PastelTooltip content="TDEE — พลังงานรวมทั้งหมดที่ร่างกายใช้ต่อวันเมื่อรวมกิจกรรมและออกกำลังกาย">
                      <span className="cursor-help underline decoration-dotted decoration-slate-300 underline-offset-2">
                        TDEE {calc.tdee.toLocaleString()} kcal
                      </span>
                    </PastelTooltip>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openModal('targets')}
                className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full bg-[#EEF4FF] hover:bg-[#DCEAFF] text-[#3563E9] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" /> ปรับเป้า
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-[#EEF4FF] border border-[#DCEAFF]">
                <p className="text-[11px] font-semibold text-[#3B68D8] flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" /> Max แคลอรี่/วัน
                </p>
                <p className="text-xl font-bold text-[#2E5AAC] mt-0.5">
                  {form.dailyCalorieTarget.toLocaleString()} <span className="text-xs font-medium">kcal</span>
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#ECFAFF] border border-[#C7ECFF]">
                <p className="text-[11px] font-semibold text-[#0B77B5] flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5" /> เป้าน้ำดื่ม/วัน
                </p>
                <p className="text-xl font-bold text-[#096296] mt-0.5">
                  {form.dailyWaterTargetMl.toLocaleString()} <span className="text-xs font-medium">มล.</span>
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF] space-y-2">
              <p className="text-[11px] font-bold text-[#3563E9]">เกณฑ์ขั้นต่ำสำหรับขึ้นเช็กถูก ✓ บนปฏิทิน:</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl bg-white border border-[#E6EEFF] text-center">
                  <Utensils className="w-3.5 h-3.5 text-emerald-600 mx-auto mb-1" />
                  <p className="text-[10px] text-slate-400">อาหารขั้นต่ำ</p>
                  <p className="text-xs font-bold text-slate-800">
                    {(form.minCaloriesTarget ?? 1200).toLocaleString()} kcal
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-[#E6EEFF] text-center">
                  <Dumbbell className="w-3.5 h-3.5 text-amber-500 mx-auto mb-1" />
                  <p className="text-[10px] text-slate-400">ออกกำลังขั้นต่ำ</p>
                  <p className="text-xs font-bold text-slate-800">{form.minExerciseMinutes ?? 20} นาที</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-[#E6EEFF] text-center">
                  <Droplets className="w-3.5 h-3.5 text-sky-500 mx-auto mb-1" />
                  <p className="text-[10px] text-slate-400">น้ำดื่มขั้นต่ำ</p>
                  <p className="text-xs font-bold text-slate-800">
                    {(form.minWaterTargetMl ?? 1500).toLocaleString()} มล.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Notifications (Auto-save on toggle/change) */}
        <div className="lg:col-span-5">
          <div className="glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#4B7BF5]" /> แจ้งเตือนประจำวัน
              </h2>
              <button
                type="button"
                onClick={() =>
                  persistReminders(
                    { ...form.reminders, enabled: !form.reminders.enabled },
                    !form.reminders.enabled ? 'เปิดการแจ้งเตือนประจำวันแล้ว' : 'ปิดการแจ้งเตือนแล้ว'
                  )
                }
                className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer ${
                  form.reminders.enabled ? 'bg-[#22C58B]' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                    form.reminders.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                  notifPermission === 'granted'
                    ? 'bg-[#E1F7EC] text-[#0F825C]'
                    : 'bg-[#FFF3DC] text-[#B86A14]'
                }`}
              >
                {notifPermission === 'granted'
                  ? 'สิทธิ์เบราว์เซอร์: อนุญาตแล้ว ✓'
                  : 'สิทธิ์เบราว์เซอร์: ยังไม่ได้เปิด'}
              </span>
              {notifPermission !== 'granted' && (
                <button
                  type="button"
                  onClick={handleRequestNotification}
                  className="px-3 py-1 rounded-full bg-[#4B7BF5] hover:bg-[#3B68E0] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ขอสิทธิ์แจ้งเตือน
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {form.reminders.times.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF4FF] border border-[#DCEAFF] text-[#3563E9] text-xs font-bold"
                >
                  <Clock className="w-3.5 h-3.5" />
                  {t} น.
                  <button
                    type="button"
                    onClick={() =>
                      persistReminders(
                        {
                          ...form.reminders,
                          times: form.reminders.times.filter((x) => x !== t),
                        },
                        `ลบเวลา ${t} น. แล้ว`
                      )
                    }
                    className="hover:text-rose-500 cursor-pointer"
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
                className="flex-1 px-3 py-2 rounded-xl bg-[#F6F9FF] border border-[#DCEAFF] text-sm outline-none focus:border-[#4B7BF5]"
              />
              <button
                type="button"
                onClick={handleAddTime}
                className="px-4 py-2 rounded-xl bg-[#EEF4FF] hover:bg-[#DCEAFF] text-[#3563E9] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                + เพิ่มเวลา
              </button>
            </div>

            <button
              type="button"
              onClick={handleTestNotification}
              className="w-full py-3 rounded-full bg-[#FDF8EE] hover:bg-[#FAF0DC] border border-[#F7E8CC] text-[#9A641A] font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> ทดสอบส่งแจ้งเตือนทันที
            </button>
          </div>
        </div>
      </div>

      {/* ==================== MODAL 1: EDIT PERSONAL PROFILE ==================== */}
      <PastelModal
        open={activeModal === 'profile' && Boolean(draft)}
        onClose={() => setActiveModal(null)}
        title="แก้ไขข้อมูลส่วนตัว & ร่างกาย"
        subtitle="ใช้สำหรับคำนวณ BMI, BMR และ TDEE ของคุณ"
        icon={<User className="w-5 h-5" />}
        maxWidthClass="max-w-xl"
      >
        {draft && (
          <form onSubmit={handleSaveProfileModal} noValidate className="space-y-4">
            {/* Avatar Picker: Custom Upload + 8 Soft-Pastel Presets */}
            <div className="p-4 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] space-y-3">
              <div className="flex items-center gap-3.5">
                <UserAvatar photoURL={draft.photoURL} name={draft.displayName} size="lg" />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-bold text-slate-800">รูปโปรไฟล์ / Avatar</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-1.5 rounded-full bg-[#4B7BF5] hover:bg-[#3B68E0] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      {uploadingAvatar ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      {uploadingAvatar ? 'กำลังย่อรูป...' : 'อัปโหลดรูปเอง'}
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={uploadingAvatar}
                        onChange={handleAvatarUpload}
                      />
                    </label>
                    {draft.photoURL && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, photoURL: undefined })}
                        className="px-2.5 py-1.5 rounded-full bg-white hover:bg-slate-100 border border-[#DCEAFF] text-slate-500 text-[11px] font-semibold cursor-pointer"
                      >
                        ใช้ตัวอักษรย่อ
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-slate-500 mb-2">หรือเลือก Avatar พาสเทล:</p>
                <div className="grid grid-cols-4 gap-2">
                  {PRESET_AVATARS.map((preset) => {
                    const selected = draft.photoURL === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, photoURL: preset.id })}
                        className={`p-2 rounded-2xl flex flex-col items-center gap-1 transition-all cursor-pointer border ${
                          selected
                            ? 'bg-[#EEF4FF] border-[#4B7BF5] ring-2 ring-[#4B7BF5]/20'
                            : 'bg-white border-[#E6EEFF] hover:border-[#BFD5FF]'
                        }`}
                      >
                        <UserAvatar photoURL={preset.id} name={preset.label} size="sm" />
                        <span className="text-[10px] font-semibold text-slate-600 truncate max-w-full">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <PastelInput
              id="settings-display-name"
              label="ชื่อที่ใช้แสดง *"
              value={draft.displayName}
              error={profileErrors.displayName}
              onChange={(v) => {
                setDraft({ ...draft, displayName: v });
                if (profileErrors.displayName) setProfileErrors((p) => ({ ...p, displayName: undefined }));
              }}
            />

            <div className="grid grid-cols-2 gap-3">
              <PastelSelect
                label="เพศ"
                value={draft.gender}
                onChange={(v) => setDraft({ ...draft, gender: v as Gender })}
                options={[
                  { value: 'male', label: 'ชาย' },
                  { value: 'female', label: 'หญิง' },
                  { value: 'other', label: 'ไม่ระบุ' },
                ]}
              />
              <PastelInput
                id="settings-age"
                label="อายุ (ปี) *"
                type="number"
                value={draft.age}
                error={profileErrors.age}
                onChange={(v) => {
                  setDraft({ ...draft, age: Number(v) });
                  if (profileErrors.age) setProfileErrors((p) => ({ ...p, age: undefined }));
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PastelNumberPicker
                label="ส่วนสูง"
                unit="ซม."
                min={130}
                max={210}
                step={1}
                value={draft.heightCm}
                onChange={(v) => setDraft({ ...draft, heightCm: Number(v) })}
              />
              <PastelNumberPicker
                label="น้ำหนัก"
                unit="กก."
                min={35}
                max={160}
                step={0.5}
                value={draft.weightKg}
                onChange={(v) => setDraft({ ...draft, weightKg: Number(v) })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PastelSelect
                label="ระดับกิจกรรม"
                value={draft.activityLevel}
                onChange={(v) => setDraft({ ...draft, activityLevel: v as ActivityLevel })}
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
                value={draft.goal}
                onChange={(v) => setDraft({ ...draft, goal: v as HealthGoal })}
                options={[
                  { value: 'lose', label: 'ลดน้ำหนัก / ลดไขมัน' },
                  { value: 'maintain', label: 'คงน้ำหนัก / สุขภาพดี' },
                  { value: 'gain', label: 'เพิ่มน้ำหนัก / สร้างกล้ามเนื้อ' },
                ]}
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#4B7BF5]/25 cursor-pointer"
            >
              <Save className="w-4 h-4" /> บันทึกข้อมูลส่วนตัว
            </motion.button>
          </form>
        )}
      </PastelModal>

      {/* ==================== MODAL 2: EDIT TARGETS & 3 MINIMUM GOALS ==================== */}
      <PastelModal
        open={activeModal === 'targets' && Boolean(draft)}
        onClose={() => setActiveModal(null)}
        title="ปรับเป้าหมาย & เกณฑ์ขั้นต่ำ 3 อย่าง"
        subtitle="กำหนดแคลอรี่ Max, น้ำดื่ม และขั้นต่ำสำหรับเช็กถูก ✓"
        icon={<Target className="w-5 h-5" />}
        maxWidthClass="max-w-xl"
      >
        {draft && (
          <form onSubmit={handleSaveTargetsModal} className="space-y-4">
            {/* TDEE Recommend Box */}
            <div className="p-3.5 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <p className="text-xs font-bold text-[#0F825C]">
                  ค่าแนะนำจากร่างกาย: {calc.target.toLocaleString()} kcal/วัน
                </p>
                <p className="text-[11px] text-slate-500">
                  BMR {calc.bmr.toLocaleString()} • TDEE {calc.tdee.toLocaleString()} kcal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, dailyCalorieTarget: calc.target })}
                className="px-3.5 py-2 rounded-full bg-white border border-[#CBEFD9] text-[#0F825C] text-xs font-bold flex items-center gap-1.5 hover:bg-[#E1F7EC] cursor-pointer shrink-0"
              >
                <Calculator className="w-3.5 h-3.5" /> ใช้ค่าแนะนำ
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PastelNumberPicker
                label="Max แคลอรี่ต่อวัน"
                unit="kcal"
                min={1200}
                max={4000}
                step={50}
                value={draft.dailyCalorieTarget}
                onChange={(v) => setDraft({ ...draft, dailyCalorieTarget: Number(v) })}
              />
              <PastelNumberPicker
                label="เป้าน้ำดื่มต่อวัน"
                unit="มล."
                min={1000}
                max={4500}
                step={250}
                value={draft.dailyWaterTargetMl}
                onChange={(v) => setDraft({ ...draft, dailyWaterTargetMl: Number(v) })}
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] space-y-3">
              <p className="text-xs font-bold text-[#3563E9]">🎯 เกณฑ์ขั้นต่ำ 3 อย่างต่อวัน (ครบ 3 อย่าง = ✓)</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <PastelNumberPicker
                  label="อาหารขั้นต่ำ"
                  unit="kcal"
                  min={600}
                  max={2500}
                  step={50}
                  showSlider={false}
                  value={draft.minCaloriesTarget ?? 1200}
                  onChange={(v) => setDraft({ ...draft, minCaloriesTarget: Number(v) })}
                />
                <PastelNumberPicker
                  label="ออกกำลังขั้นต่ำ"
                  unit="นาที"
                  min={5}
                  max={120}
                  step={5}
                  showSlider={false}
                  value={draft.minExerciseMinutes ?? 20}
                  onChange={(v) => setDraft({ ...draft, minExerciseMinutes: Number(v) })}
                />
                <PastelNumberPicker
                  label="น้ำดื่มขั้นต่ำ"
                  unit="มล."
                  min={500}
                  max={4000}
                  step={250}
                  showSlider={false}
                  value={draft.minWaterTargetMl ?? 1500}
                  onChange={(v) => setDraft({ ...draft, minWaterTargetMl: Number(v) })}
                />
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#4B7BF5]/25 cursor-pointer"
            >
              <Save className="w-4 h-4" /> บันทึกเป้าหมาย
            </motion.button>
          </form>
        )}
      </PastelModal>

      <Toast message={toast.msg} type={toast.type} onClose={() => setToast((t) => ({ ...t, msg: null }))} />
    </AppShell>
  );
}
