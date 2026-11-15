import { auth } from '@/lib/firebase';

/** POSTs JSON to one of our API routes as the signed-in user. */
export async function postJson<T>(path: string, body: unknown): Promise<T> {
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
