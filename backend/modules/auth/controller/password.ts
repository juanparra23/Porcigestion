import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import { changeOwnPassword } from "@/backend/infrastructure/composition/auth";
import { changePasswordDto } from "../dto/change-password";
import {
  errorResponse,
  readJson,
  privateHeaders,
} from "@/backend/shared/presentation/http";
export async function POST(request: Request) {
  try {
    const actor = await identity(request);
    return Response.json(
      await changeOwnPassword(
        actor,
        changePasswordDto.parse(await readJson(request, 3000)),
      ),
      { headers: privateHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
