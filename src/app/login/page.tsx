'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Mail,
  Lock,
  User,
  Loader2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Sparkles,
  Camera,
  CalendarCheck2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import BrandLogo, { BrandMark } from '@/components/BrandLogo';
import PastelInput from '@/components/PastelInput';

const REMEMBER_EMAIL_KEY = 'cre8cal_remember_email';

function formatAuthErrorThai(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : String(err);
  const combined = `${code} ${msg}`.toLowerCase();

  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง (หากเคยสมัครด้วย Google ให้กดปุ่ม "ดำเนินการต่อด้วย Google" ครับ)';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'อีเมลนี้ถูกใช้งานแล้ว กรุณาสลับไปที่แท็บ "เข้าสู่ระบบ" หรือเข้าสู่ระบบด้วย Google ครับ';
  }
  if (combined.includes('auth/invalid-email')) {
    return 'รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้งครับ';
  }
  if (combined.includes('auth/weak-password')) {
    return 'รหัสผ่านสั้นเกินไป กรุณาตั้งอย่างน้อย 6 ตัวอักษรครับ';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'ลองเข้าสู่ระบบผิดหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้งครับ';
  }
  if (combined.includes('auth/unauthorized-domain')) {
    return 'โดเมนนี้ยังไม่ได้เพิ่มใน Firebase Authorized Domains (auth/unauthorized-domain) — กรุณาเพิ่มโดเมนนี้ใน Firebase Console → Authentication → Settings → Authorized domains ครับ';
  }
  if (combined.includes('auth/operation-not-allowed')) {
    return 'ยังไม่ได้เปิดใช้งานวิธีเข้าสู่ระบบนี้ใน Firebase Console (auth/operation-not-allowed) ครับ';
  }
  if (combined.includes('auth/popup-blocked')) {
    return 'เบราว์เซอร์บล็อกหน้าต่างป๊อปอัปของ Google (auth/popup-blocked) กรุณาอนุญาตป๊อปอัปแล้วลองใหม่ครับ';
  }
  if (combined.includes('permission-denied')) {
    return 'ไม่สามารถอ่าน/บันทึกโปรไฟล์ใน Firestore ได้ (permission-denied) กรุณาตรวจสอบ Firestore Rules ครับ';
  }
  if (combined.includes('auth/popup-closed-by-user') || combined.includes('auth/cancelled-popup-request')) {
    return 'ยกเลิกการเข้าสู่ระบบด้วย Google แล้ว สามารถกดลองใหม่ได้ตลอดครับ';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'ไม่สามารถเชื่อมต่ออินเทอร์เน็ตได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่ครับ';
  }
  return `เข้าสู่ระบบไม่สำเร็จ${code ? ` (${code})` : ''} กรุณาตรวจสอบข้อมูลแล้วลองใหม่อีกครั้งครับ`;
}

const HIGHLIGHTS = [
  {
    icon: Camera,
    title: 'สแกนรูปหรือพิมพ์ชื่อเมนู',
    desc: 'AI คำนวณแคลอรี่ โปรตีน คาร์บ ไขมัน น้ำตาล และโซเดียมให้ในไม่กี่วินาที',
  },
  {
    icon: CalendarCheck2,
    title: 'ปฏิทิน 3 เป้าขั้นต่ำ & Streak',
    desc: 'เช็กความคืบหน้าอาหาร ออกกำลังกาย และน้ำดื่มครบจบในหน้าเดียว',
  },
  {
    icon: Sparkles,
    title: 'AI โค้ชสรุปสุขภาพประจำวัน',
    desc: 'ให้คะแนนสุขภาพ 0–100 พร้อมคำแนะนำเฉพาะตัวสำหรับวันพรุ่งนี้',
  },
];

export default function LoginPage() {
  const { user, loading, isFirebaseReady, loginWithEmail, registerWithEmail, loginWithGoogle, resetPassword } =
    useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedEmail = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.onboardingCompleted ? '/dashboard' : '/onboarding');
    }
  }, [loading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const cleanEmail = email.trim();
      if (rememberMe) {
        window.localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
      } else {
        window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      if (mode === 'login') {
        await loginWithEmail(cleanEmail, password, rememberMe);
      } else {
        await registerWithEmail(cleanEmail, password, displayName.trim(), rememberMe);
      }
      router.replace('/dashboard');
    } catch (err) {
      setError(formatAuthErrorThai(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(rememberMe);
      router.replace('/dashboard');
    } catch (err) {
      setError(formatAuthErrorThai(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setInfoMsg(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('กรุณากรอกอีเมลในช่องด้านบนก่อนกด "ลืมรหัสผ่าน?" ครับ');
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(cleanEmail);
      setInfoMsg(`ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่ ${cleanEmail} แล้ว กรุณาตรวจสอบกล่องจดหมาย (หรือโฟลเดอร์สแปม) ครับ`);
    } catch (err) {
      setError(formatAuthErrorThai(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#F4F8FF] flex flex-col justify-center p-4 sm:p-6 lg:p-8">
      {/* Ambient Pastel Aurora Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[440px] bg-gradient-to-b from-[#D8E8FF]/90 via-[#EEF5FF]/70 to-transparent" />
        <div className="animate-aurora-1 absolute -top-28 -left-24 w-[480px] h-[480px] rounded-full bg-[#B5D2FF]/45 blur-3xl" />
        <div className="animate-aurora-2 absolute -bottom-24 -right-24 w-[460px] h-[460px] rounded-full bg-[#D9CEFF]/40 blur-3xl" />
        <div className="animate-aurora-1 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] rounded-full bg-[#C7F3E8]/30 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-[940px] mx-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/80 hover:bg-white border border-[#E2ECFF] text-xs font-semibold text-slate-600 hover:text-[#4B7BF5] shadow-2xs backdrop-blur-md transition-all cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" /> กลับหน้าแรก
          </button>

          <div className="inline-flex lg:hidden items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 border border-[#E2ECFF] shadow-2xs">
            <BrandMark size={20} />
            <BrandLogo className="text-xs" />
          </div>
        </div>

        {/* Unified Split-Glass Auth Container */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          className="grid grid-cols-1 lg:grid-cols-12 rounded-[32px] overflow-hidden bg-white/90 backdrop-blur-2xl border border-white shadow-[0_24px_70px_-18px_rgba(75,123,245,0.22)]"
        >
          {/* Left Showcase Panel (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-8 bg-gradient-to-br from-[#4B7BF5] via-[#5486F5] to-[#34B3A0] text-white overflow-hidden">
            {/* Soft decorative rings */}
            <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/12 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[#A8F5E5]/20 blur-3xl" />

            <div className="relative z-10 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/18 backdrop-blur-md border border-white/25">
                <BrandMark size={24} />
                <span className="text-sm font-bold tracking-tight text-white">Cre8Cal</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/20 text-white/95">
                  AI Health
                </span>
              </div>

              <div className="space-y-2.5">
                <h1 className="text-[26px] font-bold leading-snug tracking-tight">
                  ดูแลสุขภาพทุกวัน
                  <br />
                  ง่ายขึ้นด้วย AI ✨
                </h1>
                <p className="text-xs text-white/85 leading-relaxed">
                  ผู้ช่วยส่วนตัวที่ช่วยนับแคลอรี่ วิเคราะห์สารอาหาร และสร้างวินัยสุขภาพแบบไม่เครียด
                </p>
              </div>

              <div className="space-y-3 pt-1">
                {HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-3 p-3 rounded-2xl bg-white/12 backdrop-blur-md border border-white/15"
                    >
                      <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white leading-tight">{item.title}</p>
                        <p className="text-[11px] text-white/80 leading-relaxed mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Mascot Companion Chip */}
            <div className="relative z-10 mt-6 flex items-center gap-3 p-3 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/chibi-avo.jpg"
                alt="Chibi Avo — Cre8Cal Mascot"
                className="w-12 h-12 rounded-2xl object-cover border-2 border-white/80 shadow-md shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Chibi Avo รออยู่แล้วนะ ♡</p>
                <p className="text-[11px] text-white/80 leading-snug">
                  เริ่มบันทึกวันนี้แล้วเก็บเช็กถูก ✓ บนปฏิทินกัน!
                </p>
              </div>
            </div>
          </div>

          {/* Right Auth Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
            {/* Mobile Compact Greeting */}
            <div className="flex lg:hidden items-center gap-3.5 mb-5 p-3.5 rounded-2xl bg-gradient-to-r from-[#EEF5FF] to-[#EFFBF6] border border-[#E2ECFF]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/chibi-avo.jpg"
                alt="Chibi Avo"
                className="w-12 h-12 rounded-2xl object-cover border-2 border-white shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 leading-tight">
                  {mode === 'login' ? 'ยินดีต้อนรับกลับมา ♡' : 'เริ่มต้นดูแลสุขภาพกันนะ ✨'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  บันทึกอาหาร วิเคราะห์แคลอรี่ด้วย AI ได้ทุกวัน
                </p>
              </div>
            </div>

            {/* Desktop Heading */}
            <div className="hidden lg:block mb-6">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {mode === 'login' ? 'ยินดีต้อนรับกลับมา' : 'สร้างบัญชีใหม่ฟรี'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'login'
                  ? 'เข้าสู่ระบบเพื่อดูปฏิทินสุขภาพและบันทึกข้อมูลประจำวันของคุณ'
                  : 'สมัครสมาชิกไม่ถึง 1 นาที แล้วให้ AI ช่วยคำนวณแผนสุขภาพส่วนตัว'}
              </p>
            </div>

            {!isFirebaseReady && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#FDF8EE] border border-[#F7E8CC] text-[#9A641A] text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  กรุณาตั้งค่า Firebase ในไฟล์ <code>.env.local</code> (ดูตัวอย่างใน{' '}
                  <code>.env.local.example</code>) เพื่อเปิดใช้งานระบบเข้าสู่ระบบ
                </span>
              </div>
            )}

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F1F6FF] border border-[#E6EEFF] mb-5">
              {(['login', 'register'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    setError(null);
                  }}
                  className={`relative py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    mode === m ? 'text-[#3563E9]' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {mode === m && (
                    <motion.div
                      layoutId="authTabPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 bg-white rounded-xl shadow-xs border border-[#E6EEFF]/80"
                    />
                  )}
                  <span className="relative z-10">{m === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</span>
                </button>
              ))}
            </div>

            {/* Quick Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={submitting || !isFirebaseReady}
              className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-[#F6F9FF] border border-[#DCEAFF] text-slate-700 font-semibold text-sm flex items-center justify-center gap-2.5 shadow-2xs transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              ดำเนินการต่อด้วย Google
            </button>

            <div className="relative my-5 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E8EFFC]" />
              </div>
              <span className="relative bg-white px-3 text-[11px] font-medium text-slate-400">
                หรือใช้อีเมลของคุณ
              </span>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-2xl bg-[#FFF3F5] border border-[#FCD6DF] text-[#C94160] text-xs font-medium flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {infoMsg && (
              <div className="mb-4 p-3.5 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9] text-[#0F825C] text-xs font-medium">
                ✓ {infoMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'register' && (
                <PastelInput
                  type="text"
                  required
                  label="ชื่อเล่น"
                  placeholder="เช่น มายด์, เต้"
                  value={displayName}
                  onChange={setDisplayName}
                  leftIcon={<User className="w-4 h-4" />}
                />
              )}

              <PastelInput
                type="email"
                required
                label="อีเมล"
                placeholder="name@example.com"
                value={email}
                onChange={setEmail}
                leftIcon={<Mail className="w-4 h-4" />}
              />

              <PastelInput
                type="password"
                required
                minLength={6}
                label="รหัสผ่าน"
                placeholder="อย่างน้อย 6 ตัวอักษร"
                value={password}
                onChange={setPassword}
                leftIcon={<Lock className="w-4 h-4" />}
              />

              {/* Remember Me & Forgot Password */}
              <div className="flex items-center justify-between pt-0.5 gap-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#4B7BF5] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-slate-600">จดจำฉันไว้ในเครื่องนี้</span>
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleForgotPassword}
                    className="text-xs font-semibold text-[#4B7BF5] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    ลืมรหัสผ่าน?
                  </button>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={submitting || !isFirebaseReady}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#4B7BF5] to-[#38B2AC] text-white font-semibold text-sm shadow-lg shadow-[#4B7BF5]/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิกและเริ่มใช้งาน'}
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </motion.button>
            </form>

            <div className="mt-5 pt-4 border-t border-[#F1F5FF] flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-[#38B2AC] shrink-0" />
              <span>ข้อมูลสุขภาพของคุณปลอดภัยและซิงค์ผ่าน Firebase ส่วนตัว</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
