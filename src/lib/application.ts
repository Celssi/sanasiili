/** Shared shapes and helpers for the sentence (soveltaminen) mode. */

import { DEFAULT_LEVEL, isLevelId } from './levels.ts';

export type SentenceLanguage = 'fi' | 'foreign' | 'mixed';

export const APPLY_COUNTS = [5, 10, 15, 20] as const;
export const MAX_APPLY_WORDS = 20;
export const MAX_ANSWER_LENGTH = 400;

export type ApplyWord = { cardId: string; a: string; b: string };

/** One sentence to translate, made by Gemini from a card. */
export type ApplyItem = {
  cardId: string;
  /** Language the sentence is shown in. */
  language: 'fi' | 'foreign';
  sentence: string;
  /** A good translation, shown after grading. */
  reference: string;
  /** The card's word pair, for context in the result. */
  a: string;
  b: string;
};

export type ApplyGrade = {
  correct: boolean;
  feedback: string;
  suggestion: string;
};

/** Random sample of distinct cards, at most `count` of them. */
export function sampleWords<T>(
  cards: T[],
  count: number,
  rng: () => number
): T[] {
  const copy = [...cards];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = copy[index] as T;
    copy[index] = copy[swap] as T;
    copy[swap] = current;
  }
  return copy.slice(0, Math.max(0, count));
}

/** Which language each sentence is shown in. Mixed alternates at random. */
export function languagesFor(
  count: number,
  language: SentenceLanguage,
  rng: () => number
): ('fi' | 'foreign')[] {
  return Array.from({ length: count }, () =>
    language === 'mixed' ? (rng() < 0.5 ? 'fi' : 'foreign') : language
  );
}

function isText(value: unknown, max: number): value is string {
  return (
    typeof value === 'string' && value.trim() !== '' && value.length <= max
  );
}

/** Validates the sentence request body; null when it is not acceptable. */
export function parseSentenceRequest(
  body: unknown
): { words: ApplyWord[]; language: SentenceLanguage; level: number } | null {
  if (!body || typeof body !== 'object') return null;
  const { words, language, level } = body as Record<string, unknown>;
  if (language !== 'fi' && language !== 'foreign' && language !== 'mixed') {
    return null;
  }
  if (!Array.isArray(words) || words.length === 0) return null;
  if (words.length > MAX_APPLY_WORDS) return null;
  const parsed: ApplyWord[] = [];
  for (const word of words) {
    if (!word || typeof word !== 'object') return null;
    const { cardId, a, b } = word as Record<string, unknown>;
    if (!isText(cardId, 100) || !isText(a, 200) || !isText(b, 200)) {
      return null;
    }
    parsed.push({ cardId, a, b });
  }
  return {
    words: parsed,
    language,
    level: isLevelId(level) ? level : DEFAULT_LEVEL,
  };
}

/** Validates the grading request body; null when it is not acceptable. */
export function parseGradeRequest(body: unknown): {
  item: ApplyItem;
  answer: string;
  level: number;
} | null {
  if (!body || typeof body !== 'object') return null;
  const { item, answer, level } = body as Record<string, unknown>;
  if (!isText(answer, MAX_ANSWER_LENGTH)) return null;
  if (!item || typeof item !== 'object') return null;
  const fields = item as Record<string, unknown>;
  const { cardId, language, sentence, reference, a, b } = fields;
  if (language !== 'fi' && language !== 'foreign') return null;
  if (
    !isText(cardId, 100) ||
    !isText(sentence, 400) ||
    !isText(reference, 400) ||
    !isText(a, 200) ||
    !isText(b, 200)
  ) {
    return null;
  }
  return {
    item: { cardId, language, sentence, reference, a, b },
    answer: answer.trim(),
    level: isLevelId(level) ? level : DEFAULT_LEVEL,
  };
}
