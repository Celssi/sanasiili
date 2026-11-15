'use client';

import { useEffect, useState } from 'react';
import {
  subscribeAchievements,
  subscribeDays,
  subscribeDecks,
  subscribeMaterials,
  subscribeProgress,
  subscribeSettings,
  type LearnerSettings,
} from '@/lib/firestore';
import { DEFAULT_LEVEL } from '@/lib/levels';
import {
  DEFAULT_WEEKLY_GOAL,
  type Achievements,
  type DayStats,
} from '@/lib/gamification';
import type { Deck, Material, ProgressMap } from '@/types';

/** Days of activity loaded: this week plus enough for level-ups. */
const ACTIVITY_DAYS = 14;

export type LearnerData = {
  owner: string;
  decks: Deck[] | null;
  materials: Material[] | null;
  progress: ProgressMap;
  days: Record<string, DayStats>;
  achievements: Achievements;
  settings: LearnerSettings;
  error: string | null;
};

function empty(owner: string): LearnerData {
  return {
    owner,
    decks: null,
    materials: null,
    progress: {},
    days: {},
    achievements: { bestKnown: 0, badges: [] },
    settings: { level: DEFAULT_LEVEL, weeklyGoal: DEFAULT_WEEKLY_GOAL },
    error: null,
  };
}

/**
 * Everything about the learner on screen. Switching learner clears the old
 * data at once so it never shows under the wrong name.
 */
export function useLearnerData(owner: string) {
  const [data, setData] = useState<LearnerData>(() => empty(owner));
  const current = data.owner === owner ? data : empty(owner);

  const update = (patch: Partial<LearnerData>) =>
    setData(previous => ({
      ...(previous.owner === owner ? previous : empty(owner)),
      ...patch,
    }));

  useEffect(() => {
    const merge = (patch: Partial<LearnerData>) =>
      setData(previous => ({
        ...(previous.owner === owner ? previous : empty(owner)),
        ...patch,
      }));
    const fail = (message: string) => (err: Error) =>
      merge({ error: err.message || message });
    // Optional extras only log on failure; the defaults keep working.
    const warn = (what: string) => (err: Error) =>
      console.warn(`${what} unavailable`, err);
    const stops = [
      subscribeDecks(
        owner,
        decks => merge({ decks }),
        fail('Listojen lataus epäonnistui.')
      ),
      subscribeMaterials(
        owner,
        materials => merge({ materials }),
        fail('Aineistojen lataus epäonnistui.')
      ),
      subscribeProgress(
        owner,
        progress => merge({ progress }),
        fail('Tilastojen lataus epäonnistui.')
      ),
      subscribeDays(
        owner,
        ACTIVITY_DAYS,
        days => merge({ days }),
        warn('Activity')
      ),
      subscribeAchievements(
        owner,
        achievements => merge({ achievements }),
        warn('Achievements')
      ),
      subscribeSettings(
        owner,
        settings => merge({ settings }),
        warn('Settings')
      ),
    ];
    return () => stops.forEach(stop => stop());
  }, [owner]);

  return {
    ...current,
    /** Shows a new level or goal at once while it is being saved. */
    setSettings: (settings: LearnerSettings) => update({ settings }),
  };
}
