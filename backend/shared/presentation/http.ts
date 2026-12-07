import { z } from "zod";
import { unstable_rethrow } from "next/navigation";
import { ApplicationError, ValidationError } from "@/shared/errors";
const statusByCode = {
  validation: 400,
  business_rule: 400,
  not_found: 404,
  conflict: 409,
  unauthenticated: 401,
  forbidden: 403,
  unavailable: 503,
};
export const privateHeaders = { "Cache-Control": "private, no-store" };
export class RequestSizeError extends Error {}
export async function readJson(
  request: Request,
  maxLength: number,
): Promise<unknown> {
  if (Number(request.headers.get("content-length") || 0) > maxLength)
    throw new RequestSizeError();
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  if (reader) {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > maxLength) {
          await reader.cancel();
          throw new RequestSizeError();
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let raw: string;
  try {
    raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new ValidationError("La solicitud debe contener texto UTF-8 válido.");
  }
  return JSON.parse(raw);
}
export function errorResponse(error: unknown) {
  // Next.js uses exceptions to stop prerendering request-dependent handlers.
  unstable_rethrow(error);
  let status = 503,
    message =
      "No fue posible completar la operación. Verifica la conexión y reintenta.";
  if (error instanceof ApplicationError) {
    status = statusByCode[error.code];
    message = error.message;
  } else if (error instanceof RequestSizeError) {
    status = 413;
    message = "La solicitud es demasiado grande.";
  } else if (error instanceof z.ZodError || error instanceof SyntaxError) {
    status = 400;
    message = "Solicitud inválida. Revisa los campos ingresados.";
  } else {
    const code = (error as { code?: string })?.code;
    if (code === "23505") {
      status = 409;
      message = "Ya existe un registro con esa identificación.";
    } else if (["23503", "23514", "22P02"].includes(code || "")) {
      status = 400;
      message =
        "El registro no cumple las reglas de integridad. Revisa los valores.";
    } else console.error("PorciGestión API", code || "internal_error");
  }
  return Response.json({ error: message }, { status, headers: privateHeaders });
}
