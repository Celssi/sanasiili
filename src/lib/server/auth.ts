import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { AccountRole } from '@/lib/family';

const PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '';

function app() {
  return (
    getApps()[0] ??
    // Verifying ID tokens only needs the project id and Google's public keys.
    initializeApp({ projectId: PROJECT })
  );
}

/**
 * Reads the caller's account with their own token, so Firestore rules
 * decide what the server may see, just as in the browser.
 */
async function accountRole(
  email: string,
  token: string
): Promise<AccountRole | null> {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/sanasiiliAccounts/${encodeURIComponent(email)}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    fields?: { role?: { stringValue?: string } };
  };
  const role = data.fields?.role?.stringValue;
  return role === 'parent' || role === 'child' ? role : null;
}

/**
 * The signed-in, registered user behind the request, or null. Gemini routes
 * use this so only people with a Sanasiili account can spend API credits.
 */
export async function registeredUser(
  request: Request
): Promise<{ email: string; role: AccountRole } | null> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  try {
    const decoded = await getAuth(app()).verifyIdToken(token);
    const email = decoded.email?.toLowerCase() ?? '';
    if (!email || !decoded.email_verified) return null;
    const role = await accountRole(email, token);
    return role ? { email, role } : null;
  } catch {
    return null;
  }
}

/** 401 when the caller is not a registered user. */
export function unauthorized() {
  return Response.json({ error: 'Kirjaudu sisään.' }, { status: 401 });
}

/** 400 when the JSON body fails the route's parser. */
export function badRequest() {
  return Response.json({ error: 'Virheellinen pyyntö.' }, { status: 400 });
}

/**
 * Logs a failed Gemini call and returns the route's own 502 message.
 * Each route keeps its own `label` and Finnish `message`.
 */
export function upstreamError(label: string, error: unknown, message: string) {
  console.error(label, error);
  return Response.json({ error: message }, { status: 502 });
}
