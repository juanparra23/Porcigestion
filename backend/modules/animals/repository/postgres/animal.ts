import "server-only";
import type { PoolClient } from "pg";
import type {
  AnimalRepository,
  Animal,
} from "@/backend/modules/animals/repository/contracts";
import {
  requireRow,
  insertRow,
} from "@/backend/infrastructure/database/scoped-records";
export function animalRepository(
  c: PoolClient,
  farmId: string,
): AnimalRepository {
  return {
    async move(id, corralId) {
      await c.query(
        "update porcigestion.animals set corral_id=$3 where farm_id=$1 and id=$2",
        [farmId, id, corralId],
      );
    },
    require: (id) => requireRow<Animal>(c, farmId, "animals", id),
    create: (p) =>
      insertRow(c, farmId, "animals", {
        tag: p.tag,
        sex: p.sex,
        breed: p.breed,
        category: p.category,
        corral_id: p.corral_id,
        born_on: p.born_on || null,
        parity: p.parity,
      }),
    async setStatus(id, status, incrementParity = false) {
      await c.query(
        "update porcigestion.animals set status=$1,parity=parity+$2 where id=$3 and farm_id=$4",
        [status, incrementParity ? 1 : 0, id, farmId],
      );
    },
  };
}
