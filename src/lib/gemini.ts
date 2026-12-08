import { GoogleGenAI, Part } from '@google/genai';

let cachedWorkingModel: string | null = null;

export function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY?.trim() || undefined;
}

/**
 * Dynamically discovers the newest available Gemini Flash model for the user's API key
 * via the Gemini models list endpoint so we never get stuck on deprecated model IDs.
 */
async function discoverAvailableFlashModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { cache: 'no-store' }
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

    // Prefer Flash models (newest version first), then any other Gemini text/multimodal model
    const flashModels = usable
      .filter((n) => n.includes('flash'))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    const otherModels = usable
      .filter((n) => !n.includes('flash'))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));

    return [...flashModels, ...otherModels].slice(0, 5);
  } catch {
    return [];
  }
}

async function callModelJson(ai: GoogleGenAI, model: string, parts: Part[]): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: 'user', parts }],
      config: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget: 0 },
      },
    });
    return response.text || '';
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('thinkingBudget') || msg.includes('thinkingConfig')) {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts }],
        config: { responseMimeType: 'application/json' },
      });
      return response.text || '';
    }
    throw err;
  }
}

export async function generateGeminiJson(parts: Part[]): Promise<{ text: string; model: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const ai = new GoogleGenAI({ apiKey });
  const initialCandidates = [
    process.env.GEMINI_MODEL?.trim(),
    cachedWorkingModel,
  ].filter((m, idx, arr): m is string => Boolean(m) && arr.indexOf(m) === idx);

  let lastError: unknown;

  // 1. Try explicit env model or cached working model first (0ms overhead)
  for (const model of initialCandidates) {
    try {
      const text = await callModelJson(ai, model, parts);
      cachedWorkingModel = model;
      return { text, model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('404') || msg.includes('not found') || msg.includes('no longer available') || msg.includes('503')) {
        if (cachedWorkingModel === model) cachedWorkingModel = null;
        continue;
      }
      throw err;
    }
  }

  // 2. Auto-discover available Flash models for this exact API key
  const discovered = await discoverAvailableFlashModels(apiKey);
  const candidates = discovered.filter((m) => !initialCandidates.includes(m));

  for (const model of candidates) {
    try {
      const text = await callModelJson(ai, model, parts);
      cachedWorkingModel = model;
      return { text, model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('404') || msg.includes('not found') || msg.includes('no longer available') || msg.includes('503')) {
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`No working Gemini model found (discovered: ${discovered.join(', ') || 'none'})`);
}
