import "server-only";
import type { PoolClient } from "pg";
import type {
  PlatformRepository,
  PriorCreation,
} from "@/backend/modules/platform/repository/contracts";
import type { PlatformFarm } from "@/shared/contracts/platform";
import { accountDirectory } from "@/backend/infrastructure/auth/pg-account-directory";
import type { AuditRepository } from "@/backend/modules/records/public";
export function platformRepository(
  c: PoolClient,
  auditForFarm: (farmId: string) => AuditRepository,
): PlatformRepository {
  return {
    async owner(farmId) {
      return (
        await c.query("select owner_id from porcigestion.farms where id=$1", [
          farmId,
        ])
      ).rows[0]?.owner_id;
    },
    async passwordReset(farmId, actorId, requestId) {
      if (await auditForFarm(farmId).hasRequest(requestId)) return true;
      await auditForFarm(farmId).record(
        actorId,
        "reset_owner_password",
        farmId,
        { request_id: requestId },
      );
      return false;
    },
    ...accountDirectory(c),
    async lock(key) {
      await c.query("select pg_advisory_xact_lock(hashtext($1))", [key]);
    },
    async priorCreation(id) {
      return (
        await c.query<PriorCreation>(
          "select actor_id,details from porcigestion.audits where farm_id=$1 and action='create_platform_farm' and entity_id=$1 limit 1",
          [id],
        )
      ).rows[0];
    },
    async exists(id) {
      return !!(
        await c.query("select 1 from porcigestion.farms where id=$1", [id])
      ).rowCount;
    },
    async hasMembership(userId) {
      return !!(
        await c.query(
          "select 1 from porcigestion.members where user_id=$1 limit 1",
          [userId],
        )
      ).rowCount;
    },
    async createFarm(p) {
      await c.query(
        "insert into porcigestion.farms(id,name,owner_id,gestation_days) values($1,$2,$3,$4)",
        [p.id, p.name, p.ownerId, p.gestationDays],
      );
    },
    async assignOwner(farmId, userId, email) {
      await c.query(
        "insert into porcigestion.members(farm_id,user_id,email,role,permissions) values($1,$2,$3,'Administrador','{}')",
        [farmId, userId, email],
      );
    },
    async audit(farmId, actorId, details) {
      await auditForFarm(farmId).record(
        actorId,
        "create_platform_farm",
        farmId,
        details,
      );
    },
    async list() {
      const farms =
        await c.query<PlatformFarm>(`select f.id,f.name,f.gestation_days,f.created_at,
        coalesce(u.raw_user_meta_data->>'name','') as owner_name,u.email as owner_email,
        (select count(*)::int from porcigestion.members m where m.farm_id=f.id) as member_count
        from porcigestion.farms f join auth.users u on u.id=f.owner_id order by f.created_at desc,f.id`);
      return JSON.parse(JSON.stringify(farms.rows));
    },
  };
}
