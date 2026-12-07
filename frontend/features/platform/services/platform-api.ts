import type {
  CreatePlatformFarm,
  PlatformFarmResult,
  PlatformSnapshot,
} from "@/shared/contracts/platform";
import { createApiTransport } from "@/frontend/services/http-client";
const request = createApiTransport("/api/platform/farms");

export const platformApi = {
  async resetOwnerPassword(
    token: string,
    farmId: string,
    input: { requestId: string; password: string; confirm_password: string },
  ) {
    const result = await createApiTransport(
      `/api/platform/farms/${encodeURIComponent(farmId)}/password`,
    )<{ success: boolean }>(token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (result.success !== true)
      throw new Error("El servidor no confirmó el cambio.");
  },
  async getSnapshot(token: string) {
    const result = await request<PlatformSnapshot>(token);
    if (!result || !Array.isArray(result.farms))
      throw new Error(
        "No se recibió la lista de granjas. Actualiza para reintentar.",
      );
    return result;
  },
  async createFarm(
    token: string,
    requestId: string,
    payload: CreatePlatformFarm,
  ) {
    const result = await request<PlatformFarmResult>(token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, payload }),
    });
    if (
      !result ||
      typeof result.id !== "string" ||
      !result.id ||
      typeof result.duplicate !== "boolean"
    )
      throw new Error(
        "El servidor no confirmó la creación. Reintenta la misma solicitud.",
      );
    return result;
  },
};
