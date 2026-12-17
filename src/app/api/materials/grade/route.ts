import { parseShortGradeRequest } from '@/lib/materials';
import {
  badRequest,
  registeredUser,
  unauthorized,
  upstreamError,
} from '@/lib/server/auth';
import { gradeShortAnswer } from '@/lib/server/materialsClaude';

export async function POST(request: Request) {
  if (!(await registeredUser(request))) return unauthorized();
  const body = parseShortGradeRequest(await request.json().catch(() => null));
  if (!body) return badRequest();
  try {
    return Response.json(await gradeShortAnswer(body));
  } catch (error) {
    return upstreamError(
      'Short answer grading failed',
      error,
      'Arviointi ei onnistunut. Yritä uudelleen.'
    );
  }
}
