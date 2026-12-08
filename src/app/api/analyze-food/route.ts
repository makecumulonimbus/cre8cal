import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { FoodAnalysisResult, FoodItemCategory } from '@/types/health';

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
  let mode: 'meal' | 'label' = 'meal';
  try {
    const body = await req.json();
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      hint = '',
      mode: reqMode = 'meal',
    } = body as {
      imageBase64?: string;
      mimeType?: string;
      hint?: string;
      mode?: 'meal' | 'label';
    };
    mode = reqMode === 'label' ? 'label' : 'meal';

    if (!imageBase64) {
      return NextResponse.json({ error: 'กรุณาอัปโหลดรูปภาพก่อนวิเคราะห์' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      if (mode === 'label') {
        return NextResponse.json({
          ...MOCK_LABEL_SAMPLE,
          name: hint ? hint : MOCK_LABEL_SAMPLE.name,
          isMock: true,
        });
      }
      const idx = imageBase64.length % MOCK_FOOD_SAMPLES.length;
      const sample = MOCK_FOOD_SAMPLES[idx];
      return NextResponse.json({
        ...sample,
        name: hint ? `${hint} (${sample.name})` : sample.name,
        isMock: true,
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt =
      mode === 'label'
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

    const contents = [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
        ],
      },
    ];

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: { responseMimeType: 'application/json' },
      });
    } catch (primaryErr) {
      const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
      if (msg.includes('404') || msg.includes('not found') || msg.includes('503')) {
        response = await ai.models.generateContent({
          model: 'gemini-2.0-flash',
          contents,
          config: { responseMimeType: 'application/json' },
        });
      } else {
        throw primaryErr;
      }
    }

    const parsed = extractJsonObject(response.text || '');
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
    const errMsg = error instanceof Error ? error.message : String(error);
    const fallback = mode === 'label' ? MOCK_LABEL_SAMPLE : MOCK_FOOD_SAMPLES[0];
    return NextResponse.json({
      ...fallback,
      confidence: 'โหมดสำรอง (เชื่อมต่อ Gemini ไม่สำเร็จ)',
      debugError: errMsg.slice(0, 220),
      isMock: true,
    });
  }
}
