'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  Sparkles,
  Plus,
  Trash2,
  Search,
  ScanBarcode,
  AlertCircle,
  Loader2,
  CupSoda,
  Utensils,
  Cookie,
  CheckCircle2,
  X,
} from 'lucide-react';
import AppShell from '@/components/AppShell';
import PastelInput from '@/components/PastelInput';
import PastelModal, { scrollToInvalidField } from '@/components/PastelModal';
import PastelSelect from '@/components/PastelSelect';
import PastelTooltip from '@/components/PastelTooltip';
import Toast from '@/components/Toast';
import { useAuth } from '@/context/AuthContext';
import {
  createFoodLibraryItemStrict,
  deleteFoodLibraryItem,
  getDailyLog,
  getFoodLibrary,
  saveDailyLog,
  upsertFoodLibraryItem,
} from '@/lib/storage';
import {
  FoodAnalysisResult,
  FoodItemCategory,
  MealEntry,
  SavedFoodItem,
} from '@/types/health';
import {
  compressImageFile,
  computeImageHash,
  generateId,
  getTodayStr,
  normalizeFoodKey,
} from '@/lib/healthUtils';

const CATEGORY_OPTIONS: { value: FoodItemCategory; label: string }[] = [
  { value: 'food', label: 'อาหาร / กับข้าว' },
  { value: 'drink', label: 'เครื่องดื่ม' },
  { value: 'snack', label: 'ขนม / ของว่าง' },
];

const CATEGORY_BADGE: Record<FoodItemCategory, { label: string; bg: string; text: string }> = {
  food: { label: 'อาหาร', bg: 'bg-[#EEF4FF]', text: 'text-[#3563E9]' },
  drink: { label: 'เครื่องดื่ม', bg: 'bg-[#E3F7F4]', text: 'text-[#0E7C6B]' },
  snack: { label: 'ขนม', bg: 'bg-[#FFF3E3]', text: 'text-[#B86A14]' },
};

export default function FoodLibraryPage() {
  const { user } = useAuth();

  const [todayStr, setTodayStr] = useState('2026-01-01');
  const [library, setLibrary] = useState<SavedFoodItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | FoodItemCategory>('all');
  const [toast, setToast] = useState<{ msg: string | null; type: 'success' | 'error' | 'info' }>({
    msg: null,
    type: 'success',
  });

  // Form states
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [itemCategory, setItemCategory] = useState<FoodItemCategory>('drink');
  const [portion, setPortion] = useState('');
  const [calories, setCalories] = useState('');
  const [proteinG, setProteinG] = useState('');
  const [carbsG, setCarbsG] = useState('');
  const [fatG, setFatG] = useState('');
  const [sugarG, setSugarG] = useState('');
  const [sodiumMg, setSodiumMg] = useState('');
  const [fiberG, setFiberG] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoHash, setPhotoHash] = useState<string | null>(null);
  const [fromLabel, setFromLabel] = useState(false);
  const [aiTip, setAiTip] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [analyzingByName, setAnalyzingByName] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formErrors, setFormErrors] = useState<{ name?: string; calories?: string }>({});

  useEffect(() => {
    setTodayStr(getTodayStr());
  }, []);

  const refreshLibrary = useCallback(async () => {
    if (!user) return;
    setLoadingList(true);
    try {
      const items = await getFoodLibrary(user.uid);
      setLibrary(items);
    } catch {
      // ignore
    } finally {
      setLoadingList(false);
    }
  }, [user]);

  useEffect(() => {
    refreshLibrary();
  }, [refreshLibrary]);

  // Live duplicate check against Firestore foodLibrary
  const duplicateItem = useMemo(() => {
    if (!name.trim()) return null;
    const key = normalizeFoodKey(name);
    if (!key) return null;
    return library.find((item) => item.id === key || normalizeFoodKey(item.name) === key) || null;
  }, [library, name]);

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return library.filter((item) => {
      const catMatch = filterCat === 'all' || (item.itemCategory || 'food') === filterCat;
      const qMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.brand && item.brand.toLowerCase().includes(q));
      return catMatch && qMatch;
    });
  }, [library, searchQuery, filterCat]);

  const handleScanLabel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanning(true);
    setAiTip(null);
    setScanError(null);
    try {
      const [{ base64, mimeType }, thumb] = await Promise.all([
        compressImageFile(file, 768, 0.78),
        compressImageFile(file, 480, 0.72),
      ]);
      setPhotoPreview(thumb.dataUrl);
      const hash = await computeImageHash(base64);
      setPhotoHash(hash);

      // Check if this exact label photo was already saved
      const existingByHash = library.find((f) => f.imageHash && f.imageHash === hash);
      if (existingByHash) {
        setToast({
          msg: `รูปฉลากนี้ถูกบันทึกไว้แล้วในชื่อ "${existingByHash.name}" (ไม่สามารถบันทึกซ้ำได้)`,
          type: 'error',
        });
      }

      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          hint: name.trim() || undefined,
          mode: 'label',
        }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown> | null = null;
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        data = null;
      }
      if (!res.ok || !data) {
        const errMsg =
          typeof data?.error === 'string'
            ? data.error
            : res.status === 504
              ? 'AI ใช้เวลาประมวลผลนานเกินไป (Timeout) กรุณาลองอัปโหลดรูปใหม่อีกครั้งครับ'
              : 'AI ไม่สามารถอ่านรูปฉลากได้ กรุณาลองใหม่หรือกรอกเองครับ';
        throw new Error(errMsg);
      }
      const parsed = data as unknown as FoodAnalysisResult;

      setName(parsed.name || '');
      setBrand(parsed.brand || '');
      setItemCategory(parsed.itemCategory || 'drink');
      setPortion(parsed.portion || '');
      setCalories(String(parsed.calories ?? ''));
      setProteinG(String(parsed.proteinG ?? 0));
      setCarbsG(String(parsed.carbsG ?? 0));
      setFatG(String(parsed.fatG ?? 0));
      setSugarG(String(parsed.sugarG ?? 0));
      setSodiumMg(String(parsed.sodiumMg ?? 0));
      setFiberG(String(parsed.fiberG ?? 0));
      setFromLabel(true);
      setAiTip(parsed.healthTip || null);
      setScanError(null);
      setToast({
        msg: 'AI อ่านฉลากโภชนาการเสร็จแล้ว! ตรวจสอบตัวเลขแล้วกดบันทึกลงฐานข้อมูลได้เลยครับ',
        type: 'info',
      });
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'ไม่สามารถอ่านรูปฉลากได้ กรุณาลองใหม่หรือกรอกเองครับ';
      setScanError(errMsg);
      setToast({
        msg: errMsg,
        type: 'error',
      });
    } finally {
      setScanning(false);
      e.target.value = '';
    }
  };

  const handleAnalyzeByName = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setFormErrors((prev) => ({ ...prev, name: 'กรุณาพิมพ์ชื่ออาหารหรือเครื่องดื่มก่อนให้ AI ช่วยเติมข้อมูล' }));
      scrollToInvalidField('foods-name');
      return;
    }
    setAnalyzingByName(true);
    setScanError(null);
    setAiTip(null);
    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          foodName: trimmed,
          brand: brand.trim() || undefined,
          mode: 'text',
        }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown> | null = null;
      try {
        data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : null;
      } catch {
        data = null;
      }
      if (!res.ok || !data) {
        const errMsg =
          typeof data?.error === 'string'
            ? data.error
            : res.status === 504
              ? 'AI ใช้เวลาประมวลผลนานเกินไป (Timeout) กรุณาลองใหม่อีกครั้งครับ'
              : 'AI ไม่สามารถค้นหาข้อมูลอาหารนี้ได้ กรุณาลองใหม่หรือกรอกเองครับ';
        throw new Error(errMsg);
      }
      const parsed = data as unknown as FoodAnalysisResult;
      if (parsed.brand && !brand.trim()) setBrand(parsed.brand);
      if (parsed.itemCategory) setItemCategory(parsed.itemCategory);
      setPortion(parsed.portion || '');
      setCalories(String(parsed.calories ?? ''));
      setProteinG(String(parsed.proteinG ?? 0));
      setCarbsG(String(parsed.carbsG ?? 0));
      setFatG(String(parsed.fatG ?? 0));
      setSugarG(String(parsed.sugarG ?? 0));
      setSodiumMg(String(parsed.sodiumMg ?? 0));
      setFiberG(String(parsed.fiberG ?? 0));
      setAiTip(parsed.healthTip || null);
      setFormErrors({});
      setToast({
        msg: 'AI เติมข้อมูลสารอาหารจากชื่อเรียบร้อย! ตรวจสอบแล้วกดบันทึกได้เลยครับ',
        type: 'info',
      });
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'ไม่สามารถให้ AI เติมข้อมูลได้ กรุณาลองใหม่หรือกรอกเองครับ';
      setScanError(errMsg);
      setToast({ msg: errMsg, type: 'error' });
    } finally {
      setAnalyzingByName(false);
    }
  };

  const resetForm = () => {
    setName('');
    setBrand('');
    setPortion('');
    setCalories('');
    setProteinG('');
    setCarbsG('');
    setFatG('');
    setSugarG('');
    setSodiumMg('');
    setFiberG('');
    setPhotoPreview(null);
    setPhotoHash(null);
    setFromLabel(false);
    setAiTip(null);
    setScanError(null);
    setFormErrors({});
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const nextErrors: { name?: string; calories?: string } = {};
    if (!name.trim()) {
      nextErrors.name = 'กรุณาระบุชื่ออาหารหรือเครื่องดื่ม';
    } else if (duplicateItem) {
      nextErrors.name = `มี "${duplicateItem.name}" อยู่ในคลัง DB แล้ว ไม่สามารถบันทึกซ้ำได้`;
    }
    if (calories.trim() === '' || Number(calories) < 0 || Number.isNaN(Number(calories))) {
      nextErrors.calories = 'กรุณาระบุพลังงาน (kcal)';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      scrollToInvalidField(nextErrors.name ? 'foods-name' : 'foods-calories');
      setToast({
        msg: nextErrors.name || 'กรุณากรอกข้อมูลในช่องสีแดงให้ครบก่อนบันทึกครับ',
        type: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      const result = await createFoodLibraryItemStrict(user.uid, {
        name: name.trim(),
        brand: brand.trim() || undefined,
        itemCategory,
        calories: Math.max(0, Number(calories) || 0),
        proteinG: Math.max(0, Number(proteinG) || 0),
        carbsG: Math.max(0, Number(carbsG) || 0),
        fatG: Math.max(0, Number(fatG) || 0),
        sugarG: sugarG !== '' ? Math.max(0, Number(sugarG) || 0) : undefined,
        sodiumMg: sodiumMg !== '' ? Math.max(0, Number(sodiumMg) || 0) : undefined,
        fiberG: fiberG !== '' ? Math.max(0, Number(fiberG) || 0) : undefined,
        portion: portion.trim() || undefined,
        mealType: itemCategory === 'snack' || itemCategory === 'drink' ? 'snack' : 'lunch',
        imagePreview: photoPreview || undefined,
        imageHash: photoHash || undefined,
        aiAnalyzed: fromLabel || Boolean(aiTip),
        fromLabel,
      });

      if (!result.ok) {
        setToast({
          msg: `มี "${result.existing.name}" อยู่ในคลัง DB แล้ว ไม่สามารถบันทึกซ้ำได้!`,
          type: 'error',
        });
        return;
      }

      setToast({
        msg: `บันทึก "${result.item.name}" ลงคลังข้อมูล DB เรียบร้อย!`,
        type: 'success',
      });
      resetForm();
      setShowAddModal(false);
      await refreshLibrary();
    } catch (err) {
      console.error('[foods] Failed to save food library item:', err);
      const detail = err instanceof Error ? err.message : '';
      setToast({
        msg: detail
          ? `เกิดข้อผิดพลาดในการบันทึก: ${detail}`
          : 'เกิดข้อผิดพลาดในการบันทึก กรุณาลองใหม่',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogToday = async (item: SavedFoodItem) => {
    if (!user) return;
    try {
      const log = await getDailyLog(user.uid, todayStr);
      const newMeal: MealEntry = {
        id: generateId(),
        name: item.name,
        mealType: item.mealType || (item.itemCategory === 'food' ? 'lunch' : 'snack'),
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
      await saveDailyLog(user.uid, { ...log, meals: [...log.meals, newMeal] });
      await upsertFoodLibraryItem(user.uid, {
        name: item.name,
        brand: item.brand,
        itemCategory: item.itemCategory,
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
        fromLabel: item.fromLabel,
      });
      setToast({
        msg: `เพิ่ม "${item.name}" (${item.calories} kcal${
          item.sugarG !== undefined ? `, น้ำตาล ${item.sugarG}g` : ''
        }) ลงบันทึกวันนี้แล้ว!`,
        type: 'success',
      });
      await refreshLibrary();
    } catch {
      setToast({ msg: 'ไม่สามารถบันทึกมื้อวันนี้ได้ กรุณาลองใหม่', type: 'error' });
    }
  };

  const handleDelete = async (item: SavedFoodItem) => {
    if (!user) return;
    try {
      await deleteFoodLibraryItem(user.uid, item.id);
      setLibrary((prev) => prev.filter((x) => x.id !== item.id));
      setToast({ msg: `ลบ "${item.name}" ออกจากคลังแล้ว`, type: 'info' });
    } catch {
      setToast({ msg: 'ลบข้อมูลไม่สำเร็จ กรุณาลองใหม่', type: 'error' });
    }
  };

  return (
    <AppShell>
      {/* Header */}
      <div className="glass-card rounded-[28px] p-5 sm:p-6 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4B7BF5] to-[#38B2AC] text-white flex items-center justify-center shadow-md shadow-[#4B7BF5]/20 shrink-0">
            <ScanBarcode className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">คลังอาหาร เครื่องดื่ม &amp; สแกนฉลาก</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              ถ่ายรูปฉลากโภชนาการหรือเพิ่มข้อมูลเก็บลงฐานข้อมูล พร้อมเรียกใช้ในหน้าบันทึกรายวันได้ทันที
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 self-start sm:self-center shrink-0">
          <span className="px-3.5 py-1.5 rounded-full bg-[#EEF4FF] text-[#3563E9] text-xs font-bold whitespace-nowrap">
            ทั้งหมด {library.length} รายการ
          </span>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => {
              setScanError(null);
              setFormErrors({});
              setShowAddModal(true);
            }}
            className="px-4 py-2.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#38B2AC] text-white text-xs sm:text-sm font-semibold shadow-md shadow-[#4B7BF5]/25 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            เพิ่มเมนู / สแกนฉลาก
          </motion.button>
        </div>
      </div>

      {/* Main Compact Library Card */}
      <div className="glass-card rounded-[28px] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            📦 รายการในฐานข้อมูล ({filteredLibrary.length})
          </h2>
          <div className="w-full sm:w-72">
            <PastelInput
              placeholder="ค้นหาชื่อสินค้า หรือ ยี่ห้อ..."
              value={searchQuery}
              onChange={setSearchQuery}
              leftIcon={<Search className="w-4 h-4" />}
              className="text-xs"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'ทั้งหมด', icon: null },
              { id: 'food', label: 'อาหาร', icon: Utensils },
              { id: 'drink', label: 'เครื่องดื่ม', icon: CupSoda },
              { id: 'snack', label: 'ขนม', icon: Cookie },
            ] as const
          ).map((cat) => {
            const Icon = cat.icon;
            const active = filterCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCat(cat.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#4B7BF5] text-white shadow-sm shadow-[#4B7BF5]/25'
                    : 'bg-[#F1F6FF] text-slate-600 hover:bg-[#E4EEFF]'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* List */}
        {loadingList ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#4B7BF5]" />
            กำลังโหลดข้อมูลจากฐานข้อมูล...
          </div>
        ) : filteredLibrary.length === 0 ? (
          <div className="py-12 px-4 rounded-3xl bg-[#F6F9FF] border border-dashed border-[#D3E3FF] text-center space-y-3">
            <ScanBarcode className="w-9 h-9 text-[#8DB4FF] mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-700">ยังไม่มีรายการในหมวดนี้</p>
              <p className="text-xs text-slate-500">
                กดปุ่มด้านล่างเพื่อถ่ายรูปฉลากหรือเพิ่มเมนูอาหาร/เครื่องดื่มเข้าฐานข้อมูลได้เลยครับ
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setScanError(null);
                setFormErrors({});
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#38B2AC] text-white text-xs font-semibold shadow-md shadow-[#4B7BF5]/20 cursor-pointer hover:opacity-95 transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" /> เพิ่มเมนู / สแกนฉลาก
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredLibrary.map((item) => {
              const cat = CATEGORY_BADGE[item.itemCategory || 'food'];
              const highSugar = (item.sugarG || 0) >= 10;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-2xl bg-white border border-[#E6EEFF] shadow-xs hover:border-[#BFD5FF] transition-colors flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {item.imagePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imagePreview}
                        alt={item.name}
                        className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-[#E6EEFF]"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-[#F1F6FF] text-[#4B7BF5] flex items-center justify-center shrink-0">
                        {item.itemCategory === 'drink' ? (
                          <CupSoda className="w-6 h-6" />
                        ) : item.itemCategory === 'snack' ? (
                          <Cookie className="w-6 h-6" />
                        ) : (
                          <Utensils className="w-6 h-6" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${cat.bg} ${cat.text}`}>
                          {cat.label}
                        </span>
                        {item.fromLabel && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E1F7EC] text-[#0F825C] text-[10px] font-bold">
                            ฉลากโภชนาการ
                          </span>
                        )}
                        {item.brand && (
                          <span className="text-[11px] font-medium text-slate-400">• {item.brand}</span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-1 gap-y-0.5">
                        <PastelTooltip content="พลังงานทั้งหมดต่อ 1 หน่วยบริโภค (กิโลแคลอรี่)">
                          <strong className="text-[#4B7BF5] cursor-help">{item.calories} kcal</strong>
                        </PastelTooltip>
                        {item.portion && <span>({item.portion})</span>}
                        <span>•</span>
                        <PastelTooltip content="โปรตีน (Protein) — ช่วยสร้างและซ่อมแซมกล้ามเนื้อ">
                          <span className="cursor-help underline decoration-dotted decoration-slate-300 underline-offset-2">
                            P {item.proteinG}g
                          </span>
                        </PastelTooltip>
                        <span>/</span>
                        <PastelTooltip content="คาร์โบไฮเดรต (Carbs) — แหล่งพลังงานหลักของร่างกาย">
                          <span className="cursor-help underline decoration-dotted decoration-slate-300 underline-offset-2">
                            C {item.carbsG}g
                          </span>
                        </PastelTooltip>
                        <span>/</span>
                        <PastelTooltip content="ไขมัน (Fat) — ให้พลังงานและช่วยดูดซึมวิตามิน">
                          <span className="cursor-help underline decoration-dotted decoration-slate-300 underline-offset-2">
                            F {item.fatG}g
                          </span>
                        </PastelTooltip>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        {item.sugarG !== undefined && (
                          <PastelTooltip content="เกณฑ์ WHO: ควรรับน้ำตาลไม่เกิน 24 ก./วัน (ประมาณ 6 ช้อนชา)">
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-help ${
                                highSugar
                                  ? 'bg-[#FFF3F5] text-[#C94160] border border-[#FCD6DF]'
                                  : 'bg-[#F5F1FF] text-[#6D47D8]'
                              }`}
                            >
                              น้ำตาล {item.sugarG}g {highSugar ? '⚠️' : ''}
                            </span>
                          </PastelTooltip>
                        )}
                        {item.sodiumMg !== undefined && item.sodiumMg > 0 && (
                          <PastelTooltip content="เกณฑ์ WHO: ควรรับโซเดียมไม่เกิน 2,000 มก./วัน">
                            <span className="px-2 py-0.5 rounded-lg bg-[#FFF8EA] text-[#B86A14] text-[10px] font-bold cursor-help">
                              โซเดียม {item.sodiumMg} มก.
                            </span>
                          </PastelTooltip>
                        )}
                        {item.fiberG !== undefined && item.fiberG > 0 && (
                          <PastelTooltip content="ใยอาหาร (Fiber) — แนะนำ ~25 ก./วัน ช่วยขับถ่ายและอิ่มนาน">
                            <span className="px-2 py-0.5 rounded-lg bg-[#EFFBF5] text-[#0F825C] text-[10px] font-bold cursor-help">
                              ใยอาหาร {item.fiberG}g
                            </span>
                          </PastelTooltip>
                        )}
                        {item.useCount > 0 && (
                          <span className="text-[10px] text-slate-400">ใช้แล้ว {item.useCount} ครั้ง</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-[#F1F5FF]">
                    <PastelTooltip content="เพิ่มรายการนี้ลงมื้ออาหารของวันนี้ทันที">
                      <button
                        type="button"
                        onClick={() => handleLogToday(item)}
                        className="px-3 py-1.5 rounded-xl bg-[#EEF4FF] hover:bg-[#DCEAFF] text-[#3563E9] text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" /> บันทึกวันนี้
                      </button>
                    </PastelTooltip>
                    <PastelTooltip content="ลบรายการนี้ออกจากคลังฐานข้อมูล">
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        aria-label={`ลบ ${item.name}`}
                        className="p-1.5 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </PastelTooltip>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Scan Food Modal */}
      <PastelModal
        open={showAddModal}
        onClose={() => {
          if (!saving) setShowAddModal(false);
        }}
        title="เพิ่มอาหาร / เครื่องดื่มลงฐานข้อมูล"
        subtitle="ถ่ายรูปฉลากให้ AI อ่านอัตโนมัติ หรือกรอกข้อมูลเอง"
        icon={<ScanBarcode className="w-5 h-5" />}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          {fromLabel && (
            <div className="flex justify-end">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E1F7EC] text-[#0F825C] text-[11px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> อ่านจากฉลากแล้ว
              </span>
            </div>
          )}

          {/* Label Scanner Box */}
          <div className="rounded-3xl border-2 border-dashed border-[#8DB4FF] bg-gradient-to-br from-[#F1F6FF] to-[#EFFBF5] p-3.5 space-y-2.5">
            {photoPreview && (
              <div className="relative rounded-2xl overflow-hidden aspect-[16/9] bg-slate-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="Label preview"
                  className={`w-full h-full object-cover ${scanning ? 'opacity-60' : 'opacity-100'}`}
                />
                {scanning && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-xs text-white">
                    <Loader2 className="w-7 h-7 animate-spin text-emerald-400 mb-1.5" />
                    <span className="text-xs font-bold">AI กำลังอ่านค่าโภชนาการบนฉลาก...</span>
                  </div>
                )}
              </div>
            )}

            <label className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#4B7BF5] to-[#38B2AC] text-white font-semibold text-sm shadow-lg shadow-[#4B7BF5]/20 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer hover:opacity-95 transition-opacity">
              {scanning ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Camera className="w-4 h-4 shrink-0" />}
              {scanning ? 'กำลังอ่านฉลากโภชนาการ...' : 'ถ่ายรูป / เลือกรูปฉลากโภชนาการ'}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                disabled={scanning || analyzingByName}
                onChange={handleScanLabel}
              />
            </label>
            <p className="text-[11px] text-slate-500 text-center">
              ถ่ายรูปฉลากให้ AI อ่าน หรือพิมพ์ชื่อด้านล่างแล้วกดให้ AI เติมข้อมูลให้ได้เลย
            </p>
          </div>

          {/* Persistent Inline Error Alert when AI analysis fails */}
          {scanError && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-[#FFF3F5] border border-[#FCD6DF] text-[#B83250] text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex-1 space-y-0.5">
                <p className="font-bold text-rose-700">AI วิเคราะห์รูปภาพไม่สำเร็จ</p>
                <p className="leading-relaxed">{scanError}</p>
                <p className="text-[11px] text-rose-500/90">
                  คุณสามารถลองอัปโหลดรูปใหม่อีกครั้ง หรือกรอกข้อมูลด้านล่างด้วยตนเองได้ทันทีครับ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScanError(null)}
                aria-label="ปิดการแจ้งเตือน"
                className="p-1 rounded-lg hover:bg-rose-100/80 text-rose-400 hover:text-rose-600 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {aiTip && (
            <div className="p-3 rounded-2xl bg-[#EFFBF5] border border-[#CBEFD9] text-[#0F6E4E] text-xs flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#22C58B] shrink-0 mt-0.5" />
              <div>
                <strong>วิเคราะห์ฉลากจาก AI:</strong> {aiTip}
              </div>
            </div>
          )}

          {/* Duplicate warning banner */}
          {duplicateItem && (
            <div className="p-3 rounded-2xl bg-[#FFF3F5] border border-[#FCD6DF] text-[#C94160] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>มีรายการนี้ในฐานข้อมูลแล้ว!</strong> &ldquo;{duplicateItem.name}&rdquo; ({duplicateItem.calories} kcal
                {duplicateItem.sugarG !== undefined ? ` • น้ำตาล ${duplicateItem.sugarG}g` : ''}) สามารถเลือกใช้จากรายการในคลังได้เลยครับ
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleCreateItem} noValidate className="space-y-3">
            <div className="space-y-2">
              <PastelInput
                id="foods-name"
                label="ชื่ออาหาร / เครื่องดื่ม *"
                placeholder="เช่น กะเพราหมูไข่ดาว หรือ นมโปรตีน Meiji"
                value={name}
                error={formErrors.name}
                onChange={(v) => {
                  setName(v);
                  if (formErrors.name) setFormErrors((prev) => ({ ...prev, name: undefined }));
                }}
              />
              <button
                type="button"
                onClick={handleAnalyzeByName}
                disabled={analyzingByName || scanning || !name.trim() || Boolean(duplicateItem)}
                className={`w-full py-2 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                  !name.trim() || duplicateItem
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-[#F4EEFF] hover:bg-[#EAE0FF] border border-[#E1D4FF] text-[#6D47D8] cursor-pointer'
                }`}
              >
                {analyzingByName ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    AI กำลังคำนวณสารอาหารจากชื่อ...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    ให้ AI เติมข้อมูลสารอาหารจากชื่อ (ไม่ต้องถ่ายรูป)
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <PastelInput
                label="ยี่ห้อ / แบรนด์"
                placeholder="เช่น Meiji, 7-Select"
                value={brand}
                onChange={setBrand}
              />
              <PastelSelect
                label="ประเภทสินค้า"
                value={itemCategory}
                onChange={(v) => setItemCategory(v as FoodItemCategory)}
                options={CATEGORY_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <PastelInput
                id="foods-calories"
                label="พลังงาน (kcal) *"
                type="number"
                placeholder="เช่น 190"
                value={calories}
                error={formErrors.calories}
                onChange={(v) => {
                  setCalories(v);
                  if (formErrors.calories) setFormErrors((prev) => ({ ...prev, calories: undefined }));
                }}
              />
              <PastelInput
                label="หนึ่งหน่วยบริโภค"
                placeholder="เช่น 1 ขวด (350 มล.)"
                value={portion}
                onChange={setPortion}
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <PastelInput
                label="โปรตีน (ก.)"
                type="number"
                placeholder="0"
                value={proteinG}
                onChange={setProteinG}
                className="text-xs"
              />
              <PastelInput
                label="คาร์บ (ก.)"
                type="number"
                placeholder="0"
                value={carbsG}
                onChange={setCarbsG}
                className="text-xs"
              />
              <PastelInput
                label="ไขมัน (ก.)"
                type="number"
                placeholder="0"
                value={fatG}
                onChange={setFatG}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <PastelInput
                label="น้ำตาล (ก.)"
                type="number"
                placeholder="0"
                value={sugarG}
                onChange={setSugarG}
                className="text-xs"
              />
              <PastelInput
                label="โซเดียม (มก.)"
                type="number"
                placeholder="0"
                value={sodiumMg}
                onChange={setSodiumMg}
                className="text-xs"
              />
              <PastelInput
                label="ใยอาหาร (ก.)"
                type="number"
                placeholder="0"
                value={fiberG}
                onChange={setFiberG}
                className="text-xs"
              />
            </div>

            <div className="p-2.5 rounded-2xl bg-[#F6F9FF] border border-[#E6EEFF] text-[11px] text-slate-500">
              💡 เกณฑ์องค์การอนามัยโลก (WHO): ควรรับน้ำตาลไม่เกิน <strong className="text-slate-700">24 ก./วัน</strong> (6 ช้อนชา) และโซเดียมไม่เกิน <strong className="text-slate-700">2,000 มก./วัน</strong>
            </div>

            <motion.button
              whileHover={{ scale: duplicateItem ? 1 : 1.01 }}
              whileTap={{ scale: duplicateItem ? 1 : 0.98 }}
              type="submit"
              disabled={saving || Boolean(duplicateItem)}
              className={`w-full py-3 rounded-full font-semibold text-sm flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                duplicateItem
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#4B7BF5] to-[#6FA0FF] text-white shadow-lg shadow-[#4B7BF5]/25 cursor-pointer'
              }`}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {duplicateItem ? 'มีชื่อนี้ในฐานข้อมูลแล้ว' : 'บันทึกข้อมูลลงฐานข้อมูล'}
            </motion.button>
          </form>
        </div>
      </PastelModal>

      <Toast message={toast.msg} type={toast.type} onClose={() => setToast({ ...toast, msg: null })} />
    </AppShell>
  );
}
