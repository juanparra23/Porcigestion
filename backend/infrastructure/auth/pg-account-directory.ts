import "server-only";
import type { PoolClient } from "pg";
import type {
  AccountDirectory,
  ProvisionedAccount,
} from "@/backend/shared/application/accounts";
export function accountDirectory(c: PoolClient): AccountDirectory {
  return {
    async findByEmail(email) {
      return (
        await c.query<ProvisionedAccount>(
          "select id,raw_app_meta_data->'porcigestion_provision' as provision from auth.users where lower(email)=lower($1)",
          [email],
        )
      ).rows[0];
    },
  };
}
