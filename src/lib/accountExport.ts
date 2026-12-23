import type { Account } from '@/lib/accounts';
import type { Deck, Material, ProgressMap } from '@/types';

export type AccountExportPayload = {
  exportedAt: string;
  account: {
    email: string;
    role: Account['role'];
    name: string;
  };
  decks: Deck[];
  materials: Material[];
  progress: ProgressMap;
};

export function buildAccountExport(input: {
  account: Account;
  decks: Deck[];
  materials: Material[];
  progress: ProgressMap;
  exportedAt?: Date;
}): AccountExportPayload {
  return {
    exportedAt: (input.exportedAt ?? new Date()).toISOString(),
    account: {
      email: input.account.email,
      role: input.account.role,
      name: input.account.name,
    },
    decks: input.decks,
    materials: input.materials,
    progress: input.progress,
  };
}

export function accountExportJson(payload: AccountExportPayload): string {
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function accountExportFilename(
  email: string,
  exportedAt = new Date()
): string {
  const day = exportedAt.toISOString().slice(0, 10);
  const safe = email.replace(/[^a-z0-9._-]+/gi, '-');
  return `sanasiili-${safe}-${day}.json`;
}
