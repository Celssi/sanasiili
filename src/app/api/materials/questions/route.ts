import { parseQuestionRequest } from '@/lib/materials';
import {
  badRequest,
  registeredUser,
  unauthorized,
  upstreamError,
} from '@/lib/server/auth';
import { makeQuestions } from '@/lib/server/materialsClaude';

export async function POST(request: Request) {
  if (!(await registeredUser(request))) return unauthorized();
  const body = parseQuestionRequest(await request.json().catch(() => null));
  if (!body) return badRequest();
  try {
    const questions = await makeQuestions(body);
    if (questions.length === 0) throw new Error('No usable questions');
    return Response.json({ questions });
  } catch (error) {
    return upstreamError(
      'Question generation failed',
      error,
      'Kysymysten tekeminen ei onnistunut. Yritä uudelleen.'
    );
  }
}
