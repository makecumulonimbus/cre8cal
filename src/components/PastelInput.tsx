'use client';

import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, X } from 'lucide-react';

interface PastelInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string | number;
  onChange: (value: string) => void;
  label?: string;
  leftIcon?: React.ReactNode;
  showClear?: boolean;
  error?: string;
}

export default function PastelInput({
  value,
  onChange,
  label,
  leftIcon,
  type = 'text',
  showClear = true,
  error,
  id,
  className = '',
  ...rest
}: PastelInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;
  const hasValue = String(value ?? '').length > 0;
  const hasError = Boolean(error);

  return (
    <div id={id ? `${id}-wrapper` : undefined} className="w-full">
      {label && (
        <label
          htmlFor={id}
          className={`block text-xs font-semibold mb-1.5 transition-colors ${
            hasError ? 'text-rose-600' : 'text-slate-500'
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span
            className={`pointer-events-none absolute left-3.5 flex items-center ${
              hasError ? 'text-rose-400' : 'text-slate-400'
            }`}
          >
            {leftIcon}
          </span>
        )}
        <input
          {...rest}
          id={id}
          type={resolvedType}
          value={value}
          aria-invalid={hasError || undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full py-2.5 rounded-2xl border outline-none text-sm text-slate-800 placeholder:text-slate-400 transition-all ${
            hasError
              ? 'bg-rose-50/50 border-rose-400 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-200'
              : 'bg-[#F6F9FF] border-[#DCEAFF] focus:border-[#4B7BF5] focus:bg-white focus:ring-2 focus:ring-[#4B7BF5]/15'
          } ${leftIcon ? 'pl-10' : 'pl-3.5'} ${
            isPassword && hasValue && showClear ? 'pr-16' : isPassword || (hasValue && showClear) ? 'pr-10' : 'pr-3.5'
          } ${className}`}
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
      {error && (
        <p className="mt-1.5 text-[11px] font-semibold text-rose-600 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
