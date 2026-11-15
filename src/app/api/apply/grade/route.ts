import { parseGradeRequest } from '@/lib/application';
import { allowedUserEmail } from '@/lib/server/auth';
import { gradeAnswer } from '@/lib/server/claude';

export async function POST(request: Request) {
  if (!(await allowedUserEmail(request))) {
    return Response.json({ error: 'Kirjaudu sisään.' }, { status: 401 });
  }
  const body = parseGradeRequest(await request.json().catch(() => null));
  if (!body) {
    return Response.json({ error: 'Virheellinen pyyntö.' }, { status: 400 });
  }
  try {
    return Response.json(await gradeAnswer(body.item, body.answer, body.level));
  } catch (error) {
    console.error('Grading failed', error);
    return Response.json(
      { error: 'Arviointi ei onnistunut. Yritä uudelleen.' },
      { status: 502 }
    );
  }
}
