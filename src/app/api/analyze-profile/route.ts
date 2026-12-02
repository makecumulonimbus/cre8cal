import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { AIHealthPlan, ActivityLevel, Gender, HealthGoal } from '@/types/health';
import { calculateBMI, calculateRecommendedCalories, getBMICategory } from '@/lib/healthUtils';

interface AnalyzeProfileInput {
  displayName?: string;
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
}

function buildRuleBasedPlan(input: AnalyzeProfileInput): AIHealthPlan {
  const { bmr, tdee, target } = calculateRecommendedCalories({
    gender: input.gender,
    age: input.age,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    activityLevel: input.activityLevel,
    goal: input.goal,
  });

  const bmi = calculateBMI(input.weightKg, input.heightCm);
  const bmiInfo = getBMICategory(bmi);

  // Macros split based on goal
  const proteinRatio = input.goal === 'gain' ? 0.3 : input.goal === 'lose' ? 0.32 : 0.25;
  const fatRatio = 0.25;
  const carbsRatio = 1 - proteinRatio - fatRatio;

  const recommendedProteinG = Math.round((target * proteinRatio) / 4);
  const recommendedFatG = Math.round((target * fatRatio) / 9);
  const recommendedCarbsG = Math.round((target * carbsRatio) / 4);
  const recommendedWaterMl = Math.max(2000, Math.round((input.weightKg * 33) / 100) * 100);

  const goalLabel =
    input.goal === 'lose'
      ? 'ลดน้ำหนักและลดไขมันส่วนเกิน'
      : input.goal === 'gain'
      ? 'เพิ่มน้ำหนักและเสริมสร้างกล้ามเนื้อ'
      : 'รักษาน้ำหนักและดูแลสุขภาพให้แข็งแรง';

  const targetText =
    input.targetWeightKg && input.targetWeightKg !== input.weightKg
      ? ` จาก ${input.weightKg} กก. สู่เป้าหมาย ${input.targetWeightKg} กก.`
      : '';

  const summary = `คุณ${input.displayName || ''} มีค่า BMI อยู่ที่ ${bmi} (${bmiInfo.label}) พลังงานพื้นฐาน BMR ~${bmr.toLocaleString()} kcal และ TDEE ~${tdee.toLocaleString()} kcal สำหรับเป้าหมาย${goalLabel}${targetText} แนะนำให้คุมพลังงานไว้ที่ประมาณ ${target.toLocaleString()} kcal/วัน เพื่อให้เห็นผลอย่างยั่งยืนและไม่โทรมครับ`;

  const workoutPlan =
    input.goal === 'lose'
      ? [
          'คาร์ดิโอโซน 2 (เดินเร็ว / วิ่งเหยาะ / ปั่นจักรยาน) 30–40 นาที 3–4 วัน/สัปดาห์',
          'เวทเทรนนิ่งหรือบอดี้เวท 2–3 วัน/สัปดาห์ เพื่อรักษามวลกล้ามเนื้อและเพิ่มการเผาผลาญ',
          'ตั้งเป้าเดินให้ได้อย่างน้อย 7,000–8,000 ก้าวต่อวัน',
        ]
      : input.goal === 'gain'
      ? [
          'เวทเทรนนิ่งเน้นกล้ามเนื้อมัดใหญ่ (Push/Pull/Legs หรือ Upper/Lower) 3–4 วัน/สัปดาห์',
          'คาร์ดิโอเบาๆ 15–20 นาที 1–2 วัน/สัปดาห์ เพื่อความแข็งแรงของหัวใจ',
          'พักผ่อนให้เพียงพอ 7–8 ชั่วโมง เพื่อให้กล้ามเนื้อฟื้นตัวและเติบโต',
        ]
      : [
          'ออกกำลังกายผสมผสาน เวทเทรนนิ่ง 2 วัน + คาร์ดิโอ 2 วัน/สัปดาห์',
          'ยืดเหยียดหรือโยคะ 15 นาทีในวันพัก เพื่อลดอาการตึงล้าจากการทำงาน',
          'รักษาความสม่ำเสมอและเช็กอินบนปฏิทินอย่างน้อย 5 วัน/สัปดาห์',
        ];

  const nutritionTips = [
    `เน้นโปรตีนให้ได้ประมาณ ${recommendedProteinG} กรัม/วัน (อกไก่ ไข่ ปลา เต้าหู้ กรีกโยเกิร์ต)`,
    input.dietPreference && input.dietPreference !== 'ทานปกติ'
      ? `ปรับเมนูให้สอดคล้องกับแนวทาง "${input.dietPreference}" โดยไม่ตัดสารอาหารจำเป็น`
      : 'แบ่งสัดส่วนจานอาหารเป็น ผัก 2 ส่วน : โปรตีน 1 ส่วน : ข้าวแป้งไม่ขัดสี 1 ส่วน',
    `ดื่มน้ำให้ครบ ${(recommendedWaterMl / 1000).toFixed(1)} ลิตร/วัน และหลีกเลี่ยงเครื่องดื่มน้ำตาลสูง`,
  ];

  const estimatedWeeklyChange =
    input.goal === 'lose'
      ? 'ลดประมาณ 0.3 – 0.5 กก./สัปดาห์ (ปลอดภัยและยั่งยืน)'
      : input.goal === 'gain'
      ? 'เพิ่มประมาณ 0.2 – 0.4 กก./สัปดาห์ (เน้นเพิ่มกล้ามเนื้อ)'
      : 'รักษาน้ำหนักให้คงที่ ±0.2 กก./สัปดาห์';

  return {
    summary,
    recommendedCalories: target,
    recommendedProteinG,
    recommendedCarbsG,
    recommendedFatG,
    recommendedWaterMl,
    workoutPlan,
    nutritionTips,
    estimatedWeeklyChange,
    generatedAt: new Date().toISOString(),
    isMock: true,
  };
}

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
  let input: AnalyzeProfileInput | null = null;
  try {
    input = (await req.json()) as AnalyzeProfileInput;
    if (!input?.weightKg || !input?.heightCm || !input?.age) {
      return NextResponse.json({ error: 'กรุณากรอกน้ำหนัก ส่วนสูง และอายุให้ครบถ้วน' }, { status: 400 });
    }

    const fallback = buildRuleBasedPlan(input);
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(fallback);
    }

    const ai = new GoogleGenAI({ apiKey });
    const bmi = calculateBMI(input.weightKg, input.heightCm);
    const prompt = `คุณคือโค้ชสุขภาพและนักโภชนาการส่วนตัว กรุณาวิเคราะห์ข้อมูลเริ่มต้นของผู้ใช้ใหม่และสร้างแผนสุขภาพเฉพาะบุคคลเป็นภาษาไทย

ข้อมูลผู้ใช้:
- ชื่อ: ${input.displayName || 'ผู้ใช้งาน'}
- เพศ: ${input.gender}, อายุ: ${input.age} ปี
- ส่วนสูง: ${input.heightCm} ซม., น้ำหนักปัจจุบัน: ${input.weightKg} กก. (BMI: ${bmi})
- ไขมัน: ${input.bodyFatPercent ? `${input.bodyFatPercent}%` : 'ไม่ระบุ'}, รอบเอว: ${input.waistCm ? `${input.waistCm} ซม.` : 'ไม่ระบุ'}
- ระดับกิจกรรม: ${input.activityLevel}
- เป้าหมาย: ${input.goal === 'lose' ? 'ลดน้ำหนัก' : input.goal === 'gain' ? 'เพิ่มกล้ามเนื้อ' : 'คงน้ำหนัก'}
- น้ำหนักเป้าหมาย: ${input.targetWeightKg ? `${input.targetWeightKg} กก.` : 'ไม่ระบุ'} ภายใน ${input.targetTimelineWeeks ? `${input.targetTimelineWeeks} สัปดาห์` : 'ไม่ระบุ'}
- แนวทางการกิน: ${input.dietPreference || 'ทานปกติ'}
- ข้อจำกัด/โรคประจำตัว: ${input.healthConditions || 'ไม่มี'}

ค่าอ้างอิงเบื้องต้น: แคลอรี่เป้าหมาย ~${fallback.recommendedCalories} kcal/วัน

ตอบกลับเป็น JSON เท่านั้น ตามโครงสร้างนี้:
{
  "summary": "วิเคราะห์สภาพร่างกายปัจจุบันและแนวทางสู่เป้าหมาย 2-3 ประโยคภาษาไทยที่อบอุ่นชัดเจน",
  "recommendedCalories": ตัวเลขจำนวนเต็ม (kcal/วัน ที่ปลอดภัย ไม่ต่ำกว่า 1200),
  "recommendedProteinG": ตัวเลขจำนวนเต็ม (กรัม/วัน),
  "recommendedCarbsG": ตัวเลขจำนวนเต็ม (กรัม/วัน),
  "recommendedFatG": ตัวเลขจำนวนเต็ม (กรัม/วัน),
  "recommendedWaterMl": ตัวเลขจำนวนเต็ม (มล./วัน เช่น 2200),
  "workoutPlan": ["คำแนะนำการออกกำลังกายข้อ 1", "ข้อ 2", "ข้อ 3"],
  "nutritionTips": ["คำแนะนำโภชนาการข้อ 1", "ข้อ 2", "ข้อ 3"],
  "estimatedWeeklyChange": "อัตราการเปลี่ยนแปลงที่คาดหวังต่อสัปดาห์สั้นๆ"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { responseMimeType: 'application/json' },
    });

    const parsed = extractJsonObject(response.text || '');
    if (!parsed) {
      return NextResponse.json(fallback);
    }

    const plan: AIHealthPlan = {
      summary: String(parsed.summary || fallback.summary),
      recommendedCalories: Math.max(1200, Math.round(Number(parsed.recommendedCalories) || fallback.recommendedCalories)),
      recommendedProteinG: Math.max(40, Math.round(Number(parsed.recommendedProteinG) || fallback.recommendedProteinG)),
      recommendedCarbsG: Math.max(50, Math.round(Number(parsed.recommendedCarbsG) || fallback.recommendedCarbsG)),
      recommendedFatG: Math.max(25, Math.round(Number(parsed.recommendedFatG) || fallback.recommendedFatG)),
      recommendedWaterMl: Math.max(1500, Math.round(Number(parsed.recommendedWaterMl) || fallback.recommendedWaterMl)),
      workoutPlan: Array.isArray(parsed.workoutPlan) && parsed.workoutPlan.length
        ? parsed.workoutPlan.map(String)
        : fallback.workoutPlan,
      nutritionTips: Array.isArray(parsed.nutritionTips) && parsed.nutritionTips.length
        ? parsed.nutritionTips.map(String)
        : fallback.nutritionTips,
      estimatedWeeklyChange: String(parsed.estimatedWeeklyChange || fallback.estimatedWeeklyChange),
      generatedAt: new Date().toISOString(),
      isMock: false,
    };

    return NextResponse.json(plan);
  } catch (error) {
    console.error('Analyze profile error:', error);
    if (input) {
      return NextResponse.json(buildRuleBasedPlan(input));
    }
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการวิเคราะห์แผนสุขภาพ' }, { status: 500 });
  }
}
