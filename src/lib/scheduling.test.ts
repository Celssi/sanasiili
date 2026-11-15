import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyResult,
  choiceAvailable,
  emptyStats,
  pickPrompt,
  pickWeighted,
  weightFor,
  type StudyCard,
} from './scheduling.ts';

const cards: StudyCard[] = [
  { id: '1', deckId: 'd', a: 'kissa', b: 'cat' },
  { id: '2', deckId: 'd', a: 'koira', b: 'dog' },
  { id: '3', deckId: 'd', a: 'lintu', b: 'bird' },
];

test('unseen and recently missed cards outweigh a long streak', () => {
  assert.ok(
    weightFor(undefined) > weightFor({ correct: 4, incorrect: 0, streak: 4 })
  );
  const missed = applyResult(emptyStats(), false);
  assert.equal(missed.streak, 0);
  assert.ok(
    weightFor(missed) > weightFor({ correct: 3, incorrect: 1, streak: 3 })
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
