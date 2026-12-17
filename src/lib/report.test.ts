import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyDay } from './gamification.ts';
import {
  changeLabel,
  previousWeek,
  shortDate,
  weakItems,
  weekSummary,
} from './report.ts';

const day = (answers: number, correct: number) => ({
  ...emptyDay(),
  answers,
  correct,
});

test('week summary counts this week only', () => {
  const now = new Date(2026, 10, 12, 12);
  const days = {
    '2026-11-09': day(10, 8),
    '2026-11-11': day(3, 3),
    '2026-11-04': day(20, 10),
  };
  const week = weekSummary(days, now, '2026-11-12');
  assert.equal(week.answers, 13);
  assert.equal(week.correct, 11);
  assert.equal(week.activeDays, 1);
  assert.equal(week.perDay[3]?.today, true);
  assert.equal(week.perDay[4]?.future, true);
  assert.equal(previousWeek(days, now, '2026-11-12').answers, 20);
});

test('changeLabel compares with last week', () => {
  assert.equal(changeLabel(12, 0), '+12 viime viikkoon');
  assert.equal(changeLabel(5, 8), '−3 viime viikkoon');
  assert.equal(changeLabel(4, 4), 'sama kuin viime viikolla');
  assert.equal(changeLabel(0, 0), null);
});

test('weakItems lists the most missed unknown items', () => {
  const now = Date.UTC(2026, 10, 15);
  const stats = (correct: number, incorrect: number, streak: number) => ({
    correct,
    incorrect,
    streak,
    lastCorrectAt: streak > 0 ? now : null,
  });
  const items = weakItems({
    decks: [
      {
        id: 'd',
        name: 'Säät',
        subject: 'Englanti',
        cards: [
          { id: 'c1', a: 'rain', b: 'sade' },
          { id: 'c2', a: 'sun', b: 'aurinko' },
          { id: 'c3', a: 'snow', b: 'lumi' },
        ],
      },
    ],
    materials: [
      {
        id: 'm',
        subject: 'Ympäristöoppi',
        title: 'Vesi',
        summary: '',
        pieces: [
          {
            id: 'p1',
            kind: 'fact',
            text: 'Vesi jäätyy 0 asteessa.',
            example: '',
          },
        ],
      },
    ],
    progress: {
      c1: { deckId: 'd', ab: stats(1, 3, 0), ba: stats(0, 1, 0) },
      c2: { deckId: 'd', ab: stats(5, 1, 3), ba: stats(5, 1, 3) },
      p1: { deckId: 'm', ab: stats(0, 2, 0), ba: stats(0, 0, 0) },
    },
    now,
    limit: 5,
  });
  assert.deepEqual(
    items.map(item => item.id),
    ['c1', 'p1']
  );
  assert.equal(items[0]?.text, 'rain = sade');
  assert.equal(items[0]?.incorrect, 4);
  assert.equal(items[0]?.deckId, 'd');
  assert.equal(items[0]?.materialId, undefined);
  assert.equal(items[1]?.materialId, 'm');
  assert.equal(items[1]?.deckId, undefined);
});

test('shortDate formats Finnish dates', () => {
  assert.equal(shortDate(new Date(2026, 10, 14)), 'la 14.11.');
  assert.equal(shortDate(new Date(2026, 10, 14), false), '14.11.2026');
});
