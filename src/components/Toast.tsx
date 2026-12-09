'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Sparkles, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
  duration?: number;
}

export default function Toast({ message, type = 'success', onClose, duration = 3800 }: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const effectiveDuration = type === 'error' ? Math.max(duration, 6000) : duration;
    const t = setTimeout(onClose, effectiveDuration);
    return () => clearTimeout(t);
  }, [message, type, duration, onClose]);

  const styles = {
    success: 'bg-white/95 text-slate-800 border-[#CBEFD9] shadow-[#22C58B]/15',
    error: 'bg-white/95 text-rose-800 border-rose-200 shadow-rose-500/15',
    info: 'bg-white/95 text-slate-800 border-[#DCEAFF] shadow-[#4B7BF5]/15',
  };

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-[#22C58B] shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />,
    info: <Sparkles className="w-5 h-5 text-[#4B7BF5] shrink-0" />,
  };

  const toastContent = (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
          className="fixed top-[74px] md:top-5 left-1/2 -translate-x-1/2 z-[120] w-[92%] max-w-md pointer-events-auto"
        >
          <div
            className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border backdrop-blur-xl shadow-xl ${styles[type]}`}
          >
            {icons[type]}
            <p className="text-sm font-medium flex-1 leading-snug">{message}</p>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="ปิด"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(toastContent, document.body);
}
