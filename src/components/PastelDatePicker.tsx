'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  THAI_SHORT_DAYS,
  formatThaiDate,
  formatThaiMonthYear,
  getCalendarCells,
  getTodayStr,
  parseDateKey,
} from '@/lib/healthUtils';

interface PastelDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
  label?: string;
  compact?: boolean;
}

export default function PastelDatePicker({
  value,
  onChange,
  label,
  compact = false,
}: PastelDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [todayStr, setTodayStr] = useState('2026-01-01');
  const containerRef = useRef<HTMLDivElement>(null);

  const initialDate = useMemo(() => parseDateKey(value || '2026-01-01'), [value]);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    setTodayStr(getTodayStr());
  }, []);

  useEffect(() => {
    if (value) {
      const d = parseDateKey(value);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const cells = useMemo(() => getCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="block text-xs font-semibold text-slate-500 mb-1.5">{label}</label>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2.5 rounded-2xl bg-[#F6F9FF] hover:bg-[#EEF4FF] border transition-all cursor-pointer ${
          open ? 'border-[#4B7BF5] ring-2 ring-[#4B7BF5]/15 bg-white' : 'border-[#DCEAFF]'
        } ${compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-sm'}`}
      >
        <span className="font-semibold text-slate-700 truncate">{formatThaiDate(value)}</span>
        <CalendarDays className="w-4 h-4 text-[#4B7BF5] shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-[300px] z-50 rounded-[26px] bg-white/95 backdrop-blur-2xl border border-[#DCEAFF] shadow-[0_20px_50px_-12px_rgba(75,123,245,0.25)] p-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={prevMonth}
                className="p-1.5 rounded-full hover:bg-[#EEF4FF] text-slate-600 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-bold text-slate-800">
                {formatThaiMonthYear(viewYear, viewMonth)}
              </span>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1.5 rounded-full hover:bg-[#EEF4FF] text-slate-600 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-1 mb-1.5">
              {THAI_SHORT_DAYS.map((d, i) => (
                <div
                  key={d}
                  className={`text-center text-[11px] font-semibold ${
                    i === 0 ? 'text-rose-400' : 'text-slate-400'
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>

            {/* Days */}
            <div className="grid grid-cols-7 gap-1">
              {cells.map((dateStr, idx) => {
                if (!dateStr) return <div key={`e-${idx}`} className="aspect-square" />;
                const dayNum = Number(dateStr.split('-')[2]);
                const isSelected = dateStr === value;
                const isToday = dateStr === todayStr;

                return (
                  <motion.button
                    key={dateStr}
                    type="button"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      onChange(dateStr);
                      setOpen(false);
                    }}
                    className={`aspect-square rounded-full text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-gradient-to-br from-[#4B7BF5] to-[#6FA0FF] text-white shadow-md shadow-[#4B7BF5]/30'
                        : isToday
                        ? 'bg-[#FDF8EE] text-[#9A641A] border border-[#F0B85A]'
                        : 'text-slate-700 hover:bg-[#EEF4FF] hover:text-[#3563E9]'
                    }`}
                  >
                    {dayNum}
                  </motion.button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[#EDF2FA]">
              <button
                type="button"
                onClick={() => {
                  const t = getTodayStr();
                  onChange(t);
                  setOpen(false);
                }}
                className="px-3 py-1 rounded-full bg-[#EEF4FF] hover:bg-[#DCEAFF] text-[#3563E9] text-xs font-semibold cursor-pointer"
              >
                เลือกวันนี้
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-3 py-1 rounded-full text-slate-400 hover:text-slate-600 text-xs font-medium cursor-pointer"
              >
                ปิด
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
