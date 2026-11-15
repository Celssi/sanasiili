import { languagesFor, parseSentenceRequest } from '@/lib/application';
import { allowedUserEmail } from '@/lib/server/auth';
import { ClaudeUnavailable, makeSentences } from '@/lib/server/claude';

export async function POST(request: Request) {
  if (!(await allowedUserEmail(request))) {
    return Response.json({ error: 'Kirjaudu sisään.' }, { status: 401 });
  }
  const body = parseSentenceRequest(await request.json().catch(() => null));
  if (!body) {
    return Response.json({ error: 'Virheellinen pyyntö.' }, { status: 400 });
  }
  const languages = languagesFor(body.words.length, body.language, Math.random);
  try {
    const result = await makeSentences(
      body.words.map((word, index) => ({
        ...word,
        language: languages[index] ?? 'fi',
      })),
      body.level
    );
    if (result.items.length === 0) throw new ClaudeUnavailable('Empty');
    return Response.json(result);
  } catch (error) {
    console.error('Sentence generation failed', error);
    return Response.json(
      { error: 'Lauseiden tekeminen ei onnistunut. Yritä uudelleen.' },
      { status: 502 }
    );
  }
}
