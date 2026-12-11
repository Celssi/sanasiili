'use client';

import { useEffect } from 'react';
import { deckTotals } from '@/lib/scheduling';
import { materialTotals } from '@/lib/materials';
import {
  badgeState,
  dailyTasks,
  dayKey,
  emptyDay,
  levelSuggestion,
  nestState,
  newlyEarned,
  weeklyProgress,
} from '@/lib/gamification';
import { SENTENCE_LEVELS } from '@/lib/levels';
import { saveAchievements } from '@/lib/firestore';
import { useNow } from '@/hooks/useNow';
import type { LearnerData } from '@/hooks/useLearnerData';
import type {
  HubBadge,
  HubSuggestion,
  HubTask,
} from '@/components/ProgressHub';

type ListTotals = {
  id: string;
  title: string;
  kind: 'deck' | 'material';
  known: number;
  due: number;
  total: number;
};

function listTotals(data: LearnerData, now: number): ListTotals[] {
  const decks = (data.decks ?? []).map(deck => ({
    id: deck.id,
    title: deck.name,
    kind: 'deck' as const,
    total: deck.cards.length,
    ...deckTotals(deck.cards, data.progress, now),
  }));
  const materials = (data.materials ?? []).map(material => ({
    id: material.id,
    title: material.title,
    kind: 'material' as const,
    total: material.pieces.length,
    ...materialTotals(material.pieces, data.progress, now),
  }));
  return [...decks, ...materials];
}

/**
 * Builds the progress hub for the learner on screen. On the learner's own
 * account it also stores new records: the nest size and earned badges.
 */
export function useGame(input: {
  data: LearnerData;
  /** True on the learner's own account, false when a parent looks. */
  isOwn: boolean;
  /** True when a parent decides the level. */
  levelLocked: boolean;
  /** Starts a review of a dulled badge; missing when a parent looks. */
  onPolish?: (kind: 'deck' | 'material', id: string) => void;
  /**
   * Opens the exercise a daily task asks for, with the count the task gives.
   * Missing when a parent looks, so no task becomes a button then.
   */
  onTask?: (id: string, target: number) => void;
  onLevel: (level: number) => void;
}) {
  const { data, isOwn } = input;
  const now = useNow(60_000);
  const loaded = data.decks !== null && data.materials !== null;
  const lists = loaded ? listTotals(data, now) : [];
  const known = lists.reduce((sum, list) => sum + list.known, 0);
  const due = lists.reduce((sum, list) => sum + list.due, 0);
  const bestKnown = Math.max(known, data.achievements.bestKnown);
  const earnedNow = newlyEarned(lists, data.achievements.badges);
  const earned = new Set([...data.achievements.badges, ...earnedNow]);

  const recordNeeded =
    isOwn &&
    loaded &&
    (known > data.achievements.bestKnown || earnedNow.length > 0);
  useEffect(() => {
    if (!recordNeeded) return;
    void saveAchievements({
      email: data.owner,
      bestKnown,
      newBadges: earnedNow,
    }).catch(err => console.warn('Achievements not saved', err));
    // Saves only when a record changes; the lists themselves are derived.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recordNeeded, bestKnown, earnedNow.join(','), data.owner]);

  if (!loaded) return null;

  const today = new Date(now);
  const level = data.settings.level;
  const raw = levelSuggestion(data.days, level, SENTENCE_LEVELS.length);
  const suggestion: HubSuggestion | null = raw
    ? {
        ...raw,
        onAccept:
          !isOwn || !input.levelLocked
            ? () => input.onLevel(raw.next)
            : undefined,
      }
    : null;

  const badges: HubBadge[] = lists.map(list => ({
    id: list.id,
    title: list.title,
    state: badgeState({
      earned: earned.has(list.id),
      known: list.known,
      total: list.total,
      due: list.due,
    }),
    onPolish: input.onPolish
      ? () => input.onPolish?.(list.kind, list.id)
      : undefined,
  }));

  const tasks: HubTask[] = dailyTasks({
    today: data.days[dayKey(today)] ?? emptyDay(),
    dueNow: due,
    hasCards: lists.some(list => list.kind === 'deck' && list.total > 0),
    hasMaterials: lists.some(
      list => list.kind === 'material' && list.total > 0
    ),
    dateKey: dayKey(today),
  }).map(item => ({
    ...item,
    onOpen:
      !item.done && input.onTask
        ? () => input.onTask?.(item.id, item.target)
        : undefined,
  }));

  return {
    week: weeklyProgress(data.days, today, data.settings.weeklyGoal),
    tasks,
    nest: { ...nestState(bestKnown), bestKnown },
    badges,
    suggestion,
  };
}
