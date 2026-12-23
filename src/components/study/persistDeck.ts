import { toaster } from '@/components/ui/toaster-instance';
import { reconcileCards } from '@/lib/deckText';
import { deleteDeck, saveDeck } from '@/lib/firestore';
import type { Deck } from '@/types';

export async function persistDeck(input: {
  deck: Deck | null;
  name: string;
  subject: string;
  text: string;
  owner: string;
  email: string;
}): Promise<boolean> {
  const { cards, issues } = reconcileCards(
    input.deck?.cards ?? [],
    input.text,
    () => crypto.randomUUID()
  );
  if (issues.length > 0 || cards.length === 0) return false;
  try {
    await saveDeck({
      id: input.deck?.id,
      name: input.name,
      subject: input.subject,
      cards,
      owner: input.owner,
      email: input.email,
    });
    toaster.success({ title: 'Tallennettu' });
    return true;
  } catch (err) {
    toaster.error({
      title: 'Tallennus epäonnistui',
      description: err instanceof Error ? err.message : undefined,
    });
    return false;
  }
}

export async function removeDeck(deck: Deck): Promise<boolean> {
  if (!window.confirm(`Poistetaanko kokonaisuus ${deck.name}?`)) return false;
  try {
    await deleteDeck(deck.id);
    toaster.success({ title: 'Poistettu' });
    return true;
  } catch (err) {
    toaster.error({
      title: 'Poisto epäonnistui',
      description: err instanceof Error ? err.message : undefined,
    });
    return false;
  }
}

/** Toast with the score when a round is stopped before its end. */
export function announceEarlyEnd(
  title: string,
  summary: { correct: number; incorrect: number } | null
) {
  if (!summary || summary.correct + summary.incorrect === 0) return;
  toaster.success({
    title,
    description: `Oikein ${summary.correct}, väärin ${summary.incorrect}.`,
  });
}
