import { parseQuestionRequest } from '@/lib/materials';
import { allowedUserEmail } from '@/lib/server/auth';
import { makeQuestions } from '@/lib/server/materialsClaude';

export async function POST(request: Request) {
  if (!(await allowedUserEmail(request))) {
    return Response.json({ error: 'Kirjaudu sisään.' }, { status: 401 });
  }
  const body = parseQuestionRequest(await request.json().catch(() => null));
  if (!body) {
    return Response.json({ error: 'Virheellinen pyyntö.' }, { status: 400 });
  }
  try {
    const questions = await makeQuestions(body);
    if (questions.length === 0) throw new Error('No usable questions');
    return Response.json({ questions });
  } catch (error) {
    console.error('Question generation failed', error);
    return Response.json(
      { error: 'Kysymysten tekeminen ei onnistunut. Yritä uudelleen.' },
      { status: 502 }
    );
  }
}
