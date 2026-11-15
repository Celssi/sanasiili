import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDeckText, reconcileCards, serializeCards } from './deckText.ts';

test('parseDeckText skips blank lines and splits on the first semicolon', () => {
  const { rows, issues } = parseDeckText('  kissa;cat  \n\nhän;she;her\n');
  assert.equal(issues.length, 0);
  assert.deepEqual(rows, [
    { line: 1, a: 'kissa', b: 'cat' },
    { line: 3, a: 'hän', b: 'she;her' },
  ]);
});

test('parseDeckText reports a missing separator and an empty side', () => {
  const { rows, issues } = parseDeckText('kissa\n;cat\nkoira;dog');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.b, 'dog');
  assert.deepEqual(
    issues.map(issue => issue.line),
    [1, 2]
  );
});

test('reconcileCards keeps ids for unchanged rows and assigns new ids to edits', () => {
  const existing = [
    { id: 'a1', a: 'kissa', b: 'cat' },
    { id: 'a2', a: 'koira', b: 'dog' },
  ];
  let next = 0;
  const { cards, issues } = reconcileCards(
    existing,
    'kissa;cat\nkoira;hound\nlintu;bird',
    () => `new-${++next}`
  );
  assert.equal(issues.length, 0);
  assert.deepEqual(cards, [
    { id: 'a1', a: 'kissa', b: 'cat' },
    { id: 'new-1', a: 'koira', b: 'hound' },
    { id: 'new-2', a: 'lintu', b: 'bird' },
  ]);
  assert.equal(serializeCards(cards), 'kissa;cat\nkoira;hound\nlintu;bird');
});
