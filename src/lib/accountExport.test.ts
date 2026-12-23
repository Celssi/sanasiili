import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  accountExportFilename,
  accountExportJson,
  buildAccountExport,
} from './accountExport.ts';

const account = {
  email: 'leevi@example.com',
  role: 'child' as const,
  name: 'Leevi',
};

test('export includes account, decks, materials and progress', () => {
  const payload = buildAccountExport({
    account,
    decks: [
      {
        id: 'd1',
        name: 'Eläimet',
        subject: 'Englanti',
        cards: [{ id: 'c1', a: 'kissa', b: 'cat' }],
      },
    ],
    materials: [],
    progress: {},
    exportedAt: new Date('2026-12-23T10:00:00.000Z'),
  });

  assert.equal(payload.exportedAt, '2026-12-23T10:00:00.000Z');
  assert.equal(payload.account.name, 'Leevi');
  assert.equal(payload.decks[0]?.cards[0]?.b, 'cat');
});

test('JSON export ends with a newline', () => {
  const json = accountExportJson(
    buildAccountExport({
      account,
      decks: [],
      materials: [],
      progress: {},
    })
  );
  assert.equal(json.endsWith('\n'), true);
  assert.equal(JSON.parse(json).account.email, 'leevi@example.com');
});

test('filename keeps the email readable', () => {
  assert.equal(
    accountExportFilename(
      'leevi@example.com',
      new Date('2026-12-23T10:00:00Z')
    ),
    'sanasiili-leevi-example.com-2026-12-23.json'
  );
});
