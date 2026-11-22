import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateExpression,
  formatNumber,
  numbersMatch,
  parseAnalyzeRequest,
  parseNumberAnswer,
  pickPieces,
  pieceState,
  shuffleChoice,
  questionFocus,
  suggestedType,
} from './materials.ts';

const NOW = Date.UTC(2026, 10, 15);
const DAY = 24 * 60 * 60 * 1000;

test('evaluateExpression handles arithmetic and rejects anything else', () => {
  assert.equal(evaluateExpression('12 * 10'), 120);
  assert.equal(evaluateExpression('(3 + 4) × 2'), 14);
  assert.equal(evaluateExpression('7,5 - 2,5'), 5);
  assert.equal(evaluateExpression('-3 + 10 / 4'), -0.5);
  assert.equal(evaluateExpression('48 : 6'), 8);
  assert.equal(evaluateExpression('2 ** 3'), null);
  assert.equal(evaluateExpression('alert(1)'), null);
  assert.equal(evaluateExpression('5 / 0'), null);
  assert.equal(evaluateExpression('(1 + 2'), null);
});

test('parseNumberAnswer reads Finnish style numbers', () => {
  assert.equal(parseNumberAnswer('12,5'), 12.5);
  assert.equal(parseNumberAnswer(' 1 200 '), 1200);
  assert.equal(parseNumberAnswer('40 cm'), 40);
  assert.equal(parseNumberAnswer('−3'), -3);
  assert.equal(parseNumberAnswer('en tiedä'), null);
  assert.ok(numbersMatch(0.1 + 0.2, 0.3));
  assert.equal(formatNumber(12.5), '12,5');
});

test('pieces fade like cards but count one direction', () => {
  const stats = { correct: 2, incorrect: 0, streak: 2, lastCorrectAt: NOW };
  const progress = { deckId: 'm', ab: stats, ba: stats };
  assert.equal(pieceState(progress, NOW + DAY), 'known');
  assert.equal(pieceState(progress, NOW + 4 * DAY), 'due');
  assert.equal(pieceState(undefined, NOW), 'new');
});

test('pickPieces draws distinct pieces up to the count', () => {
  const pieces = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const picked = pickPieces(pieces, {}, 2, NOW, Math.random);
  assert.equal(picked.length, 2);
  assert.notEqual(picked[0], picked[1]);
  assert.equal(pickPieces(pieces, {}, 10, NOW, Math.random).length, 3);
});

test('facts and concepts are written answers, skills calculations', () => {
  assert.equal(suggestedType('skill'), 'number');
  assert.equal(suggestedType('fact'), 'short');
  assert.equal(suggestedType('concept'), 'short');
  assert.equal(
    questionFocus('concept', () => 0),
    'merkitys'
  );
  assert.equal(questionFocus('skill', Math.random), 'laskutehtävä');
});

test('parseAnalyzeRequest checks image type and count', () => {
  const image = { mediaType: 'image/jpeg', data: 'aGVsbG8=' };
  assert.ok(
    parseAnalyzeRequest({
      images: [image],
      subject: 'Ympäristöoppi',
      title: 'Vesi',
    })
  );
  assert.equal(
    parseAnalyzeRequest({
      images: [{ ...image, mediaType: 'text/html' }],
      subject: 'Y',
      title: 'V',
    }),
    null
  );
  assert.equal(
    parseAnalyzeRequest({ images: [], subject: 'Y', title: 'V' }),
    null
  );
});

test('shuffleChoice keeps the right answer while moving it', () => {
  const question = {
    type: 'choice' as const,
    pieceId: 'p',
    prompt: 'Missä lämpötilassa vesi jäätyy?',
    options: ['0 astetta', '10 astetta', '50 astetta', '100 astetta'],
    answerIndex: 0,
    explanation: '',
  };
  const positions = new Set<number>();
  for (let round = 0; round < 50; round += 1) {
    const shuffled = shuffleChoice(question, Math.random);
    assert.equal(shuffled.options[shuffled.answerIndex], '0 astetta');
    assert.equal(shuffled.options.length, 4);
    positions.add(shuffled.answerIndex);
  }
  assert.ok(positions.size > 1);
});
