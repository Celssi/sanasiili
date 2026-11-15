/**
 * Who may manage whose word lists. Keep in sync with `firestore.rules`
 * (functions `isGuardianOf`).
 */
export const GUARDIANS: Record<string, string[]> = {
  'leevi.mukkala@gmail.com': [
    'lauri.mukkala.fi@gmail.com',
    'henna.ahlqvist@gmail.com',
  ],
};

const NAMES: Record<string, string> = {
  'lauri.mukkala.fi@gmail.com': 'Lauri',
  'henna.ahlqvist@gmail.com': 'Henna',
  'leevi.mukkala@gmail.com': 'Leevi',
};

export function displayName(email: string): string {
  const known = NAMES[email];
  if (known) return known;
  const local = email.split('@')[0] ?? email;
  const first = local.split(/[._-]/)[0] ?? local;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

/** Accounts whose lists `email` may manage, not including their own. */
export function childrenOf(email: string): string[] {
  return Object.entries(GUARDIANS)
    .filter(([, guardians]) => guardians.includes(email))
    .map(([child]) => child);
}

export function canManage(viewer: string, owner: string): boolean {
  return viewer === owner || (GUARDIANS[owner]?.includes(viewer) ?? false);
}

export type NameForms = {
  /** Leevi */
  name: string;
  /** Leevin */
  genitive: string;
  /** Leeville */
  allative: string;
};

/** Finnish case forms for first names that end in a vowel. */
export function nameForms(email: string): NameForms {
  const name = displayName(email);
  return { name, genitive: `${name}n`, allative: `${name}lle` };
}
