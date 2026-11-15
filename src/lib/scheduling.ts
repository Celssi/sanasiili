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

export function emptyStats(): DirectionStats {
  return { correct: 0, incorrect: 0, streak: 0 };
}

export function weightFor(stats: DirectionStats | undefined): number {
  if (!stats || stats.correct + stats.incorrect === 0) return UNSEEN_WEIGHT;
  if (stats.streak === 0) return 6 + Math.min(stats.incorrect, 6);
  return Math.max(1, 5 - stats.streak);
}

export function applyResult(
  stats: DirectionStats,
  correct: boolean
): DirectionStats {
  if (correct) {
    return {
      correct: stats.correct + 1,
      incorrect: stats.incorrect,
      streak: stats.streak + 1,
    };
  }
  return {
    correct: stats.correct,
    incorrect: stats.incorrect + 1,
    streak: 0,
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
  progress: Record<string, CardProgress>
): { correct: number; incorrect: number; known: number } {
  let correct = 0;
  let incorrect = 0;
  let known = 0;
  for (const card of cards) {
    const stats = progress[card.id];
    const ab = stats?.ab ?? emptyStats();
    const ba = stats?.ba ?? emptyStats();
    correct += ab.correct + ba.correct;
    incorrect += ab.incorrect + ba.incorrect;
    if (ab.streak >= 2 && ba.streak >= 2) known += 1;
  }
  return { correct, incorrect, known };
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
  avoidCardId?: string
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
        weight: weightFor(stats),
      });
    }
  }

  if (!avoidCardId) return built;
  const withoutRepeat = built.filter(
    entry => entry.item.card.id !== avoidCardId
  );
  return withoutRepeat.length > 0 ? withoutRepeat : built;
}

export function choiceAvailable(
  cards: StudyCard[],
  directionMode: DirectionMode
): boolean {
  return candidates(cards, {}, directionMode, 'choice').length > 0;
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
  avoidCardId?: string
): Prompt | null {
  const pool = candidates(
    cards,
    progress,
    directionMode,
    studyMode,
    avoidCardId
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
