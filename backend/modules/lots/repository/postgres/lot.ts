import "server-only";
import type { PoolClient } from "pg";
import type {
  LotRepository,
  Lot,
  CorralRepository,
  Corral,
} from "@/backend/modules/lots/repository/contracts";
import {
  requireRow,
  insertRow,
} from "@/backend/infrastructure/database/scoped-records";
export function lotRepository(c: PoolClient, farmId: string): LotRepository {
  return {
    async recordMovement(p) {
      const movement = await c.query(
        "insert into porcigestion.livestock_movements(farm_id,type,date,source_lot_id,destination_lot_id,quantity,total_weight_kg,actor_id,request_id,sale_line_id,notes) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id",
        [
          farmId,
          p.type,
          p.date,
          p.source || null,
          p.destination || null,
          p.quantity,
          p.weight,
          p.actorId,
          p.requestId,
          p.saleLineId || null,
          p.notes || "",
        ],
      );
      if (p.type === "MORTALIDAD") {
        const sex =
          p.sex === "Hembra"
            ? "HEMBRA"
            : p.sex === "Macho"
              ? "MACHO"
              : "SIN_DETERMINAR";
        await c.query(
          "insert into porcigestion.mortality_details(farm_id,movement_id,cause,sex) values($1,$2,$3,$4)",
          [farmId, movement.rows[0].id, p.cause || "Sin determinar", sex],
        );
      }
    },
    async recordWeighing(p) {
      await c.query(
        "insert into porcigestion.lot_weighings(farm_id,lot_id,date,scope,weighed_count,population_at_weighing,total_weight_kg,actor_id,request_id) values($1,$2,$3,'COMPLETO',$4,$4,$5,$6,$7)",
        [
          farmId,
          p.lotId,
          p.date,
          p.population,
          p.weight,
          p.actorId,
          p.requestId,
        ],
      );
    },
    require: (id) => requireRow<Lot>(c, farmId, "lots", id),
    create: (input) => insertRow(c, farmId, "lots", input),
    async takeOut(id, balance, weight, revenue) {
      await c.query(
        "update porcigestion.lots set current_count=$1,current_weight=case when $1=0 then 0 else greatest(0,current_weight-$2) end,revenue=revenue+$3 where id=$4 and farm_id=$5",
        [balance, weight, revenue, id, farmId],
      );
    },
    async setWeight(id, weight) {
      await c.query(
        "update porcigestion.lots set current_weight=$1 where id=$2 and farm_id=$3",
        [weight, id, farmId],
      );
    },
    async transfer(id, corralId, stage, weight) {
      await c.query(
        "update porcigestion.lots set corral_id=$1,stage=$2,current_weight=$3 where id=$4 and farm_id=$5",
        [corralId, stage, weight, id, farmId],
      );
    },
    async adjust(id, quantity, weight) {
      await c.query(
        "update porcigestion.lots set current_count=current_count+$1,current_weight=current_weight+$2 where id=$3 and farm_id=$4",
        [quantity, weight, id, farmId],
      );
    },
    async addCost(id, kind, amount) {
      const column = kind === "feed" ? "feed_cost" : "other_cost";
      await c.query(
        `update porcigestion.lots set ${column}=${column}+$1 where id=$2 and farm_id=$3`,
        [amount, id, farmId],
      );
    },
  };
}
export function corralRepository(
  c: PoolClient,
  farmId: string,
): CorralRepository {
  return {
    createArea: (p) => insertRow(c, farmId, "areas", p),
    requireArea: (id) => requireRow(c, farmId, "areas", id),
    async defaultArea(stage) {
      return (
        await c.query(
          "insert into porcigestion.areas(farm_id,code,name,stage) values($1,$2,$3::text,$3::text::porcigestion.production_stage) on conflict(farm_id,code) do update set name=porcigestion.areas.name returning id",
          [farmId, `AUTO-${stage.toUpperCase()}`, stage],
        )
      ).rows[0].id;
    },
    async openLot(id, excludeLot) {
      return (
        await c.query(
          "select id from porcigestion.lots where farm_id=$1 and corral_id=$2 and status='ABIERTO' and not voided and ($3::uuid is null or id<>$3) limit 1",
          [farmId, id, excludeLot || null],
        )
      ).rows[0]?.id;
    },
    require: (id) => requireRow<Corral>(c, farmId, "corrals", id),
    create: (input) => insertRow(c, farmId, "corrals", input),
    async occupancy(id, excludeLot) {
      const result = await c.query(
        "select c.capacity,(select coalesce(sum(current_count),0) from porcigestion.lots where farm_id=$1 and corral_id=c.id and not voided and ($3::uuid is null or id<>$3))+(select count(*) from porcigestion.animals where farm_id=$1 and corral_id=c.id and lot_id is null and status not in ('Muerte','Descarte')) as used from porcigestion.corrals c where c.farm_id=$1 and c.id=$2",
        [farmId, id, excludeLot || null],
      );
      return result.rows[0]
        ? {
            capacity: Number(result.rows[0].capacity),
            used: Number(result.rows[0].used),
          }
        : undefined;
    },
  };
}
