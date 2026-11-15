import type { SessionLength } from '@/types';

export const COUNT_OPTIONS = [10, 20, 30, 50] as const;
export const TIME_OPTIONS = [2, 5, 10, 15] as const;
export const DEFAULT_COUNT = 20;
export const DEFAULT_MINUTES = 5;

/** A round ends after the last counted answer, or the first one after time is up. */
export function roundFinished(
  length: SessionLength,
  answered: number,
  timeUp: boolean
): boolean {
  if (length.kind === 'count') return answered >= length.count;
  if (length.kind === 'time') return timeUp;
  return false;
}

/** "4:05" style clock for the remaining time. */
export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function lengthLabel(length: SessionLength): string {
  if (length.kind === 'count') return `${length.count} sanaa`;
  if (length.kind === 'time') return `${length.minutes} min`;
  return 'Vapaa';
}
