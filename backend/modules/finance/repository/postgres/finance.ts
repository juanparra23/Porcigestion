import "server-only";
import type { PoolClient } from "pg";
import type {
  FinanceRepository,
  LedgerAccount,
} from "@/backend/modules/finance/repository/contracts";
import {
  requireRow,
  insertRow,
} from "@/backend/infrastructure/database/scoped-records";
export function financeRepository(
  c: PoolClient,
  farmId: string,
): FinanceRepository {
  return {
    require: (id) => requireRow<LedgerAccount>(c, farmId, "ledger", id),
    create: (input) => insertRow(c, farmId, "ledger", input),
    async addPayment(id, amount) {
      await c.query(
        "update porcigestion.ledger set paid=paid+$1 where id=$2 and farm_id=$3",
        [amount, id, farmId],
      );
    },
  };
}
