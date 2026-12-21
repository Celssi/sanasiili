import { languagesFor, parseSentenceRequest } from '@/lib/application';
import {
  badRequest,
  registeredUser,
  unauthorized,
  upstreamError,
} from '@/lib/server/auth';
import { GeminiUnavailable, makeSentences } from '@/lib/server/sentences';

export async function POST(request: Request) {
  if (!(await registeredUser(request))) return unauthorized();
  const body = parseSentenceRequest(await request.json().catch(() => null));
  if (!body) return badRequest();
  const languages = languagesFor(body.words.length, body.language, Math.random);
  try {
    const result = await makeSentences(
      body.words.map((word, index) => ({
        ...word,
        language: languages[index] ?? 'fi',
      })),
      body.level
    );
    if (result.items.length === 0) throw new GeminiUnavailable('Empty');
    return Response.json(result);
  } catch (error) {
    return upstreamError(
      'Sentence generation failed',
      error,
      'Lauseiden tekeminen ei onnistunut. Yritä uudelleen.'
    );
  }
}
