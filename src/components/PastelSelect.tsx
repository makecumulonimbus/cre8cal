'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface PastelSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label?: string;
  className?: string;
}

export default function PastelSelect({
  value,
  onChange,
  options,
  label,
  className = '',
}: PastelSelectProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold text-slate-500 mb-1.5">{label}</label>
      )}
      <div className="relative flex items-center">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full appearance-none pl-4 pr-10 py-2.5 rounded-2xl bg-[#F6F9FF] hover:bg-[#EEF4FF]/70 border border-[#DCEAFF] focus:border-[#4B7BF5] focus:bg-white focus:ring-2 focus:ring-[#4B7BF5]/15 outline-none text-sm text-slate-800 font-medium transition-all cursor-pointer ${className}`}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3.5 text-[#4B7BF5] flex items-center">
          <ChevronDown className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
}
