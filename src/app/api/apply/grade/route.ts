import { parseGradeRequest } from '@/lib/application';
import {
  badRequest,
  registeredUser,
  unauthorized,
  upstreamError,
} from '@/lib/server/auth';
import { gradeAnswer } from '@/lib/server/sentences';

export async function POST(request: Request) {
  if (!(await registeredUser(request))) return unauthorized();
  const body = parseGradeRequest(await request.json().catch(() => null));
  if (!body) return badRequest();
  try {
    return Response.json(await gradeAnswer(body.item, body.answer, body.level));
  } catch (error) {
    return upstreamError(
      'Grading failed',
      error,
      'Arviointi ei onnistunut. Yritä uudelleen.'
    );
  }
}
