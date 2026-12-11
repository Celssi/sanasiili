/** A parent's weekly view of a child's practice. Pure, so it is testable. */

import {
  ACTIVE_DAY_ANSWERS,
  emptyDay,
  weekKeys,
  type DayStats,
} from './gamification.ts';
import { emptyStats, isDue } from './scheduling.ts';
import type { CardProgress, Deck, Material } from '@/types';

export type WeekSummary = {
  answers: number;
  correct: number;
  activeDays: number;
  perDay: { label: string; answers: number; today: boolean; future: boolean }[];
};

const LABELS = ['Ma', 'Ti', 'Ke', 'To', 'Pe', 'La', 'Su'];

export function weekSummary(
  days: Record<string, DayStats>,
  now: Date,
  todayKey: string
): WeekSummary {
  const keys = weekKeys(now);
  const perDay = keys.map((key, index) => ({
    label: LABELS[index] ?? '',
    answers: (days[key] ?? emptyDay()).answers,
    today: key === todayKey,
    future: key > todayKey,
  }));
  let answers = 0;
  let correct = 0;
  for (const key of keys) {
    const day = days[key] ?? emptyDay();
    answers += day.answers;
    correct += day.correct;
  }
  return {
    answers,
    correct,
    activeDays: perDay.filter(day => day.answers >= ACTIVE_DAY_ANSWERS).length,
    perDay,
  };
}

/** The same summary for the week before `now`. */
export function previousWeek(
  days: Record<string, DayStats>,
  now: Date,
  todayKey: string
): WeekSummary {
  const earlier = new Date(now);
  earlier.setDate(earlier.getDate() - 7);
  return weekSummary(days, earlier, todayKey);
}

export type WeakItem = {
  id: string;
  text: string;
  source: string;
  incorrect: number;
  answered: number;
  /** The deck the word belongs to, so it can be opened from the report. */
  deckId?: string;
  /** The material the piece belongs to, so it can be opened from the report. */
  materialId?: string;
};

/**
 * Cards and pieces missed most often that are not yet known. These are the
 * ones worth a word of help at home.
 */
export function weakItems(input: {
  decks: Deck[];
  materials: Material[];
  progress: Record<string, CardProgress>;
  now: number;
  limit: number;
}): WeakItem[] {
  const items: WeakItem[] = [];
  for (const deck of input.decks) {
    for (const card of deck.cards) {
      const stats = input.progress[card.id];
      const ab = stats?.ab ?? emptyStats();
      const ba = stats?.ba ?? emptyStats();
      const known =
        ab.streak >= 2 &&
        ba.streak >= 2 &&
        !isDue(ab, input.now) &&
        !isDue(ba, input.now);
      const incorrect = ab.incorrect + ba.incorrect;
      if (known || incorrect === 0) continue;
      items.push({
        id: card.id,
        text: `${card.a} = ${card.b}`,
        source: deck.name,
        incorrect,
        answered: incorrect + ab.correct + ba.correct,
        deckId: deck.id,
      });
    }
  }
  for (const material of input.materials) {
    for (const piece of material.pieces) {
      const stats = input.progress[piece.id]?.ab ?? emptyStats();
      const known = stats.streak >= 2 && !isDue(stats, input.now);
      if (known || stats.incorrect === 0) continue;
      items.push({
        id: piece.id,
        text: piece.text,
        source: material.title,
        incorrect: stats.incorrect,
        answered: stats.incorrect + stats.correct,
        materialId: material.id,
      });
    }
  }
  return items
    .sort(
      (left, right) =>
        right.incorrect - left.incorrect || right.answered - left.answered
    )
    .slice(0, input.limit);
}

/** "+12" or "−3" compared with last week, or null when there is nothing to compare. */
export function changeLabel(current: number, previous: number): string | null {
  if (previous === 0 && current === 0) return null;
  const diff = current - previous;
  if (diff === 0) return 'sama kuin viime viikolla';
  return `${diff > 0 ? '+' : '−'}${Math.abs(diff)} viime viikkoon`;
}

/** "la 15.11." without locale APIs, so server and browser render alike. */
export function shortDate(value: Date, withWeekday = true): string {
  const weekday = ['su', 'ma', 'ti', 'ke', 'to', 'pe', 'la'][value.getDay()];
  const date = `${value.getDate()}.${value.getMonth() + 1}.`;
  return withWeekday ? `${weekday} ${date}` : `${date}${value.getFullYear()}`;
}

export const CHEER_PRESETS = [
  'Hienoa työtä! 🌟',
  'Olen ylpeä sinusta! 💛',
  'Jatka samaan malliin! 🚀',
  'Upea viikko! 🦔',
  'Hyvä, että harjoittelit tänään! 👏',
] as const;

export const MAX_CHEER_LENGTH = 200;
