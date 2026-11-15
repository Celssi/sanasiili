import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function app() {
  return (
    getApps()[0] ??
    // Verifying ID tokens only needs the project id and Google's public keys.
    initializeApp({ projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID })
  );
}

function allowedEmails(): string[] {
  return (process.env.NEXT_PUBLIC_ALLOWED_EMAILS ?? '')
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean);
}

/** Email of the signed-in, allowed user behind the request, or null. */
export async function allowedUserEmail(
  request: Request
): Promise<string | null> {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  try {
    const decoded = await getAuth(app()).verifyIdToken(token);
    const email = decoded.email?.toLowerCase() ?? '';
    return decoded.email_verified && allowedEmails().includes(email)
      ? email
      : null;
  } catch {
    return null;
  }
}
