import { parseShortGradeRequest } from '@/lib/materials';
import { allowedUserEmail } from '@/lib/server/auth';
import { gradeShortAnswer } from '@/lib/server/materialsClaude';

export async function POST(request: Request) {
  if (!(await allowedUserEmail(request))) {
    return Response.json({ error: 'Kirjaudu sisään.' }, { status: 401 });
  }
  const body = parseShortGradeRequest(await request.json().catch(() => null));
  if (!body) {
    return Response.json({ error: 'Virheellinen pyyntö.' }, { status: 400 });
  }
  try {
    return Response.json(await gradeShortAnswer(body));
  } catch (error) {
    console.error('Short answer grading failed', error);
    return Response.json(
      { error: 'Arviointi ei onnistunut. Yritä uudelleen.' },
      { status: 502 }
    );
  }
}
