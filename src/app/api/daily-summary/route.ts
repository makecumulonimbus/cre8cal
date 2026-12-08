import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { DailyAISummary, DailyLog, UserProfile } from '@/types/health';

function buildRuleBasedSummary(log: DailyLog, profile: UserProfile): DailyAISummary {
  const calIn = log.meals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
  const calBurned = log.exercises.reduce((s, e) => s + (Number(e.caloriesBurned) || 0), 0);
  const proteinG = log.meals.reduce((s, m) => s + (Number(m.proteinG) || 0), 0);
  const sugarG = log.meals.reduce((s, m) => s + (Number(m.sugarG) || 0), 0);
  const sodiumMg = log.meals.reduce((s, m) => s + (Number(m.sodiumMg) || 0), 0);
  const target = profile.dailyCalorieTarget || 2000;
  const waterTarget = profile.dailyWaterTargetMl || 2000;
  const diff = calIn - target;

  let score = 60;
  const highlights: string[] = [];
  const improvements: string[] = [];

  if (log.meals.length > 0) {
    if (calIn <= target && calIn >= target * 0.65) {
      score += 18;
      highlights.push(`ควบคุมแคลอรี่ได้ยอดเยี่ยม (${calIn.toLocaleString()} / ${target.toLocaleString()} kcal)`);
    } else if (calIn > target) {
      score -= Math.min(18, Math.round((diff / target) * 40));
      improvements.push(`แคลอรี่เกินเป้าหมายอยู่ ${diff.toLocaleString()} kcal`);
    } else {
      score += 5;
      improvements.push(`รับพลังงานน้อยกว่าเป้าค่อนข้างมาก (${calIn.toLocaleString()} kcal) ควรทานให้เพียงพอ`);
    }
  } else {
    score -= 20;
    improvements.push('ยังไม่ได้บันทึกมื้ออาหารของวันนี้');
  }

  if (log.exercises.length > 0) {
    score += 15;
    const totalMoves = log.exercises.reduce((s, e) => s + (e.exercisesCount || 0), 0);
    highlights.push(
      `ออกกำลังกาย ${log.exercises.length} กิจกรรม (${totalMoves} ท่า) เผาผลาญ ${calBurned.toLocaleString()} kcal`
    );
  } else if (log.restDayNote) {
    score += 5;
    highlights.push(`วางแผนวันพักฟื้นชัดเจน (${log.restDayNote})`);
  } else {
    improvements.push('วันนี้ยังไม่มีกิจกรรมออกกำลังกาย ลองเดินเร็วหรือยืดเหยียด 15-20 นาที');
  }

  if (log.waterMl >= waterTarget) {
    score += 7;
    highlights.push(`ดื่มน้ำครบตามเป้าหมาย (${(log.waterMl / 1000).toFixed(1)} ลิตร)`);
  } else {
    improvements.push(
      `ดื่มน้ำได้ ${log.waterMl.toLocaleString()} / ${waterTarget.toLocaleString()} มล. ควรจิบน้ำเพิ่มระหว่างวัน`
    );
  }

  if (log.sleepHours && log.sleepHours >= 7) {
    highlights.push(`นอนหลับพักผ่อนเพียงพอ (${log.sleepHours} ชม.)`);
  } else if (log.sleepHours && log.sleepHours < 6.5) {
    improvements.push(`นอนหลับเพียง ${log.sleepHours} ชม. ควรเข้านอนให้เร็วขึ้น`);
  }

  if (proteinG >= 70) {
    highlights.push(`ได้รับโปรตีนรวมดีมาก (${proteinG} กรัม)`);
  }

  if (sugarG > 24) {
    score -= 6;
    improvements.push(`ได้รับน้ำตาลรวม ${sugarG} ก. (เกินเกณฑ์แนะนำ 24 ก./วัน) ลองลดเครื่องดื่มหวานหรือขนม`);
  } else if (log.meals.length > 0 && sugarG > 0) {
    highlights.push(`คุมปริมาณน้ำตาลได้ดี (${sugarG} / 24 ก.)`);
  }

  if (sodiumMg > 2000) {
    improvements.push(`โซเดียมค่อนข้างสูง (${sodiumMg.toLocaleString()} มก.) ควรดื่มน้ำเพิ่มและลดอาหารรสจัด`);
  }

  score = Math.max(25, Math.min(100, score));

  const headline =
    score >= 85
      ? 'ยอดเยี่ยมมาก! วันนี้ดูแลสุขภาพได้ครบและสมดุล'
      : score >= 70
      ? 'ทำได้ดี! มีวินัยในการบันทึกและดูแลตัวเอง'
      : 'เริ่มต้นได้ดี พรุ่งนี้มาปรับสมดุลเพิ่มกันอีกนิดครับ';

  const overview = `วันนี้คุณรับพลังงานรวม ${calIn.toLocaleString()} kcal (เป้าหมาย ${target.toLocaleString()} kcal${
    diff > 0 ? `, เกินเป้า ${diff.toLocaleString()} kcal` : `, เหลือโควต้า ${Math.abs(diff).toLocaleString()} kcal`
  }) และเผาผลาญจากการออกกำลังกาย ${calBurned.toLocaleString()} kcal (สุทธิ ${(calIn - calBurned).toLocaleString()} kcal)`;

  const tomorrowTip =
    diff > 150
      ? 'พรุ่งนี้ลองเน้นโปรตีนไม่ติดมันและผักใบเขียวในมื้อเย็น พร้อมเดินเร็ว 20 นาทีเพื่อปรับสมดุลครับ'
      : log.exercises.length === 0
      ? 'พรุ่งนี้ลองตั้งเป้าออกกำลังกายเบาๆ อย่างน้อย 20-30 นาที เพื่อเพิ่มการเผาผลาญครับ'
      : 'รักษาวินัยที่ดีแบบนี้ต่อไป! อย่าลืมยืดเหยียดกล้ามเนื้อและดื่มน้ำให้ครบตั้งแต่ช่วงเช้าครับ';

  return {
    score,
    headline,
    overview,
    highlights: highlights.length ? highlights : ['บันทึกข้อมูลสุขภาพประจำวันเรียบร้อย'],
    improvements: improvements.length ? improvements : ['รักษาความสม่ำเสมอแบบนี้ต่อไปได้ดีมากครับ'],
    tomorrowTip,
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
  let payload: { log?: DailyLog; profile?: UserProfile } = {};
  try {
    payload = (await req.json()) as { log?: DailyLog; profile?: UserProfile };
    const { log, profile } = payload;

    if (!log || !profile) {
      return NextResponse.json({ error: 'ข้อมูลไม่ครบถ้วนสำหรับการสรุปรายวัน' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(buildRuleBasedSummary(log, profile));
    }

    const calIn = log.meals.reduce((s, m) => s + (Number(m.calories) || 0), 0);
    const calBurned = log.exercises.reduce((s, e) => s + (Number(e.caloriesBurned) || 0), 0);
    const proteinG = log.meals.reduce((s, m) => s + (Number(m.proteinG) || 0), 0);
    const carbsG = log.meals.reduce((s, m) => s + (Number(m.carbsG) || 0), 0);
    const fatG = log.meals.reduce((s, m) => s + (Number(m.fatG) || 0), 0);
    const sugarG = log.meals.reduce((s, m) => s + (Number(m.sugarG) || 0), 0);
    const sodiumMg = log.meals.reduce((s, m) => s + (Number(m.sodiumMg) || 0), 0);

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `คุณคือโค้ชสุขภาพและนักโภชนาการส่วนตัว กรุณาสรุปผลสุขภาพประจำวันที่ ${log.date} ให้กับคุณ ${profile.displayName} เป็นภาษาไทยที่อบอุ่น เป็นกันเอง และนำไปปฏิบัติได้จริง

ข้อมูลเป้าหมายผู้ใช้:
- เป้าหมาย: ${profile.goal === 'lose' ? 'ลดน้ำหนัก' : profile.goal === 'gain' ? 'เพิ่มกล้ามเนื้อ' : 'คงน้ำหนัก'}
- แคลอรี่สูงสุดต่อวัน: ${profile.dailyCalorieTarget} kcal
- เป้าหมายน้ำดื่ม: ${profile.dailyWaterTargetMl} ml
- น้ำหนักปัจจุบัน: ${profile.weightKg} kg, ส่วนสูง: ${profile.heightCm} cm

ข้อมูลที่บันทึกในวันนี้:
- มื้ออาหาร (${log.meals.length} มื้อ): ${log.meals.map((m) => `${m.name} (${m.calories} kcal)`).join(', ') || 'ยังไม่ได้บันทึก'}
- พลังงานรวมที่กิน: ${calIn} kcal (โปรตีน ${proteinG}g, คาร์บ ${carbsG}g, ไขมัน ${fatG}g, น้ำตาล ${sugarG}g [เกณฑ์แนะนำ ≤24g/วัน], โซเดียม ${sodiumMg}mg [เกณฑ์แนะนำ ≤2000mg/วัน])
- การออกกำลังกาย: ${
      log.exercises.length
        ? log.exercises
            .map((e) => `${e.name} [${e.category}, ${e.exercisesCount} ท่า, ${e.setsOrDuration}, เผาผลาญ ${e.caloriesBurned} kcal]`)
            .join('; ')
        : log.restDayNote
        ? `วันพักผ่อน (${log.restDayNote})`
        : 'ไม่ได้ออกกำลังกาย'
    }
- พลังงานเผาผลาญจากการออกกำลังกาย: ${calBurned} kcal
- น้ำดื่ม: ${log.waterMl} ml
- การนอน: ${log.sleepHours ? `${log.sleepHours} ชั่วโมง` : 'ไม่ระบุ'}

ตอบกลับเป็น JSON เท่านั้น ตามโครงสร้างนี้:
{
  "score": ตัวเลขคะแนนสุขภาพ 0-100,
  "headline": "พาดหัวสรุปสั้นๆ 1 ประโยค",
  "overview": "สรุปภาพรวมการกิน การออกกำลังกาย และแคลอรี่สุทธิ 2-3 ประโยค",
  "highlights": ["จุดเด่นวันนี้ 1", "จุดเด่นวันนี้ 2"],
  "improvements": ["สิ่งที่ควรปรับปรุง 1", "สิ่งที่ควรปรับปรุง 2"],
  "tomorrowTip": "คำแนะนำเฉพาะสำหรับวันพรุ่งนี้ 1-2 ประโยค"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: { responseMimeType: 'application/json' },
    });

    const parsed = extractJsonObject(response.text || '');
    if (!parsed) {
      return NextResponse.json(buildRuleBasedSummary(log, profile));
    }

    const summary: DailyAISummary = {
      score: Math.max(0, Math.min(100, Math.round(Number(parsed.score) || 75))),
      headline: String(parsed.headline || 'สรุปสุขภาพประจำวัน'),
      overview: String(parsed.overview || ''),
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights.map(String) : [],
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String) : [],
      tomorrowTip: String(parsed.tomorrowTip || ''),
      generatedAt: new Date().toISOString(),
      isMock: false,
    };

    return NextResponse.json(summary);
  } catch (error) {
    console.error('Daily summary error:', error);
    if (payload?.log && payload?.profile) {
      return NextResponse.json(buildRuleBasedSummary(payload.log, payload.profile));
    }
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการสร้างสรุปรายวัน' }, { status: 500 });
  }
}
