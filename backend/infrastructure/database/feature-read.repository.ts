import "server-only";
import type { PoolClient } from "pg";
import type {
  FeatureReadRepository,
  ReadCollection,
  QueryUnitOfWork,
} from "@/backend/shared/services/query.service";
import type { Row } from "@/shared/contracts/farm";
import { transaction } from "./postgres";
import { farmAccessRepository } from "@/backend/modules/farms/repository/postgres/access";
const order: Record<ReadCollection, string> = {
  areas: "code,id",
  operations: "created_at desc,id",
  animals: "id",
  lots: "id",
  corrals: "id",
  products: "id",
  contacts: "id",
  ledger: "date desc,id",
  tasks: "due_date,id",
  events: "created_at desc,id",
  stock_movements: "created_at desc,id",
  members: "id",
  audits: "created_at desc,id",
};
export function featureReadRepository(
  client: PoolClient,
): FeatureReadRepository {
  return {
    async page(actorId, farmId, definition, query) {
      const table = definition.collection;
      if (!Object.hasOwn(order, table))
        throw new Error("Invalid read collection");
      await client.query("select set_config('request.jwt.claim.sub',$1,true)", [
        actorId,
      ]);
      await client.query("set local role authenticated");
      const params: unknown[] = [farmId];
      let where = "farm_id=$1";
      if (
        ["lots", "events", "tasks", "stock_movements", "ledger"].includes(table)
      )
        where += " and not voided";
      if (definition.kinds) {
        params.push(definition.kinds);
        where += ` and kind=any($${params.length}::text[])`;
      }
      const dateColumn =
        table === "tasks"
          ? "due_date"
          : ["events", "ledger"].includes(table)
            ? "date"
            : ["audits", "stock_movements"].includes(table)
              ? "created_at"
              : null;
      if (query.from && dateColumn) {
        params.push(query.from);
        where += ` and ${dateColumn} >= $${params.length}::date`;
      }
      if (query.to && dateColumn) {
        params.push(query.to);
        where += ` and ${dateColumn} < ($${params.length}::date+interval '1 day')`;
      }
      const count = await client.query<{ total: number }>(
        `select count(*)::int as total from porcigestion.${table} where ${where}`,
        params,
      );
      params.push(query.pageSize, (query.page - 1) * query.pageSize);
      const rows = await client.query<Row>(
        `select * from porcigestion.${table} where ${where} order by ${order[table]} limit $${params.length - 1} offset $${params.length}`,
        params,
      );
      const total = count.rows[0].total;
      return JSON.parse(
        JSON.stringify({
          data: rows.rows,
          pagination: {
            page: query.page,
            pageSize: query.pageSize,
            total,
            pages: Math.ceil(total / query.pageSize),
          },
        }),
      );
    },
  };
}
export const pgQueryUnitOfWork: QueryUnitOfWork = {
  run: (work) =>
    transaction((client) =>
      work({
        access: farmAccessRepository(client),
        records: featureReadRepository(client),
      }),
    ),
};
