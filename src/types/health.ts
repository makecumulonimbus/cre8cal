export type Gender = 'male' | 'female' | 'other';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type HealthGoal = 'lose' | 'maintain' | 'gain';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface ReminderSettings {
  enabled: boolean;
  times: string[]; // e.g., ["08:30", "12:30", "19:00", "21:00"]
  lastNotifiedDate?: string;
}

export interface AIHealthPlan {
  summary: string;
  recommendedCalories: number;
  recommendedProteinG: number;
  recommendedCarbsG: number;
  recommendedFatG: number;
  recommendedWaterMl: number;
  workoutPlan: string[];
  nutritionTips: string[];
  estimatedWeeklyChange: string;
  generatedAt: string;
  isMock?: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  gender: Gender;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg?: number;
  targetTimelineWeeks?: number;
  bodyFatPercent?: number;
  waistCm?: number;
  activityLevel: ActivityLevel;
  goal: HealthGoal;
  dietPreference?: string;
  healthConditions?: string;
  dailyCalorieTarget: number;
  dailyWaterTargetMl: number; // default 2000 ml (8 glasses)
  minCaloriesTarget?: number; // ขั้นต่ำแคลอรี่ต่อวัน (default 1200 kcal)
  minExerciseMinutes?: number; // ขั้นต่ำออกกำลังกายต่อวัน (default 20 นาที)
  minWaterTargetMl?: number; // ขั้นต่ำดื่มน้ำต่อวัน (default 1500 มล.)
  onboardingCompleted?: boolean;
  aiHealthPlan?: AIHealthPlan;
  reminders: ReminderSettings;
  createdAt: string;
  updatedAt: string;
}

export interface MealEntry {
  id: string;
  name: string;
  mealType: MealType;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sugarG?: number;
  sodiumMg?: number;
  fiberG?: number;
  portion?: string;
  notes?: string;
  imagePreview?: string; // small compressed dataURL thumbnail
  aiAnalyzed?: boolean;
  aiConfidence?: string;
  createdAt: string;
}

export interface ExerciseEntry {
  id: string;
  name: string;
  category: string; // เวทเทรนนิ่ง, คาร์ดิโอ/วิ่ง, โยคะ, HIIT, เดิน, ว่ายน้ำ, ปั่นจักรยาน, อื่นๆ
  exercisesCount: number; // กี่ท่า
  setsOrDuration: string; // เช่น "30 นาที" หรือ "4 เซ็ต x 12 ครั้ง"
  durationMinutes: number;
  caloriesBurned: number;
  notes?: string;
  createdAt: string;
}

export interface DailyAISummary {
  score: number; // 0-100
  headline: string;
  overview: string;
  highlights: string[];
  improvements: string[];
  tomorrowTip: string;
  generatedAt: string;
  isMock?: boolean;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  meals: MealEntry[];
  exercises: ExerciseEntry[];
  didExercise: boolean;
  restDayNote?: string;
  waterMl: number;
  ifPlan?: string; // e.g., '16/8', '18/6', '14/10', '20/4', 'OMAD'
  sleepHours?: number;
  sleepQuality?: number; // 1-5
  mood?: 'great' | 'good' | 'okay' | 'tired' | 'stressed';
  aiSummary?: DailyAISummary;
  updatedAt: string;
}

export interface BodyMetric {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  heightCm: number;
  bodyFatPercent?: number;
  muscleMassKg?: number;
  waistCm?: number;
  notes?: string;
  createdAt: string;
}

export type FoodItemCategory = 'food' | 'drink' | 'snack';

export interface FoodAnalysisResult {
  name: string;
  brand?: string;
  itemCategory?: FoodItemCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sugarG?: number;
  sodiumMg?: number;
  fiberG?: number;
  portion: string;
  healthTip: string;
  confidence: string;
  isMock?: boolean;
}

export interface SavedFoodItem {
  id: string; // normalized key from food name
  name: string;
  brand?: string;
  itemCategory?: FoodItemCategory;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  sugarG?: number;
  sodiumMg?: number;
  fiberG?: number;
  portion?: string;
  mealType?: MealType;
  imagePreview?: string;
  imageHash?: string;
  aiAnalyzed?: boolean;
  fromLabel?: boolean;
  useCount: number;
  lastUsedAt: string;
}
