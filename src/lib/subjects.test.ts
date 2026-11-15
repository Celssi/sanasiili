import assert from 'node:assert/strict';
import test from 'node:test';
import { groupBySubject, normalizeSubject, subjectsOf } from './subjects.ts';

test('normalizeSubject trims, collapses spaces and capitalizes', () => {
  assert.equal(normalizeSubject('  englanti '), 'Englanti');
  assert.equal(
    normalizeSubject('äidinkieli  ja kirjallisuus'),
    'Äidinkieli ja kirjallisuus'
  );
  assert.equal(normalizeSubject('   '), '');
});

test('subjectsOf sorts in Finnish order and skips empty', () => {
  const decks = [
    { subject: 'Ruotsi' },
    { subject: '' },
    { subject: 'Äidinkieli' },
    { subject: 'Englanti' },
    { subject: 'Ruotsi' },
  ];
  assert.deepEqual(subjectsOf(decks), ['Englanti', 'Ruotsi', 'Äidinkieli']);
});

test('groupBySubject puts decks without subject last', () => {
  const decks = [
    { id: 1, subject: '' },
    { id: 2, subject: 'Ruotsi' },
    { id: 3, subject: 'Englanti' },
    { id: 4, subject: 'Englanti' },
  ];
  assert.deepEqual(groupBySubject(decks), [
    { subject: 'Englanti', decks: [decks[2], decks[3]] },
    { subject: 'Ruotsi', decks: [decks[1]] },
    { subject: '', decks: [decks[0]] },
  ]);
});
