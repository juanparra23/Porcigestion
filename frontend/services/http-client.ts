export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
/** Authenticated transport shared by functional clients; no workspace state. */
export function createApiTransport(endpoint: string) {
  return async function request<T>(
    token: string,
    options: RequestInit = {},
  ): Promise<T> {
    const headers = new Headers(options.headers);
    headers.set("Authorization", `Bearer ${token}`);
    const response = await fetch(endpoint, {
      ...options,
      headers,
      cache: "no-store",
    });
    const result = await response.json().catch(() => {
      throw new ApiError(
        "El servidor devolvió una respuesta inválida. Reintenta la conexión.",
        response.status,
      );
    });
    if (!response.ok)
      throw new ApiError(
        result?.error || "No fue posible completar la solicitud.",
        response.status,
      );
    return result as T;
  };
}
