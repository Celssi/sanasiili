import { postJson } from '@/lib/apiClient';
import type { PageImage, Question } from '@/lib/materials';
import type { Piece } from '@/types';

export function analyzePages(input: {
  images: PageImage[];
  subject: string;
  title: string;
  level: number;
}) {
  return postJson<{ summary: string; pieces: Omit<Piece, 'id'>[] }>(
    '/api/materials/analyze',
    input
  );
}

export function fetchQuestions(input: {
  pieces: Piece[];
  subject: string;
  level: number;
}) {
  return postJson<{ questions: Question[] }>('/api/materials/questions', input);
}

export function gradeShort(input: {
  prompt: string;
  reference: string;
  piece: string;
  answer: string;
  subject: string;
  level: number;
}) {
  return postJson<{ correct: boolean; feedback: string }>(
    '/api/materials/grade',
    input
  );
}

const MAX_SIDE = 1600;

/**
 * Shrinks a photo to at most 1600 px and re-encodes it as JPEG, which keeps
 * text readable while making uploads small. Runs in the browser only.
 */
export async function photoToPageImage(file: File): Promise<PageImage> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Kuvan käsittely ei onnistunut.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return { mediaType: 'image/jpeg', data: dataUrl.split(',')[1] ?? '' };
}
