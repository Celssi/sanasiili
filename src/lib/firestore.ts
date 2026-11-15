import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { applyResult, emptyStats } from '@/lib/scheduling';
import { DEFAULT_LEVEL, isLevelId } from '@/lib/levels';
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

export async function recordAnswer(input: {
  email: string;
  cardId: string;
  deckId: string;
  direction: Direction;
  correct: boolean;
}): Promise<void> {
  const ref = doc(db, PROGRESS, input.email, 'cards', input.cardId);
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.exists() ? snapshot.data() : {};
    const updated = millisOf(data.updatedAt);
    const ab = asStats(data.ab, updated);
    const ba = asStats(data.ba, updated);
    const now = Date.now();
    transaction.set(ref, {
      deckId: input.deckId,
      ab: input.direction === 'ab' ? applyResult(ab, input.correct, now) : ab,
      ba: input.direction === 'ba' ? applyResult(ba, input.correct, now) : ba,
      updatedAt: serverTimestamp(),
    });
  });
}

/** Sentence level of a learner; the default until someone picks one. */
export function subscribeSentenceLevel(
  email: string,
  onData: (level: number) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    doc(db, SETTINGS, email),
    snapshot => {
      const value: unknown = snapshot.data()?.sentenceLevel;
      onData(isLevelId(value) ? value : DEFAULT_LEVEL);
    },
    error => onError(error)
  );
}

export async function saveSentenceLevel(input: {
  learner: string;
  level: number;
  email: string;
}): Promise<void> {
  await setDoc(doc(db, SETTINGS, input.learner), {
    sentenceLevel: input.level,
    updatedAt: serverTimestamp(),
    updatedBy: input.email,
  });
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
