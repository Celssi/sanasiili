export type Card = {
  id: string;
  a: string;
  b: string;
};

export type Deck = {
  id: string;
  name: string;
  /** School subject, e.g. "Englanti". Empty when not set. */
  subject: string;
  cards: Card[];
};

export type Direction = 'ab' | 'ba';
export type DirectionMode = 'ab' | 'ba' | 'mixed';
export type StudyMode = 'type' | 'think' | 'choice';
/** Quiz modes plus the sentence mode that Claude runs. */
export type SetupMode = StudyMode | 'apply';

export type DirectionStats = {
  correct: number;
  incorrect: number;
  streak: number;
  /** Epoch ms of the latest correct answer, null when never correct. */
  lastCorrectAt: number | null;
};

export type CardProgress = {
  deckId: string;
  ab: DirectionStats;
  ba: DirectionStats;
};

export type ProgressMap = Record<string, CardProgress>;

/** How long one quiz round lasts. */
export type SessionLength =
  | { kind: 'free' }
  | { kind: 'count'; count: number }
  | { kind: 'time'; minutes: number };
