import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { z } from 'zod';
import { withGeminiRetry } from '@/lib/server/geminiRetry';

const PROJECT = process.env.GOOGLE_CLOUD_PROJECT || 'celssi';
const LOCATION = process.env.GOOGLE_CLOUD_GEMINI_LOCATION || 'eu';

/** Flash for sentences, questions and grading. */
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
/** Frontier Gemini for textbook page photos. */
export const GEMINI_VISION_MODEL =
  process.env.GEMINI_VISION_MODEL || 'gemini-4-argon';

/** Thrown when Gemini declines or returns something unusable. */
export class GeminiUnavailable extends Error {}

let client: GoogleGenAI | null = null;

export function gemini() {
  client ??= new GoogleGenAI({
    enterprise: true,
    project: PROJECT,
    location: LOCATION,
  });
  return client;
}

export async function generateJson<T extends z.ZodType>(input: {
  model?: string;
  system: string;
  contents: unknown;
  schema: T;
  thinking: 'LOW' | 'MEDIUM' | 'HIGH';
  maxOutputTokens: number;
}): Promise<z.infer<T>> {
  return withGeminiRetry(async () => {
    const response = await gemini().models.generateContent({
      model: input.model ?? GEMINI_MODEL,
      contents: input.contents as never,
      config: {
        systemInstruction: input.system,
        responseMimeType: 'application/json',
        responseJsonSchema: z.toJSONSchema(input.schema),
        maxOutputTokens: input.maxOutputTokens,
        thinkingConfig: {
          thinkingLevel:
            input.thinking === 'LOW'
              ? ThinkingLevel.LOW
              : input.thinking === 'MEDIUM'
                ? ThinkingLevel.MEDIUM
                : ThinkingLevel.HIGH,
        },
      },
    });
    const text = response.text?.trim();
    if (!text) throw new GeminiUnavailable('Empty');
    try {
      return input.schema.parse(JSON.parse(text));
    } catch {
      throw new GeminiUnavailable('Invalid structured output');
    }
  });
}
