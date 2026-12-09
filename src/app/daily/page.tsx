'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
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
  SlidersHorizontal,
  Wand2,
  MapPin,
  RefreshCw,
  AlertCircle,
  X,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import PastelDatePicker from '@/components/PastelDatePicker';
import PastelInput from '@/components/PastelInput';
import PastelModal, { scrollToInvalidField } from '@/components/PastelModal';
import PastelNumberPicker from '@/components/PastelNumberPicker';
import PastelSelect from '@/components/PastelSelect';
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
  getDailyGoalStatus,
  getTodayStr,
  getTotalCaloriesBurned,
  getTotalCaloriesIn,
  getTotalMacros,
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

type ActiveModal = 'meal' | 'exercise' | 'wellness' | 'suggest' | null;

interface SuggestedMealItem {
  name: string;
  portion: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sugarG: number;
  sodiumMg: number;
  whereToFind: string;
  reason: string;
}

const SUGGEST_PREFS = ['อะไรก็ได้', 'ของใน 7-11', 'ร้านตามสั่ง', 'โปรตีนสูง', 'เบาๆ แคลน้อย'];

function DailyLogContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [todayStr, setTodayStr] = useState('2026-01-01');
  const [date, setDate] = useState(() => searchParams.get('date') || '2026-01-01');
  const [log, setLog] = useState<DailyLog>(() => createEmptyDailyLog('2026-01-01'));
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toast, setToast] = useState<{ msg: string | null; type: 'success' | 'error' | 'info' }>({
    msg: null,
    type: 'success',
  });
  const aiSummarySectionRef = useRef<HTMLDivElement>(null);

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
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [analyzingMealByName, setAnalyzingMealByName] = useState(false);
  const [mealErrors, setMealErrors] = useState<{ name?: string; calories?: string }>({});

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
  const [exErrors, setExErrors] = useState<{ name?: string }>({});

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
        setExErrors({});
      } else {
        setExName('');
      }
      return next;
    });
  };

  // AI Summary
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [showFullOverview, setShowFullOverview] = useState(false);

  // AI "What to eat next?" Meal Suggestions
  const [suggestMealType, setSuggestMealType] = useState<MealType>('dinner');
  const [suggestPref, setSuggestPref] = useState('อะไรก็ได้');
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [suggestedMeals, setSuggestedMeals] = useState<SuggestedMealItem[]>([]);

  useEffect(() => {
    const tStr = getTodayStr();
    setTodayStr(tStr);
    const paramDate = searchParams.get('date');
    setDate(paramDate || tStr);
    const paramTab = searchParams.get('tab');
    if (paramTab === '0') {
      setActiveModal('meal');
    } else if (paramTab === '1') {
      setActiveModal('exercise');
    } else if (paramTab === '2') {
      setActiveModal('wellness');
    } else if (paramTab === '3') {
      setTimeout(() => {
        aiSummarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 250);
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
    setMealErrors({});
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
    setPhotoError(null);
    try {
      const { dataUrl, base64, mimeType } = await compressImageFile(file, 720, 0.78);
      setPhotoPreview(dataUrl);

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

      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType, hint: photoHint }),
      });
      const rawText = await res.text();
      let raw: Record<string, unknown> | null = null;
      try {
        raw = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        raw = null;
      }
      if (!res.ok || !raw) {
        const errMsg =
          typeof raw?.error === 'string'
            ? raw.error
            : res.status === 504
              ? 'AI ใช้เวลาประมวลผลนานเกินไป (Timeout) กรุณาลองใหม่อีกครั้งครับ'
              : 'AI ไม่สามารถวิเคราะห์รูปภาพได้ กรุณาลองใหม่หรือกรอกเองครับ';
        throw new Error(errMsg);
      }
      const data = raw as unknown as FoodAnalysisResult;
      setMealName(data.name);
      setMealCalories(String(data.calories));
      setMealProtein(String(data.proteinG));
      setMealCarbs(String(data.carbsG));
      setMealFat(String(data.fatG));
      setMealSugar(data.sugarG !== undefined ? String(data.sugarG) : '');
      setMealSodium(data.sodiumMg !== undefined ? String(data.sodiumMg) : '');
      setMealPortion(data.portion || '');
      setMealErrors({});
      setAiFoodTip(data.healthTip || null);
      setPhotoError(null);
      setToast({ msg: 'AI วิเคราะห์รูปอาหารเสร็จแล้ว! ตรวจสอบแล้วกดบันทึกได้เลยครับ', type: 'info' });
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'ไม่สามารถวิเคราะห์รูปภาพได้ กรุณาลองใหม่';
      setPhotoError(errMsg);
      setToast({
        msg: errMsg,
        type: 'error',
      });
    } finally {
      setAnalyzingPhoto(false);
      e.target.value = '';
    }
  };

  const handleAnalyzeMealByName = async () => {
    const trimmed = mealName.trim();
    if (!trimmed) {
      setMealErrors((prev) => ({ ...prev, name: 'กรุณาพิมพ์ชื่อเมนูก่อนให้ AI ช่วยคำนวณ' }));
      scrollToInvalidField('daily-meal-name');
      return;
    }

    // Check DB cache first (0 AI cost)
    const key = normalizeFoodKey(trimmed);
    const cached = foodLibrary.find((f) => f.id === key || normalizeFoodKey(f.name) === key);
    if (cached) {
      applySavedFoodToForm(cached);
      setPhotoError(null);
      setToast({
        msg: `พบ "${cached.name}" ในฐานข้อมูลแล้ว ดึงค่าเดิมมาเติมให้ทันที! ⚡`,
        type: 'info',
      });
      return;
    }

    setAnalyzingMealByName(true);
    setPhotoError(null);
    setAiFoodTip(null);
    setShowSuggestions(false);
    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          foodName: trimmed,
          hint: photoHint.trim() || undefined,
          mode: 'text',
        }),
      });
      const rawText = await res.text();
      let raw: Record<string, unknown> | null = null;
      try {
        raw = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        raw = null;
      }
      if (!res.ok || !raw) {
        const errMsg =
          typeof raw?.error === 'string'
            ? raw.error
            : res.status === 504
              ? 'AI ใช้เวลาประมวลผลนานเกินไป (Timeout) กรุณาลองใหม่อีกครั้งครับ'
              : 'AI ไม่สามารถประมาณสารอาหารจากชื่อนี้ได้ กรุณาลองใหม่หรือกรอกเองครับ';
        throw new Error(errMsg);
      }
      const data = raw as unknown as FoodAnalysisResult;
      setMealCalories(String(data.calories));
      setMealProtein(String(data.proteinG));
      setMealCarbs(String(data.carbsG));
      setMealFat(String(data.fatG));
      setMealSugar(data.sugarG !== undefined ? String(data.sugarG) : '');
      setMealSodium(data.sodiumMg !== undefined ? String(data.sodiumMg) : '');
      setMealPortion(data.portion || '');
      setMealErrors({});
      setAiFoodTip(data.healthTip || null);
      setToast({
        msg: 'AI เติมแคลอรี่และสารอาหารจากชื่อเรียบร้อย! ตรวจสอบแล้วกดบันทึกได้เลยครับ',
        type: 'info',
      });
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'ไม่สามารถให้ AI เติมข้อมูลได้ กรุณาลองใหม่';
      setPhotoError(errMsg);
      setToast({ msg: errMsg, type: 'error' });
    } finally {
      setAnalyzingMealByName(false);
    }
  };

  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; calories?: string } = {};
    if (!mealName.trim()) {
      nextErrors.name = 'กรุณาระบุชื่อเมนูอาหาร';
    }
    if (mealCalories.trim() === '' || Number(mealCalories) < 0 || Number.isNaN(Number(mealCalories))) {
      nextErrors.calories = 'กรุณาระบุแคลอรี่ (kcal)';
    }

    if (Object.keys(nextErrors).length > 0) {
      setMealErrors(nextErrors);
      const firstId = nextErrors.name ? 'daily-meal-name' : 'daily-meal-calories';
      scrollToInvalidField(firstId);
      setToast({ msg: 'กรุณากรอกข้อมูลในช่องสีแดงให้ครบก่อนบันทึกครับ', type: 'error' });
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
        .catch(() => {});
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
    setMealErrors({});
    setShowSuggestions(false);
    setActiveModal(null);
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
      setExErrors({ name: 'กรุณาแตะเลือกท่าที่เล่น หรือพิมพ์ชื่อการออกกำลังกาย' });
      scrollToInvalidField('daily-ex-name');
      setToast({ msg: 'กรุณาระบุชื่อการออกกำลังกายในช่องสีแดงครับ', type: 'error' });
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
    setExErrors({});
    setActiveModal(null);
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

  const hasAnyDailyData =
    log.meals.length > 0 ||
    log.exercises.length > 0 ||
    Boolean(log.restDayNote) ||
    log.waterMl > 0 ||
    Boolean(log.sleepHours);

  const handleGenerateSummary = async () => {
    if (!user || !hasAnyDailyData) return;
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
      setTimeout(() => {
        aiSummarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    } catch {
      setToast({ msg: 'เกิดข้อผิดพลาดในการสร้างสรุปรายวัน', type: 'error' });
    } finally {
      setGeneratingSummary(false);
    }
  };

  const fetchMealSuggestions = async (
    targetMealType: MealType = suggestMealType,
    targetPref: string = suggestPref
  ) => {
    setLoadingSuggest(true);
    try {
      const remCal = Math.max(150, (user?.dailyCalorieTarget || 2000) - getTotalCaloriesIn(log));
      const targetProtein = user?.aiHealthPlan?.recommendedProteinG || Math.round((user?.weightKg || 65) * 1.4);
      const curMacros = getTotalMacros(log);
      const remProtein = Math.max(10, targetProtein - curMacros.proteinG);
      const remSugar = Math.max(0, 24 - curMacros.sugarG);

      const res = await fetch('/api/suggest-meals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          remainingCalories: remCal,
          remainingProteinG: remProtein,
          remainingSugarG: remSugar,
          mealTypeLabel: MEAL_TYPE_LABELS[targetMealType],
          preference: targetPref,
          goal: user?.goal || 'lose',
          recentMeals: log.meals.map((m) => m.name),
        }),
      });
      if (!res.ok) throw new Error('แนะนำเมนูไม่สำเร็จ');
      const data = await res.json();
      setSuggestedMeals(Array.isArray(data.suggestions) ? data.suggestions : []);
    } catch {
      setToast({ msg: 'ไม่สามารถดึงเมนูแนะนำได้ กรุณาลองใหม่', type: 'error' });
    } finally {
      setLoadingSuggest(false);
    }
  };

  const openSuggestModal = () => {
    const hour = new Date().getHours();
    const defaultType: MealType = hour < 11 ? 'breakfast' : hour < 15 ? 'lunch' : hour < 21 ? 'dinner' : 'snack';
    setSuggestMealType(defaultType);
    setActiveModal('suggest');
    fetchMealSuggestions(defaultType, suggestPref);
  };

  const handleLogSuggestedMeal = async (item: SuggestedMealItem) => {
    const newMeal: MealEntry = {
      id: generateId(),
      name: item.name,
      mealType: suggestMealType,
      calories: item.calories,
      proteinG: item.proteinG,
      carbsG: item.carbsG,
      fatG: item.fatG,
      sugarG: item.sugarG,
      sodiumMg: item.sodiumMg,
      portion: item.portion,
      aiAnalyzed: true,
      createdAt: new Date().toISOString(),
    };
    await persistLog(
      { ...log, meals: [...log.meals, newMeal] },
      `เพิ่ม "${item.name}" (${item.calories} kcal) แล้ว! 🍽️`
    );
    setActiveModal(null);
  };

  const calTarget = user?.dailyCalorieTarget || 2000;
  const waterTarget = user?.dailyWaterTargetMl || 2000;
  const calIn = getTotalCaloriesIn(log);
  const calBurned = getTotalCaloriesBurned(log);
  const macros = getTotalMacros(log);
  const goalStatus = getDailyGoalStatus(log, user);
  const isOver = goalStatus.calOver;
  const complete = goalStatus.allDone;

  return (
    <AppShell>
      {/* Top Date Switcher */}
      <div className="glass-card rounded-3xl p-4 sm:p-5 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
              complete ? 'bg-emerald-100 text-emerald-800' : 'bg-[#EEF4FF] text-[#3563E9]'
            }`}
          >
            {complete && <CheckCircle2 className="w-3.5 h-3.5" />}
            {complete ? 'ครบ 3 เป้า ✓' : `${goalStatus.completedCount}/3 เป้าขั้นต่ำ`}
          </span>
        </div>
      </div>

      {/* Live Calorie & Sugar Status Card */}
      <div
        className={`glass-card rounded-3xl p-5 mb-4 border-2 ${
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

        {/* 3 Minimum Daily Goals Checklist Strip */}
        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2">
          <div
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 text-center ${
              goalStatus.calOver
                ? 'bg-[#FFF3F5] text-[#C94160]'
                : goalStatus.foodOk
                ? 'bg-[#EFFBF5] text-[#0F825C]'
                : 'bg-slate-50 text-slate-500'
            }`}
          >
            <Utensils className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {goalStatus.calOver
                ? 'แคลเกิน Max'
                : goalStatus.foodOk
                ? 'อาหาร ✓'
                : `≥${goalStatus.minCal.toLocaleString()} kcal`}
            </span>
          </div>
          <div
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 text-center ${
              goalStatus.exerciseOk ? 'bg-[#FFF8EA] text-[#B86A14]' : 'bg-slate-50 text-slate-500'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {goalStatus.exerciseOk ? 'ออกกำลัง ✓' : `≥${goalStatus.minExerciseMin} น.`}
            </span>
          </div>
          <div
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 text-center ${
              goalStatus.waterOk ? 'bg-[#ECFAFF] text-[#0B77B5]' : 'bg-slate-50 text-slate-500'
            }`}
          >
            <Droplets className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {goalStatus.waterOk ? 'น้ำดื่ม ✓' : `≥${goalStatus.minWaterMl.toLocaleString()} มล.`}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Log Bar — 3 Uniform Soft-Pastel Add Cards */}
      <div className="mb-5 space-y-2.5">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => {
              setMealErrors({});
              setActiveModal('meal');
            }}
            className="p-3 sm:p-3.5 rounded-2xl bg-white hover:bg-[#F4F8FF] border border-[#DCEAFF] shadow-xs flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-3 text-center sm:text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#E8F1FF] text-[#4B7BF5] flex items-center justify-center shrink-0">
              <Utensils className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-800 leading-tight">+ มื้ออาหาร</p>
              <p className="hidden sm:block text-[11px] text-slate-400 mt-0.5 truncate">ถ่ายรูป AI / กรอกเอง</p>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => {
              setExErrors({});
              setActiveModal('exercise');
            }}
            className="p-3 sm:p-3.5 rounded-2xl bg-white hover:bg-[#FFFBF2] border border-[#F6E2BD] shadow-xs flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-3 text-center sm:text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FEF1D6] text-[#C27816] flex items-center justify-center shrink-0">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-800 leading-tight">+ ออกกำลัง</p>
              <p className="hidden sm:block text-[11px] text-slate-400 mt-0.5 truncate">เลือกท่า / คำนวณ MET</p>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setActiveModal('wellness')}
            className="p-3 sm:p-3.5 rounded-2xl bg-white hover:bg-[#F2FBFF] border border-[#CDEEFF] shadow-xs flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-3 text-center sm:text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#DFF4FF] text-[#0B77B5] flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-slate-800 leading-tight">+ น้ำ &amp; นอน</p>
              <p className="hidden sm:block text-[11px] text-slate-400 mt-0.5 truncate">
                {log.waterMl.toLocaleString()} มล. {log.sleepHours ? `• นอน ${log.sleepHours} ชม.` : ''}
              </p>
            </div>
          </motion.button>
        </div>

        {/* Standalone AI Summary CTA Banner — Clearly Separated from Data Logging */}
        <motion.button
          whileHover={hasAnyDailyData || log.aiSummary ? { y: -1 } : undefined}
          whileTap={hasAnyDailyData || log.aiSummary ? { scale: 0.99 } : undefined}
          type="button"
          disabled={generatingSummary || (!hasAnyDailyData && !log.aiSummary)}
          onClick={() => {
            if (log.aiSummary) {
              aiSummarySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              return;
            }
            handleGenerateSummary();
          }}
          className={`w-full px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all ${
            !hasAnyDailyData && !log.aiSummary
              ? 'bg-slate-100/90 border-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-[#4B7BF5] via-[#6678F6] to-[#8874F5] border-transparent text-white shadow-md shadow-[#4B7BF5]/20 cursor-pointer disabled:opacity-60'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                !hasAnyDailyData && !log.aiSummary ? 'bg-slate-200/80 text-slate-400' : 'bg-white/20 text-white'
              }`}
            >
              {generatingSummary ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold leading-tight truncate">
                {generatingSummary
                  ? 'AI กำลังวิเคราะห์สุขภาพวันนี้...'
                  : log.aiSummary
                  ? `AI สรุปสุขภาพวันนี้แล้ว (${log.aiSummary.score}/100 คะแนน)`
                  : 'ให้ AI สรุปสุขภาพประจำวันนี้'}
              </p>
              <p
                className={`text-[11px] truncate ${
                  !hasAnyDailyData && !log.aiSummary ? 'text-slate-400' : 'text-white/85'
                }`}
              >
                {!hasAnyDailyData && !log.aiSummary
                  ? 'กรอกอาหาร ออกกำลังกาย หรือน้ำดื่มอย่างน้อย 1 อย่างก่อนสรุป'
                  : log.aiSummary
                  ? 'แตะเพื่อเลื่อนลงไปดูรายละเอียดคำแนะนำจาก AI'
                  : 'วิเคราะห์แคลอรี่ น้ำตาล โซเดียม และคำแนะนำสำหรับวันพรุ่งนี้'}
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold shrink-0 ${
              !hasAnyDailyData && !log.aiSummary
                ? 'bg-white/70 text-slate-400'
                : 'bg-white/20 text-white'
            }`}
          >
            {!hasAnyDailyData && !log.aiSummary ? 'รอข้อมูล' : log.aiSummary ? 'ดูผลสรุป' : 'สรุปเลย ✨'}
          </span>
        </motion.button>
      </div>

      {/* Main Content Grid — All Today's Records at a Glance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
        {/* Meals Card */}
        <section className="lg:col-span-7 glass-card rounded-[28px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-[#4B7BF5]" />
              <h2 className="text-base font-bold text-slate-900">
                รายการอาหารวันนี้ ({log.meals.length} มื้อ)
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={openSuggestModal}
                className="px-2.5 py-1.5 rounded-xl bg-[#F4EEFF] hover:bg-[#EAE0FF] text-[#6D47D8] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Wand2 className="w-3.5 h-3.5 shrink-0" /> กินอะไรดี?
              </button>
              <button
                type="button"
                onClick={() => router.push('/foods')}
                className="px-2.5 py-1.5 rounded-xl bg-[#EEF4FF] hover:bg-[#DCEAFF] text-[#3563E9] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ScanBarcode className="w-3.5 h-3.5 shrink-0" /> สแกนฉลาก
              </button>
              <button
                type="button"
                onClick={handleCopyYesterdayMeals}
                className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> เมื่อวาน
              </button>
              <button
                type="button"
                onClick={() => {
                  setMealErrors({});
                  setActiveModal('meal');
                }}
                className="px-3 py-1.5 rounded-xl bg-[#4B7BF5] hover:bg-[#3B68E0] text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" /> เพิ่มอาหาร
              </button>
            </div>
          </div>

          {/* Shared Food Library 1-Click Chips */}
          {foodLibrary.length > 0 && (
            <div className="p-3 rounded-2xl bg-[#F1F6FF] border border-[#DCEAFF]">
              <p className="text-[11px] font-bold text-[#3563E9] flex items-center gap-1 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-[#4B7BF5]" /> เมนูจากฐานข้อมูล (แตะเพื่อเพิ่มทันที):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {foodLibrary.slice(0, 6).map((item) => (
                  <motion.button
                    key={item.id}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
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
          <div className="p-3 rounded-2xl bg-slate-50/90 border border-slate-200/70">
            <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1 mb-2">
              <Zap className="w-3.5 h-3.5 text-amber-500" /> เพิ่มเมนูด่วนใน 1 คลิก:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_FOOD_PRESETS.map((p) => (
                <motion.button
                  key={p.name}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleQuickAddFood(p)}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
                >
                  + {p.name} <span className="text-emerald-700 font-bold">({p.calories})</span>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Logged Meals List */}
          {log.meals.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#F6F9FF] border border-dashed border-[#D3E3FF] text-center space-y-2">
              <p className="text-xs text-slate-500">
                ยังไม่มีรายการอาหารในวันนี้ กดปุ่ม <strong>“+ เพิ่มอาหาร”</strong> เพื่อเปิดหน้าต่างบันทึกหรือถ่ายรูปให้ AI คำนวณได้เลยครับ
              </p>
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
        </section>

        {/* Right Column: Exercise + Water/Sleep Quick Card */}
        <div className="lg:col-span-5 space-y-5">
          {/* Exercise Card */}
          <section className="glass-card rounded-[28px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Dumbbell className="w-5 h-5 text-[#D97706]" />
                <h2 className="text-base font-bold text-slate-900">
                  ออกกำลังกาย ({log.exercises.length})
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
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
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    log.restDayNote
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {log.restDayNote ? '✓ วันพักผ่อน' : 'วันพักผ่อน'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExErrors({});
                    setActiveModal('exercise');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" /> เพิ่มกิจกรรม
                </button>
              </div>
            </div>

            {log.restDayNote ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                วันนี้บันทึกเป็น <strong>{log.restDayNote}</strong> แล้ว — การพักฟื้นกล้ามเนื้อก็สำคัญไม่แพ้การฝึกครับ!
              </div>
            ) : (
              <>
                <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/70">
                  <p className="text-[11px] font-bold text-amber-800 flex items-center gap-1 mb-2">
                    <Zap className="w-3.5 h-3.5 text-amber-500" /> Template ยอดฮิต (กดเพิ่มทันที):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_WORKOUT_PRESETS.slice(0, 4).map((p) => (
                      <motion.button
                        key={p.name}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleQuickAddWorkout(p)}
                        className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-200 text-xs font-medium text-slate-800 cursor-pointer"
                      >
                        + {p.name} <span className="text-amber-700 font-bold">(-{p.caloriesBurned})</span>
                      </motion.button>
                    ))}
                  </div>
                </div>

                {log.exercises.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-white/70 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    ยังไม่มีรายการออกกำลังกาย กดปุ่ม <strong>“+ เพิ่มกิจกรรม”</strong> หรือเลือก Template ด้านบนได้เลยครับ
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {log.exercises.map((ex) => (
                      <div
                        key={ex.id}
                        className="p-3.5 rounded-2xl bg-white border border-slate-100 shadow-xs flex items-start justify-between gap-3"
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
              </>
            )}
          </section>

          {/* Compact Water & Sleep Summary Card */}
          <section className="glass-card rounded-[28px] p-5 space-y-3.5 bg-gradient-to-br from-[#F0FAFF] to-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Droplets className="w-5 h-5 text-sky-500 shrink-0" />
                <h2 className="text-base font-bold text-slate-900 leading-snug">น้ำดื่ม &amp; การนอน</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal('wellness')}
                className="px-3 py-1.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-50 text-sky-700 text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" /> แก้ไข / การนอน
              </button>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-1">
                <span className="text-xl font-bold text-sky-700">
                  {log.waterMl.toLocaleString()}{' '}
                  <span className="text-xs font-medium text-slate-500">/ {waterTarget.toLocaleString()} มล.</span>
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {log.sleepHours ? `😴 นอน ${log.sleepHours} ชม.` : 'ยังไม่กรอกการนอน'}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-sky-100 overflow-hidden mb-3">
                <motion.div
                  animate={{ width: `${Math.min(100, (log.waterMl / waterTarget) * 100)}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-500"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => persistLog({ ...log, waterMl: log.waterMl + 250 })}
                  className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
                >
                  +1 แก้ว (250 มล.)
                </button>
                <button
                  type="button"
                  onClick={() => persistLog({ ...log, waterMl: log.waterMl + 500 })}
                  className="px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-sky-50 cursor-pointer"
                >
                  +1 ขวด (500 มล.)
                </button>
                <button
                  type="button"
                  onClick={() => persistLog({ ...log, waterMl: Math.max(0, log.waterMl - 250) })}
                  className="px-3 py-2 rounded-xl bg-white/80 text-slate-500 text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-white cursor-pointer"
                >
                  -250
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* AI Daily Summary Section */}
      <section ref={aiSummarySectionRef} className="glass-card rounded-[28px] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[22px] bg-gradient-to-r from-[#DCEBFF] via-[#EEF5FF] to-[#F6F2FF] border border-white shadow-xs">
          <div className="flex items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/chibi-avo.jpg"
              alt="Chibi Avo AI Coach"
              className="w-14 h-14 rounded-2xl object-cover shadow-md border-2 border-white shrink-0"
            />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-800">สรุปสุขภาพประจำวันด้วย AI</h3>
              <p className="text-xs text-slate-500">
                วิเคราะห์จากอาหาร แคลอรี่ น้ำตาล โซเดียม ออกกำลังกาย น้ำดื่ม และการนอนของวันนี้
              </p>
            </div>
          </div>
          <motion.button
            whileHover={hasAnyDailyData ? { scale: 1.03 } : undefined}
            whileTap={hasAnyDailyData ? { scale: 0.96 } : undefined}
            disabled={generatingSummary || !hasAnyDailyData}
            onClick={handleGenerateSummary}
            className={`px-5 py-3 rounded-full font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all ${
              !hasAnyDailyData
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white shadow-lg shadow-[#4B7BF5]/25 cursor-pointer disabled:opacity-60'
            }`}
          >
            {generatingSummary ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {!hasAnyDailyData
              ? 'กรอกข้อมูลก่อนสรุป'
              : generatingSummary
              ? 'AI กำลังสรุป...'
              : log.aiSummary
              ? 'สรุปใหม่อีกครั้ง'
              : 'ให้ AI สรุปผลวันนี้'}
          </motion.button>
        </div>

        {log.aiSummary ? (
          <div className="rounded-3xl bg-white border border-[#DCEAFF] p-5 sm:p-6 shadow-xs space-y-5">
            {/* Top Scorecard: SVG Score Gauge + Headline */}
            <div className="flex flex-col sm:flex-row items-center gap-4">
              {(() => {
                const score = Math.max(0, Math.min(100, log.aiSummary.score || 0));
                const r = 34;
                const circ = 2 * Math.PI * r;
                const offset = circ - (score / 100) * circ;
                const grade =
                  score >= 85
                    ? { label: 'ดีเยี่ยม 🌟', color: '#22C58B', bg: 'bg-[#E1F7EC] text-[#0F825C]' }
                    : score >= 70
                    ? { label: 'ดีมาก 👍', color: '#4B7BF5', bg: 'bg-[#EEF4FF] text-[#3563E9]' }
                    : score >= 50
                    ? { label: 'พอใช้ 💪', color: '#F59E0B', bg: 'bg-[#FFF3DC] text-[#B86A14]' }
                    : { label: 'ลุยต่อ ⚡', color: '#F43F5E', bg: 'bg-[#FFE7EC] text-[#C94160]' };
                return (
                  <>
                    <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                      <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80">
                        <circle cx="40" cy="40" r={r} fill="none" stroke="#EDF2FA" strokeWidth="7" />
                        <circle
                          cx="40"
                          cy="40"
                          r={r}
                          fill="none"
                          stroke={grade.color}
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={offset}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold text-slate-900 leading-none">{score}</span>
                        <span className="text-[10px] text-slate-400 font-semibold">/ 100</span>
                      </div>
                    </div>
                    <div className="flex-1 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 mb-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${grade.bg}`}>
                          {grade.label}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                          เป้าขั้นต่ำ {goalStatus.completedCount}/3
                        </span>
                      </div>
                      <h4 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                        {log.aiSummary.headline}
                      </h4>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* 3 Visual Progress Bars (Calories / Sugar / Water) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF]">
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span className="text-slate-600">แคลอรี่</span>
                  <span className={isOver ? 'text-rose-600' : 'text-[#3563E9]'}>
                    {calIn.toLocaleString()} / {calTarget.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, (calIn / calTarget) * 100)}%` }}
                    className={`h-full rounded-full ${isOver ? 'bg-rose-400' : 'bg-[#4B7BF5]'}`}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span className="text-slate-600">น้ำตาล (WHO)</span>
                  <span className={macros.sugarG > 24 ? 'text-rose-600' : 'text-[#6D47D8]'}>
                    {macros.sugarG} / 24 ก.
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, (macros.sugarG / 24) * 100)}%` }}
                    className={`h-full rounded-full ${macros.sugarG > 24 ? 'bg-rose-400' : 'bg-[#8B6FF7]'}`}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span className="text-slate-600">น้ำดื่ม</span>
                  <span className="text-[#0B77B5]">
                    {log.waterMl.toLocaleString()} / {waterTarget.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, (log.waterMl / waterTarget) * 100)}%` }}
                    className="h-full rounded-full bg-sky-400"
                  />
                </div>
              </div>
            </div>

            {/* Scannable Highlights & Improvements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9]">
                <h5 className="text-xs font-bold text-[#0F825C] mb-2">✅ จุดเด่นวันนี้</h5>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {log.aiSummary.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FFF9ED] border border-[#F8DFB1]">
                <h5 className="text-xs font-bold text-[#B86A14] mb-2">⚡ ปรับเพิ่มได้</h5>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {log.aiSummary.improvements.map((imp, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Short Tomorrow Tip */}
            <div className="p-3.5 rounded-2xl bg-[#EEF4FF] border border-[#DCEAFF] text-[#2E5AAC] text-xs flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#4B7BF5] shrink-0 mt-0.5" />
              <div>
                <strong>ทิปส์พรุ่งนี้:</strong> {log.aiSummary.tomorrowTip}
              </div>
            </div>

            {/* Collapsible Full Text Overview */}
            {log.aiSummary.overview && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowFullOverview((s) => !s)}
                  className="text-[11px] font-semibold text-slate-400 hover:text-[#4B7BF5] cursor-pointer"
                >
                  {showFullOverview ? 'ซ่อนบทวิเคราะห์แบบข้อความ ▲' : 'อ่านบทวิเคราะห์แบบละเอียด ▼'}
                </button>
                {showFullOverview && (
                  <p className="mt-2 p-3 rounded-2xl bg-[#F6F9FF] text-xs text-slate-600 leading-relaxed border border-[#E6EEFF]">
                    {log.aiSummary.overview}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">
            เมื่อบันทึกมื้ออาหารและออกกำลังกายของวันนี้แล้ว กดปุ่ม <strong>“ให้ AI สรุปผลวันนี้”</strong> เพื่อรับคะแนนสุขภาพและเช็กถูก ✓ บนปฏิทินครับ
          </div>
        )}
      </section>

      {/* ==================== MODAL 1: ADD MEAL + PHOTO AI ==================== */}
      <PastelModal
        open={activeModal === 'meal'}
        onClose={() => setActiveModal(null)}
        title="เพิ่มมื้ออาหาร"
        subtitle="ถ่ายรูปให้ AI คำนวณ หรือเลือกจากคลัง DB ของคุณ"
        icon={<Utensils className="w-5 h-5" />}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {/* AI Camera Scanner Card */}
          <div className="relative rounded-3xl overflow-hidden border-2 border-dashed border-emerald-400/80 bg-gradient-to-br from-emerald-50/80 to-teal-50/50 p-3.5">
            {photoPreview && (
              <div className="relative rounded-2xl overflow-hidden mb-3 aspect-[16/9] bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="Food preview"
                  className={`w-full h-full object-cover transition-all ${analyzingPhoto ? 'opacity-60 scale-105' : 'opacity-100'}`}
                />
                {analyzingPhoto && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-xs text-white">
                    <Loader2 className="w-7 h-7 animate-spin text-emerald-400 mb-1.5" />
                    <span className="text-xs font-bold">AI กำลังสแกนและคำนวณแคลอรี่...</span>
                  </div>
                )}
              </div>
            )}

            <div className="mb-2.5">
              <PastelInput
                placeholder="คำใบ้เพิ่มเติมให้ AI (ไม่บังคับ) เช่น ไม่ใส่น้ำตาล, ข้าวครึ่งทัพพี"
                value={photoHint}
                onChange={setPhotoHint}
                className="bg-white text-xs"
              />
            </div>

            <label className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white font-semibold text-sm shadow-md shadow-[#4B7BF5]/20 flex items-center justify-center gap-2 cursor-pointer hover:opacity-95 transition-opacity">
              {analyzingPhoto ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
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

          {photoError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-[#FFF3F5] border border-[#FCD6DF] text-[#B83250] text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-0.5">
                <p className="font-bold text-rose-700">AI วิเคราะห์รูปภาพไม่สำเร็จ</p>
                <p className="leading-relaxed">{photoError}</p>
                <p className="text-[11px] text-rose-500/90">
                  คุณสามารถลองอัปโหลดรูปใหม่อีกครั้ง หรือกรอกข้อมูลด้านล่างด้วยตนเองได้ทันทีครับ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoError(null)}
                aria-label="ปิดการแจ้งเตือน"
                className="p-1 rounded-lg hover:bg-rose-100/80 text-rose-400 hover:text-rose-600 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {aiFoodTip && (
            <div className="p-3 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <strong>คำแนะนำจาก AI:</strong> {aiFoodTip}
              </div>
            </div>
          )}

          <form onSubmit={handleAddMeal} noValidate className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div ref={foodComboRef} className="sm:col-span-2 relative">
                <PastelInput
                  id="daily-meal-name"
                  label="ชื่อเมนูอาหาร *"
                  placeholder="เช่น ข้าวอกไก่ย่าง (แตะเพื่อเลือกจากฐานข้อมูล)"
                  value={mealName}
                  error={mealErrors.name}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(v) => {
                    setMealName(v);
                    if (mealErrors.name) setMealErrors((prev) => ({ ...prev, name: undefined }));
                    setShowSuggestions(true);
                  }}
                />
                <button
                  type="button"
                  onClick={handleAnalyzeMealByName}
                  disabled={analyzingMealByName || analyzingPhoto || !mealName.trim()}
                  className={`mt-2 w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                    !mealName.trim()
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-[#F4EEFF] hover:bg-[#EAE0FF] border border-[#E1D4FF] text-[#6D47D8] cursor-pointer'
                  }`}
                >
                  {analyzingMealByName ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      AI กำลังคำนวณสารอาหารจากชื่อ...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      ให้ AI เติมแคลอรี่จากชื่อ (ไม่ต้องถ่ายรูป)
                    </>
                  )}
                </button>
                {showSuggestions && matchingLibraryFoods.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 z-40 rounded-2xl bg-white/95 backdrop-blur-xl border border-[#DCEAFF] shadow-xl overflow-hidden max-h-56 overflow-y-auto overscroll-contain touch-pan-y">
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
                        <span className="text-xs font-bold text-[#4B7BF5] shrink-0">{item.calories} kcal</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <PastelSelect
                label="มื้ออาหาร"
                value={mealType}
                onChange={(v) => setMealType(v as MealType)}
                options={Object.entries(MEAL_TYPE_LABELS).map(([k, v]) => ({ value: k, label: v }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <PastelInput
                id="daily-meal-calories"
                label="แคลอรี่ (kcal) *"
                type="number"
                placeholder="เช่น 450"
                value={mealCalories}
                error={mealErrors.calories}
                onChange={(v) => {
                  setMealCalories(v);
                  if (mealErrors.calories) setMealErrors((prev) => ({ ...prev, calories: undefined }));
                }}
              />
              <PastelInput
                label="ปริมาณ"
                placeholder="เช่น 1 จาน / 1 ชาม"
                value={mealPortion}
                onChange={setMealPortion}
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <PastelInput label="โปรตีน (ก.)" type="number" placeholder="0" value={mealProtein} onChange={setMealProtein} className="text-xs" />
              <PastelInput label="คาร์บ (ก.)" type="number" placeholder="0" value={mealCarbs} onChange={setMealCarbs} className="text-xs" />
              <PastelInput label="ไขมัน (ก.)" type="number" placeholder="0" value={mealFat} onChange={setMealFat} className="text-xs" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <PastelInput label="น้ำตาล (ก.)" type="number" placeholder="0 (แนะนำ ≤ 24 ก./วัน)" value={mealSugar} onChange={setMealSugar} className="text-xs" />
              <PastelInput label="โซเดียม (มก.)" type="number" placeholder="0 (ไม่บังคับ)" value={mealSodium} onChange={setMealSodium} className="text-xs" />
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
      </PastelModal>

      {/* ==================== MODAL 2: ADD EXERCISE ==================== */}
      <PastelModal
        open={activeModal === 'exercise'}
        onClose={() => setActiveModal(null)}
        title="บันทึกการออกกำลังกาย"
        subtitle="เลือกท่าที่เล่น ระบบคำนวณแคลอรี่อัตโนมัติตามสูตร MET"
        icon={<Dumbbell className="w-5 h-5" />}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleAddExercise} noValidate className="space-y-3.5">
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
            id="daily-ex-name"
            label="ชื่อการออกกำลังกาย / ท่าที่เล่น *"
            placeholder="แตะเลือกท่าด้านบน หรือพิมพ์เองได้เลย"
            value={exName}
            error={exErrors.name}
            onChange={(v) => {
              setExName(v);
              if (exErrors.name) setExErrors({});
            }}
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
              label={`แคลอรี่เผาผลาญโดยประมาณ (คำนวณจาก นน. ${user?.weightKg || 65} กก.)`}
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
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">โน้ตเพิ่มเติม (ไม่บังคับ)</label>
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
      </PastelModal>

      {/* ==================== MODAL 3: WATER, SLEEP & MOOD ==================== */}
      <PastelModal
        open={activeModal === 'wellness'}
        onClose={() => setActiveModal(null)}
        title="น้ำดื่ม, การนอนหลับ & อารมณ์"
        subtitle="อัปเดตข้อมูลสุขภาพประจำวันแบบเรียลไทม์"
        icon={<Droplets className="w-5 h-5" />}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {/* Water */}
          <div className="p-4 rounded-3xl bg-gradient-to-br from-sky-50 to-cyan-50/70 border border-sky-200/80">
            <div className="flex items-center gap-2 mb-2">
              <Droplets className="w-5 h-5 text-sky-500" />
              <h4 className="font-bold text-slate-900">ติดตามการดื่มน้ำ</h4>
            </div>
            <div className="text-2xl font-bold text-sky-700 mb-1">
              {log.waterMl.toLocaleString()}{' '}
              <span className="text-xs font-medium text-slate-500">
                / {waterTarget.toLocaleString()} มล. ({Math.round(log.waterMl / 250)} แก้ว)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-sky-200/60 overflow-hidden mb-3">
              <motion.div
                animate={{ width: `${Math.min(100, (log.waterMl / waterTarget) * 100)}%` }}
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-500"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => persistLog({ ...log, waterMl: log.waterMl + 250 })}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold shadow-sm cursor-pointer"
              >
                +1 แก้ว (250 มล.)
              </button>
              <button
                type="button"
                onClick={() => persistLog({ ...log, waterMl: log.waterMl + 500 })}
                className="px-4 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-semibold hover:bg-sky-50 cursor-pointer"
              >
                +1 ขวด (500 มล.)
              </button>
              <button
                type="button"
                onClick={() => persistLog({ ...log, waterMl: Math.max(0, log.waterMl - 250) })}
                className="px-3 py-2 rounded-xl bg-white/70 text-slate-500 text-xs font-semibold hover:bg-white cursor-pointer"
              >
                -250
              </button>
            </div>
          </div>

          {/* Sleep & Mood */}
          <div className="p-4 rounded-3xl bg-white border border-slate-200/80 space-y-3.5">
            <div className="flex items-center gap-2">
              <Moon className="w-5 h-5 text-indigo-500" />
              <h4 className="font-bold text-slate-900">การนอนหลับ &amp; อารมณ์</h4>
            </div>
            <PastelInput
              label="ชั่วโมงการนอน (ชม.)"
              type="number"
              step="0.5"
              min="0"
              max="24"
              placeholder="เช่น 7.5"
              value={log.sleepHours ?? ''}
              onChange={(val) =>
                persistLog({
                  ...log,
                  sleepHours: val ? Number(val) : undefined,
                })
              }
            />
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
                        (log.sleepQuality || 0) >= star ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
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
                        ? 'bg-[#4B7BF5] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </PastelModal>

      {/* ==================== MODAL 4: AI "WHAT TO EAT NEXT?" ==================== */}
      <PastelModal
        open={activeModal === 'suggest'}
        onClose={() => setActiveModal(null)}
        title="มื้อนี้กินอะไรดี?"
        subtitle="AI แนะนำ 3 เมนูไทยตามโควต้าแคลอรี่และโปรตีนที่เหลือของวันนี้"
        icon={<Wand2 className="w-5 h-5" />}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {/* Remaining Budget Strip */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF] text-center">
            <div>
              <p className="text-[10px] text-slate-400 font-semibold">แคลอรี่เหลือ</p>
              <p className="text-sm font-bold text-[#3563E9]">
                {Math.max(0, calTarget - calIn).toLocaleString()} kcal
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold">โปรตีนควรเพิ่ม</p>
              <p className="text-sm font-bold text-[#0F825C]">
                {Math.max(
                  0,
                  (user?.aiHealthPlan?.recommendedProteinG || Math.round((user?.weightKg || 65) * 1.4)) -
                    macros.proteinG
                )}{' '}
                ก.
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold">น้ำตาลเหลือ (WHO)</p>
              <p className={`text-sm font-bold ${macros.sugarG >= 24 ? 'text-rose-600' : 'text-[#6D47D8]'}`}>
                {Math.max(0, 24 - macros.sugarG)} ก.
              </p>
            </div>
          </div>

          {/* Meal Type & Preference Pills */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(MEAL_TYPE_LABELS) as [MealType, string][]).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setSuggestMealType(k);
                    fetchMealSuggestions(k, suggestPref);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    suggestMealType === k
                      ? 'bg-[#4B7BF5] text-white'
                      : 'bg-[#F1F6FF] text-slate-600 hover:bg-[#E4EEFF]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {SUGGEST_PREFS.map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => {
                    setSuggestPref(pref);
                    fetchMealSuggestions(suggestMealType, pref);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer border transition-colors ${
                    suggestPref === pref
                      ? 'bg-[#F4EEFF] border-[#C9B6FF] text-[#6D47D8]'
                      : 'bg-white border-[#E6EEFF] text-slate-500 hover:bg-[#F6F9FF]'
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>

          {/* Suggestions List */}
          {loadingSuggest ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="w-7 h-7 animate-spin text-[#4B7BF5]" />
              <span>AI กำลังคัดเลือกเมนูไทยที่เหมาะกับโควต้าของคุณ...</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {suggestedMeals.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  className="p-4 rounded-2xl bg-white border border-[#E6EEFF] hover:border-[#BFD5FF] transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F1F6FF] text-[#3563E9] text-[10px] font-bold mb-1">
                        <MapPin className="w-2.5 h-2.5" /> {item.whereToFind}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">{item.name}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.reason}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-xl bg-[#EEF4FF] text-[#3563E9] text-xs font-bold shrink-0">
                      {item.calories} kcal
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                    <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 font-medium">
                      <span>โปรตีน {item.proteinG}g</span>
                      <span>• คาร์บ {item.carbsG}g</span>
                      <span>• ไขมัน {item.fatG}g</span>
                      <span>• น้ำตาล {item.sugarG}g</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLogSuggestedMeal(item)}
                      className="px-3 py-1.5 rounded-full bg-[#4B7BF5] hover:bg-[#3B68E0] text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> บันทึกมื้อนี้
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={loadingSuggest}
            onClick={() => fetchMealSuggestions(suggestMealType, suggestPref)}
            className="w-full py-2.5 rounded-full bg-[#F1F6FF] hover:bg-[#E4EEFF] text-[#3563E9] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSuggest ? 'animate-spin' : ''}`} />
            ขอเมนูแนะนำชุดใหม่
          </button>
        </div>
      </PastelModal>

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
