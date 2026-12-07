import "server-only";
import type { PoolClient } from "pg";
import type { TeamRepository } from "@/backend/modules/team/repository/contracts";
import { MANAGER_ROLE } from "@/shared/security/permissions";
export function teamRepository(c: PoolClient, farmId: string): TeamRepository {
  return {
    async setActive(userId, active) {
      const result = await c.query(
        "update porcigestion.members set active=$3 where farm_id=$1 and user_id=$2 returning id",
        [farmId, userId, active],
      );
      return result.rows[0].id;
    },
    async hasOtherFarm(userId) {
      return !!(
        await c.query(
          "select 1 from porcigestion.members where user_id=$1 and farm_id<>$2 and active limit 1",
          [userId, farmId],
        )
      ).rowCount;
    },
    async roleOf(userId) {
      return (
        await c.query(
          "select role from porcigestion.members where farm_id=$1 and user_id=$2",
          [farmId, userId],
        )
      ).rows[0]?.role;
    },
    async hasManager(excludeUserId) {
      return !!(
        await c.query(
          "select 1 from porcigestion.members where farm_id=$1 and role=$2 and active and ($3::uuid is null or user_id<>$3) limit 1",
          [farmId, MANAGER_ROLE, excludeUserId || null],
        )
      ).rowCount;
    },
    async save(p, update) {
      const conflict = update
        ? "do update set role=excluded.role,permissions=excluded.permissions"
        : "do nothing";
      const result = await c.query(
        `insert into porcigestion.members(farm_id,user_id,email,role,permissions) values($1,$2,$3,$4,$5) on conflict(farm_id,user_id) ${conflict} returning id`,
        [farmId, p.userId, p.email, p.role, p.permissions],
      );
      return (
        result.rows[0]?.id ||
        (
          await c.query(
            "select id from porcigestion.members where farm_id=$1 and user_id=$2",
            [farmId, p.userId],
          )
        ).rows[0]?.id
      );
    },
  };
}
