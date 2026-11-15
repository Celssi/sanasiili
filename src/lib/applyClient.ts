import { postJson as post } from '@/lib/apiClient';
import type {
  ApplyGrade,
  ApplyItem,
  ApplyWord,
  SentenceLanguage,
} from '@/lib/application';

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
