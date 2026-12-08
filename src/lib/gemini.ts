import { GoogleGenAI, Part } from '@google/genai';

const MODEL_CANDIDATES = [
  process.env.GEMINI_MODEL?.trim(),
  'gemini-3.8-flash',
  'gemini-3.5-flash',
  'gemini-3-flash',
  'gemini-2.5-flash',
].filter((m): m is string => Boolean(m));

export function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || undefined;
}

export async function generateGeminiJson(parts: Part[]): Promise<{ text: string; model: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = new GoogleGenAI({ apiKey });
  let lastError: unknown;

  for (const model of MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
        },
      });
      return { text: response.text || '', model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Only try next candidate on model-not-found / temporary overload errors
      if (msg.includes('404') || msg.includes('not found') || msg.includes('no longer available') || msg.includes('503')) {
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
