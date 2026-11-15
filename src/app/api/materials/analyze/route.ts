import { isParent } from '@/lib/family';
import { parseAnalyzeRequest } from '@/lib/materials';
import { allowedUserEmail } from '@/lib/server/auth';
import { analyzePages } from '@/lib/server/materialsClaude';

// Reading several pages with Opus can take a while.
export const maxDuration = 300;

export async function POST(request: Request) {
  const email = await allowedUserEmail(request);
  if (!email) {
    return Response.json({ error: 'Kirjaudu sisään.' }, { status: 401 });
  }
  if (!isParent(email)) {
    return Response.json(
      { error: 'Vain vanhemmat voivat lisätä aineistoja.' },
      { status: 403 }
    );
  }
  const body = parseAnalyzeRequest(await request.json().catch(() => null));
  if (!body) {
    return Response.json({ error: 'Virheellinen pyyntö.' }, { status: 400 });
  }
  try {
    const result = await analyzePages(body);
    if (result.pieces.length === 0) {
      return Response.json(
        {
          error: 'Kuvista ei löytynyt harjoiteltavaa. Kokeile tarkempia kuvia.',
        },
        { status: 422 }
      );
    }
    return Response.json(result);
  } catch (error) {
    console.error('Page analysis failed', error);
    return Response.json(
      { error: 'Sivujen lukeminen ei onnistunut. Yritä uudelleen.' },
      { status: 502 }
    );
  }
}
