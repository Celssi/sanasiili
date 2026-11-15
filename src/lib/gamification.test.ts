import assert from 'node:assert/strict';
import test from 'node:test';
import {
  badgeState,
  dailyTasks,
  dayKey,
  emptyDay,
  levelSuggestion,
  nestState,
  newlyEarned,
  weekKeys,
  weeklyProgress,
} from './gamification.ts';

const day = (patch: Partial<ReturnType<typeof emptyDay>>) => ({
  ...emptyDay(),
  ...patch,
});

test('weeks run Monday to Sunday', () => {
  const sunday = new Date(2026, 10, 15, 20);
  const keys = weekKeys(sunday);
  assert.equal(keys[0], '2026-11-09');
  assert.equal(keys[6], '2026-11-15');
  assert.equal(dayKey(sunday), '2026-11-15');
});

test('a day counts toward the goal after five answers', () => {
  const now = new Date(2026, 10, 12, 12);
  const progress = weeklyProgress(
    {
      '2026-11-09': day({ answers: 5 }),
      '2026-11-10': day({ answers: 4 }),
      '2026-11-11': day({ answers: 12 }),
    },
    now,
    2
  );
  assert.equal(progress.active, 2);
  assert.equal(progress.met, true);
  assert.equal(progress.days.find(item => item.today)?.label, 'To');
  assert.equal(progress.days[6]?.future, true);
});

test('daily tasks put review first and stay stable for the day', () => {
  const tasks = dailyTasks({
    today: day({ reviewed: 2, answers: 7 }),
    dueNow: 10,
    hasCards: true,
    hasMaterials: true,
    dateKey: '2026-11-15',
  });
  assert.equal(tasks[0]?.id, 'review');
  assert.equal(tasks[0]?.target, 5);
  assert.equal(tasks[0]?.progress, 2);
  assert.equal(tasks.length, 3);
  const again = dailyTasks({
    today: emptyDay(),
    dueNow: 0,
    hasCards: true,
    hasMaterials: true,
    dateKey: '2026-11-15',
  });
  assert.equal(again[1]?.id, tasks[2]?.id);
  assert.deepEqual(
    dailyTasks({
      today: emptyDay(),
      dueNow: 0,
      hasCards: false,
      hasMaterials: false,
      dateKey: '2026-11-15',
    }),
    []
  );
});

test('the nest keeps what was earned', () => {
  assert.deepEqual(nestState(0).items, []);
  assert.equal(nestState(0).next?.object, 'omenan');
  const nest = nestState(12);
  assert.equal(nest.items.length, 2);
  assert.equal(nest.toNext, 8);
});

test('badges dull while something fades', () => {
  assert.equal(
    badgeState({ earned: false, known: 5, total: 5, due: 0 }),
    'locked'
  );
  assert.equal(
    badgeState({ earned: true, known: 5, total: 5, due: 0 }),
    'shiny'
  );
  assert.equal(
    badgeState({ earned: true, known: 4, total: 5, due: 1 }),
    'dull'
  );
  assert.deepEqual(
    newlyEarned(
      [
        { id: 'a', known: 3, total: 3 },
        { id: 'b', known: 2, total: 3 },
        { id: 'c', known: 0, total: 0 },
      ],
      []
    ),
    ['a']
  );
});

test('level-up needs enough mostly right answers at the current level', () => {
  const days = {
    a: day({ levelAnswers: { 1: 12 }, levelCorrect: { 1: 11 } }),
    b: day({ levelAnswers: { 1: 10, 2: 3 }, levelCorrect: { 1: 9, 2: 3 } }),
  };
  assert.deepEqual(levelSuggestion(days, 1, 5), {
    next: 2,
    answers: 22,
    correct: 20,
  });
  assert.equal(levelSuggestion(days, 2, 5), null);
  assert.equal(levelSuggestion(days, 5, 5), null);
  const weak = { a: day({ levelAnswers: { 1: 30 }, levelCorrect: { 1: 20 } }) };
  assert.equal(levelSuggestion(weak, 1, 5), null);
});
