'use client';

import React, { useState } from 'react';

interface PastelTooltipProps {
  content: string;
  children: React.ReactNode;
  position?: 'top' | 'bottom';
  className?: string;
}

/**
 * Lightweight Soft-Pastel Tooltip supporting both desktop hover and mobile tap/focus.
 */
export default function PastelTooltip({
  content,
  children,
  position = 'top',
  className = '',
}: PastelTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onClick={(e) => {
        // Allow tapping on touch devices without breaking parent buttons
        if ((e.target as HTMLElement).closest('button')) return;
        setOpen((prev) => !prev);
      }}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 w-max max-w-[230px] px-3 py-2 rounded-xl bg-slate-800/95 text-white text-[11px] font-medium leading-snug text-center shadow-lg shadow-slate-900/20 whitespace-normal ${
            position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          {content}
          <span
            className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-slate-800/95 ${
              position === 'top' ? '-bottom-1' : '-top-1'
            }`}
          />
        </span>
      )}
    </span>
  );
}
