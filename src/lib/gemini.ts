import { GoogleGenAI } from '@google/genai';
import type { GroundingSource } from './types';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in .env.local');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1beta' },
    });
  }
  return cachedClient;
}

interface GenerateOptions {
  prompt: string;
  systemInstruction?: string;
  useSearch?: boolean;
  jsonMode?: boolean;
  fast?: boolean;
  temperature?: number;
}

export interface GenerateResult {
  text: string;
  sources: GroundingSource[];
  modelUsed: string;
}

export async function generateWithFallback(
  options: GenerateOptions
): Promise<GenerateResult> {
  const ai = getGeminiClient();
  const {
    prompt,
    systemInstruction,
    useSearch = false,
    jsonMode = false,
    fast = false,
    temperature = 0.5,
  } = options;

  // gemini-2.5-flash-lite is ultra-fast (~2-4s) and supports v1beta Google Search Grounding reliably
  const modelsToTry =
    useSearch || fast
      ? ['gemini-2.5-flash-lite', 'gemini-2.5-flash']
      : ['gemini-2.5-flash', 'gemini-2.5-flash-lite'];

  let lastError: unknown;

  for (const model of modelsToTry) {
    try {
      const config: Record<string, unknown> = {
        temperature,
      };
      if (systemInstruction) {
        config.systemInstruction = systemInstruction;
      }
      if (useSearch) {
        config.tools = [{ googleSearch: {} }];
      } else if (jsonMode) {
        config.responseMimeType = 'application/json';
      }

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config,
      });

      const text = response.text ?? '';
      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

      const sources: GroundingSource[] = [];
      const seenUrls = new Set<string>();

      for (const chunk of rawChunks) {
        const web = chunk.web;
        if (web?.uri && !seenUrls.has(web.uri)) {
          seenUrls.add(web.uri);
          sources.push({
            title: web.title || new URL(web.uri).hostname,
            url: web.uri,
          });
        }
      }

      return { text, sources, modelUsed: model };
    } catch (err) {
      lastError = err;
      continue;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Gemini API request failed');
}

export function extractJson<T>(raw: string): T | null {
  if (!raw) return null;

  // 1. Direct parse
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    // continue
  }

  // 2. Markdown ```json ... ``` fence
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim()) as T;
    } catch {
      // continue
    }
  }

  // 3. Outermost { ... } or [ ... ]
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(raw.slice(firstBrace, lastBrace + 1)) as T;
    } catch {
      // continue
    }
  }

  const firstBracket = raw.indexOf('[');
  const lastBracket = raw.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    try {
      return JSON.parse(raw.slice(firstBracket, lastBracket + 1)) as T;
    } catch {
      // continue
    }
  }

  return null;
}
