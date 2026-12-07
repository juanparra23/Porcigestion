import "server-only";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import { snapshot } from "@/backend/infrastructure/composition/workspace";
import {
  errorResponse,
  privateHeaders,
} from "@/backend/shared/presentation/http";
export async function GET(request: Request) {
  try {
    return Response.json(await snapshot(await identity(request)), {
      headers: privateHeaders,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
