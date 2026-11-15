import assert from 'node:assert/strict';
import test from 'node:test';
import { formatClock, roundFinished } from './session.ts';

test('count rounds end after the chosen number of answers', () => {
  const length = { kind: 'count', count: 3 } as const;
  assert.equal(roundFinished(length, 2, false), false);
  assert.equal(roundFinished(length, 3, false), true);
});

test('timed rounds end only when time is up', () => {
  const length = { kind: 'time', minutes: 5 } as const;
  assert.equal(roundFinished(length, 100, false), false);
  assert.equal(roundFinished(length, 0, true), true);
});

test('free rounds never end on their own', () => {
  assert.equal(roundFinished({ kind: 'free' }, 1000, true), false);
});

test('formatClock rounds up to whole seconds', () => {
  assert.equal(formatClock(300_000), '5:00');
  assert.equal(formatClock(64_001), '1:05');
  assert.equal(formatClock(-5), '0:00');
});
