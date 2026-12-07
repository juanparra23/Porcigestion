import "server-only";
import { z } from "zod";
import { resetOwnerPasswordDto } from "../dto/reset-owner-password";
import { resetPlatformOwnerPassword } from "@/backend/infrastructure/composition/platform";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  createPlatformFarm,
  platformSnapshot,
  requirePlatformAdmin,
} from "@/backend/infrastructure/composition/platform";
import {
  errorResponse,
  privateHeaders,
  readJson,
} from "@/backend/shared/presentation/http";

export async function resetOwnerPassword(request: Request, farmId: string) {
  try {
    const actor = await identity(request);
    requirePlatformAdmin(actor.id);
    const payload = resetOwnerPasswordDto.parse(await readJson(request, 3000));
    return Response.json(
      await resetPlatformOwnerPassword(
        actor.id,
        z.uuid().parse(farmId),
        payload,
      ),
      { headers: privateHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(request: Request) {
  try {
    return Response.json(await platformSnapshot(await identity(request)), {
      headers: privateHeaders,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
export async function POST(request: Request) {
  try {
    const user = await identity(request);
    requirePlatformAdmin(user.id);
    return Response.json(
      await createPlatformFarm(user, await readJson(request, 10000)),
      { headers: privateHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
