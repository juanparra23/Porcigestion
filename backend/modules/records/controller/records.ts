import "server-only";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import { services } from "@/backend/infrastructure/composition/services";
import {
  listController,
  operationController,
} from "@/backend/shared/presentation/operation-controller";
import { reverseOperationDto } from "../dto/reverse-operation";
import { z } from "zod";
import {
  errorResponse,
  privateHeaders,
} from "@/backend/shared/presentation/http";
export const reverseOperation = operationController(
  reverseOperationDto,
  services.records.reverseOperation,
  identity,
);
export const listOperations = listController(
  services.records.listOperations,
  identity,
);
export async function reviewOperation(request: Request, id: string) {
  try {
    const actor = await identity(request);
    return Response.json(
      await services.records.reviewOperation(actor, z.uuid().parse(id)),
      { headers: privateHeaders },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
export const listEvents = listController(services.records.listEvents, identity);
export const listAudits = listController(services.records.listAudits, identity);
