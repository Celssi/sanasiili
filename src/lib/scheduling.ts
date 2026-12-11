import { normalizeAnswer } from './answer.ts';
import type {
  CardProgress,
  Direction,
  DirectionMode,
  DirectionStats,
  StudyMode,
} from '@/types';

export type StudyCard = {
  id: string;
  deckId: string;
  a: string;
  b: string;
};

export type Prompt = {
  cardId: string;
  deckId: string;
  direction: Direction;
  prompt: string;
  answer: string;
  choices?: string[];
};

type Weighted<T> = { item: T; weight: number };

const UNSEEN_WEIGHT = 8;
const DUE_WEIGHT = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

/** How long a direction stays fresh after 1, 2, 3, 4 and 5+ right in a row. */
export const HOLD_DAYS = [1, 3, 7, 14, 30] as const;

export function emptyStats(): DirectionStats {
  return { correct: 0, incorrect: 0, streak: 0, lastCorrectAt: null };
}

export function holdDays(streak: number): number {
  if (streak <= 0) return 0;
  return HOLD_DAYS[Math.min(streak, HOLD_DAYS.length) - 1] ?? 0;
}

/**
 * A direction is due when its streak has outlived its hold period. Old
 * answers without any timestamp never count as due.
 */
export function isDue(stats: DirectionStats | undefined, now: number): boolean {
  if (!stats || stats.streak === 0 || stats.lastCorrectAt === null) {
    return false;
  }
  return now - stats.lastCorrectAt >= holdDays(stats.streak) * DAY_MS;
}

export type CardState = 'new' | 'learning' | 'known' | 'due';

export function cardState(
  progress: CardProgress | undefined,
  now: number
): CardState {
  const ab = progress?.ab ?? emptyStats();
  const ba = progress?.ba ?? emptyStats();
  if (isDue(ab, now) || isDue(ba, now)) return 'due';
  if (ab.streak >= 2 && ba.streak >= 2) return 'known';
  const answered = ab.correct + ab.incorrect + ba.correct + ba.incorrect;
  return answered === 0 ? 'new' : 'learning';
}

export function weightFor(
  stats: DirectionStats | undefined,
  now: number
): number {
  if (!stats || stats.correct + stats.incorrect === 0) return UNSEEN_WEIGHT;
  if (stats.streak === 0) return 6 + Math.min(stats.incorrect, 6);
  if (isDue(stats, now)) return DUE_WEIGHT;
  return Math.max(1, 5 - stats.streak);
}

/**
 * The cards a review round may ask: the ones whose streak has outlived its
 * hold period, the same way the day's task list counts what is due.
 */
export function dueCardIds(
  cards: { id: string }[],
  progress: Record<string, CardProgress>,
  now: number
): Set<string> {
  const due = new Set<string>();
  for (const card of cards) {
    const state = cardState(progress[card.id], now);
    if (state === 'due') due.add(card.id);
  }
  return due;
}

/** The cards nobody has ever answered, so a new-words round has a pool. */
export function unseenCardIds(
  cards: { id: string }[],
  progress: Record<string, CardProgress>
): Set<string> {
  const unseen = new Set<string>();
  for (const card of cards) {
    const stats = progress[card.id];
    const answered =
      (stats?.ab.correct ?? 0) +
      (stats?.ab.incorrect ?? 0) +
      (stats?.ba.correct ?? 0) +
      (stats?.ba.incorrect ?? 0);
    if (answered === 0) unseen.add(card.id);
  }
  return unseen;
}

export function applyResult(
  stats: DirectionStats,
  correct: boolean,
  now: number
): DirectionStats {
  if (correct) {
    return {
      correct: stats.correct + 1,
      incorrect: stats.incorrect,
      streak: stats.streak + 1,
      lastCorrectAt: now,
    };
  }
  return {
    correct: stats.correct,
    incorrect: stats.incorrect + 1,
    streak: 0,
    lastCorrectAt: stats.lastCorrectAt,
  };
}

export function accuracyPercent(
  correct: number,
  incorrect: number
): number | null {
  const total = correct + incorrect;
  if (total === 0) return null;
  return Math.round((correct / total) * 100);
}

export function deckTotals(
  cards: { id: string }[],
  progress: Record<string, CardProgress>,
  now: number
): { correct: number; incorrect: number; known: number; due: number } {
  let correct = 0;
  let incorrect = 0;
  let known = 0;
  let due = 0;
  for (const card of cards) {
    const stats = progress[card.id];
    const ab = stats?.ab ?? emptyStats();
    const ba = stats?.ba ?? emptyStats();
    correct += ab.correct + ba.correct;
    incorrect += ab.incorrect + ba.incorrect;
    const state = cardState(stats, now);
    if (state === 'known') known += 1;
    if (state === 'due') due += 1;
  }
  return { correct, incorrect, known, due };
}

function directionsFor(mode: DirectionMode): Direction[] {
  return mode === 'mixed' ? ['ab', 'ba'] : [mode];
}

export function sides(
  card: StudyCard,
  direction: Direction
): { prompt: string; answer: string } {
  return direction === 'ab'
    ? { prompt: card.a, answer: card.b }
    : { prompt: card.b, answer: card.a };
}

export function uniqueWrongAnswers(
  answers: string[],
  correct: string
): string[] {
  const correctKey = normalizeAnswer(correct);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const answer of answers) {
    const key = normalizeAnswer(answer);
    if (!key || key === correctKey || seen.has(key)) continue;
    seen.add(key);
    unique.push(answer.trim());
  }
  return unique;
}

export function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1));
    const current = copy[index];
    const other = copy[swap];
    if (current === undefined || other === undefined) continue;
    copy[index] = other;
    copy[swap] = current;
  }
  return copy;
}

function otherAnswers(
  cards: StudyCard[],
  card: StudyCard,
  direction: Direction
): string[] {
  return cards
    .filter(other => other.id !== card.id)
    .map(other => sides(other, direction).answer);
}

type Candidate = Weighted<{ card: StudyCard; direction: Direction }>;

function candidates(
  cards: StudyCard[],
  progress: Record<string, CardProgress>,
  directionMode: DirectionMode,
  studyMode: StudyMode,
  now: number
): Candidate[] {
  const built: Candidate[] = [];
  for (const card of cards) {
    for (const direction of directionsFor(directionMode)) {
      if (studyMode === 'choice') {
        const answer = sides(card, direction).answer;
        const wrong = uniqueWrongAnswers(
          otherAnswers(cards, card, direction),
          answer
        );
        if (wrong.length < 2) continue;
      }
      const stats = progress[card.id]?.[direction];
      built.push({
        item: { card, direction },
        weight: weightFor(stats, now),
      });
    }
  }

  return built;
}

/**
 * Prefer cards not asked yet this round, then avoid the previous card.
 * Each filter is dropped when it would leave nothing to ask.
 */
function narrowed(
  pool: Candidate[],
  avoidCardId: string | undefined,
  askedCardIds: ReadonlySet<string>
): Candidate[] {
  const fresh = pool.filter(entry => !askedCardIds.has(entry.item.card.id));
  const base = fresh.length > 0 ? fresh : pool;
  if (!avoidCardId) return base;
  const withoutRepeat = base.filter(
    entry => entry.item.card.id !== avoidCardId
  );
  return withoutRepeat.length > 0 ? withoutRepeat : base;
}

export function choiceAvailable(
  cards: StudyCard[],
  directionMode: DirectionMode
): boolean {
  return candidates(cards, {}, directionMode, 'choice', 0).length > 0;
}

export function pickWeighted<T>(
  items: Weighted<T>[],
  rng: () => number
): T | null {
  const total = items.reduce((sum, entry) => sum + entry.weight, 0);
  if (items.length === 0 || total <= 0) return null;
  let ticket = rng() * total;
  for (const entry of items) {
    ticket -= entry.weight;
    if (ticket < 0) return entry.item;
  }
  return items[items.length - 1]?.item ?? null;
}

export function pickPrompt(
  cards: StudyCard[],
  progress: Record<string, CardProgress>,
  directionMode: DirectionMode,
  studyMode: StudyMode,
  rng: () => number,
  options: {
    avoidCardId?: string;
    /** Cards already asked this round; they come up only once others run out. */
    askedCardIds?: ReadonlySet<string>;
    now?: number;
  } = {}
): Prompt | null {
  const pool = narrowed(
    candidates(
      cards,
      progress,
      directionMode,
      studyMode,
      options.now ?? Date.now()
    ),
    options.avoidCardId,
    options.askedCardIds ?? new Set()
  );
  const picked = pickWeighted(pool, rng);
  if (!picked) return null;
  const { prompt, answer } = sides(picked.card, picked.direction);
  const next: Prompt = {
    cardId: picked.card.id,
    deckId: picked.card.deckId,
    direction: picked.direction,
    prompt,
    answer,
  };
  if (studyMode === 'choice') {
    const wrong = uniqueWrongAnswers(
      otherAnswers(cards, picked.card, picked.direction),
      answer
    );
    const chosen = shuffle(wrong, rng).slice(0, 2);
    if (chosen.length < 2) return null;
    next.choices = shuffle([answer, ...chosen], rng);
  }
  return next;
}
