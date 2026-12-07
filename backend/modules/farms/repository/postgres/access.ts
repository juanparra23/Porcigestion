import "server-only";
import type { PoolClient } from "pg";
import type {
  FarmAccessRepository,
  FarmMembership,
} from "@/backend/modules/farms/repository/contracts";
export function farmAccessRepository(c: PoolClient): FarmAccessRepository {
  return {
    async membership(userId) {
      return (
        await c.query<FarmMembership>(
          "select f.*,m.role,m.permissions from porcigestion.farms f join porcigestion.members m on m.farm_id=f.id where m.user_id=$1 and m.active order by f.created_at limit 1",
          [userId],
        )
      ).rows[0];
    },
    async lock(key) {
      await c.query("select pg_advisory_xact_lock(hashtext($1))", [key]);
    },
  };
}
