import { parseAnalyzeRequest } from '@/lib/materials';
import {
  badRequest,
  registeredUser,
  unauthorized,
  upstreamError,
} from '@/lib/server/auth';
import { analyzePages } from '@/lib/server/materialsGemini';
import {
  consumeAnalyzeSlot,
  DailyAnalyzeQuotaExceededError,
} from '@/lib/server/geminiQuota';

// Reading several textbook pages can take a while.
export const maxDuration = 300;

export async function POST(request: Request) {
  const user = await registeredUser(request);
  if (!user) return unauthorized();
  if (user.role !== 'parent') {
    return Response.json(
      { error: 'Vain vanhemmat voivat lisätä aineistoja.' },
      { status: 403 }
    );
  }
  const body = parseAnalyzeRequest(await request.json().catch(() => null));
  if (!body) return badRequest();
  try {
    await consumeAnalyzeSlot(user.email);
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
    if (error instanceof DailyAnalyzeQuotaExceededError) {
      return Response.json({ error: error.message }, { status: 429 });
    }
    return upstreamError(
      'Page analysis failed',
      error,
      'Sivujen lukeminen ei onnistunut. Yritä uudelleen.'
    );
  }
}
