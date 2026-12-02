'use client';

import React from 'react';
import { Heart, Sparkles } from 'lucide-react';
import BrandLogo, { BrandMark } from '@/components/BrandLogo';

export default function Footer() {
  return (
    <footer className="relative z-10 w-full shrink-0 border-t border-[#E2ECFF] bg-white/85 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
        {/* Bottom-left: App Name + Text */}
        <div className="flex items-center gap-2 text-slate-600">
          <BrandMark size={24} />
          <BrandLogo />
          <Sparkles className="w-3 h-3 text-[#7AA5FF] -ml-1" />
          <span className="text-slate-400">•</span>
          <span className="text-slate-500">ผู้ช่วยดูแลสุขภาพ &amp; คำนวณแคลอรี่ด้วย AI</span>
        </div>

        {/* Bottom-right: Developed by nuttapong.y */}
        <div className="text-slate-500 font-medium">
          Developed by <span className="font-semibold text-[#4B7BF5]">nuttapong.y</span>
        </div>
      </div>
    </footer>
  );
}
