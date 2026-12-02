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
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import BrandLogo, { BrandMark } from '@/components/BrandLogo';
import PastelInput from '@/components/PastelInput';

const REMEMBER_EMAIL_KEY = 'cre8cal_remember_email';

export default function LoginPage() {
  const { user, loading, isFirebaseReady, loginWithEmail, registerWithEmail, loginWithGoogle } =
    useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบข้อมูล');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle(rememberMe);
      router.replace('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#F6F9FF] flex items-center justify-center p-4 sm:p-6">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-[#DCEBFF] via-[#EEF5FF] to-transparent" />
        <div className="animate-aurora-1 absolute -top-24 -left-24 w-[460px] h-[460px] rounded-full bg-[#BFD9FF]/40 blur-3xl" />
        <div className="animate-aurora-2 absolute bottom-0 -right-24 w-[440px] h-[440px] rounded-full bg-[#E4D9FF]/35 blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-4xl">
        <button
          onClick={() => router.push('/')}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#4B7BF5] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> กลับหน้าแรก
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Mascot Greeting */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-5 text-center lg:text-left space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white shadow-sm border border-[#E6EEFF]">
              <BrandMark size={26} />
              <BrandLogo className="text-sm" />
            </div>

            <h1 className="text-2xl sm:text-[28px] font-bold text-slate-800 leading-snug text-balance">
              สวัสดีค่ะ ♡<br />
              มาดูแลสุขภาพไปด้วยกันนะ
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed text-balance max-w-sm mx-auto lg:mx-0">
              บันทึกมื้ออาหาร ให้ AI วิเคราะห์แคลอรี่ และเก็บเช็กถูก ✓ บนปฏิทินได้ทุกวัน
            </p>

            <div className="flex justify-center lg:justify-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/chibi-avo.jpg"
                alt="Chibi Avo — Cre8Cal Mascot"
                className="w-48 h-48 rounded-[32px] object-cover shadow-xl shadow-[#4B7BF5]/20 border-4 border-white"
              />
            </div>
          </motion.div>

          {/* Right Auth Card */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-7"
          >
            <div className="pastel-card rounded-[28px] p-6 sm:p-8">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-slate-800">
                  {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิกใหม่'}
                </h2>
              </div>

              {!isFirebaseReady && (
                <div className="mb-4 p-3.5 rounded-2xl bg-[#FDF8EE] border border-[#F7E8CC] text-[#9A641A] text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    กรุณาตั้งค่า Firebase ในไฟล์ <code>.env.local</code> (ดูตัวอย่างใน <code>.env.local.example</code>) เพื่อเปิดใช้งานระบบเข้าสู่ระบบและบันทึกข้อมูลจริง
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 p-1 rounded-full bg-[#EEF4FF] mb-5">
                {(['login', 'register'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMode(m);
                      setError(null);
                    }}
                    className={`relative py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                      mode === m ? 'text-[#3563E9]' : 'text-slate-500'
                    }`}
                  >
                    {mode === m && (
                      <motion.div
                        layoutId="authTabPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-full shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{m === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}</span>
                  </button>
                ))}
              </div>

              {error && (
                <div className="mb-4 p-3.5 rounded-2xl bg-[#FFF3F5] border border-[#FFE0E6] text-[#C94160] text-xs font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'register' && (
                  <PastelInput
                    type="text"
                    required
                    placeholder="ชื่อเล่นของคุณ"
                    value={displayName}
                    onChange={setDisplayName}
                    leftIcon={<User className="w-4 h-4" />}
                  />
                )}

                <PastelInput
                  type="email"
                  required
                  placeholder="อีเมล"
                  value={email}
                  onChange={setEmail}
                  leftIcon={<Mail className="w-4 h-4" />}
                />

                <PastelInput
                  type="password"
                  required
                  minLength={6}
                  placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
                  value={password}
                  onChange={setPassword}
                  leftIcon={<Lock className="w-4 h-4" />}
                />

                {/* Remember Me Checkbox */}
                <label className="flex items-center gap-2.5 pt-0.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#4B7BF5] cursor-pointer"
                  />
                  <span className="text-xs font-medium text-slate-600">
                    จดจำฉันไว้ในเครื่องนี้ (ไม่ต้องล็อกอินใหม่)
                  </span>
                </label>

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={submitting || !isFirebaseReady}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm shadow-lg shadow-[#4B7BF5]/25 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครและเริ่มวิเคราะห์ด้วย AI'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </form>

              <div className="relative my-5 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E6EEFF]" />
                </div>
                <span className="relative bg-white px-3 text-xs text-slate-400">หรือ</span>
              </div>

              <button
                type="button"
                onClick={handleGoogle}
                disabled={submitting || !isFirebaseReady}
                className="w-full py-3 rounded-full bg-white hover:bg-[#F6F9FF] border border-[#DCEAFF] text-slate-700 font-semibold text-sm flex items-center justify-center gap-2.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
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
                เข้าสู่ระบบด้วย Google
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
