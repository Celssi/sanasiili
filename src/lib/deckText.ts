import type { Card } from '@/types';

export type ParseIssue = {
  line: number;
  message: string;
};

export type ParsedRow = {
  line: number;
  a: string;
  b: string;
};

export function cardKey(a: string, b: string): string {
  return `${a}\0${b}`;
}

export function parseDeckText(text: string): {
  rows: ParsedRow[];
  issues: ParseIssue[];
} {
  const rows: ParsedRow[] = [];
  const issues: ParseIssue[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((raw, index) => {
    if (!raw.trim()) return;
    const line = index + 1;
    const separator = raw.indexOf(';');
    if (separator === -1) {
      issues.push({
        line,
        message: `Rivillä ${line} puuttuu puolipiste.`,
      });
      return;
    }
    const a = raw.slice(0, separator).trim();
    const b = raw.slice(separator + 1).trim();
    if (!a || !b) {
      issues.push({
        line,
        message: `Rivillä ${line} jompikumpi puoli on tyhjä.`,
      });
      return;
    }
    rows.push({ line, a, b });
  });

  return { rows, issues };
}

export function serializeCards(cards: Card[]): string {
  return cards.map((card) => `${card.a};${card.b}`).join('\n');
}

export function reconcileCards(
  existing: Card[],
  text: string,
  newId: () => string,
): { cards: Card[]; issues: ParseIssue[] } {
  const { rows, issues } = parseDeckText(text);
  const pool = new Map<string, Card[]>();

  for (const card of existing) {
    const key = cardKey(card.a, card.b);
    const list = pool.get(key) ?? [];
    list.push(card);
    pool.set(key, list);
  }

  const cards = rows.map((row) => {
    const key = cardKey(row.a, row.b);
    const list = pool.get(key);
    const reused = list?.shift();
    if (reused) {
      return { id: reused.id, a: row.a, b: row.b };
    }
    return { id: newId(), a: row.a, b: row.b };
  });

  return { cards, issues };
}
