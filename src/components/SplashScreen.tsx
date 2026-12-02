'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { getTodayStr } from '@/lib/healthUtils';

const SPLASH_DATE_KEY = 'cre8cal_last_splash_date';

export default function SplashScreen() {
  const [show, setShow] = useState(false);

  const dismiss = useCallback(() => {
    setShow(false);
  }, []);

  useEffect(() => {
    try {
      const today = getTodayStr();
      const lastSeen = window.localStorage.getItem(SPLASH_DATE_KEY);

      if (lastSeen !== today) {
        setShow(true);
        window.localStorage.setItem(SPLASH_DATE_KEY, today);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Separate effect tied to `show` so React Strict Mode never drops the auto-dismiss timer
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => {
      dismiss();
    }, 2900);
    return () => clearTimeout(timer);
  }, [show, dismiss]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="cre8cal-splash"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.65, ease: 'easeInOut' }}
          onClick={dismiss}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-to-b from-[#DCEBFF] via-[#F2F7FF] to-[#FFFFFF] select-none overflow-hidden cursor-pointer"
        >
          {/* Dreamy Pastel Aurora Glows */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ scale: [1, 1.15, 1], x: [0, 25, 0], y: [0, -20, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#BFD9FF]/50 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1, 1.18, 1], x: [0, -25, 0], y: [0, 20, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#D7F5E5]/60 blur-3xl"
            />
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-1/3 right-1/4 w-72 h-72 rounded-full bg-[#E4D9FF]/45 blur-3xl"
            />
          </div>

          {/* Central Animated Mascot Showcase */}
          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <div className="relative w-52 h-52 sm:w-60 sm:h-60 flex items-center justify-center mb-6">
              {/* Outer Soft Rotating Dashed Ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-full border-2 border-dashed border-[#4B7BF5]/25"
              />

              {/* Pulsing Pastel Halo */}
              <motion.div
                animate={{ scale: [0.92, 1.08, 0.92], opacity: [0.45, 0.8, 0.45] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-4 rounded-full bg-gradient-to-br from-[#4B7BF5]/20 via-[#38B2AC]/15 to-[#22C58B]/20 blur-xl"
              />

              {/* Orbiting Sparkle */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-2"
              >
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-white shadow-md flex items-center justify-center text-[#4B7BF5]">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              </motion.div>

              {/* Floating 3D Chibi Avo */}
              <motion.div
                initial={{ scale: 0.75, opacity: 0, y: 16 }}
                animate={{ scale: 1, opacity: 1, y: [0, -10, 0] }}
                transition={{
                  scale: { type: 'spring', stiffness: 260, damping: 20 },
                  opacity: { duration: 0.45 },
                  y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut', delay: 0.2 },
                }}
                className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-[36px] overflow-hidden border-4 border-white shadow-[0_20px_45px_-12px_rgba(75,123,245,0.35)] bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/chibi-avo.jpg"
                  alt="Chibi Avo"
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </div>

            {/* Brand Title */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.5 }}
            >
              <h1 className="text-5xl sm:text-6xl mb-3">
                <BrandLogo />
              </h1>

              <div className="h-[2px] w-44 bg-gradient-to-r from-transparent via-[#4B7BF5]/40 to-transparent mx-auto mb-3.5" />

              <p className="text-slate-500 text-sm sm:text-base font-medium">
                ผู้ช่วยดูแลสุขภาพ &amp; คำนวณแคลอรี่ด้วย AI ♡
              </p>
            </motion.div>

            {/* Smooth Daily Progress Bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-8 w-48"
            >
              <div className="h-1.5 w-full rounded-full bg-[#DCEAFF] overflow-hidden">
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 2.6, ease: 'easeInOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#4B7BF5] via-[#38B2AC] to-[#22C58B]"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-2.5">
                กำลังเตรียมปฏิทินสุขภาพวันนี้ให้คุณ... (แตะเพื่อข้าม)
              </p>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
