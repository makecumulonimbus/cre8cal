import { NextRequest, NextResponse } from 'next/server';
import { FoodAnalysisResult, FoodItemCategory } from '@/types/health';
import { formatGeminiErrorThai, generateGeminiJson, getGeminiApiKey } from '@/lib/gemini';

export const maxDuration = 60;

const MOCK_FOOD_SAMPLES: Omit<FoodAnalysisResult, 'isMock'>[] = [
  {
    name: 'ข้าวกะเพราไก่ไข่ดาว',
    itemCategory: 'food',
    calories: 630,
    proteinG: 32,
    carbsG: 68,
    fatG: 24,
    sugarG: 6,
    sodiumMg: 980,
    fiberG: 3,
    portion: '1 จานมาตรฐาน',
    healthTip: 'โปรตีนค่อนข้างดี หากต้องการลดไขมันในมื้อถัดไปสามารถเปลี่ยนไข่ดาวเป็นไข่ต้มได้ครับ',
    confidence: 'ปานกลาง (โหมดจำลอง AI)',
  },
  {
    name: 'ข้าวอกไก่ย่าง + ผักลวก',
    itemCategory: 'food',
    calories: 480,
    proteinG: 42,
    carbsG: 52,
    fatG: 10,
    sugarG: 3,
    sodiumMg: 620,
    fiberG: 5,
    portion: '1 กล่อง',
    healthTip: 'มื้อนี้สมดุลดีมาก โปรตีนสูง น้ำตาลต่ำ เหมาะกับการคุมน้ำหนักครับ',
    confidence: 'ปานกลาง (โหมดจำลอง AI)',
  },
];

const MOCK_LABEL_SAMPLE: Omit<FoodAnalysisResult, 'isMock'> = {
  name: 'นมโปรตีนสูง รสช็อกโกแลต (สูตรน้ำตาลน้อย)',
  brand: 'ตัวอย่างฉลาก',
  itemCategory: 'drink',
  calories: 210,
  proteinG: 28,
  carbsG: 14,
  fatG: 4,
  sugarG: 5,
  sodiumMg: 210,
  fiberG: 2,
  portion: '1 ขวด (350 มล.)',
  healthTip: 'โปรตีนสูงและน้ำตาลเพียง 5 ก. เหมาะดื่มหลังออกกำลังกายหรือเป็นมื้อว่างครับ',
  confidence: 'โหมดจำลอง (ใส่ GEMINI_API_KEY เพื่ออ่านฉลากจริง)',
};

function extractJsonObject(text: string): Record<string, unknown> | null {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(req: NextRequest) {
  let mode: 'meal' | 'label' | 'text' = 'meal';
  try {
    const body = await req.json();
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      hint = '',
      foodName = '',
      brand = '',
      mode: reqMode = 'meal',
    } = body as {
      imageBase64?: string;
      mimeType?: string;
      hint?: string;
      foodName?: string;
      brand?: string;
      mode?: 'meal' | 'label' | 'text';
    };

    const trimmedName = foodName.trim();
    const isTextOnly = !imageBase64 && Boolean(trimmedName);
    mode = isTextOnly ? 'text' : reqMode === 'label' ? 'label' : 'meal';

    if (!imageBase64 && !trimmedName) {
      return NextResponse.json(
        { error: 'กรุณาอัปโหลดรูปภาพหรือระบุชื่ออาหาร/เครื่องดื่มก่อนวิเคราะห์' },
        { status: 400 }
      );
    }

    const apiKey = getGeminiApiKey();

    if (!apiKey) {
      return NextResponse.json(
        { error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในระบบ กรุณาใส่คีย์ก่อนใช้งาน AI ครับ' },
        { status: 503 }
      );
    }

    const prompt =
      mode === 'text'
        ? `คุณคือนักโภชนาการผู้เชี่ยวชาญในประเทศไทย กรุณาประมาณค่าพลังงานและสารอาหารสำหรับอาหารหรือเครื่องดื่มต่อไปนี้ให้แม่นยำที่สุดตามมาตรฐานอาหาร/สินค้าในไทยเป็นภาษาไทย
ชื่ออาหาร/สินค้า: "${trimmedName}"${brand.trim() ? `\nยี่ห้อ/แบรนด์: "${brand.trim()}"` : ''}${hint.trim() ? `\nรายละเอียดเพิ่มเติม: "${hint.trim()}"` : ''}
ตอบกลับเป็น JSON เท่านั้นตามโครงสร้างนี้:
{
  "name": "ชื่ออาหาร/สินค้าภาษาไทยที่ชัดเจน",
  "brand": "ชื่อยี่ห้อ/แบรนด์ (ถ้าเป็นสินค้ามีแบรนด์ หรือใส่ค่าว่างถ้าเป็นอาหารทั่วไป)",
  "itemCategory": "food" หรือ "drink" หรือ "snack",
  "calories": ตัวเลขจำนวนเต็ม (kcal ต่อ 1 หน่วยบริโภคมาตรฐาน),
  "proteinG": ตัวเลขจำนวนเต็ม (กรัม),
  "carbsG": ตัวเลขจำนวนเต็ม (กรัม),
  "fatG": ตัวเลขจำนวนเต็ม (กรัม),
  "sugarG": ตัวเลขจำนวนเต็ม (น้ำตาล กรัม),
  "sodiumMg": ตัวเลขจำนวนเต็ม (โซเดียม มิลลิกรัม),
  "fiberG": ตัวเลขจำนวนเต็ม (ใยอาหาร กรัม),
  "portion": "ปริมาณ 1 หน่วยบริโภคมาตรฐาน เช่น 1 จาน / 1 ขวด (350 มล.) / 1 แก้ว",
  "healthTip": "คำแนะนำหรือจุดเด่นด้านโภชนาการสั้นๆ 1 ประโยคภาษาไทย",
  "confidence": "สูง หรือ ปานกลาง หรือ ต่ำ"
}`
        : mode === 'label'
        ? `คุณคือผู้เชี่ยวชาญการอ่านฉลากโภชนาการ (Nutrition Facts Label OCR) กรุณาอ่านข้อมูลจากรูปฉลากอาหาร/เครื่องดื่มนี้ให้แม่นยำที่สุดเป็นภาษาไทย
${hint ? `ข้อมูลเพิ่มเติมจากผู้ใช้: "${hint}"` : ''}
หากฉลากระบุ "จำนวนหน่วยบริโภคต่อภาชนะ" มากกว่า 1 ให้ยึดค่าต่อ 1 หน่วยบริโภคตามฉลาก และระบุใน portion ให้ชัดเจน
ตอบกลับเป็น JSON เท่านั้นตามโครงสร้างนี้:
{
  "name": "ชื่อสินค้า/อาหาร/เครื่องดื่มภาษาไทย (รวมรสชาติถ้ามี)",
  "brand": "ชื่อยี่ห้อ/แบรนด์ (ถ้าไม่เห็นใส่ค่าว่าง)",
  "itemCategory": "food" หรือ "drink" หรือ "snack",
  "calories": ตัวเลขจำนวนเต็ม (kcal),
  "proteinG": ตัวเลข (กรัม),
  "carbsG": ตัวเลข (กรัม),
  "fatG": ตัวเลข (กรัม),
  "sugarG": ตัวเลข (น้ำตาล กรัม),
  "sodiumMg": ตัวเลขจำนวนเต็ม (โซเดียม มิลลิกรัม),
  "fiberG": ตัวเลข (ใยอาหาร กรัม),
  "portion": "ปริมาณหนึ่งหน่วยบริโภค เช่น 1 ขวด (350 มล.) หรือ 1 ซอง (45 ก.)",
  "healthTip": "สรุปจุดเด่นหรือข้อควรระวังจากฉลาก เช่น น้ำตาลสูง/โปรตีนสูง/โซเดียมสูง 1 ประโยคภาษาไทย",
  "confidence": "สูง หรือ ปานกลาง หรือ ต่ำ"
}`
        : `คุณคือนักโภชนาการผู้เชี่ยวชาญ กรุณาวิเคราะห์รูปภาพอาหารนี้และประมาณค่าพลังงานและสารอาหารเป็นภาษาไทย
${hint ? `ข้อมูลเพิ่มเติมจากผู้ใช้: "${hint}"` : ''}
ตอบกลับเป็น JSON เท่านั้นตามโครงสร้างนี้:
{
  "name": "ชื่อเมนูอาหารภาษาไทยที่กระชับชัดเจน",
  "itemCategory": "food" หรือ "drink" หรือ "snack",
  "calories": ตัวเลขจำนวนเต็ม (kcal),
  "proteinG": ตัวเลขจำนวนเต็ม (กรัม),
  "carbsG": ตัวเลขจำนวนเต็ม (กรัม),
  "fatG": ตัวเลขจำนวนเต็ม (กรัม),
  "sugarG": ตัวเลขจำนวนเต็ม (น้ำตาลโดยประมาณ กรัม),
  "sodiumMg": ตัวเลขจำนวนเต็ม (โซเดียมโดยประมาณ มิลลิกรัม),
  "fiberG": ตัวเลขจำนวนเต็ม (ใยอาหาร กรัม),
  "portion": "ปริมาณโดยประมาณ เช่น 1 จาน / 1 ชาม",
  "healthTip": "คำแนะนำด้านโภชนาการสั้นๆ 1 ประโยคภาษาไทย",
  "confidence": "สูง หรือ ปานกลาง หรือ ต่ำ"
}`;

    const parts = imageBase64
      ? [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
        ]
      : [{ text: prompt }];

    const { text: responseText } = await generateGeminiJson(parts);

    const parsed = extractJsonObject(responseText);
    if (!parsed) throw new Error('ไม่สามารถแปลงผลลัพธ์จาก AI ได้');

    const catRaw = String(parsed.itemCategory || 'food');
    const itemCategory: FoodItemCategory =
      catRaw === 'drink' || catRaw === 'snack' ? catRaw : 'food';

    const result: FoodAnalysisResult = {
      name: String(parsed.name || (mode === 'label' ? 'สินค้าไม่ระบุชื่อ' : 'อาหารไม่ระบุชื่อ')),
      brand: parsed.brand ? String(parsed.brand) : undefined,
      itemCategory,
      calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
      proteinG: Math.max(0, Math.round(Number(parsed.proteinG) || 0)),
      carbsG: Math.max(0, Math.round(Number(parsed.carbsG) || 0)),
      fatG: Math.max(0, Math.round(Number(parsed.fatG) || 0)),
      sugarG: Math.max(0, Math.round(Number(parsed.sugarG) || 0)),
      sodiumMg: Math.max(0, Math.round(Number(parsed.sodiumMg) || 0)),
      fiberG: Math.max(0, Math.round(Number(parsed.fiberG) || 0)),
      portion: String(parsed.portion || '1 ที่'),
      healthTip: String(parsed.healthTip || 'รับประทานให้หลากหลายและดื่มน้ำให้เพียงพอครับ'),
      confidence: String(parsed.confidence || 'ปานกลาง'),
      isMock: false,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Food/Label analysis error:', error);
    const { message, status } = formatGeminiErrorThai(error);
    const debugError = error instanceof Error ? error.message.slice(0, 220) : String(error);
    return NextResponse.json({ error: message, debugError }, { status });
  }
}
