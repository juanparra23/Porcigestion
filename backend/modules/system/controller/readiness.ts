import { systemReadiness } from "@/backend/infrastructure/composition/system";
import { connection } from "next/server";
import {
  errorResponse,
  privateHeaders,
} from "@/backend/shared/presentation/http";
export async function GET() {
  await connection();
  try {
    return Response.json(await systemReadiness(), { headers: privateHeaders });
  } catch (error) {
    return errorResponse(error);
  }
}
