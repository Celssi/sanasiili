/**
 * Account roles and Finnish name forms. Who is whose parent lives in
 * Firestore (`sanasiiliLinks`), approved by the parent; see `firestore.rules`.
 */

export type AccountRole = 'parent' | 'child';

export const ROLE_LABELS: Record<AccountRole, string> = {
  parent: 'Vanhempi',
  child: 'Lapsi',
};

/** A readable first name from an email address, used when no name is known. */
export function displayName(email: string): string {
  const local = email.split('@')[0] ?? email;
  const first = local.split(/[._-]/)[0] ?? local;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

/** First word of a Google display name, e.g. "Leevi" from "Leevi Mukkala". */
export function firstName(displayNameValue: string | null, email: string) {
  const first = displayNameValue?.trim().split(/\s+/)[0];
  return first || displayName(email);
}

export type NameForms = {
  /** Leevi */
  name: string;
  /** Leevin */
  genitive: string;
  /** Leeville */
  allative: string;
};

/**
 * Finnish case forms. Names ending in a consonant get a connecting vowel
 * (Daniel → Danielin), which is right for most first names.
 */
export function nameForms(name: string): NameForms {
  const vowelEnd = /[aeiouyäö]$/i.test(name);
  const stem = vowelEnd ? name : `${name}i`;
  return { name, genitive: `${stem}n`, allative: `${stem}lle` };
}

export const MAX_PARENTS = 2;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/**
 * Checks the parent addresses a child typed. Returns the cleaned list, or a
 * Finnish message explaining what to fix.
 */
export function checkParents(
  values: string[],
  self: string
): { parents: string[] } | { error: string } {
  const parents = [...new Set(values.map(normalizeEmail).filter(Boolean))];
  if (parents.length === 0)
    return { error: 'Anna vähintään yhden vanhemman sähköposti.' };
  if (parents.length > MAX_PARENTS) {
    return { error: `Vanhempia voi olla enintään ${MAX_PARENTS}.` };
  }
  const invalid = parents.find(email => !isEmail(email));
  if (invalid) return { error: `Tarkista sähköposti ${invalid}.` };
  if (parents.includes(normalizeEmail(self))) {
    return { error: 'Et voi lisätä itseäsi vanhemmaksi.' };
  }
  return { parents };
}
