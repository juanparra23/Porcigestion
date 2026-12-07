import "server-only";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import { services } from "@/backend/infrastructure/composition/services";
import {
  errorResponse,
  privateHeaders,
} from "@/backend/shared/presentation/http";
export async function currentFarm(request: Request) {
  try {
    return Response.json(
      await services.farms.current(await identity(request)),
      { headers: privateHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
