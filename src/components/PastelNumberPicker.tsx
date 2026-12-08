'use client';

import React from 'react';
import { Minus, Plus } from 'lucide-react';

interface PastelNumberPickerProps {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  showSlider?: boolean;
  presets?: number[];
}

export default function PastelNumberPicker({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  showSlider = true,
  presets,
}: PastelNumberPickerProps) {
  const numericVal = value === '' || Number.isNaN(Number(value)) ? min : Number(value);
  const clamped = Math.min(max, Math.max(min, numericVal));
  const decimals = step < 1 ? 1 : 0;

  const formatNum = (n: number) => (decimals > 0 ? n.toFixed(decimals) : String(Math.round(n)));

  const handleStep = (delta: number) => {
    const next = Math.min(max, Math.max(min, Number((numericVal + delta).toFixed(2))));
    onChange(formatNum(next));
  };

  return (
    <div className="w-full rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] p-3 transition-all focus-within:border-[#4B7BF5] focus-within:bg-white">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        {unit && (
          <span className="text-[11px] font-semibold text-[#4B7BF5] bg-[#EEF4FF] px-2 py-0.5 rounded-full">
            {unit}
          </span>
        )}
      </div>

      {/* Stepper Row: [ - ]  [ Editable Number ]  [ + ] */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => handleStep(-step)}
          aria-label={`ลด ${label}`}
          className="w-9 h-9 rounded-xl bg-white hover:bg-[#EEF4FF] active:scale-95 border border-[#DCEAFF] text-[#3563E9] flex items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
        >
          <Minus className="w-4 h-4" />
        </button>

        <input
          type="number"
          step={step}
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 text-center text-lg font-bold text-slate-800 bg-transparent outline-none tabular-nums"
        />

        <button
          type="button"
          onClick={() => handleStep(step)}
          aria-label={`เพิ่ม ${label}`}
          className="w-9 h-9 rounded-xl bg-white hover:bg-[#EEF4FF] active:scale-95 border border-[#DCEAFF] text-[#3563E9] flex items-center justify-center shadow-2xs transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Smooth Drag Slider */}
      {showSlider && (
        <div className="mt-2.5 px-0.5">
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={clamped}
            onChange={(e) => onChange(e.target.value)}
            className="w-full h-1.5 rounded-full appearance-none bg-[#DCEAFF] accent-[#4B7BF5] cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
            <span>{min}</span>
            <span>{max}</span>
          </div>
        </div>
      )}

      {/* Optional Quick Preset Chips */}
      {presets && presets.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {presets.map((p) => {
            const active = Number(value) === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onChange(String(p))}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4B7BF5] text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-[#DCEAFF] hover:bg-[#EEF4FF]'
                }`}
              >
                {p} {unit}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
