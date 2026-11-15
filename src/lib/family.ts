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

export type AccountRole = 'parent' | 'child';

/**
 * Every account's name and role. Only parents may add study materials.
 * Keep the parent list in sync with `firestore.rules` (`isParent`).
 */
export const ACCOUNTS: Record<string, { name: string; role: AccountRole }> = {
  'lauri.mukkala.fi@gmail.com': { name: 'Lauri', role: 'parent' },
  'henna.ahlqvist@gmail.com': { name: 'Henna', role: 'parent' },
  'leevi.mukkala@gmail.com': { name: 'Leevi', role: 'child' },
};

/** Accounts not listed default to the more limited child role. */
export function roleOf(email: string): AccountRole {
  return ACCOUNTS[email]?.role ?? 'child';
}

export function isParent(email: string): boolean {
  return roleOf(email) === 'parent';
}

export const ROLE_LABELS: Record<AccountRole, string> = {
  parent: 'Vanhempi',
  child: 'Lapsi',
};

/** Parents may add materials for themselves and for their children. */
export function canAddMaterials(viewer: string, owner: string): boolean {
  return isParent(viewer) && canManage(viewer, owner);
}

export function displayName(email: string): string {
  const known = ACCOUNTS[email]?.name;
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
