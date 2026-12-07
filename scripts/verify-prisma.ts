import "dotenv/config";
import { prisma } from "@/backend/infrastructure/database/prisma";
import { permissionKeys } from "@/shared/security/permissions";

async function main() {
  const db = prisma();
  try {
    const farms = await db.granja.count();
    const members = await db.miembroGranja.findMany({
      select: { permisos: true },
    });
    if (
      members.some((member) =>
        member.permisos.some(
          (permission) => !permissionKeys.includes(permission),
        ),
      )
    )
      throw new Error("Invalid permission in membership");
    console.log(
      JSON.stringify({
        orm: "Prisma 7",
        connection: "ok",
        farms,
        permissionArrays: "ok",
        membershipsChecked: members.length,
      }),
    );
  } finally {
    await db.$disconnect();
  }
}
main().catch((error) => {
  console.error("Prisma verification failed:", error.code || error.name);
  process.exitCode = 1;
});
