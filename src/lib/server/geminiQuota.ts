import { getApps } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const ANALYZE_DAILY_LIMIT = 20;

const helsinkiDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Helsinki',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export class DailyAnalyzeQuotaExceededError extends Error {
  constructor() {
    super('Päivittäinen sivujen luku on täynnä. Kokeile huomenna uudelleen.');
    this.name = 'DailyAnalyzeQuotaExceededError';
  }
}

function usageDocId(email: string, date: string): string {
  return `${email}_${date}`;
}

/** Reserves one textbook-page analysis for today. Admin SDK only. */
export async function consumeAnalyzeSlot(email: string): Promise<void> {
  if (getApps().length === 0) {
    throw new Error('Firebase Admin is not initialized');
  }
  const date = helsinkiDateFormatter.format(new Date());
  const db = getFirestore();
  const ref = db
    .collection('sanasiiliGeminiUsage')
    .doc(usageDocId(email, date));

  await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    const used = snap.exists ? Number(snap.data()?.analyzeCount ?? 0) : 0;
    if (used >= ANALYZE_DAILY_LIMIT) {
      throw new DailyAnalyzeQuotaExceededError();
    }
    tx.set(
      ref,
      {
        email,
        date,
        analyzeCount: used + 1,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  });
}
