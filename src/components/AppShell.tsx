'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  NotebookPen,
  TrendingUp,
  Settings,
  LogOut,
  Bell,
  Sparkles,
  CheckCircle2,
  Camera,
  Dumbbell,
  X,
  ScanBarcode,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getDailyLog } from '@/lib/storage';
import { getTodayStr, isDayComplete } from '@/lib/healthUtils';
import QuickLogFab from '@/components/QuickLogFab';
import Toast from '@/components/Toast';
import Footer from '@/components/Footer';
import BrandLogo, { BrandMark } from '@/components/BrandLogo';
import UserAvatar from '@/components/UserAvatar';

const NAV_ITEMS = [
  { label: 'หน้าหลัก & ปฏิทิน', shortLabel: 'หน้าหลัก', path: '/dashboard', icon: CalendarDays },
  { label: 'บันทึกรายวัน', shortLabel: 'บันทึก', path: '/daily', icon: NotebookPen },
  { label: 'คลังอาหาร & ฉลาก', shortLabel: 'คลังอาหาร', path: '/foods', icon: ScanBarcode },
  { label: 'ร่างกาย & รายเดือน', shortLabel: 'สรุปผล', path: '/progress', icon: TrendingUp },
  { label: 'ตั้งค่า & แจ้งเตือน', shortLabel: 'ตั้งค่า', path: '/settings', icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [reminderToast, setReminderToast] = useState<string | null>(null);
  const [notiOpen, setNotiOpen] = useState(false);
  const [pendingNotis, setPendingNotis] = useState<
    { id: string; title: string; desc: string; path: string; kind: 'food' | 'workout' | 'ai' }[]
  >([]);
  const notiRef = useRef<HTMLDivElement>(null);
  const isLoggingOutRef = useRef(false);

  useEffect(() => {
    if (!user) return;
    const today = getTodayStr();
    getDailyLog(user.uid, today)
      .then((log) => {
        const items: { id: string; title: string; desc: string; path: string; kind: 'food' | 'workout' | 'ai' }[] = [];
        if (log.meals.length === 0) {
          items.push({
            id: 'food',
            title: 'ยังไม่ได้บันทึกมื้ออาหารวันนี้',
            desc: 'ถ่ายรูปอาหารให้ AI คำนวณแคลอรี่กันค่ะ',
            path: `/daily?date=${today}&tab=0`,
            kind: 'food',
          });
        }
        if (log.exercises.length === 0 && !log.restDayNote) {
          items.push({
            id: 'workout',
            title: 'บันทึกออกกำลังกายหรือวันพักผ่อน',
            desc: 'อัปเดตกิจกรรมวันนี้เพื่อคำนวณแคลสุทธิ',
            path: `/daily?date=${today}&tab=1`,
            kind: 'workout',
          });
        }
        if (!log.aiSummary) {
          items.push({
            id: 'ai',
            title: 'รอให้ AI สรุปสุขภาพประจำวัน',
            desc: 'กดสรุปผลเพื่อรับคะแนนและเช็กถูก ✓ บนปฏิทิน',
            path: `/daily?date=${today}&tab=3`,
            kind: 'ai',
          });
        }
        setPendingNotis(items);
      })
      .catch(() => {
        // ignore
      });
  }, [user, pathname]);

  useEffect(() => {
    if (!notiOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notiRef.current && !notiRef.current.contains(e.target as Node)) {
        setNotiOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notiOpen]);

  useEffect(() => {
    if (isLoggingOutRef.current) return;
    if (!loading && !user) {
      router.replace('/login');
    } else if (!loading && user && !user.onboardingCompleted && pathname !== '/onboarding') {
      router.replace('/onboarding');
    }
  }, [loading, user, router, pathname]);

  useEffect(() => {
    if (!user?.reminders?.enabled) return;
    const checkReminder = async () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (!user.reminders.times.includes(hhmm)) return;
      const today = getTodayStr();
      const log = await getDailyLog(user.uid, today);
      if (isDayComplete(log)) return;

      const msg = 'ถึงเวลาอัปเดตสุขภาพวันนี้แล้วนะ ♡ มาบันทึกอาหารหรือออกกำลังกายกันค่ะ';
      setReminderToast(msg);
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('Cre8Cal ✨ เตือนดูแลสุขภาพประจำวัน', { body: msg });
      }
    };
    const interval = setInterval(checkReminder, 60_000);
    return () => clearInterval(interval);
  }, [user]);

  if (loading || !user || (!user.onboardingCompleted && pathname !== '/onboarding')) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#F6F9FF]">
        <div className="w-14 h-14 flex items-center justify-center animate-pulse">
          <BrandMark size={52} />
        </div>
        <p className="text-sm font-medium text-slate-500">กำลังโหลดข้อมูลสุขภาพของคุณ...</p>
      </div>
    );
  }

  const handleLogout = async () => {
    isLoggingOutRef.current = true;
    await logout();
    if (typeof window !== 'undefined') {
      window.location.replace('/');
    } else {
      router.replace('/');
    }
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-[#F6F9FF] text-slate-800">
      {/* Soft Dreamy Sky & Lavender Pastel Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute inset-x-0 top-0 h-[380px] bg-gradient-to-b from-[#DCEBFF]/75 via-[#EEF5FF]/55 to-transparent" />
        <div className="animate-aurora-1 absolute -top-24 -left-20 w-[440px] h-[440px] rounded-full bg-[#BFD9FF]/35 blur-3xl" />
        <div className="animate-aurora-2 absolute top-1/3 -right-24 w-[400px] h-[400px] rounded-full bg-[#E4D9FF]/30 blur-3xl" />
        <div className="animate-aurora-1 absolute -bottom-24 left-1/3 w-[420px] h-[420px] rounded-full bg-[#FFF0D6]/35 blur-3xl" />
      </div>

      {/* Desktop Soft White Sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-[264px] z-30 flex-col justify-between p-4 bg-white/85 backdrop-blur-2xl border-r border-[#E6EEFF] shadow-[4px_0_28px_rgba(75,123,245,0.06)]">
        <div>
          {/* Brand Logo */}
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-2.5 px-2.5 py-2.5 mb-6 cursor-pointer"
          >
            <motion.div whileHover={{ rotate: 8, scale: 1.06 }}>
              <BrandMark size={40} />
            </motion.div>
            <div className="text-left">
              <div className="flex items-center gap-1">
                <BrandLogo className="text-lg" />
                <Sparkles className="w-4 h-4 text-[#7AA5FF]" />
              </div>
              <p className="text-[11px] font-medium text-slate-400">ผู้ช่วยดูแลสุขภาพประจำวัน</p>
            </div>
          </button>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.path === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  onClick={() => router.push(item.path)}
                  className={`relative w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-medium transition-all cursor-pointer ${
                    active
                      ? 'text-[#3563E9] font-semibold'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-[#F1F6FF]/80'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="sidebarActivePill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-2xl bg-[#EEF4FF] border border-[#D6E5FF]"
                    />
                  )}
                  <Icon className={`w-5 h-5 relative z-10 ${active ? 'text-[#4B7BF5]' : 'text-slate-400'}`} />
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Footer Card (Soft Pastel) */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F1F6FF] border border-[#E0ECFF]">
            <button
              type="button"
              onClick={() => router.push('/settings')}
              className="shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
              title="แก้ไขโปรไฟล์"
            >
              <UserAvatar photoURL={user.photoURL} name={user.displayName} size="sm" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-800 truncate">{user.displayName}</p>
              <p className="text-[11px] font-medium text-[#4B7BF5] truncate">
                Max {user.dailyCalorieTarget.toLocaleString()} kcal/วัน
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="ออกจากระบบ"
              className="p-2 rounded-xl hover:bg-white text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Soft Header */}
      <header className="md:hidden fixed top-0 inset-x-0 z-30 h-16 px-4 flex items-center justify-between bg-white/75 backdrop-blur-xl border-b border-[#E6EEFF]/80">
        <button onClick={() => router.push('/dashboard')} className="flex items-center gap-2 cursor-pointer">
          <BrandMark size={30} />
          <BrandLogo className="text-lg" />
        </button>
        <div ref={notiRef} className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push('/settings')}
            aria-label="โปรไฟล์"
            className="cursor-pointer"
          >
            <UserAvatar photoURL={user.photoURL} name={user.displayName} size="xs" />
          </button>
          <button
            type="button"
            onClick={() => setNotiOpen((o) => !o)}
            aria-label="การแจ้งเตือน"
            className={`relative w-10 h-10 rounded-full shadow-sm border flex items-center justify-center transition-colors cursor-pointer ${
              notiOpen
                ? 'bg-[#EEF4FF] border-[#4B7BF5] text-[#4B7BF5]'
                : 'bg-white border-[#E6EEFF] text-slate-700'
            }`}
          >
            <Bell className="w-4 h-4" />
            {pendingNotis.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-400 text-white text-[10px] font-bold flex items-center justify-center">
                {pendingNotis.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="ออกจากระบบ"
            className="w-10 h-10 rounded-full bg-white shadow-sm border border-[#E6EEFF] flex items-center justify-center text-slate-500 hover:text-rose-500 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>

          {/* Notification Center Dropdown */}
          <AnimatePresence>
            {notiOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className="fixed top-[70px] right-4 left-4 max-w-sm ml-auto z-50 rounded-[24px] bg-white/95 backdrop-blur-2xl border border-[#DCEAFF] shadow-[0_20px_50px_-12px_rgba(75,123,245,0.28)] p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800">การแจ้งเตือนวันนี้</span>
                    {pendingNotis.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-[#EEF4FF] text-[#3563E9] text-[10px] font-bold">
                        เหลือ {pendingNotis.length} รายการ
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotiOpen(false)}
                    className="p-1 rounded-full hover:bg-slate-100 text-slate-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {pendingNotis.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9] text-center">
                    <CheckCircle2 className="w-7 h-7 text-[#22C58B] mx-auto mb-1.5" />
                    <p className="text-xs font-bold text-[#0F825C]">เยี่ยมมาก! วันนี้บันทึกครบหมดแล้ว ✓</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">ไม่มีรายการค้างสำหรับวันนี้ค่ะ</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pendingNotis.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNotiOpen(false);
                          router.push(item.path);
                        }}
                        className="w-full text-left p-3 rounded-2xl bg-[#F6F9FF] hover:bg-[#EEF4FF] border border-[#E6EEFF] flex items-start gap-2.5 transition-colors cursor-pointer"
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            item.kind === 'food'
                              ? 'bg-[#DCEAFF] text-[#4B7BF5]'
                              : item.kind === 'workout'
                              ? 'bg-[#F7E8CC] text-[#B87D28]'
                              : 'bg-[#EAE1FF] text-[#7C5CFC]'
                          }`}
                        >
                          {item.kind === 'food' ? (
                            <Camera className="w-4 h-4" />
                          ) : item.kind === 'workout' ? (
                            <Dumbbell className="w-4 h-4" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800">{item.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <div className="mt-3 pt-2.5 border-t border-[#EDF2FA] flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    เตือนเวลา: {user.reminders?.enabled ? user.reminders.times.join(', ') : 'ปิดอยู่'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotiOpen(false);
                      router.push('/settings');
                    }}
                    className="font-semibold text-[#4B7BF5] hover:underline cursor-pointer"
                  >
                    ตั้งค่าเวลา
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 min-h-screen flex flex-col justify-between md:pl-[264px] pt-20 md:pt-7 pb-24 md:pb-0">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16"
        >
          {children}
        </motion.div>
        <Footer />
      </main>

      {/* Mobile Floating White Pill Bottom Navigation */}
      <nav className="md:hidden fixed bottom-3 inset-x-3 z-30 bg-white/95 backdrop-blur-2xl rounded-full px-2 py-2 shadow-[0_12px_32px_rgba(75,123,245,0.16)] border border-[#E2ECFF]">
        <div className="grid grid-cols-5 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.path === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.path);
            return (
              <button
                key={item.path}
                onClick={() => router.push(item.path)}
                className={`relative flex flex-col items-center justify-center py-2 rounded-full transition-all cursor-pointer ${
                  active ? 'text-[#4B7BF5]' : 'text-slate-400'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="mobileNavPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-[#EEF4FF] rounded-full"
                  />
                )}
                <Icon className="w-5 h-5 relative z-10" />
                <span className="text-[10px] font-semibold mt-0.5 relative z-10">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <QuickLogFab />
      <Toast message={reminderToast} type="info" onClose={() => setReminderToast(null)} duration={7000} />
    </div>
  );
}
