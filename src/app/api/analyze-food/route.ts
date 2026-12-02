import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { FoodAnalysisResult } from '@/types/health';

const MOCK_FOOD_SAMPLES: Omit<FoodAnalysisResult, 'isMock'>[] = [
  {
    name: 'ข้าวกะเพราไก่ไข่ดาว',
    calories: 630,
    proteinG: 32,
    carbsG: 68,
    fatG: 24,
    portion: '1 จานมาตรฐาน',
    healthTip: 'โปรตีนค่อนข้างดี หากต้องการลดไขมันในมื้อถัดไปสามารถเปลี่ยนไข่ดาวเป็นไข่ต้มได้ครับ',
    confidence: 'ปานกลาง (โหมดจำลอง AI)',
  },
  {
    name: 'ข้าวอกไก่ย่าง + ผักลวก',
    calories: 480,
    proteinG: 42,
    carbsG: 52,
    fatG: 10,
    portion: '1 กล่อง',
    healthTip: 'มื้อนี้สมดุลดีมาก โปรตีนสูงและไขมันต่ำ เหมาะกับการคุมน้ำหนักครับ',
    confidence: 'ปานกลาง (โหมดจำลอง AI)',
  },
  {
    name: 'ก๋วยเตี๋ยวเส้นเล็กต้มยำหมูสับ',
    calories: 410,
    proteinG: 22,
    carbsG: 56,
    fatG: 11,
    portion: '1 ชาม',
    healthTip: 'แคลอรี่กำลังดี ระวังปริมาณโซเดียมจากน้ำซุป ไม่ควรซดน้ำซุปจนหมดครับ',
    confidence: 'ปานกลาง (โหมดจำลอง AI)',
  },
  {
    name: 'สลัดแซลมอนย่าง + อะโวคาโด',
    calories: 440,
    proteinG: 34,
    carbsG: 18,
    fatG: 26,
    portion: '1 ชามใหญ่',
    healthTip: 'อุดมด้วยไขมันดี (Omega-3) และโปรตีนคุณภาพสูง ยอดเยี่ยมมากครับ',
    confidence: 'ปานกลาง (โหมดจำลอง AI)',
  },
];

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
  try {
    const body = await req.json();
    const { imageBase64, mimeType = 'image/jpeg', hint = '' } = body as {
      imageBase64?: string;
      mimeType?: string;
      hint?: string;
    };

    if (!imageBase64) {
      return NextResponse.json({ error: 'กรุณาอัปโหลดรูปภาพอาหารก่อนวิเคราะห์' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Smart Mock fallback when GEMINI_API_KEY is not configured yet
    if (!apiKey) {
      const idx = imageBase64.length % MOCK_FOOD_SAMPLES.length;
      const sample = MOCK_FOOD_SAMPLES[idx];
      const result: FoodAnalysisResult = {
        ...sample,
        name: hint ? `${hint} (${sample.name})` : sample.name,
        isMock: true,
      };
      return NextResponse.json(result);
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `คุณคือนักโภชนาการผู้เชี่ยวชาญ กรุณาวิเคราะห์รูปภาพอาหารนี้และประมาณค่าพลังงานและสารอาหารเป็นภาษาไทย
${hint ? `ข้อมูลเพิ่มเติมจากผู้ใช้: "${hint}"` : ''}
ตอบกลับเป็น JSON เท่านั้น (ห้ามใส่ markdown หรือข้อความอื่นนอก JSON) ตามโครงสร้างนี้:
{
  "name": "ชื่อเมนูอาหารภาษาไทยที่กระชับชัดเจน",
  "calories": ตัวเลขจำนวนเต็ม (kcal),
  "proteinG": ตัวเลขจำนวนเต็ม (กรัม),
  "carbsG": ตัวเลขจำนวนเต็ม (กรัม),
  "fatG": ตัวเลขจำนวนเต็ม (กรัม),
  "portion": "ปริมาณโดยประมาณ เช่น 1 จาน / 1 ชาม",
  "healthTip": "คำแนะนำด้านโภชนาการสั้นๆ 1 ประโยคภาษาไทย",
  "confidence": "สูง หรือ ปานกลาง หรือ ต่ำ"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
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
      ],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text || '';
    const parsed = extractJsonObject(rawText);

    if (!parsed) {
      throw new Error('ไม่สามารถแปลงผลลัพธ์จาก AI ได้');
    }

    const result: FoodAnalysisResult = {
      name: String(parsed.name || 'อาหารไม่ระบุชื่อ'),
      calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
      proteinG: Math.max(0, Math.round(Number(parsed.proteinG) || 0)),
      carbsG: Math.max(0, Math.round(Number(parsed.carbsG) || 0)),
      fatG: Math.max(0, Math.round(Number(parsed.fatG) || 0)),
      portion: String(parsed.portion || '1 ที่'),
      healthTip: String(parsed.healthTip || 'รับประทานให้หลากหลายและดื่มน้ำให้เพียงพอครับ'),
      confidence: String(parsed.confidence || 'ปานกลาง'),
      isMock: false,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error('Food analysis error:', error);
    const fallback = MOCK_FOOD_SAMPLES[0];
    return NextResponse.json({
      ...fallback,
      confidence: 'โหมดสำรอง (เชื่อมต่อ Gemini ไม่สำเร็จ)',
      isMock: true,
    });
  }
}
