import { dueCardIds, unseenCardIds } from '@/lib/scheduling';
import type { Deck, Material, ProgressMap } from '@/types';
import type { DailyTaskPlan } from '@/components/study/types';

/** Decides which round a daily task opens, without touching the screen. */
export function planDailyTask(input: {
  id: string;
  target: number;
  decks: Deck[];
  materials: Material[];
  progress: ProgressMap;
  level: number;
  now: number;
}): DailyTaskPlan {
  const cardPool = input.decks.flatMap(deck =>
    deck.cards.map(card => ({ ...card, deckId: deck.id }))
  );
  const deckIds = [...new Set(cardPool.map(card => card.deckId))];
  const materialIds = input.materials
    .filter(item => item.pieces.length > 0)
    .map(item => item.id);

  if (input.id === 'review' || input.id === 'answers' || input.id === 'fresh') {
    if (deckIds.length === 0) return { kind: 'skip' };
    if (input.id === 'review') {
      const due = [...dueCardIds(cardPool, input.progress, input.now)];
      if (due.length === 0) return { kind: 'empty-quiz' };
      return {
        kind: 'setup',
        deckIds,
        cardIds: due,
        restrictedLabel: 'Kerrattavat sanat',
      };
    }
    if (input.id === 'fresh') {
      const unseen = [...unseenCardIds(cardPool, input.progress)];
      if (unseen.length === 0) return { kind: 'empty-quiz' };
      return {
        kind: 'setup',
        deckIds,
        cardIds: unseen,
        restrictedLabel: 'Uudet sanat',
      };
    }
    return { kind: 'plain', deckIds };
  }
  if (input.id === 'sentences') {
    if (deckIds.length === 0) return { kind: 'skip' };
    return {
      kind: 'apply',
      deckIds,
      count: input.target,
      level: input.level,
    };
  }
  if (input.id === 'pieces') {
    if (materialIds.length === 0) return { kind: 'skip' };
    return { kind: 'pieces', materialIds, count: input.target };
  }
  return { kind: 'skip' };
}
