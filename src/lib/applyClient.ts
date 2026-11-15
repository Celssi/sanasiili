import { auth } from '@/lib/firebase';
import type {
  ApplyGrade,
  ApplyItem,
  ApplyWord,
  SentenceLanguage,
} from '@/lib/application';

async function post<T>(path: string, body: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Kirjaudu sisään uudelleen.');
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(failure?.error ?? 'Yhteys palvelimeen ei onnistunut.');
  }
  return (await response.json()) as T;
}

export function fetchSentences(
  words: ApplyWord[],
  language: SentenceLanguage,
  level: number
) {
  return post<{ items: ApplyItem[]; foreignTranslative: string }>(
    '/api/apply/sentences',
    { words, language, level }
  );
}

export function fetchGrade(item: ApplyItem, answer: string, level: number) {
  return post<ApplyGrade>('/api/apply/grade', { item, answer, level });
}
