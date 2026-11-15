import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { applyResult, emptyStats, isDue } from '@/lib/scheduling';
import { DEFAULT_LEVEL, isLevelId } from '@/lib/levels';
import {
  dayKey,
  DEFAULT_WEEKLY_GOAL,
  type Achievements,
  type ActivityKind,
  type DayStats,
} from '@/lib/gamification';
import type {
  Material,
  Piece,
  Card,
  CardProgress,
  Deck,
  Direction,
  DirectionStats,
  ProgressMap,
} from '@/types';

const DECKS = 'sanasiiliDecks';
const PROGRESS = 'sanasiiliProgress';
const SETTINGS = 'sanasiiliSettings';
const MATERIALS = 'sanasiiliMaterials';
const ACTIVITY = 'sanasiiliActivity';

/**
 * Answers saved before per-direction timestamps fall back to the card's
 * `updatedAt`, so old streaks start to fade from their last answer.
 */
function asStats(
  value: unknown,
  fallbackMillis: number | null
): DirectionStats {
  if (!value || typeof value !== 'object') return emptyStats();
  const stats = value as Partial<DirectionStats>;
  const streak = typeof stats.streak === 'number' ? stats.streak : 0;
  const lastCorrectAt =
    typeof stats.lastCorrectAt === 'number'
      ? stats.lastCorrectAt
      : streak > 0
        ? fallbackMillis
        : null;
  return {
    correct: typeof stats.correct === 'number' ? stats.correct : 0,
    incorrect: typeof stats.incorrect === 'number' ? stats.incorrect : 0,
    streak,
    lastCorrectAt,
  };
}

function millisOf(value: unknown): number | null {
  const stamp = value as { toMillis?: () => number } | null | undefined;
  return typeof stamp?.toMillis === 'function' ? stamp.toMillis() : null;
}

function asCards(value: unknown): Card[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const card = item as Partial<Card>;
    if (!card.id || !card.a || !card.b) return [];
    return [{ id: card.id, a: card.a, b: card.b }];
  });
}

function updatedMillis(data: DocumentData): number {
  const value = data.updatedAt as { toMillis?: () => number } | undefined;
  // Pending server timestamps are null locally; treat them as newest.
  return typeof value?.toMillis === 'function'
    ? value.toMillis()
    : Number.MAX_SAFE_INTEGER;
}

function toDeck(id: string, data: DocumentData): Deck {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : 'Nimetön',
    subject: typeof data.subject === 'string' ? data.subject.trim() : '',
    cards: asCards(data.cards),
  };
}

/** Decks owned by `owner`, newest first. */
export function subscribeDecks(
  owner: string,
  onData: (decks: Deck[]) => void,
  onError: (error: Error) => void
) {
  // Sorted on the client so the query needs no composite index.
  const decksQuery = query(collection(db, DECKS), where('owner', '==', owner));
  return onSnapshot(
    decksQuery,
    snapshot => {
      const sorted = [...snapshot.docs].sort(
        (left, right) =>
          updatedMillis(right.data()) - updatedMillis(left.data())
      );
      onData(sorted.map(item => toDeck(item.id, item.data())));
    },
    error => onError(error)
  );
}

export async function saveDeck(input: {
  id?: string;
  name: string;
  subject: string;
  cards: Card[];
  owner: string;
  email: string;
}): Promise<string> {
  const creating = !input.id;
  const id = input.id ?? doc(collection(db, DECKS)).id;
  await setDoc(
    doc(db, DECKS, id),
    {
      name: input.name,
      subject: input.subject,
      cards: input.cards,
      updatedAt: serverTimestamp(),
      updatedBy: input.email,
      ...(creating ? { owner: input.owner, createdAt: serverTimestamp() } : {}),
    },
    { merge: true }
  );
  return id;
}

export async function deleteDeck(id: string): Promise<void> {
  await deleteDoc(doc(db, DECKS, id));
}

export function subscribeProgress(
  email: string,
  onData: (progress: ProgressMap) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    collection(db, PROGRESS, email, 'cards'),
    snapshot => {
      const progress: ProgressMap = {};
      for (const item of snapshot.docs) {
        const data = item.data();
        const updated = millisOf(data.updatedAt);
        progress[item.id] = {
          deckId: typeof data.deckId === 'string' ? data.deckId : '',
          ab: asStats(data.ab, updated),
          ba: asStats(data.ba, updated),
        };
      }
      onData(progress);
    },
    error => onError(error)
  );
}

/** Day counters behind the weekly goal, daily tasks and level-ups. */
function dayCounters(input: {
  correct: boolean;
  kind: ActivityKind;
  wasDue?: boolean;
  fresh?: boolean;
  level?: number;
}) {
  const add = (yes: boolean | undefined) => increment(yes ? 1 : 0);
  return {
    date: dayKey(new Date()),
    answers: increment(1),
    correct: add(input.correct),
    reviewed: add(input.wasDue),
    fresh: add(input.fresh),
    [input.kind]: increment(1),
    ...(input.level
      ? {
          levelAnswers: { [input.level]: increment(1) },
          levelCorrect: { [input.level]: add(input.correct) },
        }
      : {}),
    updatedAt: serverTimestamp(),
  };
}

function dayRef(email: string) {
  return doc(db, ACTIVITY, email, 'days', dayKey(new Date()));
}

export async function recordAnswer(input: {
  email: string;
  cardId: string;
  deckId: string;
  direction: Direction;
  correct: boolean;
  /** 'piece' for study materials; cards otherwise. */
  kind?: 'cards' | 'pieces';
  /** Level the question was made for, for level-up suggestions. */
  level?: number;
}): Promise<void> {
  const ref = doc(db, PROGRESS, input.email, 'cards', input.cardId);
  const now = Date.now();
  const before = await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.exists() ? snapshot.data() : {};
    const updated = millisOf(data.updatedAt);
    const ab = asStats(data.ab, updated);
    const ba = asStats(data.ba, updated);
    transaction.set(ref, {
      deckId: input.deckId,
      ab: input.direction === 'ab' ? applyResult(ab, input.correct, now) : ab,
      ba: input.direction === 'ba' ? applyResult(ba, input.correct, now) : ba,
      updatedAt: serverTimestamp(),
    });
    return input.direction === 'ab' ? ab : ba;
  });
  // The day log is a bonus; a failure here must never lose the answer.
  await setDoc(
    dayRef(input.email),
    dayCounters({
      correct: input.correct,
      kind: input.kind ?? 'cards',
      wasDue: isDue(before, now),
      fresh: before.correct + before.incorrect === 0,
      level: input.level,
    }),
    { merge: true }
  ).catch(err => console.warn('Activity not saved', err));
}

/** Logs a sentence answer, which has no card progress of its own. */
export async function recordSentence(input: {
  email: string;
  correct: boolean;
  level: number;
}): Promise<void> {
  await setDoc(
    dayRef(input.email),
    dayCounters({
      correct: input.correct,
      kind: 'sentences',
      level: input.level,
    }),
    { merge: true }
  );
}

function asCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function asCountMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, count]) => [
      key,
      asCount(count),
    ])
  );
}

/** Activity of the last `days` days, keyed by date. */
export function subscribeDays(
  email: string,
  days: number,
  onData: (days: Record<string, DayStats>) => void,
  onError: (error: Error) => void
) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  return onSnapshot(
    query(
      collection(db, ACTIVITY, email, 'days'),
      where('date', '>=', dayKey(since))
    ),
    snapshot => {
      const result: Record<string, DayStats> = {};
      for (const item of snapshot.docs) {
        const data = item.data();
        result[item.id] = {
          answers: asCount(data.answers),
          correct: asCount(data.correct),
          reviewed: asCount(data.reviewed),
          fresh: asCount(data.fresh),
          cards: asCount(data.cards),
          pieces: asCount(data.pieces),
          sentences: asCount(data.sentences),
          levelAnswers: asCountMap(data.levelAnswers),
          levelCorrect: asCountMap(data.levelCorrect),
        };
      }
      onData(result);
    },
    error => onError(error)
  );
}

/** Best number of known items ever and the badges earned so far. */
export function subscribeAchievements(
  email: string,
  onData: (achievements: Achievements) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    doc(db, ACTIVITY, email),
    snapshot => {
      const data = snapshot.data() ?? {};
      const badges =
        data.badges && typeof data.badges === 'object'
          ? Object.keys(data.badges as object)
          : [];
      onData({ bestKnown: asCount(data.bestKnown), badges });
    },
    error => onError(error)
  );
}

export async function saveAchievements(input: {
  email: string;
  bestKnown?: number;
  newBadges?: string[];
}): Promise<void> {
  await setDoc(
    doc(db, ACTIVITY, input.email),
    {
      ...(input.bestKnown !== undefined ? { bestKnown: input.bestKnown } : {}),
      ...(input.newBadges?.length
        ? {
            badges: Object.fromEntries(
              input.newBadges.map(id => [id, serverTimestamp()])
            ),
          }
        : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export type LearnerSettings = { level: number; weeklyGoal: number };

/** A learner's level and weekly goal; defaults until someone picks them. */
export function subscribeSettings(
  email: string,
  onData: (settings: LearnerSettings) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    doc(db, SETTINGS, email),
    snapshot => {
      const data = snapshot.data() ?? {};
      const level: unknown = data.sentenceLevel;
      const goal: unknown = data.weeklyGoal;
      onData({
        level: isLevelId(level) ? level : DEFAULT_LEVEL,
        weeklyGoal:
          typeof goal === 'number' && goal >= 1 && goal <= 7
            ? goal
            : DEFAULT_WEEKLY_GOAL,
      });
    },
    error => onError(error)
  );
}

export async function saveSettings(input: {
  learner: string;
  email: string;
  level?: number;
  weeklyGoal?: number;
}): Promise<void> {
  await setDoc(
    doc(db, SETTINGS, input.learner),
    {
      ...(input.level !== undefined ? { sentenceLevel: input.level } : {}),
      ...(input.weeklyGoal !== undefined
        ? { weeklyGoal: input.weeklyGoal }
        : {}),
      updatedAt: serverTimestamp(),
      updatedBy: input.email,
    },
    { merge: true }
  );
}

const PIECE_KINDS = new Set(['fact', 'concept', 'skill']);

function asPieces(value: unknown): Piece[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const piece = item as Partial<Piece>;
    if (!piece.id || !piece.text || !PIECE_KINDS.has(piece.kind ?? '')) {
      return [];
    }
    return [
      {
        id: piece.id,
        kind: piece.kind as Piece['kind'],
        text: piece.text,
        example: typeof piece.example === 'string' ? piece.example : '',
      },
    ];
  });
}

function toMaterial(id: string, data: DocumentData): Material {
  return {
    id,
    subject: typeof data.subject === 'string' ? data.subject.trim() : '',
    title: typeof data.title === 'string' ? data.title : 'Nimetön',
    summary: typeof data.summary === 'string' ? data.summary : '',
    pieces: asPieces(data.pieces),
  };
}

/** Study materials owned by `owner`, newest first. */
export function subscribeMaterials(
  owner: string,
  onData: (materials: Material[]) => void,
  onError: (error: Error) => void
) {
  const materialsQuery = query(
    collection(db, MATERIALS),
    where('owner', '==', owner)
  );
  return onSnapshot(
    materialsQuery,
    snapshot => {
      const sorted = [...snapshot.docs].sort(
        (left, right) =>
          updatedMillis(right.data()) - updatedMillis(left.data())
      );
      onData(sorted.map(item => toMaterial(item.id, item.data())));
    },
    error => onError(error)
  );
}

export async function saveMaterial(input: {
  id?: string;
  subject: string;
  title: string;
  summary: string;
  pieces: Piece[];
  owner: string;
  email: string;
}): Promise<string> {
  const creating = !input.id;
  const id = input.id ?? doc(collection(db, MATERIALS)).id;
  await setDoc(
    doc(db, MATERIALS, id),
    {
      subject: input.subject,
      title: input.title,
      summary: input.summary,
      pieces: input.pieces,
      updatedAt: serverTimestamp(),
      updatedBy: input.email,
      ...(creating ? { owner: input.owner, createdAt: serverTimestamp() } : {}),
    },
    { merge: true }
  );
  return id;
}

export async function deleteMaterial(id: string): Promise<void> {
  await deleteDoc(doc(db, MATERIALS, id));
}

export function newPieceId(): string {
  return doc(collection(db, MATERIALS)).id;
}
