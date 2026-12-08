import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { BodyMetric, DailyLog, SavedFoodItem, UserProfile } from '@/types/health';
import { createEmptyDailyLog, normalizeFoodKey } from './healthUtils';

function ensureDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('ยังไม่ได้ตั้งค่า Firebase กรุณาใส่ค่า NEXT_PUBLIC_FIREBASE_* ในไฟล์ .env.local');
  }
  return db;
}

/**
 * Firestore rejects `undefined` values anywhere in a document or nested array/object.
 * Recursively strips all `undefined` keys before writing.
 */
function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

export function createDefaultProfile(uid: string, email: string, displayName: string): UserProfile {
  const now = new Date().toISOString();
  return {
    uid,
    email,
    displayName: displayName || 'ผู้ใช้งาน',
    gender: 'male',
    age: 28,
    heightCm: 170,
    weightKg: 65,
    activityLevel: 'light',
    goal: 'maintain',
    dailyCalorieTarget: 2000,
    dailyWaterTargetMl: 2000,
    onboardingCompleted: false,
    reminders: {
      enabled: true,
      times: ['08:30', '12:30', '19:00', '21:00'],
    },
    createdAt: now,
    updatedAt: now,
  };
}

// ==================== USER PROFILE ====================

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const firestore = ensureDb();
  const ref = doc(firestore, 'users', uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const firestore = ensureDb();
  const updated = stripUndefined<UserProfile>({
    ...profile,
    updatedAt: new Date().toISOString(),
  });
  const ref = doc(firestore, 'users', profile.uid);
  await setDoc(ref, updated, { merge: true });
}

// ==================== DAILY LOGS ====================

export async function getAllDailyLogs(uid: string): Promise<Record<string, DailyLog>> {
  const firestore = ensureDb();
  const colRef = collection(firestore, 'users', uid, 'dailyLogs');
  const snap = await getDocs(colRef);
  const result: Record<string, DailyLog> = {};
  snap.forEach((docSnap) => {
    result[docSnap.id] = docSnap.data() as DailyLog;
  });
  return result;
}

export async function getDailyLog(uid: string, date: string): Promise<DailyLog> {
  const firestore = ensureDb();
  const ref = doc(firestore, 'users', uid, 'dailyLogs', date);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as DailyLog) : createEmptyDailyLog(date);
}

export async function saveDailyLog(uid: string, log: DailyLog): Promise<void> {
  const firestore = ensureDb();
  const updated = stripUndefined<DailyLog>({
    ...log,
    updatedAt: new Date().toISOString(),
  });
  const ref = doc(firestore, 'users', uid, 'dailyLogs', log.date);
  // Full document replace so cleared optional fields (e.g. restDayNote) are cleanly removed
  await setDoc(ref, updated);
}

// ==================== BODY METRICS ====================

export async function getBodyMetrics(uid: string): Promise<BodyMetric[]> {
  const firestore = ensureDb();
  const colRef = collection(firestore, 'users', uid, 'bodyMetrics');
  const q = query(colRef, orderBy('date', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as BodyMetric);
}

export async function saveBodyMetric(uid: string, metric: BodyMetric): Promise<void> {
  const firestore = ensureDb();
  const ref = doc(firestore, 'users', uid, 'bodyMetrics', metric.id);
  await setDoc(ref, stripUndefined(metric));
}

export async function deleteBodyMetric(uid: string, metricId: string): Promise<void> {
  const firestore = ensureDb();
  const ref = doc(firestore, 'users', uid, 'bodyMetrics', metricId);
  await deleteDoc(ref);
}

// ==================== PERSONAL FOOD LIBRARY (AI CACHE & HISTORY) ====================

export async function getFoodLibrary(uid: string): Promise<SavedFoodItem[]> {
  const firestore = ensureDb();
  const colRef = collection(firestore, 'users', uid, 'foodLibrary');
  const snap = await getDocs(colRef);
  const items = snap.docs.map((d) => d.data() as SavedFoodItem);
  return items.sort(
    (a, b) => (b.useCount || 0) - (a.useCount || 0) || b.lastUsedAt.localeCompare(a.lastUsedAt)
  );
}

export async function upsertFoodLibraryItem(
  uid: string,
  input: Omit<SavedFoodItem, 'id' | 'useCount' | 'lastUsedAt'>
): Promise<SavedFoodItem> {
  const firestore = ensureDb();
  const id = normalizeFoodKey(input.name);
  const ref = doc(firestore, 'users', uid, 'foodLibrary', id);
  const existingSnap = await getDoc(ref);
  const prev = existingSnap.exists() ? (existingSnap.data() as SavedFoodItem) : null;

  const item = stripUndefined<SavedFoodItem>({
    ...prev,
    ...input,
    id,
    imagePreview: input.imagePreview || prev?.imagePreview,
    imageHash: input.imageHash || prev?.imageHash,
    useCount: (prev?.useCount || 0) + 1,
    lastUsedAt: new Date().toISOString(),
  });

  await setDoc(ref, item, { merge: true });
  return item;
}

/**
 * Strict creation for the Food & Drink Label Library (/foods):
 * Rejects duplicates if a food with the same normalized name already exists in Firestore.
 */
export async function createFoodLibraryItemStrict(
  uid: string,
  input: Omit<SavedFoodItem, 'id' | 'useCount' | 'lastUsedAt'>
): Promise<{ ok: true; item: SavedFoodItem } | { ok: false; existing: SavedFoodItem }> {
  const firestore = ensureDb();
  const id = normalizeFoodKey(input.name);
  const ref = doc(firestore, 'users', uid, 'foodLibrary', id);
  const existingSnap = await getDoc(ref);

  if (existingSnap.exists()) {
    return { ok: false, existing: existingSnap.data() as SavedFoodItem };
  }

  const item = stripUndefined<SavedFoodItem>({
    ...input,
    id,
    useCount: 0,
    lastUsedAt: new Date().toISOString(),
  });

  await setDoc(ref, item);
  return { ok: true, item };
}

export async function deleteFoodLibraryItem(uid: string, itemId: string): Promise<void> {
  const firestore = ensureDb();
  const ref = doc(firestore, 'users', uid, 'foodLibrary', itemId);
  await deleteDoc(ref);
}
