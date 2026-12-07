import "server-only";

export function isPlatformAdmin(userId: string): boolean {
  return (process.env.PLATFORM_ADMIN_USER_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(userId);
}
