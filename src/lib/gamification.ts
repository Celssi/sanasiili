/**
 * Gentle game elements: a weekly goal instead of a streak, small daily
 * tasks, a hedgehog that collects things as knowledge grows, badges that
 * dull when knowledge fades, and level-up suggestions.
 */

export type ActivityKind = 'cards' | 'pieces' | 'sentences';

export type DayStats = {
  answers: number;
  correct: number;
  /** Answers to cards or pieces that were due for review. */
  reviewed: number;
  /** First answers to never-seen cards or pieces. */
  fresh: number;
  cards: number;
  pieces: number;
  sentences: number;
  levelAnswers: Record<string, number>;
  levelCorrect: Record<string, number>;
};

export type Achievements = { bestKnown: number; badges: string[] };

export const DEFAULT_WEEKLY_GOAL = 3;
/** Answers needed for a day to count toward the weekly goal. */
export const ACTIVE_DAY_ANSWERS = 5;

export function emptyDay(): DayStats {
  return {
    answers: 0,
    correct: 0,
    reviewed: 0,
    fresh: 0,
    cards: 0,
    pieces: 0,
    sentences: 0,
    levelAnswers: {},
    levelCorrect: {},
  };
}

/** Local calendar date as YYYY-MM-DD. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const WEEKDAYS = ['Ma', 'Ti', 'Ke', 'To', 'Pe', 'La', 'Su'];

/** Monday to Sunday of the week that contains `now`. */
export function weekKeys(now: Date): string[] {
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return WEEKDAYS.map((_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return dayKey(day);
  });
}

export type WeekDay = {
  key: string;
  label: string;
  active: boolean;
  today: boolean;
  future: boolean;
};

export function weeklyProgress(
  days: Record<string, DayStats>,
  now: Date,
  goal: number
): { days: WeekDay[]; active: number; goal: number; met: boolean } {
  const today = dayKey(now);
  const week = weekKeys(now).map((key, index) => ({
    key,
    label: WEEKDAYS[index] ?? '',
    active: (days[key]?.answers ?? 0) >= ACTIVE_DAY_ANSWERS,
    today: key === today,
    future: key > today,
  }));
  const active = week.filter(day => day.active).length;
  return { days: week, active, goal, met: active >= goal };
}

export type DailyTask = {
  id: string;
  label: string;
  progress: number;
  target: number;
  done: boolean;
};

function task(id: string, label: string, progress: number, target: number) {
  return {
    id,
    label,
    progress: Math.min(progress, target),
    target,
    done: progress >= target,
  };
}

/** A stable small number from the date, so the rotating task stays put all day. */
function daySeed(key: string): number {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

/**
 * Up to three tasks for today. Review comes first when something is fading,
 * then a small answer goal, then one task that rotates by day.
 */
export function dailyTasks(input: {
  today: DayStats;
  dueNow: number;
  hasCards: boolean;
  hasMaterials: boolean;
  dateKey: string;
}): DailyTask[] {
  const { today } = input;
  const tasks: DailyTask[] = [];
  const reviewTotal = input.dueNow + today.reviewed;
  if (reviewTotal > 0) {
    const target = Math.min(5, reviewTotal);
    tasks.push(
      task('review', `Kertaa ${target} kerrattavaa`, today.reviewed, target)
    );
  }
  if (input.hasCards || input.hasMaterials) {
    tasks.push(task('answers', 'Vastaa 15 kysymykseen', today.answers, 15));
  }
  const rotating: DailyTask[] = [];
  if (input.hasCards) {
    rotating.push(task('fresh', 'Opettele 3 uutta korttia', today.fresh, 3));
    rotating.push(task('sentences', 'Käännä 3 lausetta', today.sentences, 3));
  }
  if (input.hasMaterials) {
    rotating.push(
      task('pieces', 'Vastaa 5 aineistokysymykseen', today.pieces, 5)
    );
  }
  const pick = rotating[daySeed(input.dateKey) % Math.max(1, rotating.length)];
  if (pick) tasks.push(pick);
  return tasks.slice(0, 3);
}

// ----- The hedgehog's nest -----

export type NestItem = {
  at: number;
  emoji: string;
  name: string;
  /** Object form for "siili saa …", e.g. omenan. */
  object: string;
};

/** Unlocked by the most items ever known, so fading never takes them away. */
export const NEST_ITEMS: NestItem[] = [
  { at: 3, emoji: '🍎', name: 'omena', object: 'omenan' },
  { at: 10, emoji: '🍄', name: 'sieni', object: 'sienen' },
  { at: 20, emoji: '🍂', name: 'lehtikasa', object: 'lehtikasan' },
  { at: 35, emoji: '🌰', name: 'tammenterho', object: 'tammenterhon' },
  { at: 50, emoji: '🫐', name: 'mustikat', object: 'mustikat' },
  { at: 75, emoji: '🐌', name: 'etanakaveri', object: 'etanakaverin' },
  { at: 100, emoji: '🌼', name: 'kukka', object: 'kukan' },
  { at: 150, emoji: '🪵', name: 'kanto', object: 'kannon' },
  { at: 200, emoji: '🍓', name: 'mansikat', object: 'mansikat' },
  { at: 300, emoji: '⛺', name: 'teltta', object: 'teltan' },
  { at: 400, emoji: '🌙', name: 'kuu', object: 'kuun' },
  { at: 500, emoji: '👑', name: 'kruunu', object: 'kruunun' },
];

export function nestState(bestKnown: number): {
  items: NestItem[];
  next: NestItem | null;
  toNext: number;
} {
  const items = NEST_ITEMS.filter(item => bestKnown >= item.at);
  const next = NEST_ITEMS.find(item => bestKnown < item.at) ?? null;
  return { items, next, toNext: next ? next.at - bestKnown : 0 };
}

// ----- Badges -----

export type BadgeState = 'locked' | 'shiny' | 'dull';

/**
 * A badge is earned once a list is fully known. It dulls while anything in
 * the list fades or is forgotten, and shines again after a review.
 */
export function badgeState(input: {
  earned: boolean;
  known: number;
  total: number;
  due: number;
}): BadgeState {
  if (!input.earned) return 'locked';
  return input.due === 0 && input.known >= input.total ? 'shiny' : 'dull';
}

export function newlyEarned(
  lists: { id: string; known: number; total: number }[],
  earned: string[]
): string[] {
  const have = new Set(earned);
  return lists
    .filter(
      list => list.total > 0 && list.known >= list.total && !have.has(list.id)
    )
    .map(list => list.id);
}

// ----- Level-ups -----

export const LEVEL_UP_ANSWERS = 20;
export const LEVEL_UP_RATE = 0.85;

/**
 * Suggests the next level when recent sentence and material answers at the
 * current level are mostly right.
 */
export function levelSuggestion(
  days: Record<string, DayStats>,
  level: number,
  maxLevel: number
): { next: number; answers: number; correct: number } | null {
  let answers = 0;
  let correct = 0;
  for (const day of Object.values(days)) {
    answers += day.levelAnswers[String(level)] ?? 0;
    correct += day.levelCorrect[String(level)] ?? 0;
  }
  if (level >= maxLevel || answers < LEVEL_UP_ANSWERS) return null;
  return correct / answers >= LEVEL_UP_RATE
    ? { next: level + 1, answers, correct }
    : null;
}
