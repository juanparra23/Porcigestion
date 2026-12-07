import "server-only";
import { pool } from "@/backend/infrastructure/database/postgres";
import type { ReadinessRepository } from "../contracts";
export const readinessRepository: ReadinessRepository = {
  async ready() {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !(
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ) ||
      !(
        process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
      )
    )
      return false;
    const result = await pool().query(
      "select to_regclass('porcigestion.operations') is not null and to_regclass('porcigestion.operation_changes') is not null and to_regclass('porcigestion.lots_one_open_per_corral') is not null as ready",
    );
    return result.rows[0].ready === true;
  },
};
