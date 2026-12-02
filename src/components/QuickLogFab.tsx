'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X, Camera, Droplets, Dumbbell, Scale } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getDailyLog, saveBodyMetric, saveDailyLog } from '@/lib/storage';
import { generateId, getTodayStr } from '@/lib/healthUtils';
import Toast from '@/components/Toast';

export default function QuickLogFab() {
  const { user, updateUserProfile } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [weightModal, setWeightModal] = useState(false);
  const [weightVal, setWeightVal] = useState('');
  const [fatVal, setFatVal] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  if (!user) return null;

  const handleQuickWater = async () => {
    setOpen(false);
    const today = getTodayStr();
    const log = await getDailyLog(user.uid, today);
    const nextWater = (log.waterMl || 0) + 250;
    await saveDailyLog(user.uid, { ...log, waterMl: nextWater });
    setToast(`บันทึกดื่มน้ำ +250 มล. แล้ว (รวมวันนี้ ${nextWater.toLocaleString()} มล.) 💧`);
  };

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightVal) return;
    const today = getTodayStr();
    const w = Number(weightVal);
    const f = fatVal ? Number(fatVal) : undefined;

    await saveBodyMetric(user.uid, {
      id: generateId(),
      date: today,
      weightKg: w,
      heightCm: user.heightCm || 170,
      bodyFatPercent: f,
      notes: 'บันทึกด่วนจากปุ่มลัด',
      createdAt: new Date().toISOString(),
    });
    await updateUserProfile({
      ...user,
      weightKg: w,
      bodyFatPercent: f ?? user.bodyFatPercent,
    });
    setWeightModal(false);
    setWeightVal('');
    setFatVal('');
    setToast(`อัปเดตน้ำหนักวันนี้ (${w} กก.) เรียบร้อย! ⚖️`);
  };

  const actions = [
    {
      label: 'ถ่ายรูปอาหาร / คำนวณแคล',
      icon: Camera,
      color: 'bg-[#DCEAFF] text-[#3B68D8]',
      onClick: () => {
        setOpen(false);
        router.push(`/daily?date=${getTodayStr()}&tab=0`);
      },
    },
    {
      label: 'ดื่มน้ำ +1 แก้ว (+250 มล.)',
      icon: Droplets,
      color: 'bg-[#D7F5E5] text-[#159A6E]',
      onClick: handleQuickWater,
    },
    {
      label: 'บันทึกออกกำลังกาย',
      icon: Dumbbell,
      color: 'bg-[#F7E8CC] text-[#9A641A]',
      onClick: () => {
        setOpen(false);
        router.push(`/daily?date=${getTodayStr()}&tab=1`);
      },
    },
    {
      label: 'ชั่งน้ำหนักด่วน',
      icon: Scale,
      color: 'bg-[#EAE1FF] text-[#6B4CE6]',
      onClick: () => {
        setOpen(false);
        setWeightVal(String(user.weightKg || ''));
        setWeightModal(true);
      },
    },
  ];

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-[#1E293B]/15 backdrop-blur-xs"
          />
        )}
      </AnimatePresence>

      <div className="fixed bottom-24 md:bottom-7 right-5 md:right-7 z-50 flex flex-col items-end gap-2.5">
        <AnimatePresence>
          {open &&
            actions.map((act, idx) => {
              const Icon = act.icon;
              return (
                <motion.button
                  key={act.label}
                  initial={{ opacity: 0, y: 16, scale: 0.88 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.88 }}
                  transition={{ delay: (actions.length - 1 - idx) * 0.04, type: 'spring', stiffness: 420, damping: 26 }}
                  onClick={act.onClick}
                  className="flex items-center gap-2.5 cursor-pointer group"
                >
                  <span className="px-3.5 py-2 rounded-full bg-white text-slate-700 text-xs font-semibold shadow-lg border border-[#E2ECFF] group-hover:scale-105 transition-transform">
                    {act.label}
                  </span>
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center shadow-lg border border-white ${act.color} group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                </motion.button>
              );
            })}
        </AnimatePresence>

        <motion.button
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => setOpen((o) => !o)}
          aria-label="เมนูลัดบันทึกสุขภาพ"
          className="w-14 h-14 rounded-full bg-gradient-to-br from-[#4B7BF5] to-[#74A2FF] text-white flex items-center justify-center shadow-xl shadow-[#4B7BF5]/35 cursor-pointer border-2 border-white"
        >
          <motion.div animate={{ rotate: open ? 45 : 0 }} transition={{ type: 'spring', stiffness: 400, damping: 24 }}>
            <Plus className="w-7 h-7" />
          </motion.div>
        </motion.button>
      </div>

      <AnimatePresence>
        {weightModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/25 backdrop-blur-sm"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 16 }}
              onSubmit={handleSaveWeight}
              className="w-full max-w-sm rounded-[28px] bg-white p-6 shadow-2xl border border-[#E2ECFF]"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800">⚖️ บันทึกน้ำหนักด่วน</h3>
                <button
                  type="button"
                  onClick={() => setWeightModal(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3.5 mb-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">น้ำหนักวันนี้ (กก.)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    autoFocus
                    value={weightVal}
                    onChange={(e) => setWeightVal(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] focus:border-[#4B7BF5] outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    เปอร์เซ็นต์ไขมัน % (ไม่บังคับ)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={fatVal}
                    onChange={(e) => setFatVal(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] focus:border-[#4B7BF5] outline-none text-sm"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWeightModal(false)}
                  className="flex-1 py-2.5 rounded-2xl bg-slate-100 text-slate-600 text-sm font-semibold hover:bg-slate-200 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-2xl bg-[#4B7BF5] hover:bg-[#3563E9] text-white text-sm font-semibold shadow-md shadow-[#4B7BF5]/25 cursor-pointer"
                >
                  บันทึกเลย
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      <Toast message={toast} type="success" onClose={() => setToast(null)} />
    </>
  );
}
