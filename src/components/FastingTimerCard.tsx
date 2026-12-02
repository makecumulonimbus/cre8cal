'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Timer, Play, Square } from 'lucide-react';

const STORAGE_KEY = 'vitalsync_if_timer_v1';

const PLANS = [
  { id: '14:10', fastHours: 14, label: 'IF 14:10 (เริ่มต้น)' },
  { id: '16:8', fastHours: 16, label: 'IF 16:8 (ยอดนิยม)' },
  { id: '18:6', fastHours: 18, label: 'IF 18:6 (เข้มข้น)' },
];

interface SavedTimer {
  planId: string;
  fastHours: number;
  startedAt: number | null;
}

export default function FastingTimerCard() {
  const [timer, setTimer] = useState<SavedTimer>({
    planId: '16:8',
    fastHours: 16,
    startedAt: null,
  });
  const [nowMs, setNowMs] = useState<number>(0);

  useEffect(() => {
    setNowMs(Date.now());
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setTimer(JSON.parse(raw) as SavedTimer);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!timer.startedAt) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [timer.startedAt]);

  const persist = (next: SavedTimer) => {
    setTimer(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const targetMs = timer.fastHours * 3600 * 1000;
  const elapsedMs = timer.startedAt ? Math.max(0, nowMs - timer.startedAt) : 0;
  const pct = Math.min(100, Math.round((elapsedMs / targetMs) * 100));
  const completed = elapsedMs >= targetMs && Boolean(timer.startedAt);

  const hours = Math.floor(elapsedMs / 3600000);
  const minutes = Math.floor((elapsedMs % 3600000) / 60000);
  const seconds = Math.floor((elapsedMs % 60000) / 1000);
  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return (
    <div className="md:col-span-2 rounded-[26px] bg-[#F6F2FF] border border-[#E5DCFF] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EAE1FF] text-[#6B4CE6] flex items-center justify-center">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-800 text-base">ตัวจับเวลา Intermittent Fasting (IF)</h4>
            <p className="text-xs text-slate-500">คุมช่วงเวลาการกินแบบอ่อนโยน เป็นระบบ</p>
          </div>
        </div>
        <span
          className={`self-start sm:self-auto px-3 py-1 rounded-full text-xs font-semibold ${
            completed
              ? 'bg-[#D7F5E5] text-[#0F825C]'
              : timer.startedAt
              ? 'bg-[#EAE1FF] text-[#6B4CE6]'
              : 'bg-white text-slate-500'
          }`}
        >
          {completed
            ? 'ครบเวลา Fasting แล้ว! 🎉'
            : timer.startedAt
            ? `กำลัง Fasting (${pct}%)`
            : 'พร้อมเริ่มจับเวลา'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mb-5">
        {PLANS.map((p) => (
          <button
            key={p.id}
            onClick={() => persist({ ...timer, planId: p.id, fastHours: p.fastHours })}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              timer.planId === p.id
                ? 'bg-[#6B4CE6] text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-[#EFE8FF]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <div className="text-4xl font-bold tracking-wider tabular-nums text-[#5B3FD4]">
            {timer.startedAt ? formatted : '00:00:00'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            เป้าหมายช่วงอดอาหาร: {timer.fastHours} ชั่วโมง ({timer.planId})
          </p>
        </div>

        {timer.startedAt ? (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => persist({ ...timer, startedAt: null })}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#FFF3F5] hover:bg-[#FFE0E6] border border-[#FFD1DB] text-[#C94160] text-sm font-semibold cursor-pointer"
          >
            <Square className="w-4 h-4 fill-current" />
            สิ้นสุด Fasting
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => {
              const t = Date.now();
              setNowMs(t);
              persist({ ...timer, startedAt: t });
            }}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#6B4CE6] to-[#4B7BF5] text-white text-sm font-semibold shadow-md shadow-[#6B4CE6]/25 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            เริ่มจับเวลา Fasting
          </motion.button>
        )}
      </div>

      <div className="h-2.5 w-full rounded-full bg-white overflow-hidden">
        <motion.div
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5 }}
          className="h-full rounded-full bg-gradient-to-r from-[#7C5CFC] to-[#4B7BF5]"
        />
      </div>
    </div>
  );
}
