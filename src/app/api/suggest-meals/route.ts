import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export interface MealSuggestion {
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

const FALLBACK_THAI_MEALS: (MealSuggestion & { tags: string[] })[] = [
  {
    name: 'อกไก่นุ่ม + ข้าวกล้อง + ไข่ต้ม 1 ฟอง',
    portion: '1 ชุด',
    calories: 380,
    proteinG: 38,
    carbsG: 42,
    fatG: 6,
    sugarG: 2,
    sodiumMg: 540,
    whereToFind: '7-Eleven / ร้านสะดวกซื้อ',
    reason: 'โปรตีนสูง ไขมันต่ำ อิ่มนานไม่เกินเป้า',
    tags: ['7-11', 'โปรตีนสูง', 'เบาๆ'],
  },
  {
    name: 'เกาเหลาหมูตุ๋น/ลูกชิ้น ไม่กระเทียมเจียว + ข้าวครึ่งทัพพี',
    portion: '1 ชาม',
    calories: 340,
    proteinG: 28,
    carbsG: 32,
    fatG: 10,
    sugarG: 3,
    sodiumMg: 780,
    whereToFind: 'ร้านก๋วยเตี๋ยวทั่วไป',
    reason: 'ได้โปรตีนและผัก แคลอรี่กำลังดี น้ำตาลน้อย',
    tags: ['ร้านตามสั่ง', 'เบาๆ', 'โปรตีนสูง'],
  },
  {
    name: 'สุกี้น้ำอกไก่/ทะเล (น้ำจิ้มแยก)',
    portion: '1 ชาม',
    calories: 310,
    proteinG: 27,
    carbsG: 34,
    fatG: 7,
    sugarG: 5,
    sodiumMg: 690,
    whereToFind: 'ร้านตามสั่ง / ฟู้ดคอร์ท',
    reason: 'ผักเยอะ อิ่มท้อง คุมแคลอรี่ง่าย',
    tags: ['ร้านตามสั่ง', 'เบาๆ'],
  },
  {
    name: 'ข้าวกะเพราอกไก่ไม่ใส่น้ำมัน + ไข่ดาวน้ำ',
    portion: '1 จาน',
    calories: 470,
    proteinG: 36,
    carbsG: 54,
    fatG: 10,
    sugarG: 4,
    sodiumMg: 750,
    whereToFind: 'ร้านอาหารตามสั่ง',
    reason: 'อร่อยคุ้นเคย โปรตีนแน่น ไขมันน้อยกว่าปกติ',
    tags: ['ร้านตามสั่ง', 'โปรตีนสูง'],
  },
  {
    name: 'สลัดอกไก่ย่าง + น้ำสลัดงาซีอิ๊วญี่ปุ่น',
    portion: '1 กล่อง',
    calories: 260,
    proteinG: 26,
    carbsG: 16,
    fatG: 9,
    sugarG: 4,
    sodiumMg: 480,
    whereToFind: '7-Eleven / ซูเปอร์มาร์เก็ต',
    reason: 'เบาแคลอรี่ เหมาะกับมื้อเย็นหรือวันแคลเหลือน้อย',
    tags: ['7-11', 'เบาๆ', 'โปรตีนสูง'],
  },
  {
    name: 'นมโปรตีนสูงสูตรไม่เติมน้ำตาล + กล้วยหอม 1 ลูก',
    portion: '1 ขวด + 1 ลูก',
    calories: 280,
    proteinG: 28,
    carbsG: 34,
    fatG: 3,
    sugarG: 10,
    sodiumMg: 160,
    whereToFind: '7-Eleven / ร้านสะดวกซื้อ',
    reason: 'สะดวก กินไว ได้โปรตีนทันที',
    tags: ['7-11', 'โปรตีนสูง', 'เบาๆ'],
  },
  {
    name: 'โยเกิร์ตกรีก/รสธรรมชาติไม่หวาน + ถั่วอัลมอนด์ 1 กำมือ',
    portion: '1 ถ้วย',
    calories: 210,
    proteinG: 15,
    carbsG: 14,
    fatG: 11,
    sugarG: 4,
    sodiumMg: 90,
    whereToFind: '7-Eleven / ซูเปอร์มาร์เก็ต',
    reason: 'ของว่างแคลต่ำ น้ำตาลน้อย อยู่ท้อง',
    tags: ['7-11', 'เบาๆ'],
  },
];

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const remainingCalories = Math.max(120, Number(body.remainingCalories) || 500);
    const remainingProteinG = Math.max(0, Number(body.remainingProteinG) || 30);
    const remainingSugarG = Math.max(0, Number(body.remainingSugarG) ?? 15);
    const mealTypeLabel = String(body.mealTypeLabel || 'มื้อถัดไป');
    const preference = String(body.preference || 'อะไรก็ได้');
    const goal = String(body.goal || 'lose');
    const recentMeals: string[] = Array.isArray(body.recentMeals) ? body.recentMeals.slice(0, 8) : [];

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Smart fallback filtered by remaining calories and preference
      const sorted = [...FALLBACK_THAI_MEALS].sort((a, b) => {
        const aPref = preference !== 'อะไรก็ได้' && a.tags.some((t) => preference.includes(t)) ? -200 : 0;
        const bPref = preference !== 'อะไรก็ได้' && b.tags.some((t) => preference.includes(t)) ? -200 : 0;
        const aFit = Math.abs(a.calories - Math.min(remainingCalories, 480)) + aPref;
        const bFit = Math.abs(b.calories - Math.min(remainingCalories, 480)) + bPref;
        return aFit - bFit;
      });
      const suggestions: MealSuggestion[] = sorted.slice(0, 3).map(({ tags: _t, ...item }) => item);
      return NextResponse.json({ suggestions, isMock: true });
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `คุณคือนักโภชนาการไทย (Cre8Cal AI) ช่วยแนะนำเมนูอาหารไทย 3 เมนูที่หาซื้อได้จริงในประเทศไทย สำหรับ "${mealTypeLabel}"

เงื่อนไขของผู้ใช้ตอนนี้:
- แคลอรี่ที่ยังเหลือวันนี้: ${remainingCalories} kcal (แต่ละเมนูไม่ควรเกิน ${Math.min(remainingCalories, 750)} kcal)
- โปรตีนที่ควรเติมเพิ่ม: ประมาณ ${remainingProteinG} กรัม
- น้ำตาลที่เหลือตามเกณฑ์ WHO: ${remainingSugarG} กรัม (เน้นน้ำตาลต่ำ)
- เป้าหมายสุขภาพ: ${goal === 'lose' ? 'ลดน้ำหนัก' : goal === 'gain' ? 'เพิ่มกล้ามเนื้อ' : 'ดูแลสุขภาพ'}
- ความต้องการพิเศษ: ${preference}
- มื้อที่กินไปแล้ววันนี้ (ห้ามแนะนำซ้ำ): ${recentMeals.length ? recentMeals.join(', ') : 'ยังไม่มี'}

ตอบเป็น JSON เท่านั้น ตามโครงสร้างนี้ (ภาษาไทย สั้น กระชับ):
{
  "suggestions": [
    {
      "name": "ชื่อเมนูภาษาไทย",
      "portion": "เช่น 1 จาน / 1 ชาม / 1 ชุด",
      "calories": ตัวเลขจำนวนเต็ม,
      "proteinG": ตัวเลขจำนวนเต็ม,
      "carbsG": ตัวเลขจำนวนเต็ม,
      "fatG": ตัวเลขจำนวนเต็ม,
      "sugarG": ตัวเลขจำนวนเต็ม,
      "sodiumMg": ตัวเลขจำนวนเต็ม,
      "whereToFind": "เช่น 7-Eleven / ร้านตามสั่ง / ร้านก๋วยเตี๋ยว",
      "reason": "เหตุผลสั้นๆ 1 ประโยคไม่เกิน 50 ตัวอักษร"
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { responseMimeType: 'application/json' },
    });

    const rawText = response.text || '';
    const parsed = JSON.parse(rawText);
    const list: MealSuggestion[] = Array.isArray(parsed.suggestions) ? parsed.suggestions.slice(0, 3) : [];

    if (list.length === 0) {
      throw new Error('Empty suggestions');
    }

    return NextResponse.json({
      suggestions: list.map((item) => ({
        name: String(item.name || 'เมนูแนะนำ'),
        portion: String(item.portion || '1 ที่'),
        calories: Math.max(0, Math.round(Number(item.calories) || 350)),
        proteinG: Math.max(0, Math.round(Number(item.proteinG) || 20)),
        carbsG: Math.max(0, Math.round(Number(item.carbsG) || 35)),
        fatG: Math.max(0, Math.round(Number(item.fatG) || 10)),
        sugarG: Math.max(0, Math.round(Number(item.sugarG) || 4)),
        sodiumMg: Math.max(0, Math.round(Number(item.sodiumMg) || 500)),
        whereToFind: String(item.whereToFind || 'หาซื้อได้ทั่วไป'),
        reason: String(item.reason || 'เหมาะกับโควต้าที่เหลือของคุณ'),
      })),
      isMock: false,
    });
  } catch (error) {
    console.error('suggest-meals error:', error);
    const fallback = FALLBACK_THAI_MEALS.slice(0, 3).map(({ tags: _t, ...item }) => item);
    return NextResponse.json({ suggestions: fallback, isMock: true });
  }
}
