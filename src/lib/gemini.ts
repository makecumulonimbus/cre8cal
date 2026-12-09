import { GoogleGenAI, Part } from '@google/genai';

const DEFAULT_FAST_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
];

const TOTAL_BUDGET_MS = 24_000;
const PER_MODEL_TIMEOUT_MS = 12_000;
const DISCOVERY_TIMEOUT_MS = 4_000;

let cachedWorkingModel: string | null = null;

export function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || undefined;
}

export function formatGeminiErrorThai(error: unknown): { message: string; status: number } {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (lower.includes('timeout') || lower.includes('aborted') || lower.includes('timed out')) {
    return {
      status: 504,
      message: 'AI ใช้เวลาประมวลผลนานเกินไป กรุณาลองอัปโหลดรูปใหม่อีกครั้งครับ',
    };
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('resource_exhausted')) {
    return {
      status: 429,
      message: 'โควต้า Gemini AI เต็ม (429) กรุณารอสักครู่หรือตรวจสอบแพ็กเกจ/Billing ของ API Key ครับ',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid') || lower.includes('401') || lower.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API Key ไม่ถูกต้องหรือไม่มีสิทธิ์ใช้งาน กรุณาตรวจสอบคีย์ใน Environment Variables ครับ',
    };
  }
  if (lower.includes('not configured')) {
    return {
      status: 503,
      message: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ในระบบ กรุณาใส่คีย์ก่อนใช้งาน AI ครับ',
    };
  }
  return {
    status: 502,
    message: 'AI ไม่สามารถวิเคราะห์รูปภาพได้ในขณะนี้ กรุณาลองใหม่หรือกรอกข้อมูลเองครับ',
  };
}

async function discoverAvailableFlashModels(apiKey: string, timeoutMs: number): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    const usable = (data.models || [])
      .filter(
        (m) =>
          m.name &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          m.name.toLowerCase().includes('gemini') &&
          !m.name.toLowerCase().includes('embedding') &&
          !m.name.toLowerCase().includes('tts') &&
          !m.name.toLowerCase().includes('image') &&
          !m.name.toLowerCase().includes('audio')
      )
      .map((m) => m.name!.replace(/^models\//, ''));

    // Prefer versioned stable Flash models first, then aliases/previews
    const versionedFlash = usable
      .filter((n) => /gemini-\d/.test(n) && n.includes('flash') && !n.includes('exp') && !n.includes('preview'))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    const otherFlash = usable
      .filter((n) => n.includes('flash') && !versionedFlash.includes(n))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));

    return [...versionedFlash, ...otherFlash].slice(0, 3);
  } catch {
    return [];
  }
}

async function callModelJson(
  ai: GoogleGenAI,
  model: string,
  parts: Part[],
  timeoutMs: number
): Promise<string> {
  const effectiveTimeout = Math.max(3_000, timeoutMs);
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 0 },
        abortSignal: AbortSignal.timeout(effectiveTimeout),
      },
    });
    return response.text || '';
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('thinkingBudget') || msg.includes('thinkingConfig')) {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          abortSignal: AbortSignal.timeout(effectiveTimeout),
        },
      });
      return response.text || '';
    }
    throw err;
  }
}

function isRetryableModelError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('404') ||
    lower.includes('not found') ||
    lower.includes('no longer available') ||
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('resource_exhausted') ||
    lower.includes('503') ||
    lower.includes('504') ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('aborted')
  );
}

export async function generateGeminiJson(parts: Part[]): Promise<{ text: string; model: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = new GoogleGenAI({ apiKey });
  const deadline = Date.now() + TOTAL_BUDGET_MS;

  const initialCandidates = [
    process.env.GEMINI_MODEL?.trim(),
    cachedWorkingModel,
    ...DEFAULT_FAST_MODELS,
  ].filter((m, idx, arr): m is string => Boolean(m) && arr.indexOf(m) === idx);

  let lastError: unknown;

  for (const model of initialCandidates) {
    const remaining = deadline - Date.now();
    if (remaining < 3_000) break;

    try {
      const text = await callModelJson(ai, model, parts, Math.min(PER_MODEL_TIMEOUT_MS, remaining));
      cachedWorkingModel = model;
      return { text, model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (isRetryableModelError(msg)) {
        if (cachedWorkingModel === model) cachedWorkingModel = null;
        continue;
      }
      throw err;
    }
  }

  // Fallback: only discover models if we still have time remaining
  const remainingForDiscovery = deadline - Date.now();
  if (remainingForDiscovery > 6_000) {
    const discovered = await discoverAvailableFlashModels(
      apiKey,
      Math.min(DISCOVERY_TIMEOUT_MS, remainingForDiscovery - 3_000)
    );
    const candidates = discovered.filter((m) => !initialCandidates.includes(m));

    for (const model of candidates) {
      const remaining = deadline - Date.now();
      if (remaining < 3_000) break;

      try {
        const text = await callModelJson(ai, model, parts, Math.min(PER_MODEL_TIMEOUT_MS, remaining));
        cachedWorkingModel = model;
        return { text, model };
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (isRetryableModelError(msg)) {
          continue;
        }
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('No working Gemini model found within timeout');
}
