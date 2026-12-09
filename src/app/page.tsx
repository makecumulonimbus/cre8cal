'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Heart,
  Sparkles,
  Camera,
  CalendarCheck2,
  TrendingUp,
  Timer,
  BellRing,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Footer from '@/components/Footer';
import BrandLogo, { BrandMark } from '@/components/BrandLogo';

export default function LandingPage() {
  const { user } = useAuth();
  const router = useRouter();

  const handlePrimaryCta = () => {
    if (user) {
      router.push(user.onboardingCompleted ? '/dashboard' : '/onboarding');
    } else {
      router.push('/login');
    }
  };

  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-[#F6F9FF] text-slate-800">
      {/* Sunlit Pastel Sky Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b from-[#DCEBFF] via-[#EEF5FF] to-transparent" />
        <div className="animate-aurora-1 absolute -top-28 -left-24 w-[520px] h-[520px] rounded-full bg-[#BFD9FF]/40 blur-3xl" />
        <div className="animate-aurora-2 absolute top-1/3 -right-28 w-[460px] h-[460px] rounded-full bg-[#E4D9FF]/35 blur-3xl" />
        <div className="animate-aurora-1 absolute bottom-0 left-1/3 w-[440px] h-[440px] rounded-full bg-[#FFF0D6]/40 blur-3xl" />
      </div>

      {/* Floating White Pill Navbar */}
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <div className="max-w-5xl mx-auto pastel-pill rounded-full px-4 sm:px-6 h-15 flex items-center justify-between">
          <button onClick={() => router.push('/')} className="flex items-center gap-2 cursor-pointer">
            <BrandMark size={34} />
            <BrandLogo className="text-base" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-500">
            <a
              href="#features"
              onClick={(e) => handleSmoothScroll(e, 'features')}
              className="hover:text-[#4B7BF5] transition-colors"
            >
              ฟีเจอร์เด่น
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => handleSmoothScroll(e, 'how-it-works')}
              className="hover:text-[#4B7BF5] transition-colors"
            >
              วิธีใช้งาน
            </a>
            <a
              href="#for-you"
              onClick={(e) => handleSmoothScroll(e, 'for-you')}
              className="hover:text-[#4B7BF5] transition-colors"
            >
              สำหรับคุณ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {!user && (
              <button
                onClick={() => router.push('/login')}
                className="hidden sm:inline-flex px-3.5 py-2 rounded-full text-sm font-semibold text-slate-600 hover:bg-[#F1F6FF] transition-colors cursor-pointer"
              >
                เข้าสู่ระบบ
              </button>
            )}
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={handlePrimaryCta}
              className="px-4 py-2 rounded-full bg-[#4B7BF5] hover:bg-[#3563E9] text-white text-xs sm:text-sm font-semibold shadow-md shadow-[#4B7BF5]/25 flex items-center gap-1.5 cursor-pointer"
            >
              {user ? 'เปิดแอปของฉัน' : 'เข้าใช้งานฟรี'}
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6">
        {/* ==================== DREAMY PASTEL HERO ==================== */}
        <section className="pt-10 sm:pt-14 pb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D8E9FF]/90 text-[#2E5AAC] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#4B7BF5]" />
              ผู้ช่วยดูแลสุขภาพ & คำนวณแคลอรี่ด้วย AI ♡
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-800 leading-[1.18]">
              พักการนับแคลยากๆ…
              <br />
              ให้ <BrandLogo /> ช่วยดูแลแทน
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-lg">
              แค่ถ่ายรูปอาหาร AI คำนวณแคลอรี่และสารอาหารให้ทันที เตือนให้มากรอกทุกวัน
              เช็กถูก ✓ บนปฏิทิน และสรุปผลร่างกายรายเดือนอย่างอ่อนโยนและเป็นกันเอง
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <motion.button
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={handlePrimaryCta}
                className="px-7 py-4 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-bold text-base shadow-xl shadow-[#4B7BF5]/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                {user ? 'เข้าสู่หน้าปฏิทินสุขภาพ' : 'เข้าใช้งาน & ล็อกอินเลย'}
                <ArrowRight className="w-5 h-5" />
              </motion.button>
              <a
                href="#features"
                onClick={(e) => handleSmoothScroll(e, 'features')}
                className="px-6 py-4 rounded-full bg-white border border-[#DCEAFF] text-[#3B68D8] font-semibold text-base flex items-center justify-center hover:bg-[#F1F6FF] transition-colors shadow-xs"
              >
                ดูฟีเจอร์ทั้งหมด
              </a>
            </div>
          </motion.div>

          {/* Right: Dreamy Mascot Companion Card (Static Image Slot: public/images/mascot-hero.svg) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-[32px] p-6 sm:p-8 bg-gradient-to-br from-[#DCEBFF] via-[#EEF5FF] to-[#FFFFFF] border-2 border-white shadow-[0_20px_50px_-15px_rgba(75,123,245,0.22)]">
              {/* Floating Speech Bubble */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white shadow-md border border-[#E6EEFF] mb-3"
              >
                <CheckCircle2 className="w-4 h-4 text-[#22C58B]" />
                <span className="text-xs font-bold text-slate-700">
                  จำให้ เตือนให้ ดูแลสุขภาพให้เสมอนะ ♡
                </span>
              </motion.div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/chibi-avo.jpg"
                  alt="Chibi Avo — Cre8Cal Mascot"
                  className="w-44 h-44 sm:w-48 sm:h-48 rounded-[32px] object-cover shadow-xl shadow-[#4B7BF5]/20 border-4 border-white shrink-0"
                />
                <div className="space-y-2.5 flex-1 w-full">
                  <div className="p-3 rounded-2xl bg-white/90 border border-[#E6EEFF] shadow-2xs flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600">📸 ถ่ายรูปอาหาร AI</span>
                    <span className="text-xs font-bold text-[#4B7BF5]">520 kcal</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9] flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">📅 เช็กอินปฏิทิน</span>
                    <span className="text-xs font-bold text-[#0F825C]">ครบแล้ว ✓</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F6F2FF] border border-[#E5DCFF] flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">✨ คะแนน AI วันนี้</span>
                    <span className="text-xs font-bold text-[#6B4CE6]">92 / 100</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* ==================== 4 PASTEL FEATURE CARDS ("ฟีเจอร์เด่น") ==================== */}
        <section id="features" className="py-12 scroll-mt-24">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-800">
              ครบทุกเรื่องสุขภาพในโทนสบายตา
            </h2>
            <p className="text-sm text-slate-500 mt-1.5">
              ออกแบบให้ใช้งานง่ายใน 3 วินาที เหมือนมีเพื่อนรู้ใจคอยช่วยบันทึก
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Camera,
                title: 'ถ่ายรูปอาหาร AI',
                desc: 'สแกนรูปแล้วคำนวณแคลอรี่ + โปรตีน คาร์บ ไขมัน พร้อมเตือนเมื่อเกินเป้า',
                pill: 'Gemini Vision',
                cardBg: 'bg-[#F1F6FF]',
                iconBg: 'bg-[#DCEAFF] text-[#4B7BF5]',
                pillBg: 'bg-[#E5F0FF] text-[#3B68D8]',
              },
              {
                icon: CalendarCheck2,
                title: 'ปฏิทินเช็กถูก ✓',
                desc: 'ทำครบขึ้นเช็กถูกสีเขียวน่ารัก เก็บ Streak ต่อเนื่อง และกรอกย้อนหลังได้',
                pill: 'กรอกย้อนหลังได้',
                cardBg: 'bg-[#EFFBF5]',
                iconBg: 'bg-[#D7F5E5] text-[#159A6E]',
                pillBg: 'bg-[#E1F7EC] text-[#0F825C]',
              },
              {
                icon: Dumbbell,
                title: 'ออกกำลังกาย & การนอน',
                desc: 'บันทึกกี่ท่า กี่แคล มี Template 1 คลิก พร้อมติดตามน้ำดื่มและชั่วโมงการนอน',
                pill: '1-Tap Template',
                cardBg: 'bg-[#FDF8EE]',
                iconBg: 'bg-[#F7E8CC] text-[#B87D28]',
                pillBg: 'bg-[#F9EFE0] text-[#9A641A]',
              },
              {
                icon: TrendingUp,
                title: 'สรุปร่างกายรายเดือน',
                desc: 'จำน้ำหนัก ส่วนสูง ไขมัน รอบเอว BMI พร้อมกราฟเทียบต้นเดือน–ปลายเดือน',
                pill: 'กราฟเปรียบเทียบ',
                cardBg: 'bg-[#F6F2FF]',
                iconBg: 'bg-[#EAE1FF] text-[#7C5CFC]',
                pillBg: 'bg-[#EFE8FF] text-[#6B4CE6]',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  whileHover={{ y: -4 }}
                  className={`rounded-[26px] p-5 border border-white shadow-xs flex flex-col justify-between ${f.cardBg}`}
                >
                  <div>
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${f.iconBg}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800 mb-1.5">{f.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">{f.desc}</p>
                  </div>
                  <span className={`self-start px-3 py-1 rounded-full text-[11px] font-semibold ${f.pillBg}`}>
                    {f.pill}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ==================== PROMO BANNER CARDS ("สำหรับคุณ") ==================== */}
        <section id="for-you" className="py-10 scroll-mt-24">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-800">สำหรับคุณ</h2>
            <p className="text-xs text-slate-400">ไฮไลต์ที่จะทำให้คุณหลงรักการดูแลตัวเอง</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="pastel-card rounded-[28px] overflow-hidden">
              <div className="aspect-[16/9] relative">
                {/* Static Image Slot: public/images/hero-wellness.jpg */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-wellness.jpg"
                  alt="AI Food Analysis"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <span className="px-3 py-1 rounded-full bg-[#EEF4FF] text-[#3B68D8] text-[11px] font-bold">
                  AI Food Scanner
                </span>
                <h3 className="text-lg font-bold text-slate-800 mt-2">
                  ถ่ายรูปปุ๊บ รู้แคลอรี่ปั๊บ พร้อมคำแนะนำโภชนาการ
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  ไม่ว่าจะอาหารไทย จานเดียว หรือคลีนฟู้ด AI ช่วยประมาณสารอาหารและบันทึกลงปฏิทินให้ทันที
                </p>
              </div>
            </div>

            <div className="pastel-card rounded-[28px] overflow-hidden">
              <div className="aspect-[16/9] relative">
                {/* Static Image Slot: public/images/fitness-banner.jpg */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/fitness-banner.jpg"
                  alt="Monthly Progress"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5">
                <span className="px-3 py-1 rounded-full bg-[#F6F2FF] text-[#6B4CE6] text-[11px] font-bold">
                  AI Health Plan & Reminder
                </span>
                <h3 className="text-lg font-bold text-slate-800 mt-2">
                  วิเคราะห์แผนตั้งแต่เริ่ม + แจ้งเตือนให้มากรอกทุกวัน
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  ตั้งเป้าหมายลดน้ำหนักหรือสร้างกล้ามเนื้อ AI ออกแบบแผนส่วนตัวพร้อมกราฟคาดการณ์ให้เลย
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 3 STEPS + FINAL CTA ==================== */}
        <section id="how-it-works" className="py-10 scroll-mt-24">
          <div className="rounded-[32px] bg-gradient-to-br from-[#4B7BF5] via-[#5E8DF7] to-[#7DA6FF] text-white p-8 sm:p-12 text-center shadow-2xl shadow-[#4B7BF5]/25">
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/20 text-white text-xs font-semibold mb-4">
              <ShieldCheck className="w-4 h-4" /> ซิงค์ข้อมูลปลอดภัยบน Cloud ด้วย Firebase
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-3">
              พร้อมเริ่มต้นดูแลสุขภาพแบบสบายใจหรือยังคะ? ♡
            </h2>
            <p className="text-sm sm:text-base text-white/85 max-w-xl mx-auto mb-7">
              กดปุ่มด้านล่างเพื่อเข้าสู่ระบบ กรอกข้อมูลเริ่มต้น 1 นาที แล้วให้ AI สร้างแผนสุขภาพส่วนตัวให้คุณเลย
            </p>
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={handlePrimaryCta}
              className="px-8 py-4 rounded-full bg-white text-[#3563E9] font-bold text-base shadow-xl inline-flex items-center gap-2 cursor-pointer"
            >
              {user ? 'เข้าสู่แอป Cre8Cal ของฉัน' : 'เข้าใช้งาน & ล็อกอินตอนนี้'}
              <ArrowRight className="w-5 h-5" />
            </motion.button>
            <div className="flex flex-wrap justify-center gap-4 mt-6 text-xs text-white/80">
              <span className="flex items-center gap-1"><BellRing className="w-3.5 h-3.5" /> เตือนกรอกทุกวัน</span>
              <span className="flex items-center gap-1"><Timer className="w-3.5 h-3.5" /> ติดตามน้ำดื่ม &amp; การนอน</span>
              <span className="flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> AI สรุปรายวัน</span>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
