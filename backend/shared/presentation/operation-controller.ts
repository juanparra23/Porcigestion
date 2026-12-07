import type { z } from "zod";
import type { Actor } from "@/backend/shared/domain/values";
import type { OperationService } from "@/backend/shared/services/operation-service";
import {
  operationRequestSchema,
  pageQuerySchema,
  type PageQueryDto,
} from "@/shared/contracts/http";
import { ValidationError } from "@/shared/errors";
import { errorResponse, privateHeaders, readJson } from "./http";
export type IdentityResolver = (request: Request) => Promise<Actor>;
/** Controllers bind one DTO and one service; the body cannot select another operation. */
function operationHandler<T>(
  schema: z.ZodType<T>,
  service: OperationService<T>,
  identity: IdentityResolver,
) {
  return async (request: Request, resourceId?: string) => {
    try {
      const actor = await identity(request);
      const input = operationRequestSchema.parse(
        await readJson(request, 100000),
      );
      if (resourceId !== undefined) {
        if (input.payload.id !== undefined && input.payload.id !== resourceId)
          throw new ValidationError(
            "El identificador de la solicitud no coincide con la ruta.",
          );
        input.payload.id = resourceId;
      }
      const payload = schema.parse(input.payload);
      const result = await service.execute(actor, {
        requestId: input.requestId,
        payload,
      });
      const status =
        result.duplicate || request.method === "PUT" || resourceId !== undefined
          ? 200
          : 201;
      return Response.json(result, {
        status,
        headers: { ...privateHeaders, "X-Request-Id": input.requestId },
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
export function operationController<T>(
  schema: z.ZodType<T>,
  service: OperationService<T>,
  identity: IdentityResolver,
) {
  const handle = operationHandler(schema, service, identity);
  return (request: Request) => handle(request);
}
export function resourceOperationController<T>(
  schema: z.ZodType<T>,
  service: OperationService<T>,
  identity: IdentityResolver,
) {
  return operationHandler(schema, service, identity);
}
export function listController<T>(
  service: (actor: Actor, query: PageQueryDto) => Promise<T>,
  identity: IdentityResolver,
) {
  return async (request: Request) => {
    try {
      const actor = await identity(request);
      const query = pageQuerySchema.parse(
        Object.fromEntries(new URL(request.url).searchParams),
      );
      return Response.json(await service(actor, query), {
        headers: privateHeaders,
      });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
