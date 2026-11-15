import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyResult,
  cardState,
  choiceAvailable,
  isDue,
  emptyStats,
  pickPrompt,
  pickWeighted,
  weightFor,
  type StudyCard,
} from './scheduling.ts';

const NOW = Date.UTC(2026, 10, 15);
const DAY = 24 * 60 * 60 * 1000;

const cards: StudyCard[] = [
  { id: '1', deckId: 'd', a: 'kissa', b: 'cat' },
  { id: '2', deckId: 'd', a: 'koira', b: 'dog' },
  { id: '3', deckId: 'd', a: 'lintu', b: 'bird' },
];

test('unseen and recently missed cards outweigh a long streak', () => {
  assert.ok(
    weightFor(undefined, NOW) >
      weightFor(
        { correct: 4, incorrect: 0, streak: 4, lastCorrectAt: NOW },
        NOW
      )
  );
  const missed = applyResult(emptyStats(), false, NOW);
  assert.equal(missed.streak, 0);
  assert.ok(
    weightFor(missed, NOW) >
      weightFor(
        { correct: 3, incorrect: 1, streak: 3, lastCorrectAt: NOW },
        NOW
      )
  );
});

test('pickWeighted follows the weights', () => {
  const picked = pickWeighted(
    [
      { item: 'weak', weight: 0 },
      { item: 'strong', weight: 5 },
    ],
    () => 0.5
  );
  assert.equal(picked, 'strong');
});

test('mixed direction prefers the weaker side when the ticket lands there', () => {
  const progress = {
    '1': {
      deckId: 'd',
      ab: { correct: 5, incorrect: 0, streak: 5 },
      ba: { correct: 0, incorrect: 2, streak: 0 },
    },
  };
  const prompt = pickPrompt([cards[0]], progress, 'mixed', 'think', () => 0.5);
  assert.equal(prompt?.direction, 'ba');
  assert.equal(prompt?.prompt, 'cat');
  assert.equal(choiceAvailable(cards.slice(0, 2), 'ab'), false);
  assert.equal(choiceAvailable(cards, 'ab'), true);
  const choice = pickPrompt(cards, {}, 'ab', 'choice', () => 0);
  assert.equal(choice?.choices?.length, 3);
  assert.ok(choice?.choices?.includes('cat'));
});

test('a streak fades after its hold period', () => {
  const twoRight = { correct: 2, incorrect: 0, streak: 2, lastCorrectAt: NOW };
  assert.equal(isDue(twoRight, NOW + 2 * DAY), false);
  assert.equal(isDue(twoRight, NOW + 3 * DAY), true);
  const long = { correct: 9, incorrect: 0, streak: 9, lastCorrectAt: NOW };
  assert.equal(isDue(long, NOW + 29 * DAY), false);
  assert.equal(isDue(long, NOW + 30 * DAY), true);
  assert.equal(isDue({ ...long, lastCorrectAt: null }, NOW + 365 * DAY), false);
});

test('due cards drop out of known and come up more often', () => {
  const stats = { correct: 3, incorrect: 0, streak: 3, lastCorrectAt: NOW };
  const progress = { deckId: 'd', ab: stats, ba: stats };
  assert.equal(cardState(progress, NOW + DAY), 'known');
  assert.equal(cardState(progress, NOW + 8 * DAY), 'due');
  assert.ok(weightFor(stats, NOW + 8 * DAY) > weightFor(stats, NOW + DAY));
  assert.equal(cardState(undefined, NOW), 'new');
});

test('a right answer restarts the hold period', () => {
  const stale = { correct: 1, incorrect: 0, streak: 1, lastCorrectAt: NOW };
  const later = NOW + 5 * DAY;
  assert.equal(isDue(stale, later), true);
  const refreshed = applyResult(stale, true, later);
  assert.equal(refreshed.streak, 2);
  assert.equal(isDue(refreshed, later + DAY), false);
});

test('a round asks every card once before repeating', () => {
  const asked = new Set(['1', '2']);
  for (let index = 0; index < 20; index += 1) {
    const prompt = pickPrompt(cards, {}, 'ab', 'think', Math.random, {
      askedCardIds: asked,
    });
    assert.equal(prompt?.cardId, '3');
  }
  const all = new Set(['1', '2', '3']);
  const again = pickPrompt(cards, {}, 'ab', 'think', () => 0, {
    askedCardIds: all,
    avoidCardId: '1',
  });
  assert.equal(again?.cardId, '2');
});
