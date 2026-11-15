export const NO_SUBJECT_LABEL = 'Muut';

type WithSubject = { subject: string };

/** Clean up user input so "  englanti " and "Englanti" end up together. */
export function normalizeSubject(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  return trimmed
    ? trimmed.charAt(0).toLocaleUpperCase('fi') + trimmed.slice(1)
    : '';
}

/** Distinct subjects in Finnish alphabetical order. */
export function subjectsOf(decks: WithSubject[]): string[] {
  const unique = new Set(decks.map(deck => deck.subject).filter(Boolean));
  return [...unique].sort((left, right) => left.localeCompare(right, 'fi'));
}

/**
 * Decks grouped by subject, subjects alphabetically, decks without a
 * subject last. Deck order inside a group is kept.
 */
export function groupBySubject<T extends WithSubject>(
  decks: T[]
): { subject: string; decks: T[] }[] {
  const groups = subjectsOf(decks).map(subject => ({
    subject,
    decks: decks.filter(deck => deck.subject === subject),
  }));
  const rest = decks.filter(deck => !deck.subject);
  return rest.length > 0 ? [...groups, { subject: '', decks: rest }] : groups;
}
