import { GoogleGenAI } from '@google/genai';

export const TEXT_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';
export const EMBEDDING_MODEL = 'gemini-embedding-2';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 2,
  delayMs = 800
): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < retries) {
        await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
      }
    }
  }
  throw lastErr;
}

export async function generateTextWithFallback(
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const ai = getGeminiClient();
  const tryPrimary = Promise.race([
    ai.models.generateContent({
      ...params,
      model: TEXT_MODEL,
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('503 UNAVAILABLE: Primary model request timed out')), 20000)
    ),
  ]);

  try {
    return await tryPrimary;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransientCapacity =
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('high demand') ||
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('timed out');
    if (!isTransientCapacity) {
      throw err;
    }
    return await withRetry(
      () =>
        ai.models.generateContent({
          ...params,
          model: FALLBACK_TEXT_MODEL,
        }),
      1,
      600
    );
  }
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const ai = getGeminiClient();
  const cleanText = text.trim().slice(0, 8000);
  const res = await withRetry(() =>
    ai.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: [cleanText],
    })
  );
  const values = res.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error('Embedding API returned an empty vector.');
  }
  return values;
}

export async function generateBatchEmbeddings(texts: string[]): Promise<number[][]> {
  const results: number[][] = [];
  const concurrency = 4;
  for (let i = 0; i < texts.length; i += concurrency) {
    const chunk = texts.slice(i, i + concurrency);
    const vectors = await Promise.all(chunk.map((t) => generateEmbedding(t)));
    results.push(...vectors);
  }
  return results;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}
