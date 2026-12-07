import type { Command, Snapshot } from "@/shared/contracts/farm";
import { operationRoute } from "@/shared/contracts/operation-routes";
import type { OperationResultDto } from "@/shared/contracts/http";

type CommandResult = OperationResultDto;

import { createApiTransport } from "@/frontend/services/http-client";
const request = createApiTransport("/api/workspace");

export const farmApi = {
  getSnapshot: async (token: string) => {
    const result = await request<Snapshot>(token);
    const collections = [
      "corrals",
      "animals",
      "lots",
      "products",
      "contacts",
      "events",
      "tasks",
      "ledger",
      "movements",
      "audits",
      "members",
    ] as const;
    if (
      !result ||
      !(
        result.farm === null ||
        (typeof result.farm === "object" && !!result.farm.id)
      ) ||
      collections.some((key) => !Array.isArray(result[key]))
    )
      throw new Error(
        "No se recibió la información completa de la granja. Reintenta la carga.",
      );
    return result;
  },
  sendCommand: async (token: string, command: Command) => {
    const route = operationRoute(command.type, command.payload);
    const result = await createApiTransport(route.path)<CommandResult>(token, {
      method: route.method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId: command.requestId,
        payload: command.payload,
      }),
    });
    if (
      !result ||
      (!(typeof result.id === "string" && result.id.length > 0) &&
        result.duplicate !== true)
    )
      throw new Error(
        "El servidor no confirmó el guardado. Reintenta el registro.",
      );
    return result;
  },
};
