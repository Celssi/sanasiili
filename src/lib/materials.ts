/** Shared logic for study materials: questions, answer checks, picking. */

import { DEFAULT_LEVEL, isLevelId } from './levels.ts';
import { emptyStats, isDue, pickWeighted, weightFor } from './scheduling.ts';
import type { CardProgress, DirectionStats, Piece, PieceKind } from '@/types';

export const MAX_IMAGES = 10;
export const MAX_IMAGE_CHARS = 4_000_000;
export const MAX_QUESTION_PIECES = 20;
export const PRACTICE_COUNTS = [5, 10, 15, 20] as const;

export type QuestionType = 'choice' | 'truefalse' | 'short' | 'number';

export type Question =
  | {
      type: 'choice';
      pieceId: string;
      prompt: string;
      options: string[];
      answerIndex: number;
      explanation: string;
    }
  | {
      type: 'truefalse';
      pieceId: string;
      prompt: string;
      answer: boolean;
      explanation: string;
    }
  | {
      type: 'short';
      pieceId: string;
      prompt: string;
      reference: string;
      explanation: string;
    }
  | {
      type: 'number';
      pieceId: string;
      prompt: string;
      answer: number;
      unit: string;
      explanation: string;
    };

export const KIND_LABELS: Record<PieceKind, string> = {
  fact: 'Tieto',
  concept: 'Käsite',
  skill: 'Taito',
};

// ----- Arithmetic -----

/**
 * Evaluates + - * / and parentheses on decimal numbers, nothing else.
 * Returns null for anything it does not understand.
 */
export function evaluateExpression(source: string): number | null {
  const text = source
    .replace(/[×·]/g, '*')
    .replace(/[÷:]/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\s+/g, '');
  if (!text || /[^0-9.+\-*/()]/.test(text)) return null;
  let index = 0;

  const peek = () => text[index];
  const number = (): number | null => {
    const match = /^\d+(\.\d+)?|^\.\d+/.exec(text.slice(index));
    if (!match) return null;
    index += match[0].length;
    return Number(match[0]);
  };
  const factor = (): number | null => {
    if (peek() === '-') {
      index += 1;
      const value = factor();
      return value === null ? null : -value;
    }
    if (peek() === '(') {
      index += 1;
      const value = sum();
      if (value === null || peek() !== ')') return null;
      index += 1;
      return value;
    }
    return number();
  };
  const product = (): number | null => {
    let value = factor();
    while (value !== null && (peek() === '*' || peek() === '/')) {
      const operator = peek();
      index += 1;
      const right = factor();
      if (right === null) return null;
      if (operator === '/' && right === 0) return null;
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  };
  function sum(): number | null {
    let value = product();
    while (value !== null && (peek() === '+' || peek() === '-')) {
      const operator = peek();
      index += 1;
      const right = product();
      if (right === null) return null;
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  const result = sum();
  return result !== null && index === text.length && Number.isFinite(result)
    ? result
    : null;
}

/** Reads a typed number such as "12,5", "−3" or "40 cm". */
export function parseNumberAnswer(text: string): number | null {
  const match = /^[\s]*([-−–]?\s*\d[\d\s]*(?:[.,]\d+)?)/.exec(text);
  if (!match?.[1]) return null;
  const cleaned = match[1]
    .replace(/[−–]/g, '-')
    .replace(/\s+/g, '')
    .replace(',', '.');
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

export function numbersMatch(left: number, right: number): boolean {
  return Math.abs(left - right) <= 1e-9 * Math.max(1, Math.abs(right));
}

/** Displays a number the Finnish way: 12,5 rather than 12.5. */
export function formatNumber(value: number): string {
  return String(Math.round(value * 1e9) / 1e9).replace('.', ',');
}

// ----- Progress -----

export type PieceState = 'new' | 'learning' | 'known' | 'due';

/** Pieces are asked one way only, so their progress lives in `ab`. */
export function pieceStats(progress: CardProgress | undefined): DirectionStats {
  return progress?.ab ?? emptyStats();
}

export function pieceState(
  progress: CardProgress | undefined,
  now: number
): PieceState {
  const stats = pieceStats(progress);
  if (isDue(stats, now)) return 'due';
  if (stats.streak >= 2) return 'known';
  return stats.correct + stats.incorrect === 0 ? 'new' : 'learning';
}

export function materialTotals(
  pieces: { id: string }[],
  progress: Record<string, CardProgress>,
  now: number
): { known: number; due: number; correct: number; incorrect: number } {
  let known = 0;
  let due = 0;
  let correct = 0;
  let incorrect = 0;
  for (const piece of pieces) {
    const stats = pieceStats(progress[piece.id]);
    correct += stats.correct;
    incorrect += stats.incorrect;
    const state = pieceState(progress[piece.id], now);
    if (state === 'known') known += 1;
    if (state === 'due') due += 1;
  }
  return { known, due, correct, incorrect };
}

/**
 * Weighted draw without repeats: new, missed and fading pieces come first.
 */
export function pickPieces<T extends { id: string }>(
  pieces: T[],
  progress: Record<string, CardProgress>,
  count: number,
  now: number,
  rng: () => number
): T[] {
  const left = [...pieces];
  const picked: T[] = [];
  while (picked.length < count && left.length > 0) {
    const choice = pickWeighted(
      left.map(item => ({
        item,
        weight: weightFor(progress[item.id]?.ab, now),
      })),
      rng
    );
    if (!choice) break;
    picked.push(choice);
    left.splice(left.indexOf(choice), 1);
  }
  return picked;
}

/**
 * Facts and concepts are asked as short written answers, like the review
 * questions at the end of a textbook chapter; skills become calculations.
 */
export function suggestedType(kind: PieceKind): QuestionType {
  return kind === 'skill' ? 'number' : 'short';
}

const FOCUS_BY_KIND: Record<Exclude<PieceKind, 'skill'>, string[]> = {
  fact: ['tärkein asia', 'tärkein asia', 'syy tai seuraus'],
  concept: [
    'merkitys',
    'merkitys',
    'esimerkki',
    'ero tai yhteys toiseen asiaan',
  ],
};

/** What to ask about a piece this time, so rounds vary without made-up stories. */
export function questionFocus(kind: PieceKind, rng: () => number): string {
  if (kind === 'skill') return 'laskutehtävä';
  const options = FOCUS_BY_KIND[kind];
  return (
    options[Math.floor(rng() * options.length)] ?? options[0] ?? 'merkitys'
  );
}

/** Moves the right option to a random place, as the model tends to put it first. */
export function shuffleChoice(
  question: Extract<Question, { type: 'choice' }>,
  rng: () => number
): Extract<Question, { type: 'choice' }> {
  const order = question.options.map((option, index) => ({ option, index }));
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = order[index];
    const other = order[swap];
    if (!current || !other) continue;
    order[index] = other;
    order[swap] = current;
  }
  return {
    ...question,
    options: order.map(item => item.option),
    answerIndex: order.findIndex(item => item.index === question.answerIndex),
  };
}

/** Everyday settings handed to Gemini at random so rounds feel different. */
export const QUESTION_THEMES = [
  'koulu',
  'kotona keittiössä',
  'kesämökki',
  'metsäretki',
  'kauppa',
  'urheilukenttä',
  'uimahalli',
  'puutarha',
  'talvinen piha',
  'eläintarha',
  'kirjasto',
  'syntymäpäivät',
  'bussimatka',
  'järven ranta',
  'leipominen',
  'retkiluistelu',
] as const;

export function randomTheme(rng: () => number): string {
  return QUESTION_THEMES[Math.floor(rng() * QUESTION_THEMES.length)] ?? 'koulu';
}

// ----- Request parsing -----

function isText(value: unknown, max: number): value is string {
  return (
    typeof value === 'string' && value.trim() !== '' && value.length <= max
  );
}

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export type PageImage = {
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string;
};

export function parseAnalyzeRequest(body: unknown): {
  images: PageImage[];
  subject: string;
  title: string;
  level: number;
} | null {
  if (!body || typeof body !== 'object') return null;
  const { images, subject, title, level } = body as Record<string, unknown>;
  if (!isText(subject, 60) || !isText(title, 120)) return null;
  if (!Array.isArray(images) || images.length === 0) return null;
  if (images.length > MAX_IMAGES) return null;
  const parsed: PageImage[] = [];
  for (const image of images) {
    if (!image || typeof image !== 'object') return null;
    const { mediaType, data } = image as Record<string, unknown>;
    if (typeof mediaType !== 'string' || !IMAGE_TYPES.has(mediaType)) {
      return null;
    }
    if (!isText(data, MAX_IMAGE_CHARS) || !/^[A-Za-z0-9+/=]+$/.test(data)) {
      return null;
    }
    parsed.push({ mediaType: mediaType as PageImage['mediaType'], data });
  }
  return {
    images: parsed,
    subject: subject.trim(),
    title: title.trim(),
    level: isLevelId(level) ? level : DEFAULT_LEVEL,
  };
}

const KINDS = new Set<PieceKind>(['fact', 'concept', 'skill']);

function parsePiece(value: unknown): Piece | null {
  if (!value || typeof value !== 'object') return null;
  const { id, kind, text, example } = value as Record<string, unknown>;
  if (!isText(id, 100) || !isText(text, 600)) return null;
  if (typeof kind !== 'string' || !KINDS.has(kind as PieceKind)) return null;
  return {
    id,
    kind: kind as PieceKind,
    text,
    example: typeof example === 'string' ? example.slice(0, 600) : '',
  };
}

export function parseQuestionRequest(body: unknown): {
  pieces: Piece[];
  subject: string;
  level: number;
} | null {
  if (!body || typeof body !== 'object') return null;
  const { pieces, subject, level } = body as Record<string, unknown>;
  if (!isText(subject, 60)) return null;
  if (!Array.isArray(pieces) || pieces.length === 0) return null;
  if (pieces.length > MAX_QUESTION_PIECES) return null;
  const parsed = pieces.map(parsePiece);
  if (parsed.some(piece => piece === null)) return null;
  return {
    pieces: parsed as Piece[],
    subject: subject.trim(),
    level: isLevelId(level) ? level : DEFAULT_LEVEL,
  };
}

export function parseShortGradeRequest(body: unknown): {
  prompt: string;
  reference: string;
  piece: string;
  answer: string;
  subject: string;
  level: number;
} | null {
  if (!body || typeof body !== 'object') return null;
  const { prompt, reference, piece, answer, subject, level } = body as Record<
    string,
    unknown
  >;
  if (
    !isText(prompt, 600) ||
    !isText(reference, 600) ||
    !isText(piece, 600) ||
    !isText(answer, 600) ||
    !isText(subject, 60)
  ) {
    return null;
  }
  return {
    prompt,
    reference,
    piece,
    answer: answer.trim(),
    subject: subject.trim(),
    level: isLevelId(level) ? level : DEFAULT_LEVEL,
  };
}
