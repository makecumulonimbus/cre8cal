import { ActivityLevel, DailyLog, Gender, HealthGoal } from '@/types/health';

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const THAI_SHORT_DAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export function getTodayStr(): string {
  const now = new Date();
  return formatDateKey(now);
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatThaiDate(dateStr: string): string {
  const d = parseDateKey(dateStr);
  const buddhistYear = d.getFullYear() + 543;
  return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${buddhistYear}`;
}

export function formatThaiMonthYear(year: number, monthIndex: number): string {
  return `${THAI_MONTHS[monthIndex]} ${year + 543}`;
}

export function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function getCalendarCells(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);
  const startOffset = firstDay.getDay(); // 0 = Sun
  const cells: (string | null)[] = [];

  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= lastDay.getDate(); day++) {
    cells.push(formatDateKey(new Date(year, monthIndex, day)));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function getTotalCaloriesIn(log?: DailyLog | null): number {
  if (!log) return 0;
  return log.meals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
}

export function getTotalCaloriesBurned(log?: DailyLog | null): number {
  if (!log) return 0;
  return log.exercises.reduce((sum, e) => sum + (Number(e.caloriesBurned) || 0), 0);
}

export function getTotalExerciseMinutes(log?: DailyLog | null): number {
  if (!log) return 0;
  return log.exercises.reduce((sum, e) => sum + (Number(e.durationMinutes) || 0), 0);
}

export function getTotalMacros(log?: DailyLog | null) {
  if (!log) return { proteinG: 0, carbsG: 0, fatG: 0, sugarG: 0, sodiumMg: 0, fiberG: 0 };
  return log.meals.reduce(
    (acc, m) => ({
      proteinG: acc.proteinG + (Number(m.proteinG) || 0),
      carbsG: acc.carbsG + (Number(m.carbsG) || 0),
      fatG: acc.fatG + (Number(m.fatG) || 0),
      sugarG: acc.sugarG + (Number(m.sugarG) || 0),
      sodiumMg: acc.sodiumMg + (Number(m.sodiumMg) || 0),
      fiberG: acc.fiberG + (Number(m.fiberG) || 0),
    }),
    { proteinG: 0, carbsG: 0, fatG: 0, sugarG: 0, sodiumMg: 0, fiberG: 0 }
  );
}

export interface DailyGoalTargets {
  dailyCalorieTarget?: number;
  dailyWaterTargetMl?: number;
  minCaloriesTarget?: number;
  minExerciseMinutes?: number;
  minWaterTargetMl?: number;
}

export interface DailyGoalStatus {
  calIn: number;
  minCal: number;
  maxCal: number;
  foodOk: boolean;
  calOver: boolean;
  exerciseMin: number;
  minExerciseMin: number;
  isRestDay: boolean;
  exerciseOk: boolean;
  waterMl: number;
  minWaterMl: number;
  waterOk: boolean;
  completedCount: number;
  allDone: boolean;
}

/**
 * ประเมินเป้าหมายขั้นต่ำ 3 อย่างต่อวัน:
 * 1. อาหาร: กินถึงขั้นต่ำที่กำหนด และไม่เกิน Max แคลอรี่ (ไม่ต้องกินเต็ม Max ก็ผ่าน!)
 * 2. ออกกำลังกาย: ถึงนาทีขั้นต่ำที่กำหนด หรือบันทึกเป็นวันพักผ่อน (Rest Day)
 * 3. ดื่มน้ำ: ถึงปริมาณขั้นต่ำที่กำหนด
 */
export function getDailyGoalStatus(
  log?: DailyLog | null,
  targets?: DailyGoalTargets | null
): DailyGoalStatus {
  const maxCal = targets?.dailyCalorieTarget || 2000;
  const minCal = targets?.minCaloriesTarget ?? Math.min(1200, Math.round((maxCal * 0.6) / 50) * 50);
  const minExerciseMin = targets?.minExerciseMinutes ?? 20;
  const minWaterMl =
    targets?.minWaterTargetMl ??
    Math.min(1500, targets?.dailyWaterTargetMl || 2000);

  const calIn = getTotalCaloriesIn(log);
  const exerciseMin = getTotalExerciseMinutes(log);
  const isRestDay = Boolean(log?.restDayNote);
  const waterMl = log?.waterMl || 0;

  const calOver = calIn > maxCal;
  const foodOk = calIn >= minCal && !calOver;
  const exerciseOk = exerciseMin >= minExerciseMin || isRestDay;
  const waterOk = waterMl >= minWaterMl;
  const completedCount = (foodOk ? 1 : 0) + (exerciseOk ? 1 : 0) + (waterOk ? 1 : 0);

  return {
    calIn,
    minCal,
    maxCal,
    foodOk,
    calOver,
    exerciseMin,
    minExerciseMin,
    isRestDay,
    exerciseOk,
    waterMl,
    minWaterMl,
    waterOk,
    completedCount,
    allDone: completedCount === 3,
  };
}

/**
 * วันที่ถือว่า "ทำครบ" (ขึ้นเครื่องหมายถูก ✓ บนปฏิทิน):
 * ทำครบทั้ง 3 เป้าขั้นต่ำ (อาหาร + ออกกำลังกาย/พักผ่อน + ดื่มน้ำ)
 */
export function isDayComplete(log?: DailyLog | null, targets?: DailyGoalTargets | null): boolean {
  if (!log) return false;
  return getDailyGoalStatus(log, targets).allDone;
}

export function isDayFullyCompleted(log?: DailyLog | null, targets?: DailyGoalTargets | null): boolean {
  if (!log) return false;
  return isDayComplete(log, targets) && Boolean(log.aiSummary);
}

export function calculateStreak(
  logsByDate: Record<string, DailyLog>,
  baseDateStr?: string,
  targets?: DailyGoalTargets | null
): number {
  let streak = 0;
  const cursor = baseDateStr ? parseDateKey(baseDateStr) : new Date();

  // If today isn't complete yet, start checking from yesterday
  const todayStr = formatDateKey(cursor);
  if (!isDayComplete(logsByDate[todayStr], targets)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = formatDateKey(cursor);
    if (isDayComplete(logsByDate[key], targets)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (!weightKg || !heightCm) return 0;
  const hM = heightCm / 100;
  return Number((weightKg / (hM * hM)).toFixed(1));
}

export function getBMICategory(bmi: number): { label: string; color: 'info' | 'success' | 'warning' | 'error' } {
  if (bmi <= 0) return { label: 'ยังไม่ระบุ', color: 'info' };
  if (bmi < 18.5) return { label: 'น้ำหนักน้อย / ผอม', color: 'info' };
  if (bmi < 23.0) return { label: 'ปกติ (สมส่วน)', color: 'success' };
  if (bmi < 25.0) return { label: 'ท้วม / เริ่มเกินเกณฑ์', color: 'warning' };
  if (bmi < 30.0) return { label: 'อ้วนระดับ 1', color: 'error' };
  return { label: 'อ้วนระดับ 2', color: 'error' };
}

export function calculateRecommendedCalories(params: {
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: HealthGoal;
}): { bmr: number; tdee: number; target: number } {
  const { gender, age, heightCm, weightKg, activityLevel, goal } = params;
  // Mifflin-St Jeor Equation
  let bmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  bmr += gender === 'male' ? 5 : gender === 'female' ? -161 : -78;

  const multipliers: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };

  const tdee = Math.round(bmr * (multipliers[activityLevel] || 1.375));
  let target = tdee;
  if (goal === 'lose') target = Math.max(1200, tdee - 400);
  if (goal === 'gain') target = tdee + 300;

  return {
    bmr: Math.round(bmr),
    tdee,
    target: Math.round(target / 10) * 10,
  };
}

export function createEmptyDailyLog(date: string): DailyLog {
  return {
    date,
    meals: [],
    exercises: [],
    didExercise: false,
    waterMl: 0,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Compress an uploaded image file in the browser so it uploads fast to Gemini
 * and stays lightweight for thumbnail storage.
 */
export function compressImageFile(
  file: File,
  maxWidth = 800,
  quality = 0.78
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const mimeType = 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, quality);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Normalize a Thai/English food name into a safe Firestore document ID
 * so duplicate dishes map to the same record in `foodLibrary`.
 */
export function normalizeFoodKey(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[\/.#$\[\]]/g, '');
  return cleaned.slice(0, 120) || `food_${Date.now()}`;
}

/**
 * Compute a fast SHA-256 hex digest of a base64 image string in the browser
 * so re-uploading the same photo hits the Firestore cache with 0 AI calls.
 */
export async function computeImageHash(base64: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(base64);
    const hashBuf = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Simple fallback hash
  let h = 0;
  for (let i = 0; i < base64.length; i++) {
    h = (Math.imul(31, h) + base64.charCodeAt(i)) | 0;
  }
  return `fb_${Math.abs(h)}`;
}
