import assert from 'node:assert/strict';
import test from 'node:test';
import {
  languagesFor,
  parseGradeRequest,
  parseSentenceRequest,
  sampleWords,
} from './application.ts';

test('sampleWords picks distinct cards up to the count', () => {
  const cards = ['a', 'b', 'c', 'd'];
  const picked = sampleWords(cards, 3, Math.random);
  assert.equal(picked.length, 3);
  assert.equal(new Set(picked).size, 3);
  assert.equal(sampleWords(cards, 10, Math.random).length, 4);
});

test('languagesFor keeps a fixed language and mixes on request', () => {
  assert.deepEqual(languagesFor(2, 'fi', Math.random), ['fi', 'fi']);
  let flip = 0;
  const alternating = () => (flip++ % 2 === 0 ? 0.1 : 0.9);
  assert.deepEqual(languagesFor(2, 'mixed', alternating), ['fi', 'foreign']);
});

test('request parsers reject bad input', () => {
  assert.equal(parseSentenceRequest({ words: [], language: 'fi' }), null);
  assert.equal(
    parseSentenceRequest({
      words: [{ cardId: '1', a: 'cat' }],
      language: 'fi',
    }),
    null
  );
  assert.deepEqual(
    parseSentenceRequest({
      words: [{ cardId: '1', a: 'cat', b: 'kissa' }],
      language: 'mixed',
    }),
    {
      words: [{ cardId: '1', a: 'cat', b: 'kissa' }],
      language: 'mixed',
      level: 1,
    }
  );
  const item = {
    cardId: '1',
    language: 'fi',
    sentence: 'Kissa nukkuu.',
    reference: 'The cat sleeps.',
    a: 'cat',
    b: 'kissa',
  };
  assert.equal(parseGradeRequest({ item, answer: '   ' }), null);
  assert.equal(
    parseGradeRequest({ item, answer: ' The cat sleeps ' })?.answer,
    'The cat sleeps'
  );
});
