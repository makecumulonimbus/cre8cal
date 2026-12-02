'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';

interface PastelInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string | number;
  onChange: (value: string) => void;
  label?: string;
  leftIcon?: React.ReactNode;
  showClear?: boolean;
}

export default function PastelInput({
  value,
  onChange,
  label,
  leftIcon,
  type = 'text',
  showClear = true,
  className = '',
  ...rest
}: PastelInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const hasValue = String(value ?? '').length > 0;

  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold text-slate-500 mb-1.5">{label}</label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-slate-400 flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          {...rest}
          type={resolvedType}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full py-2.5 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] focus:border-[#4B7BF5] focus:bg-white focus:ring-2 focus:ring-[#4B7BF5]/15 outline-none text-sm text-slate-800 placeholder:text-slate-400 transition-all ${
            leftIcon ? 'pl-10' : 'pl-3.5'
          } ${isPassword && hasValue && showClear ? 'pr-16' : isPassword || (hasValue && showClear) ? 'pr-10' : 'pr-3.5'} ${className}`}
        />

        {/* Right action buttons: Clear (X) & Password Eye Toggle */}
        <div className="absolute right-2.5 flex items-center gap-1">
          {showClear && hasValue && !rest.disabled && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onChange('')}
              aria-label="ล้างข้อความ"
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {isPassword && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              className="p-1 rounded-full text-slate-400 hover:text-[#4B7BF5] hover:bg-[#EEF4FF] transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
