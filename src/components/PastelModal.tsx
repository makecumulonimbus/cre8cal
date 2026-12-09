'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface PastelModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Smoothly scrolls to an invalid field (works inside scrollable modals and normal pages)
 * and focuses the input so the user can fix it immediately.
 */
export function scrollToInvalidField(fieldId: string) {
  if (typeof window === 'undefined') return;
  requestAnimationFrame(() => {
    const wrapper = document.getElementById(`${fieldId}-wrapper`);
    const input = document.getElementById(fieldId) as HTMLElement | null;
    const target = wrapper || input;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    if (input && typeof input.focus === 'function') {
      setTimeout(() => {
        input.focus({ preventScroll: true });
      }, 220);
    }
  });
}

export default function PastelModal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-lg',
  children,
}: PastelModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const modalContent = (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          {/* Soft translucent backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
          />

          {/* Modal panel (Bottom sheet on mobile, centered card on desktop) */}
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[90dvh] flex flex-col bg-white rounded-t-[28px] sm:rounded-[28px] border border-[#DCEAFF] shadow-[0_24px_60px_-12px_rgba(75,123,245,0.28)] overflow-hidden`}
          >
            {/* Mobile drag indicator */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 bg-white">
              <span className="w-10 h-1 rounded-full bg-slate-200" />
            </div>

            {/* Sticky Header */}
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#EDF3FF] bg-gradient-to-r from-[#F6F9FF] via-white to-[#F4FBF8] shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {icon && (
                  <div className="w-10 h-10 rounded-2xl bg-[#EEF4FF] text-[#4B7BF5] flex items-center justify-center shrink-0">
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 leading-tight truncate">{title}</h2>
                  {subtitle && <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่าง"
                className="w-9 h-9 rounded-full bg-white hover:bg-[#EEF4FF] border border-[#E6EEFF] flex items-center justify-center text-slate-500 hover:text-[#4B7BF5] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-[max(2rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
}
