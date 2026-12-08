'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Sparkles,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Utensils,
  Dumbbell,
  Droplets,
  CheckCircle2,
  AlertTriangle,
  Moon,
  Copy,
  Zap,
  Loader2,
  Star,
  ScanBarcode,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import FastingTimerCard from '@/components/FastingTimerCard';
import PastelDatePicker from '@/components/PastelDatePicker';
import PastelInput from '@/components/PastelInput';
import PastelSelect from '@/components/PastelSelect';
import PastelNumberPicker from '@/components/PastelNumberPicker';
import Toast from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';
import { getDailyLog, getFoodLibrary, saveDailyLog, upsertFoodLibraryItem } from '@/lib/storage';
import {
  DailyAISummary,
  DailyLog,
  ExerciseEntry,
  FoodAnalysisResult,
  MealEntry,
  MealType,
  SavedFoodItem,
} from '@/types/health';
import {
  compressImageFile,
  computeImageHash,
  createEmptyDailyLog,
  formatDateKey,
  formatThaiDate,
  generateId,
  getTodayStr,
  getTotalCaloriesBurned,
  getTotalCaloriesIn,
  getTotalMacros,
  isDayComplete,
  normalizeFoodKey,
  parseDateKey,
} from '@/lib/healthUtils';

const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'มื้อเช้า',
  lunch: 'มื้อกลางวัน',
  dinner: 'มื้อเย็น',
  snack: 'ของว่าง',
};

const WORKOUT_CATEGORIES = [
  'เวทเทรนนิ่ง',
  'คาร์ดิโอ / วิ่ง',
  'HIIT',
  'โยคะ / พิลาทิส',
  'เดินเร็ว',
  'ปั่นจักรยาน',
  'ว่ายน้ำ',
  'กีฬาอื่นๆ',
];

const CATEGORY_MET: Record<string, { light: number; moderate: number; hard: number }> = {
  เวทเทรนนิ่ง: { light: 3.5, moderate: 5.0, hard: 6.5 },
  'คาร์ดิโอ / วิ่ง': { light: 6.0, moderate: 8.0, hard: 10.5 },
  HIIT: { light: 7.0, moderate: 9.0, hard: 11.0 },
  'โยคะ / พิลาทิส': { light: 2.5, moderate: 3.2, hard: 4.2 },
  เดินเร็ว: { light: 3.0, moderate: 4.0, hard: 5.0 },
  ปั่นจักรยาน: { light: 4.5, moderate: 6.8, hard: 9.0 },
  ว่ายน้ำ: { light: 5.5, moderate: 7.0, hard: 9.5 },
  กีฬาอื่นๆ: { light: 4.0, moderate: 5.5, hard: 7.5 },
};

const EXERCISE_MOVES_BY_CATEGORY: Record<string, string[]> = {
  เวทเทรนนิ่ง: [
    'วิดพื้น (Push-up)',
    'สควอท (Squat)',
    'แพลงก์ (Plank)',
    'อก (Bench Press)',
    'หลัง (Lat Pull-down)',
    'ไหล่ (Shoulder Press)',
    'หน้าแขน (Bicep Curl)',
    'หลังแขน (Tricep)',
    'ลันจ์ (Lunge)',
    'หน้าท้อง (Abs)',
  ],
  'คาร์ดิโอ / วิ่ง': ['วิ่งลู่', 'วิ่งโซน 2', 'วิ่งสวนสาธารณะ', 'เดินชัน (Incline Walk)', 'กระโดดเชือก'],
  HIIT: ['Burpees', 'Jumping Jacks', 'Mountain Climbers', 'High Knees', 'Jump Squat'],
  'โยคะ / พิลาทิส': ['ยืดเหยียดทั่วตัว', 'Sun Salutation', 'Core Pilates', 'คลายกล้ามเนื้อหลัง'],
  เดินเร็ว: ['เดินเร็วกลางแจ้ง', 'เดินลู่วิ่ง', 'เดินหลังอาหาร'],
  ปั่นจักรยาน: ['ปั่นจักรยานฟิตเนส', 'ปั่นกลางแจ้ง', 'Spinning Class'],
  ว่ายน้ำ: ['ฟรีสไตล์', 'ท่ากบ', 'ว่ายผ่อนคลาย'],
  กีฬาอื่นๆ: ['แบดมินตัน', 'บาสเกตบอล', 'ฟุตบอล', 'เทนนิส', 'มวยไทย'],
};

const MOOD_OPTIONS: { value: DailyLog['mood']; label: string }[] = [
  { value: 'great', label: '😄 สดชื่นมาก' },
  { value: 'good', label: '🙂 อารมณ์ดี' },
  { value: 'okay', label: '😐 เฉยๆ' },
  { value: 'tired', label: '😴 เหนื่อยล้า' },
  { value: 'stressed', label: '😣 เครียด' },
];

const QUICK_FOOD_PRESETS = [
  { name: 'ข้าวอกไก่ย่าง + ผัก', calories: 460, proteinG: 42, carbsG: 50, fatG: 9, mealType: 'lunch' as MealType },
  { name: 'ไข่ต้ม 2 ฟอง', calories: 155, proteinG: 13, carbsG: 1, fatG: 11, mealType: 'breakfast' as MealType },
  { name: 'อเมริกาโน่ไม่หวาน', calories: 15, proteinG: 0, carbsG: 3, fatG: 0, mealType: 'breakfast' as MealType },
  { name: 'เวย์โปรตีน 1 สกู๊ป', calories: 130, proteinG: 25, carbsG: 3, fatG: 2, mealType: 'snack' as MealType },
  { name: 'ข้าวกะเพราอกไก่ไข่ดาว', calories: 580, proteinG: 36, carbsG: 62, fatG: 18, mealType: 'lunch' as MealType },
  { name: 'สลัดอกไก่/แซลมอน', calories: 380, proteinG: 32, carbsG: 18, fatG: 16, mealType: 'dinner' as MealType },
];

const QUICK_WORKOUT_PRESETS = [
  { name: 'วิ่งโซน 2 / ลู่วิ่ง', category: 'คาร์ดิโอ / วิ่ง', exercisesCount: 1, setsOrDuration: '30 นาที', durationMinutes: 30, caloriesBurned: 280 },
  { name: 'เวทเทรนนิ่ง Upper Body', category: 'เวทเทรนนิ่ง', exercisesCount: 6, setsOrDuration: '6 ท่า x 3 เซ็ต', durationMinutes: 45, caloriesBurned: 260 },
  { name: 'เวทเทรนนิ่ง Lower & Core', category: 'เวทเทรนนิ่ง', exercisesCount: 5, setsOrDuration: '5 ท่า x 4 เซ็ต', durationMinutes: 45, caloriesBurned: 310 },
  { name: 'HIIT เผาผลาญไขมัน', category: 'HIIT', exercisesCount: 8, setsOrDuration: '20 นาที', durationMinutes: 20, caloriesBurned: 240 },
  { name: 'เดินเร็ว 45 นาที', category: 'เดินเร็ว', exercisesCount: 1, setsOrDuration: '45 นาที', durationMinutes: 45, caloriesBurned: 200 },
  { name: 'โยคะ / ยืดเหยียด', category: 'โยคะ / พิลาทิส', exercisesCount: 10, setsOrDuration: '30 นาที', durationMinutes: 30, caloriesBurned: 120 },
];

function DailyLogContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [todayStr, setTodayStr] = useState('2026-01-01');
  const [date, setDate] = useState(() => searchParams.get('date') || '2026-01-01');
  const [log, setLog] = useState<DailyLog>(() => createEmptyDailyLog('2026-01-01'));
  const [tab, setTab] = useState(0);
  const [toast, setToast] = useState<{ msg: string | null; type: 'success' | 'error' | 'info' }>({
    msg: null,
    type: 'success',
  });

  // Meal + Photo AI
  const [mealName, setMealName] = useState('');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [mealCalories, setMealCalories] = useState('');
  const [mealProtein, setMealProtein] = useState('');
  const [mealCarbs, setMealCarbs] = useState('');
  const [mealFat, setMealFat] = useState('');
  const [mealSugar, setMealSugar] = useState('');
  const [mealSodium, setMealSodium] = useState('');
  const [mealPortion, setMealPortion] = useState('');
  const [photoHint, setPhotoHint] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoHash, setPhotoHash] = useState<string | null>(null);
  const [aiFoodTip, setAiFoodTip] = useState<string | null>(null);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);

  // Personal Food Library from Firestore (DB cache + autocomplete)
  const [foodLibrary, setFoodLibrary] = useState<SavedFoodItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const foodComboRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showSuggestions) return;
    const handleOutside = (e: PointerEvent) => {
      if (foodComboRef.current && !foodComboRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [showSuggestions]);

  // Exercise
  const [exName, setExName] = useState('');
  const [exCategory, setExCategory] = useState(WORKOUT_CATEGORIES[0]);
  const [exIntensity, setExIntensity] = useState<'light' | 'moderate' | 'hard'>('moderate');
  const [selectedMoves, setSelectedMoves] = useState<string[]>([]);
  const [exCount, setExCount] = useState('5');
  const [exSets, setExSets] = useState('3 เซ็ต x 12 ครั้ง');
  const [exDuration, setExDuration] = useState('30');
  const [exCalories, setExCalories] = useState('220');
  const [exNotes, setExNotes] = useState('');

  // Auto-estimate calories burned using MET formula whenever category, intensity, or duration changes
  const estimateWorkoutCalories = useCallback(
    (cat: string, intensity: 'light' | 'moderate' | 'hard', durationMin: number) => {
      const weight = user?.weightKg || 65;
      const met = (CATEGORY_MET[cat] || CATEGORY_MET['กีฬาอื่นๆ'])[intensity];
      const kcal = Math.round((met * weight * Math.max(1, durationMin)) / 60);
      return String(Math.max(10, Math.round(kcal / 5) * 5));
    },
    [user?.weightKg]
  );

  useEffect(() => {
    setExCalories(estimateWorkoutCalories(exCategory, exIntensity, Number(exDuration) || 30));
  }, [exCategory, exIntensity, exDuration, estimateWorkoutCalories]);

  const toggleExerciseMove = (move: string) => {
    setSelectedMoves((prev) => {
      const next = prev.includes(move) ? prev.filter((m) => m !== move) : [...prev, move];
      if (next.length > 0) {
        setExName(next.join(', '));
        setExCount(String(next.length));
      } else {
        setExName('');
      }
      return next;
    });
  };

  // AI Summary
  const [generatingSummary, setGeneratingSummary] = useState(false);

  useEffect(() => {
    const tStr = getTodayStr();
    setTodayStr(tStr);
    const paramDate = searchParams.get('date');
    setDate(paramDate || tStr);
    const paramTab = searchParams.get('tab');
    if (paramTab !== null) {
      const idx = Number(paramTab);
      if (idx >= 0 && idx <= 3) setTab(idx);
    }
  }, [searchParams]);

  const loadLog = useCallback(
    async (targetDate: string) => {
      if (!user) return;
      const data = await getDailyLog(user.uid, targetDate);
      setLog(data);
    },
    [user]
  );

  useEffect(() => {
    loadLog(date);
  }, [date, loadLog]);

  useEffect(() => {
    if (!user) return;
    getFoodLibrary(user.uid)
      .then(setFoodLibrary)
      .catch(() => {
        // ignore
      });
  }, [user]);

  const matchingLibraryFoods = React.useMemo(() => {
    const q = mealName.trim().toLowerCase();
    const fromDb = foodLibrary
      .filter((f) => !q || f.name.toLowerCase().includes(q))
      .map((f) => ({ ...f, source: 'db' as const }));

    const dbKeys = new Set(fromDb.map((f) => normalizeFoodKey(f.name)));
    const fromPresets = QUICK_FOOD_PRESETS.filter(
      (p) => (!q || p.name.toLowerCase().includes(q)) && !dbKeys.has(normalizeFoodKey(p.name))
    ).map((p) => ({
      id: `preset_${normalizeFoodKey(p.name)}`,
      name: p.name,
      calories: p.calories,
      proteinG: p.proteinG,
      carbsG: p.carbsG,
      fatG: p.fatG,
      portion: '1 ที่',
      mealType: p.mealType,
      useCount: 0,
      lastUsedAt: '',
      source: 'preset' as const,
    }));

    return [...fromDb, ...fromPresets].slice(0, 6);
  }, [foodLibrary, mealName]);

  const applySavedFoodToForm = (item: SavedFoodItem & { source?: 'db' | 'preset' }) => {
    setMealName(item.name);
    setMealCalories(String(item.calories));
    setMealProtein(String(item.proteinG));
    setMealCarbs(String(item.carbsG));
    setMealFat(String(item.fatG));
    setMealSugar(item.sugarG !== undefined ? String(item.sugarG) : '');
    setMealSodium(item.sodiumMg !== undefined ? String(item.sodiumMg) : '');
    setMealPortion(item.portion || '');
    if (item.mealType) setMealType(item.mealType);
    if (item.imagePreview) setPhotoPreview(item.imagePreview);
    setPhotoHash(item.imageHash || null);
    setAiFoodTip(
      item.source === 'preset'
        ? `ดึงข้อมูลเมนูมาตรฐาน "${item.name}" ให้เรียบร้อย สามารถปรับแก้แคลอรี่ก่อนบันทึกได้ครับ`
        : `ดึงข้อมูลจากคลังอาหารใน DB ของคุณ (เคยบันทึกแล้ว ${item.useCount} ครั้ง) ⚡`
    );
    setShowSuggestions(false);
  };

  const persistLog = async (nextLog: DailyLog, msg?: string) => {
    if (!user) return;
    setLog(nextLog);
    await saveDailyLog(user.uid, nextLog);
    if (msg) setToast({ msg, type: 'success' });
  };

  const changeDate = (newDate: string) => {
    setDate(newDate);
    router.replace(`/daily?date=${newDate}`);
  };

  const shiftDate = (days: number) => {
    const d = parseDateKey(date);
    d.setDate(d.getDate() + days);
    changeDate(formatDateKey(d));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzingPhoto(true);
    setAiFoodTip(null);
    try {
      const { dataUrl, base64, mimeType } = await compressImageFile(file, 720, 0.78);
      setPhotoPreview(dataUrl);

      // 1. Check DB cache by image SHA-256 hash or exact hint name BEFORE calling Gemini AI
      const imgHash = await computeImageHash(base64);
      setPhotoHash(imgHash);

      const hintKey = photoHint.trim() ? normalizeFoodKey(photoHint) : '';
      const cached =
        foodLibrary.find((f) => f.imageHash && f.imageHash === imgHash) ||
        (hintKey ? foodLibrary.find((f) => f.id === hintKey) : undefined);

      if (cached) {
        applySavedFoodToForm({ ...cached, imagePreview: dataUrl });
        setToast({
          msg: `พบข้อมูล "${cached.name}" ใน DB ของคุณแล้ว ดึงค่าเดิมมาให้ทันที (ไม่เสียโควต้า AI!) ⚡`,
          type: 'info',
        });
        return;
      }

      // 2. Not in DB yet -> call Gemini Vision API
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType, hint: photoHint }),
      });
      if (!res.ok) throw new Error('วิเคราะห์รูปไม่สำเร็จ');
      const data = (await res.json()) as FoodAnalysisResult;
      setMealName(data.name);
      setMealCalories(String(data.calories));
      setMealProtein(String(data.proteinG));
      setMealCarbs(String(data.carbsG));
      setMealFat(String(data.fatG));
      setMealSugar(data.sugarG !== undefined ? String(data.sugarG) : '');
      setMealSodium(data.sodiumMg !== undefined ? String(data.sodiumMg) : '');
      setMealPortion(data.portion || '');
      setAiFoodTip(
        `${data.healthTip}${data.isMock ? ' (โหมดจำลอง — ใส่ GEMINI_API_KEY ใน .env.local เพื่อวิเคราะห์รูปจริง)' : ''}`
      );
      setToast({ msg: 'AI วิเคราะห์รูปอาหารเสร็จแล้ว! ตรวจสอบแล้วกดบันทึกเพื่อเก็บลงคลัง DB ได้เลยครับ', type: 'info' });
    } catch {
      setToast({ msg: 'ไม่สามารถวิเคราะห์รูปภาพได้ กรุณาลองใหม่', type: 'error' });
    } finally {
      setAnalyzingPhoto(false);
      e.target.value = '';
    }
  };

  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mealName.trim() || !mealCalories) {
      setToast({ msg: 'กรุณาระบุชื่ออาหารและแคลอรี่', type: 'error' });
      return;
    }
    const newMeal: MealEntry = {
      id: generateId(),
      name: mealName.trim(),
      mealType,
      calories: Math.max(0, Number(mealCalories) || 0),
      proteinG: Math.max(0, Number(mealProtein) || 0),
      carbsG: Math.max(0, Number(mealCarbs) || 0),
      fatG: Math.max(0, Number(mealFat) || 0),
      sugarG: mealSugar !== '' ? Math.max(0, Number(mealSugar) || 0) : undefined,
      sodiumMg: mealSodium !== '' ? Math.max(0, Number(mealSodium) || 0) : undefined,
      portion: mealPortion.trim() || undefined,
      imagePreview: photoPreview || undefined,
      aiAnalyzed: Boolean(aiFoodTip),
      createdAt: new Date().toISOString(),
    };
    await persistLog({ ...log, meals: [...log.meals, newMeal] }, `บันทึก "${newMeal.name}" (${newMeal.calories} kcal) แล้ว!`);

    // Also save/update in Firestore Personal Food Library so future duplicate meals read from DB
    if (user) {
      upsertFoodLibraryItem(user.uid, {
        name: newMeal.name,
        calories: newMeal.calories,
        proteinG: newMeal.proteinG,
        carbsG: newMeal.carbsG,
        fatG: newMeal.fatG,
        sugarG: newMeal.sugarG,
        sodiumMg: newMeal.sodiumMg,
        portion: newMeal.portion,
        mealType: newMeal.mealType,
        imagePreview: newMeal.imagePreview,
        imageHash: photoHash || undefined,
        aiAnalyzed: newMeal.aiAnalyzed,
      })
        .then(() => getFoodLibrary(user.uid).then(setFoodLibrary))
        .catch(() => {
          // non-blocking cache update
        });
    }

    setMealName('');
    setMealCalories('');
    setMealProtein('');
    setMealCarbs('');
    setMealFat('');
    setMealSugar('');
    setMealSodium('');
    setMealPortion('');
    setPhotoHint('');
    setPhotoPreview(null);
    setPhotoHash(null);
    setAiFoodTip(null);
    setShowSuggestions(false);
  };

  const handleQuickAddFood = async (preset: (typeof QUICK_FOOD_PRESETS)[number]) => {
    const newMeal: MealEntry = {
      id: generateId(),
      ...preset,
      portion: '1 ที่ (Quick Add)',
      createdAt: new Date().toISOString(),
    };
    await persistLog(
      { ...log, meals: [...log.meals, newMeal] },
      `เพิ่ม "${preset.name}" (${preset.calories} kcal) แล้ว! ⚡`
    );
  };

  const handleCopyYesterdayMeals = async () => {
    if (!user) return;
    const prev = parseDateKey(date);
    prev.setDate(prev.getDate() - 1);
    const prevLog = await getDailyLog(user.uid, formatDateKey(prev));
    if (!prevLog.meals.length) {
      setToast({ msg: 'เมื่อวานยังไม่มีรายการอาหารให้คัดลอกครับ', type: 'info' });
      return;
    }
    const copied = prevLog.meals.map((m) => ({
      ...m,
      id: generateId(),
      createdAt: new Date().toISOString(),
    }));
    await persistLog(
      { ...log, meals: [...log.meals, ...copied] },
      `คัดลอกอาหารจากเมื่อวาน ${copied.length} มื้อเรียบร้อย!`
    );
  };

  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) {
      setToast({ msg: 'กรุณาระบุชื่อการออกกำลังกาย', type: 'error' });
      return;
    }
    const newEx: ExerciseEntry = {
      id: generateId(),
      name: exName.trim(),
      category: exCategory,
      exercisesCount: Math.max(1, Number(exCount) || 1),
      setsOrDuration: exSets.trim() || `${exDuration} นาที`,
      durationMinutes: Math.max(1, Number(exDuration) || 30),
      caloriesBurned: Math.max(0, Number(exCalories) || 0),
      notes: exNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    await persistLog(
      { ...log, didExercise: true, restDayNote: undefined, exercises: [...log.exercises, newEx] },
      `บันทึกการออกกำลังกาย "${newEx.name}" แล้ว!`
    );
    setExName('');
    setSelectedMoves([]);
    setExNotes('');
  };

  const handleQuickAddWorkout = async (preset: (typeof QUICK_WORKOUT_PRESETS)[number]) => {
    const newEx: ExerciseEntry = {
      id: generateId(),
      ...preset,
      createdAt: new Date().toISOString(),
    };
    await persistLog(
      { ...log, didExercise: true, restDayNote: undefined, exercises: [...log.exercises, newEx] },
      `เพิ่ม "${preset.name}" (-${preset.caloriesBurned} kcal) แล้ว! 🏋️`
    );
  };

  const handleGenerateSummary = async () => {
    if (!user) return;
    setGeneratingSummary(true);
    try {
      const res = await fetch('/api/daily-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ log, profile: user }),
      });
      if (!res.ok) throw new Error('สร้างสรุปรายวันไม่สำเร็จ');
      const summary = (await res.json()) as DailyAISummary;
      await persistLog(
        { ...log, aiSummary: summary },
        'AI สรุปสุขภาพประจำวันเรียบร้อย! ขึ้นเช็กถูก ✓ บนปฏิทินแล้ว'
      );
    } catch {
      setToast({ msg: 'เกิดข้อผิดพลาดในการสร้างสรุปรายวัน', type: 'error' });
    } finally {
      setGeneratingSummary(false);
    }
  };

  const calTarget = user?.dailyCalorieTarget || 2000;
  const waterTarget = user?.dailyWaterTargetMl || 2000;
  const calIn = getTotalCaloriesIn(log);
  const calBurned = getTotalCaloriesBurned(log);
  const macros = getTotalMacros(log);
  const isOver = calIn > calTarget;
  const complete = isDayComplete(log);

  const TABS = [
    { label: `อาหาร (${log.meals.length})`, icon: Utensils },
    { label: `ออกกำลังกาย (${log.exercises.length})`, icon: Dumbbell },
    { label: 'น้ำดื่ม & IF', icon: Droplets },
    { label: log.aiSummary ? 'AI สรุปแล้ว ✓' : 'AI สรุปรายวัน', icon: Sparkles },
  ];

  return (
    <AppShell>
      {/* Top Date Switcher */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => shiftDate(-1)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900 leading-tight">{formatThaiDate(date)}</h1>
            <p className="text-xs text-slate-500">
              {date === todayStr ? 'บันทึกประจำวันนี้' : 'โหมดดู / กรอกข้อมูลย้อนหลัง'}
            </p>
          </div>
          <button
            onClick={() => shiftDate(1)}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-48">
            <PastelDatePicker value={date} onChange={changeDate} compact />
          </div>
          {date !== todayStr && (
            <button
              onClick={() => changeDate(todayStr)}
              className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
            >
              กลับวันนี้
            </button>
          )}
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 ${
              complete ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {complete && <CheckCircle2 className="w-3.5 h-3.5" />}
            {complete ? 'เช็กอินครบ ✓' : 'ยังบันทึกไม่ครบ'}
          </span>
        </div>
      </div>

      {/* Live Calorie Status Card */}
      <div
        className={`glass-card rounded-3xl p-5 mb-5 border-2 ${
          isOver ? 'border-rose-300/80' : 'border-emerald-200/80'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <p className="text-xs font-medium text-slate-500">
              พลังงานประจำวัน (Max ต่อวัน: {calTarget.toLocaleString()} kcal)
            </p>
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className={`text-2xl sm:text-3xl font-bold ${isOver ? 'text-rose-600' : 'text-slate-900'}`}>
                {calIn.toLocaleString()} kcal
              </span>
              <span className="text-xs text-slate-500">
                • เผาผลาญ -{calBurned.toLocaleString()} kcal • สุทธิ {(calIn - calBurned).toLocaleString()} kcal
              </span>
            </div>
          </div>
          <span
            className={`self-start sm:self-auto px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
              isOver ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {isOver ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {isOver
              ? `กินเกินเป้า ${(calIn - calTarget).toLocaleString()} kcal!`
              : `เหลือโควต้า ${(calTarget - calIn).toLocaleString()} kcal`}
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden mb-3">
          <motion.div
            animate={{ width: `${Math.min(100, (calIn / calTarget) * 100)}%` }}
            transition={{ duration: 0.5 }}
            className={`h-full rounded-full ${
              isOver
                ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                : 'bg-gradient-to-r from-emerald-400 via-teal-500 to-cyan-500'
            }`}
          />
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800">โปรตีน {macros.proteinG}g</span>
          <span className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800">คาร์บ {macros.carbsG}g</span>
          <span className="px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-800">ไขมัน {macros.fatG}g</span>
          <span
            className={`px-2.5 py-1 rounded-xl ${
              macros.sugarG > 24
                ? 'bg-[#FFF3F5] text-[#C94160] border border-[#FCD6DF]'
                : 'bg-[#F5F1FF] text-[#6D47D8]'
            }`}
          >
            น้ำตาล {macros.sugarG} / 24 ก.{macros.sugarG > 24 ? ' ⚠️ เกินเกณฑ์ WHO' : ''}
          </span>
          {macros.sodiumMg > 0 && (
            <span
              className={`px-2.5 py-1 rounded-xl ${
                macros.sodiumMg > 2000
                  ? 'bg-[#FFF3F5] text-[#C94160] border border-[#FCD6DF]'
                  : 'bg-[#FFF8EA] text-[#B86A14]'
              }`}
            >
              โซเดียม {macros.sodiumMg.toLocaleString()} มก.
            </span>
          )}
          <span className="px-2.5 py-1 rounded-xl bg-sky-50 text-sky-800">
            น้ำ {log.waterMl.toLocaleString()} / {waterTarget.toLocaleString()} มล.
          </span>
        </div>
      </div>

      {/* Animated Pill Tabs */}
      <div className="glass-card rounded-3xl p-4 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 mb-6">
          {TABS.map((t, idx) => {
            const Icon = t.icon;
            const active = tab === idx;
            return (
              <button
                key={t.label}
                onClick={() => setTab(idx)}
                className={`relative py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active ? 'text-emerald-950' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="dailyTabPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 bg-white rounded-xl shadow-sm"
                  />
                )}
                <Icon className={`w-4 h-4 relative z-10 ${active ? 'text-emerald-600' : ''}`} />
                <span className="relative z-10 truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* ==================== TAB 0: FOOD & PHOTO AI ==================== */}
          {tab === 0 && (
            <motion.div
              key="t0"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              {/* Left: AI Scanner & Form */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    📸 สแกนรูปอาหารด้วย AI หรือกรอกเอง
                  </h3>
                  <button
                    type="button"
                    onClick={() => router.push('/foods')}
                    className="px-3 py-1.5 rounded-full bg-[#EEF4FF] hover:bg-[#DCEAFF] text-[#3563E9] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ScanBarcode className="w-3.5 h-3.5" />
                    สแกนฉลาก / คลังอาหาร
                  </button>
                </div>

                {/* AI Camera Scanner Card */}
                <div className="relative rounded-3xl overflow-hidden border-2 border-dashed border-emerald-400/80 bg-gradient-to-br from-emerald-50/80 to-teal-50/50 p-4">
                  <div className="relative rounded-2xl overflow-hidden mb-3 aspect-[16/9] bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photoPreview || '/images/hero-wellness.jpg'}
                      alt="Food preview"
                      className={`w-full h-full object-cover transition-all ${
                        analyzingPhoto ? 'opacity-60 scale-105' : photoPreview ? 'opacity-100' : 'opacity-85'
                      }`}
                    />
                    {analyzingPhoto && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-xs text-white">
                        <div className="animate-scan-line absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_20px_#34d399]" />
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-400 mb-2" />
                        <span className="text-xs font-bold tracking-wide">AI กำลังสแกนและคำนวณแคลอรี่...</span>
                      </div>
                    )}
                    {!photoPreview && !analyzingPhoto && (
                      <div className="absolute bottom-2.5 left-2.5 px-3 py-1 rounded-full bg-slate-950/70 backdrop-blur-md text-white text-[11px] font-medium">
                        ✨ ถ่ายรูปอาหารของคุณเพื่อให้ Gemini วิเคราะห์
                      </div>
                    )}
                  </div>

                  <div className="mb-2.5">
                    <PastelInput
                      placeholder="คำใบ้เพิ่มเติมให้ AI (ไม่บังคับ) เช่น ไม่ใส่น้ำตาล, ข้าวครึ่งทัพพี"
                      value={photoHint}
                      onChange={setPhotoHint}
                      className="bg-white text-xs"
                    />
                  </div>

                  <label className="w-full py-3 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm shadow-lg shadow-[#4B7BF5]/25 flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 transition-opacity">
                    <Camera className="w-4 h-4" />
                    {analyzingPhoto ? 'กำลังวิเคราะห์...' : 'ถ่ายรูป / เลือกรูปอาหารให้ AI คำนวณ'}
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      hidden
                      disabled={analyzingPhoto}
                      onChange={handlePhotoUpload}
                    />
                  </label>
                </div>

                {aiFoodTip && (
                  <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>คำแนะนำจาก AI:</strong> {aiFoodTip}
                    </div>
                  </div>
                )}

                <form onSubmit={handleAddMeal} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div ref={foodComboRef} className="sm:col-span-2 relative">
                      <PastelInput
                        label="ชื่อเมนูอาหาร *"
                        required
                        placeholder="เช่น ข้าวอกไก่ย่าง (แตะเพื่อเลือกจาก DB)"
                        value={mealName}
                        onFocus={() => setShowSuggestions(true)}
                        onChange={(v) => {
                          setMealName(v);
                          setShowSuggestions(true);
                        }}
                      />
                      {showSuggestions && matchingLibraryFoods.length > 0 && (
                        <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-2xl bg-white/95 backdrop-blur-xl border border-[#DCEAFF] shadow-xl overflow-hidden max-h-64 overflow-y-auto overscroll-contain touch-pan-y">
                          <div className="sticky top-0 z-10 px-3 py-1.5 bg-[#EEF4FF] text-[10px] font-bold text-[#3563E9] flex items-center justify-between">
                            <span>⚡ เลือกเมนูเพื่อเติมแคลอรี่อัตโนมัติ</span>
                            <button
                              type="button"
                              onClick={() => setShowSuggestions(false)}
                              className="text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              ปิด
                            </button>
                          </div>
                          {matchingLibraryFoods.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => applySavedFoodToForm(item)}
                              className="w-full text-left px-3.5 py-2.5 hover:bg-[#F6F9FF] active:bg-[#EEF4FF] border-t border-[#F1F5FD] flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <p className="text-xs font-bold text-slate-800 truncate">{item.name}</p>
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                                      item.source === 'db'
                                        ? 'bg-[#E1F7EC] text-[#0F825C]'
                                        : 'bg-[#EEF4FF] text-[#3B68D8]'
                                    }`}
                                  >
                                    {item.source === 'db' ? `DB • ${item.useCount}x` : 'แนะนำ'}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-400">
                                  P {item.proteinG}g / C {item.carbsG}g / F {item.fatG}g
                                </p>
                              </div>
                              <span className="text-xs font-bold text-[#4B7BF5] shrink-0">
                                {item.calories} kcal
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <PastelSelect
                      label="มื้ออาหาร"
                      value={mealType}
                      onChange={(v) => setMealType(v as MealType)}
                      options={Object.entries(MEAL_TYPE_LABELS).map(([k, v]) => ({
                        value: k,
                        label: v,
                      }))}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <PastelInput
                      label="แคลอรี่ (kcal) *"
                      type="number"
                      required
                      placeholder="เช่น 450"
                      value={mealCalories}
                      onChange={setMealCalories}
                    />
                    <PastelInput
                      label="ปริมาณ"
                      placeholder="เช่น 1 จาน / 1 ชาม"
                      value={mealPortion}
                      onChange={setMealPortion}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <PastelInput
                      label="โปรตีน (ก.)"
                      type="number"
                      placeholder="0"
                      value={mealProtein}
                      onChange={setMealProtein}
                      className="text-xs"
                    />
                    <PastelInput
                      label="คาร์บ (ก.)"
                      type="number"
                      placeholder="0"
                      value={mealCarbs}
                      onChange={setMealCarbs}
                      className="text-xs"
                    />
                    <PastelInput
                      label="ไขมัน (ก.)"
                      type="number"
                      placeholder="0"
                      value={mealFat}
                      onChange={setMealFat}
                      className="text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <PastelInput
                      label="น้ำตาล (ก.)"
                      type="number"
                      placeholder="0 (แนะนำ ≤ 24 ก./วัน)"
                      value={mealSugar}
                      onChange={setMealSugar}
                      className="text-xs"
                    />
                    <PastelInput
                      label="โซเดียม (มก.)"
                      type="number"
                      placeholder="0 (ไม่บังคับ)"
                      value={mealSodium}
                      onChange={setMealSodium}
                      className="text-xs"
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    className="w-full py-3 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-[#4B7BF5]/25 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> บันทึกมื้ออาหารนี้
                  </motion.button>
                </form>
              </div>

              {/* Right: Quick-Add & Saved Meals */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    รายการอาหารวันนี้ ({log.meals.length} มื้อ)
                  </h3>
                  <button
                    onClick={handleCopyYesterdayMeals}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 text-emerald-600" />
                    คัดลอกมื้อเมื่อวาน
                  </button>
                </div>

                {/* Personal Food Library from Firestore (Most Frequent Dishes) */}
                {foodLibrary.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-[#F1F6FF] border border-[#DCEAFF]">
                    <p className="text-[11px] font-bold text-[#3563E9] flex items-center gap-1 mb-2">
                      <Sparkles className="w-3.5 h-3.5 text-[#4B7BF5]" /> เมนูที่เคยบันทึกไว้ (ดึงจาก DB ของคุณใน 1 คลิก):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {foodLibrary.slice(0, 6).map((item) => (
                        <motion.button
                          key={item.id}
                          whileHover={{ scale: 1.04 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={async () => {
                            const newMeal: MealEntry = {
                              id: generateId(),
                              name: item.name,
                              mealType: item.mealType || mealType,
                              calories: item.calories,
                              proteinG: item.proteinG,
                              carbsG: item.carbsG,
                              fatG: item.fatG,
                              sugarG: item.sugarG,
                              sodiumMg: item.sodiumMg,
                              fiberG: item.fiberG,
                              portion: item.portion,
                              imagePreview: item.imagePreview,
                              aiAnalyzed: item.aiAnalyzed,
                              createdAt: new Date().toISOString(),
                            };
                            await persistLog(
                              { ...log, meals: [...log.meals, newMeal] },
                              `เพิ่ม "${item.name}" (${item.calories} kcal) จากคลัง DB แล้ว! ⚡`
                            );
                            if (user) {
                              upsertFoodLibraryItem(user.uid, {
                                name: item.name,
                                calories: item.calories,
                                proteinG: item.proteinG,
                                carbsG: item.carbsG,
                                fatG: item.fatG,
                                sugarG: item.sugarG,
                                sodiumMg: item.sodiumMg,
                                fiberG: item.fiberG,
                                portion: item.portion,
                                mealType: item.mealType,
                                imagePreview: item.imagePreview,
                                imageHash: item.imageHash,
                                aiAnalyzed: item.aiAnalyzed,
                              })
                                .then(() => getFoodLibrary(user.uid).then(setFoodLibrary))
                                .catch(() => {});
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EEF4FF] border border-[#DCEAFF] text-xs font-medium text-slate-700 cursor-pointer transition-colors"
                        >
                          + {item.name} <span className="text-[#4B7BF5] font-bold">({item.calories})</span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick-Add Presets */}
                <div className="p-3.5 rounded-2xl bg-slate-50/90 border border-slate-200/70">
                  <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mb-2">
                    <Zap className="w-3.5 h-3.5 text-amber-500" /> เพิ่มเมนูด่วนใน 1 คลิก:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_FOOD_PRESETS.map((p) => (
                      <motion.button
                        key={p.name}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleQuickAddFood(p)}
                        className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
                      >
                        + {p.name} <span className="text-emerald-700 font-bold">({p.calories})</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {log.meals.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/60 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    ยังไม่มีรายการอาหารในวันนี้ ลองถ่ายรูปอาหารหรือกดปุ่ม Quick Add ด้านบนได้เลยครับ
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {log.meals.map((meal) => (
                      <motion.div
                        key={meal.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-3.5 rounded-2xl bg-white border border-slate-100 shadow-xs flex items-center gap-3"
                      >
                        {meal.imagePreview && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={meal.imagePreview}
                            alt={meal.name}
                            className="w-14 h-14 rounded-xl object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              {MEAL_TYPE_LABELS[meal.mealType]}
                            </span>
                            {meal.aiAnalyzed && (
                              <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-bold flex items-center gap-0.5">
                                <Sparkles className="w-2.5 h-2.5" /> AI
                              </span>
                            )}
                          </div>
                          <p className="text-sm font-bold text-slate-900 truncate">{meal.name}</p>
                          <p className="text-xs text-slate-500">
                            <strong className="text-slate-800">{meal.calories.toLocaleString()} kcal</strong> • P{' '}
                            {meal.proteinG}g / C {meal.carbsG}g / F {meal.fatG}g
                            {meal.sugarG !== undefined && (
                              <span
                                className={`ml-1.5 font-semibold ${
                                  meal.sugarG >= 10 ? 'text-[#C94160]' : 'text-[#6D47D8]'
                                }`}
                              >
                                • น้ำตาล {meal.sugarG}g
                              </span>
                            )}
                            {meal.sodiumMg !== undefined && meal.sodiumMg > 0 && (
                              <span className="ml-1.5 text-[#B86A14]">• โซเดียม {meal.sodiumMg} มก.</span>
                            )}
                          </p>
                        </div>
                        <button
                          onClick={() =>
                            persistLog(
                              { ...log, meals: log.meals.filter((m) => m.id !== meal.id) },
                              'ลบรายการอาหารแล้ว'
                            )
                          }
                          className="p-2 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ==================== TAB 1: EXERCISE ==================== */}
          {tab === 1 && (
            <motion.div
              key="t1"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">🏋️ บันทึกการออกกำลังกาย</h3>
                  <button
                    type="button"
                    onClick={() => {
                      if (!log.restDayNote) {
                        persistLog(
                          { ...log, didExercise: false, restDayNote: 'วันพักผ่อน (Rest Day)' },
                          'บันทึกเป็นวันพักผ่อนแล้ว'
                        );
                      } else {
                        persistLog({ ...log, restDayNote: undefined });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                      log.restDayNote
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {log.restDayNote ? '✓ วันพักผ่อน (กดเพื่อยกเลิก)' : 'ตั้งเป็นวันพักผ่อน'}
                  </button>
                </div>

                {log.restDayNote ? (
                  <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
                    วันนี้บันทึกเป็น <strong>{log.restDayNote}</strong> แล้ว — การพักฟื้นกล้ามเนื้อก็สำคัญไม่แพ้การฝึกครับ!
                  </div>
                ) : (
                  <form onSubmit={handleAddExercise} className="space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <PastelSelect
                        label="1. ประเภทการออกกำลังกาย"
                        value={exCategory}
                        onChange={(cat) => {
                          setExCategory(cat);
                          setSelectedMoves([]);
                        }}
                        options={WORKOUT_CATEGORIES.map((c) => ({ value: c, label: c }))}
                      />
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                          ระดับความหนัก (ช่วยคำนวณแคล)
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#EEF4FF]">
                          {[
                            { id: 'light', label: 'เบา' },
                            { id: 'moderate', label: 'ปานกลาง' },
                            { id: 'hard', label: 'หนัก' },
                          ].map((lv) => (
                            <button
                              key={lv.id}
                              type="button"
                              onClick={() => setExIntensity(lv.id as 'light' | 'moderate' | 'hard')}
                              className={`py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                exIntensity === lv.id
                                  ? 'bg-[#4B7BF5] text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-white/60'
                              }`}
                            >
                              {lv.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 1-Tap Selectable Exercise Moves */}
                    <div className="p-3.5 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF]">
                      <p className="text-[11px] font-bold text-[#3563E9] mb-2">
                        2. แตะเลือกท่าที่เล่นได้ง่ายๆ (เลือกได้หลายท่า — นับจำนวนท่าให้อัตโนมัติ):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(EXERCISE_MOVES_BY_CATEGORY[exCategory] || []).map((move) => {
                          const picked = selectedMoves.includes(move);
                          return (
                            <button
                              key={move}
                              type="button"
                              onClick={() => toggleExerciseMove(move)}
                              className={`px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                                picked
                                  ? 'bg-[#4B7BF5] text-white border-[#4B7BF5] shadow-2xs'
                                  : 'bg-white text-slate-700 border-[#DCEAFF] hover:bg-[#EEF4FF]'
                              }`}
                            >
                              {picked ? '✓ ' : '+ '}
                              {move}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <PastelInput
                      label="ชื่อการออกกำลังกาย / ท่าที่เล่น *"
                      required
                      placeholder="แตะเลือกท่าด้านบน หรือพิมพ์เองได้เลย"
                      value={exName}
                      onChange={setExName}
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <PastelNumberPicker
                        label="จำนวนท่า"
                        unit="ท่า"
                        min={1}
                        max={20}
                        step={1}
                        showSlider={false}
                        value={exCount}
                        onChange={setExCount}
                      />
                      <PastelInput
                        label="จำนวนเซ็ต / รายละเอียด"
                        placeholder="เช่น 3 เซ็ต x 12 ครั้ง"
                        value={exSets}
                        onChange={setExSets}
                      />
                    </div>

                    <PastelNumberPicker
                      label="ระยะเวลาที่ออกกำลังกาย"
                      unit="นาที"
                      min={5}
                      max={180}
                      step={5}
                      showSlider={false}
                      value={exDuration}
                      onChange={setExDuration}
                      presets={[15, 30, 45, 60]}
                    />

                    <div>
                      <PastelNumberPicker
                        label={`แคลอรี่เผาผลาญโดยประมาณ (คำนวณอัตโนมัติจาก นน. ${user?.weightKg || 65} กก.)`}
                        unit="kcal"
                        min={20}
                        max={1200}
                        step={20}
                        value={exCalories}
                        onChange={setExCalories}
                      />
                      <p className="text-[11px] text-[#4B7BF5] mt-1 px-1">
                        ✨ ไม่ต้องใส่นาฬิกาก็รู้แคลอรี่ได้ ระบบคำนวณให้ตามสูตร MET (ปรับแก้เองได้ถ้ามีนาฬิกา)
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                        โน้ตเพิ่มเติม (ไม่บังคับ)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="เช่น เพิ่มน้ำหนักดัมเบลได้ 2 กก."
                        value={exNotes}
                        onChange={(e) => setExNotes(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-2xl bg-[#F6F9FF] border border-[#DCEAFF] focus:border-[#4B7BF5] focus:bg-white text-sm outline-none transition-all"
                      />
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-[#4B7BF5]/25 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> บันทึกการออกกำลังกาย
                    </motion.button>
                  </form>
                )}
              </div>

              <div className="lg:col-span-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  กิจกรรมที่บันทึกแล้ว ({log.exercises.length})
                </h3>

                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/70">
                  <p className="text-[11px] font-bold text-amber-800 flex items-center gap-1 mb-2">
                    <Zap className="w-3.5 h-3.5 text-amber-500" /> Template ยอดฮิต (กดเพิ่มทันที):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_WORKOUT_PRESETS.map((p) => (
                      <motion.button
                        key={p.name}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleQuickAddWorkout(p)}
                        className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-200 text-xs font-medium text-slate-800 cursor-pointer"
                      >
                        + {p.name} <span className="text-amber-700 font-bold">(-{p.caloriesBurned})</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {log.exercises.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/60 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    ยังไม่มีรายการออกกำลังกายในวันนี้
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {log.exercises.map((ex) => (
                      <div
                        key={ex.id}
                        className="p-4 rounded-2xl bg-white border border-slate-100 shadow-xs flex items-start justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-bold">
                              {ex.category}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                              {ex.exercisesCount} ท่า
                            </span>
                          </div>
                          <p className="text-sm font-bold text-slate-900">{ex.name}</p>
                          <p className="text-xs text-slate-500">
                            {ex.setsOrDuration} • {ex.durationMinutes} นาที • เผาผลาญ{' '}
                            <strong className="text-slate-800">{ex.caloriesBurned} kcal</strong>
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            const rem = log.exercises.filter((x) => x.id !== ex.id);
                            persistLog({ ...log, exercises: rem, didExercise: rem.length > 0 }, 'ลบรายการแล้ว');
                          }}
                          className="p-2 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ==================== TAB 2: WATER, SLEEP & IF TIMER ==================== */}
          {tab === 2 && (
            <motion.div
              key="t2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-5"
            >
              {/* Water Card */}
              <div className="p-5 rounded-3xl bg-gradient-to-br from-sky-50 to-cyan-50/70 border border-sky-200/80">
                <div className="flex items-center gap-2 mb-2">
                  <Droplets className="w-5 h-5 text-sky-500" />
                  <h4 className="font-bold text-slate-900">ติดตามการดื่มน้ำ</h4>
                </div>
                <div className="text-3xl font-bold text-sky-700 mb-1">
                  {log.waterMl.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    / {waterTarget.toLocaleString()} มล. ({Math.round(log.waterMl / 250)} แก้ว)
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-sky-200/60 overflow-hidden mb-4">
                  <motion.div
                    animate={{ width: `${Math.min(100, (log.waterMl / waterTarget) * 100)}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-500"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => persistLog({ ...log, waterMl: log.waterMl + 250 })}
                    className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold shadow-md shadow-sky-500/25 cursor-pointer"
                  >
                    +1 แก้ว (250 มล.)
                  </button>
                  <button
                    onClick={() => persistLog({ ...log, waterMl: log.waterMl + 500 })}
                    className="px-4 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
                  >
                    +1 ขวด (500 มล.)
                  </button>
                  <button
                    onClick={() => persistLog({ ...log, waterMl: Math.max(0, log.waterMl - 250) })}
                    className="px-3 py-2 rounded-xl bg-white/70 text-slate-500 text-xs font-semibold hover:bg-white cursor-pointer"
                  >
                    -250
                  </button>
                </div>
              </div>

              {/* Sleep & Mood Card */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200/80 space-y-3.5">
                <div className="flex items-center gap-2">
                  <Moon className="w-5 h-5 text-indigo-500" />
                  <h4 className="font-bold text-slate-900">การนอนหลับ & อารมณ์</h4>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">ชั่วโมงการนอน (ชม.)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    placeholder="เช่น 7.5"
                    value={log.sleepHours ?? ''}
                    onChange={(e) =>
                      persistLog({
                        ...log,
                        sleepHours: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 mb-1">คุณภาพการนอน</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => persistLog({ ...log, sleepQuality: star })}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            (log.sleepQuality || 0) >= star
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="block text-xs font-semibold text-slate-500 mb-1.5">ความรู้สึกวันนี้</span>
                  <div className="flex flex-wrap gap-1.5">
                    {MOOD_OPTIONS.map((m) => (
                      <button
                        key={m.value}
                        type="button"
                        onClick={() => persistLog({ ...log, mood: m.value })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          log.mood === m.value
                            ? 'bg-emerald-500 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <FastingTimerCard />
            </motion.div>
          )}

          {/* ==================== TAB 3: AI DAILY SUMMARY ==================== */}
          {tab === 3 && (
            <motion.div
              key="t3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[26px] bg-gradient-to-r from-[#DCEBFF] via-[#EEF5FF] to-[#F6F2FF] border border-white shadow-sm">
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/chibi-avo.jpg"
                    alt="Chibi Avo AI Coach"
                    className="w-14 h-14 rounded-2xl object-cover shadow-md border-2 border-white shrink-0"
                  />
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-800">สรุปสุขภาพประจำวันด้วย AI</h3>
                    <p className="text-xs text-slate-500">
                      วิเคราะห์จากอาหาร แคลอรี่ ออกกำลังกาย น้ำดื่ม และการนอนที่คุณกรอกในวันนี้
                    </p>
                  </div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  disabled={generatingSummary}
                  onClick={handleGenerateSummary}
                  className="px-5 py-3 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#4B7BF5]/25 cursor-pointer disabled:opacity-60 shrink-0"
                >
                  {generatingSummary ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  {generatingSummary
                    ? 'AI กำลังสรุป...'
                    : log.aiSummary
                    ? 'สรุปใหม่อีกครั้ง'
                    : 'ให้ AI สรุปผลวันนี้'}
                </motion.button>
              </div>

              {log.aiSummary ? (
                <div className="rounded-3xl bg-white border border-emerald-200 p-5 sm:p-7 shadow-lg space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
                        <CheckCircle2 className="w-3.5 h-3.5" /> บันทึกสรุปแล้ว — ขึ้นเช็กถูก ✓ บนปฏิทิน
                      </span>
                      <h4 className="text-xl font-bold text-slate-900">{log.aiSummary.headline}</h4>
                    </div>
                    <div className="px-5 py-3 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white text-center shadow-lg shadow-emerald-500/25">
                      <div className="text-3xl font-bold leading-none">{log.aiSummary.score}</div>
                      <div className="text-[11px] opacity-90 mt-1">คะแนนสุขภาพ</div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{log.aiSummary.overview}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/80">
                      <h5 className="text-xs font-bold text-emerald-800 mb-2">✅ จุดเด่นของวันนี้</h5>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {log.aiSummary.highlights.map((h, i) => (
                          <li key={i}>• {h}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80">
                      <h5 className="text-xs font-bold text-amber-800 mb-2">💡 สิ่งที่ปรับปรุงเพิ่มได้</h5>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {log.aiSummary.improvements.map((imp, i) => (
                          <li key={i}>• {imp}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-teal-950 text-xs sm:text-sm">
                    <strong>✨ คำแนะนำสำหรับวันพรุ่งนี้:</strong> {log.aiSummary.tomorrowTip}
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                  เมื่อบันทึกมื้ออาหารและออกกำลังกายของวันนี้แล้ว กดปุ่ม <strong>“ให้ AI สรุปผลวันนี้”</strong> ด้านบนเพื่อรับคะแนนสุขภาพและเช็กถูก ✓ บนปฏิทินครับ
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Toast message={toast.msg} type={toast.type} onClose={() => setToast((t) => ({ ...t, msg: null }))} />
    </AppShell>
  );
}

export default function DailyLogPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f3f7f6]">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <DailyLogContent />
    </Suspense>
  );
}
