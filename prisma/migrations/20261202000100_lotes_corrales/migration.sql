-- Pending module migration. Apply only together with the new module service.
-- The legacy service still permits several litters in one corral and creates
-- corrals without area_id. This migration is verified using ROLLBACK in tests.
SET search_path = "porcigestion", "public";

-- Fail explicitly instead of silently rewriting ambiguous operational data.
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM lots WHERE corral_id IS NULL) THEN
  RAISE EXCEPTION 'Hay lotes sin corral: asignarlos antes de migrar';
 END IF;
 IF EXISTS (SELECT 1 FROM lots WHERE current_count > 0 GROUP BY farm_id,corral_id HAVING count(*) > 1) THEN
  RAISE EXCEPTION 'Hay varios lotes activos en un corral: resolver su distribución antes de migrar';
 END IF;
END $$;

-- CreateEnum
CREATE TYPE "production_stage" AS ENUM ('Reemplazo', 'Servicio', 'Gestación', 'Lactancia', 'Precebo', 'Levante', 'Ceba', 'Reproductores');

-- CreateEnum
CREATE TYPE "batch_status" AS ENUM ('ABIERTO', 'CERRADO');

-- CreateEnum
CREATE TYPE "livestock_movement_type" AS ENUM ('ENTRADA', 'TRASLADO', 'MORTALIDAD', 'DESCARTE', 'VENTA', 'AJUSTE_ENTRADA', 'AJUSTE_SALIDA', 'REVERSO');

-- CreateEnum
CREATE TYPE "weighing_scope" AS ENUM ('COMPLETO', 'MUESTRA');

-- CreateEnum
CREATE TYPE "sale_status" AS ENUM ('BORRADOR', 'CONFIRMADA', 'ANULADA');

-- CreateEnum
CREATE TYPE "mortality_sex" AS ENUM ('HEMBRA', 'MACHO', 'MIXTO', 'SIN_DETERMINAR');

-- AlterTable
ALTER TABLE "animals" ADD COLUMN     "lot_id" UUID;

-- AlterTable
ALTER TABLE "corrals" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "area_id" UUID,
ADD COLUMN     "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "stage" TYPE "production_stage" USING "stage"::text::"production_stage",
ALTER COLUMN "stage" SET DEFAULT 'Precebo';

-- Convert in place: preserve all existing stage values, not DROP + ADD.
ALTER TABLE "lots" DROP CONSTRAINT IF EXISTS "lots_stage_check";
-- AlterTable
ALTER TABLE "lots" ADD COLUMN     "closed_on" DATE,
ADD COLUMN     "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "initial_age_days" INTEGER,
ADD COLUMN     "origin" TEXT,
ADD COLUMN     "status" "batch_status" NOT NULL DEFAULT 'ABIERTO',
ALTER COLUMN "stage" TYPE "production_stage" USING "stage"::text::"production_stage",
ALTER COLUMN "stage" SET DEFAULT 'Precebo',
ALTER COLUMN "corral_id" SET NOT NULL,
ALTER COLUMN "current_count" SET DEFAULT 0;

-- CreateTable
CREATE TABLE "areas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "farm_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stage" "production_stage" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "livestock_movements" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "farm_id" UUID NOT NULL,
    "type" "livestock_movement_type" NOT NULL,
    "date" DATE NOT NULL,
    "source_lot_id" UUID,
    "destination_lot_id" UUID,
    "quantity" INTEGER NOT NULL,
    "total_weight_kg" DECIMAL(14,3),
    "actor_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "reversal_of_id" UUID,
    "sale_line_id" UUID,
    "notes" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "livestock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lot_weighings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "farm_id" UUID NOT NULL,
    "lot_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "scope" "weighing_scope" NOT NULL,
    "weighed_count" INTEGER NOT NULL,
    "population_at_weighing" INTEGER NOT NULL,
    "total_weight_kg" DECIMAL(14,3) NOT NULL,
    "actor_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lot_weighings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mortality_details" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "farm_id" UUID NOT NULL,
    "movement_id" UUID NOT NULL,
    "cause" TEXT NOT NULL,
    "sex" "mortality_sex" NOT NULL DEFAULT 'SIN_DETERMINAR',
    "age_days" INTEGER,
    "notes" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "mortality_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "farm_id" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "customer_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "status" "sale_status" NOT NULL DEFAULT 'BORRADOR',
    "destination" TEXT NOT NULL,
    "actor_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_lines" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "farm_id" UUID NOT NULL,
    "sale_id" UUID NOT NULL,
    "lot_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "total_weight_kg" DECIMAL(14,3) NOT NULL,
    "price_per_kg" DECIMAL(16,2) NOT NULL,

    CONSTRAINT "sale_lines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "areas_farm_stage_idx" ON "areas"("farm_id", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "areas_farm_id_id_key" ON "areas"("farm_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "areas_farm_id_code_key" ON "areas"("farm_id", "code");

-- CreateIndex
CREATE INDEX "livestock_movements_source_date_idx" ON "livestock_movements"("farm_id", "source_lot_id", "date");

-- CreateIndex
CREATE INDEX "livestock_movements_destination_date_idx" ON "livestock_movements"("farm_id", "destination_lot_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "livestock_movements_farm_id_id_key" ON "livestock_movements"("farm_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "livestock_movements_farm_request_key" ON "livestock_movements"("farm_id", "request_id");

-- CreateIndex
CREATE UNIQUE INDEX "livestock_movements_farm_reversal_key" ON "livestock_movements"("farm_id", "reversal_of_id");

-- CreateIndex
CREATE UNIQUE INDEX "livestock_movements_sale_line_key" ON "livestock_movements"("farm_id", "sale_line_id");

-- CreateIndex
CREATE INDEX "lot_weighings_lot_date_idx" ON "lot_weighings"("farm_id", "lot_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "lot_weighings_farm_request_key" ON "lot_weighings"("farm_id", "request_id");

-- CreateIndex
CREATE UNIQUE INDEX "mortality_details_movement_key" ON "mortality_details"("farm_id", "movement_id");

-- CreateIndex
CREATE INDEX "sales_farm_date_idx" ON "sales"("farm_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "sales_farm_id_id_key" ON "sales"("farm_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_farm_number_key" ON "sales"("farm_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "sales_farm_request_key" ON "sales"("farm_id", "request_id");

-- CreateIndex
CREATE UNIQUE INDEX "sale_lines_farm_id_id_key" ON "sale_lines"("farm_id", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sale_lines_sale_lot_key" ON "sale_lines"("farm_id", "sale_id", "lot_id");

-- CreateIndex
CREATE INDEX "corrals_farm_area_idx" ON "corrals"("farm_id", "area_id");

-- CreateIndex
CREATE INDEX "lots_farm_corral_status_idx" ON "lots"("farm_id", "corral_id", "status");

-- AddForeignKey
ALTER TABLE "areas" ADD CONSTRAINT "areas_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- Preserve existing corrals by assigning an explicit area for each farm/stage.
INSERT INTO areas(farm_id,code,name,stage)
 SELECT DISTINCT farm_id,'AUTO-' || upper(stage::text),stage::text,stage FROM corrals
 ON CONFLICT (farm_id,code) DO NOTHING;
UPDATE corrals c SET area_id=a.id FROM areas a
 WHERE a.farm_id=c.farm_id AND a.code='AUTO-' || upper(c.stage::text);
ALTER TABLE corrals ALTER COLUMN area_id SET NOT NULL;
UPDATE lots SET status='CERRADO',closed_on=GREATEST(start_date,
 COALESCE((SELECT max(e.date) FROM events e WHERE e.farm_id=lots.farm_id AND e.lot_id=lots.id),start_date))
 WHERE current_count=0;

-- Historical closed lots remain unlimited; only one open lot per corral.
CREATE UNIQUE INDEX lots_one_open_per_corral ON lots(farm_id,corral_id) WHERE status='ABIERTO';

-- AddForeignKey
ALTER TABLE "corrals" ADD CONSTRAINT "corrals_area_tenant_fkey" FOREIGN KEY ("farm_id", "area_id") REFERENCES "areas"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "livestock_movements" ADD CONSTRAINT "livestock_movements_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "livestock_movements" ADD CONSTRAINT "livestock_movements_farm_id_source_lot_id_fkey" FOREIGN KEY ("farm_id", "source_lot_id") REFERENCES "lots"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "livestock_movements" ADD CONSTRAINT "livestock_movements_farm_id_destination_lot_id_fkey" FOREIGN KEY ("farm_id", "destination_lot_id") REFERENCES "lots"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "livestock_movements" ADD CONSTRAINT "livestock_movements_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "livestock_movements" ADD CONSTRAINT "livestock_movements_farm_id_actor_id_fkey" FOREIGN KEY ("farm_id", "actor_id") REFERENCES "members"("farm_id", "user_id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "livestock_movements" ADD CONSTRAINT "livestock_movements_farm_id_reversal_of_id_fkey" FOREIGN KEY ("farm_id", "reversal_of_id") REFERENCES "livestock_movements"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "livestock_movements" ADD CONSTRAINT "livestock_movements_farm_id_sale_line_id_fkey" FOREIGN KEY ("farm_id", "sale_line_id") REFERENCES "sale_lines"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lot_weighings" ADD CONSTRAINT "lot_weighings_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lot_weighings" ADD CONSTRAINT "lot_weighings_farm_id_lot_id_fkey" FOREIGN KEY ("farm_id", "lot_id") REFERENCES "lots"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lot_weighings" ADD CONSTRAINT "lot_weighings_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "lot_weighings" ADD CONSTRAINT "lot_weighings_farm_id_actor_id_fkey" FOREIGN KEY ("farm_id", "actor_id") REFERENCES "members"("farm_id", "user_id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "mortality_details" ADD CONSTRAINT "mortality_details_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "mortality_details" ADD CONSTRAINT "mortality_details_farm_id_movement_id_fkey" FOREIGN KEY ("farm_id", "movement_id") REFERENCES "livestock_movements"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_farm_id_customer_id_fkey" FOREIGN KEY ("farm_id", "customer_id") REFERENCES "contacts"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "auth"."users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_farm_id_actor_id_fkey" FOREIGN KEY ("farm_id", "actor_id") REFERENCES "members"("farm_id", "user_id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_farm_id_sale_id_fkey" FOREIGN KEY ("farm_id", "sale_id") REFERENCES "sales"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "sale_lines" ADD CONSTRAINT "sale_lines_farm_id_lot_id_fkey" FOREIGN KEY ("farm_id", "lot_id") REFERENCES "lots"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "animals" ADD CONSTRAINT "animals_lot_tenant_fkey" FOREIGN KEY ("farm_id", "lot_id") REFERENCES "lots"("farm_id", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;
-- Custom PostgreSQL rules not expressible in the Prisma schema.
ALTER TABLE areas ADD CONSTRAINT areas_code_name_check CHECK(length(trim(code))>0 AND length(trim(name))>0);
ALTER TABLE lots ADD CONSTRAINT lots_initial_age_check CHECK(initial_age_days IS NULL OR initial_age_days>=0);
ALTER TABLE lots ADD CONSTRAINT lots_lifecycle_check CHECK(
 (status='ABIERTO' AND closed_on IS NULL) OR
 (status='CERRADO' AND current_count=0 AND closed_on IS NOT NULL AND closed_on>=start_date));
ALTER TABLE livestock_movements ADD CONSTRAINT livestock_movements_quantity_check CHECK(quantity>0);
ALTER TABLE livestock_movements ADD CONSTRAINT livestock_movements_weight_check CHECK(total_weight_kg IS NULL OR total_weight_kg>0);
ALTER TABLE livestock_movements ADD CONSTRAINT livestock_movements_lots_check CHECK(
 (type IN ('ENTRADA','AJUSTE_ENTRADA') AND source_lot_id IS NULL AND destination_lot_id IS NOT NULL) OR
 (type IN ('MORTALIDAD','DESCARTE','VENTA','AJUSTE_SALIDA') AND source_lot_id IS NOT NULL AND destination_lot_id IS NULL) OR
 (type='TRASLADO' AND source_lot_id IS NOT NULL AND destination_lot_id IS NOT NULL AND source_lot_id<>destination_lot_id) OR
 (type='REVERSO' AND (source_lot_id IS NOT NULL OR destination_lot_id IS NOT NULL)
  AND (source_lot_id IS NULL OR destination_lot_id IS NULL OR source_lot_id<>destination_lot_id)));
ALTER TABLE livestock_movements ADD CONSTRAINT livestock_movements_reversal_check CHECK(
 (type='REVERSO')=(reversal_of_id IS NOT NULL));
ALTER TABLE livestock_movements ADD CONSTRAINT livestock_movements_sale_check CHECK(
 (type='VENTA')=(sale_line_id IS NOT NULL));
ALTER TABLE lot_weighings ADD CONSTRAINT lot_weighings_values_check CHECK(
 weighed_count>0 AND population_at_weighing>0 AND weighed_count<=population_at_weighing AND total_weight_kg>0
 AND (scope<>'COMPLETO' OR weighed_count=population_at_weighing));
ALTER TABLE mortality_details ADD CONSTRAINT mortality_details_values_check CHECK(
 length(trim(cause))>0 AND (age_days IS NULL OR age_days>=0));
ALTER TABLE sale_lines ADD CONSTRAINT sale_lines_values_check CHECK(quantity>0 AND total_weight_kg>0 AND price_per_kg>0);

-- Capacity and identity are checked under the same farm lock used by the
-- current service. Linked individual animals are already part of their lot.
CREATE OR REPLACE FUNCTION porcigestion.guard_lot_corral() RETURNS trigger
LANGUAGE plpgsql SET search_path=porcigestion,pg_temp AS $$
DECLARE pen record; occupied integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext(NEW.farm_id::text));
 SELECT c.*,a.stage AS area_stage,a.active AS area_active INTO pen FROM corrals c
 JOIN areas a ON a.farm_id=c.farm_id AND a.id=c.area_id
 WHERE c.farm_id=NEW.farm_id AND c.id=NEW.corral_id FOR UPDATE OF c;
 IF NOT FOUND THEN RAISE EXCEPTION 'Corral inexistente en esta granja' USING ERRCODE='23503'; END IF;
 IF NEW.status='ABIERTO' AND (NOT pen.active OR NOT pen.area_active) THEN
  RAISE EXCEPTION 'El área o corral está inactivo' USING ERRCODE='23514';
 END IF;
 IF NEW.status='ABIERTO' THEN NEW.stage:=pen.area_stage; END IF;
 SELECT coalesce(sum(current_count),0) INTO occupied FROM lots
 WHERE farm_id=NEW.farm_id AND corral_id=NEW.corral_id AND id<>NEW.id;
 occupied:=occupied+(SELECT count(*) FROM animals WHERE farm_id=NEW.farm_id AND corral_id=NEW.corral_id
  AND lot_id IS NULL AND status NOT IN ('Muerte','Descarte'));
 IF occupied+NEW.current_count>pen.capacity THEN
  RAISE EXCEPTION 'Capacidad del corral insuficiente' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER lots_validate_corral BEFORE INSERT OR UPDATE OF farm_id,corral_id,current_count,stage,status ON lots
 FOR EACH ROW EXECUTE FUNCTION porcigestion.guard_lot_corral();

CREATE OR REPLACE FUNCTION porcigestion.guard_corral_area() RETURNS trigger
LANGUAGE plpgsql SET search_path=porcigestion,pg_temp AS $$
DECLARE area_stage production_stage; occupied integer;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext(NEW.farm_id::text));
 SELECT stage INTO area_stage FROM areas WHERE farm_id=NEW.farm_id AND id=NEW.area_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Área inexistente en esta granja' USING ERRCODE='23503'; END IF;
 NEW.stage:=area_stage;
 IF TG_OP='UPDATE' THEN
  SELECT coalesce(sum(current_count),0) INTO occupied FROM lots WHERE farm_id=NEW.farm_id AND corral_id=NEW.id;
  occupied:=occupied+(SELECT count(*) FROM animals WHERE farm_id=NEW.farm_id AND corral_id=NEW.id AND lot_id IS NULL AND status NOT IN ('Muerte','Descarte'));
  IF occupied>NEW.capacity OR (occupied>0 AND NOT NEW.active) THEN
   RAISE EXCEPTION 'No se puede reducir la capacidad ni desactivar un corral ocupado' USING ERRCODE='23514';
  END IF;
  IF EXISTS(SELECT 1 FROM lots WHERE farm_id=NEW.farm_id AND corral_id=NEW.id AND status='ABIERTO' AND stage<>area_stage) THEN
   RAISE EXCEPTION 'El corral tiene un lote abierto en otra etapa' USING ERRCODE='23514';
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER corrals_validate_area BEFORE INSERT OR UPDATE OF farm_id,area_id,capacity,stage,active ON corrals
 FOR EACH ROW EXECUTE FUNCTION porcigestion.guard_corral_area();

CREATE OR REPLACE FUNCTION porcigestion.guard_livestock_reference() RETURNS trigger
LANGUAGE plpgsql SET search_path=porcigestion,pg_temp AS $$
DECLARE original record; line record;
BEGIN
 IF NEW.reversal_of_id IS NOT NULL THEN
  SELECT * INTO original FROM livestock_movements WHERE farm_id=NEW.farm_id AND id=NEW.reversal_of_id;
  IF NOT FOUND OR original.type='REVERSO' OR original.quantity<>NEW.quantity
   OR NEW.source_lot_id IS DISTINCT FROM original.destination_lot_id
   OR NEW.destination_lot_id IS DISTINCT FROM original.source_lot_id
   OR NEW.total_weight_kg IS DISTINCT FROM original.total_weight_kg THEN
    RAISE EXCEPTION 'El reverso debe compensar exactamente el movimiento original' USING ERRCODE='23514';
  END IF;
 END IF;
 IF NEW.sale_line_id IS NOT NULL THEN
  SELECT * INTO line FROM sale_lines WHERE farm_id=NEW.farm_id AND id=NEW.sale_line_id;
  IF NOT FOUND OR line.lot_id<>NEW.source_lot_id OR line.quantity<>NEW.quantity
   OR NEW.total_weight_kg IS DISTINCT FROM line.total_weight_kg THEN
    RAISE EXCEPTION 'La salida debe coincidir con el detalle de venta' USING ERRCODE='23514';
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER livestock_validate_reference BEFORE INSERT ON livestock_movements
 FOR EACH ROW EXECUTE FUNCTION porcigestion.guard_livestock_reference();

CREATE OR REPLACE FUNCTION porcigestion.guard_mortality_reference() RETURNS trigger
LANGUAGE plpgsql SET search_path=porcigestion,pg_temp AS $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM livestock_movements WHERE farm_id=NEW.farm_id AND id=NEW.movement_id AND type='MORTALIDAD') THEN
  RAISE EXCEPTION 'El detalle debe pertenecer a un movimiento de mortalidad' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER mortality_validate_reference BEFORE INSERT OR UPDATE ON mortality_details
 FOR EACH ROW EXECUTE FUNCTION porcigestion.guard_mortality_reference();

CREATE OR REPLACE FUNCTION porcigestion.prevent_movement_rewrite() RETURNS trigger
LANGUAGE plpgsql SET search_path=porcigestion,pg_temp AS $$ BEGIN
 RAISE EXCEPTION 'Los movimientos se corrigen mediante un reverso; no se modifican ni eliminan' USING ERRCODE='23514';
END $$;
CREATE TRIGGER livestock_no_rewrite BEFORE UPDATE OR DELETE ON livestock_movements
 FOR EACH ROW EXECUTE FUNCTION porcigestion.prevent_movement_rewrite();

-- Same isolation as the current application: read by membership, no browser writes.
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['areas','livestock_movements','lot_weighings','mortality_details','sales','sale_lines'] LOOP
  EXECUTE format('ALTER TABLE porcigestion.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('REVOKE ALL ON porcigestion.%I FROM anon,authenticated',t);
  EXECUTE format('GRANT SELECT ON porcigestion.%I TO authenticated',t);
  EXECUTE format('CREATE POLICY farm_read ON porcigestion.%I FOR SELECT TO authenticated USING (porcigestion.is_member(farm_id))',t);
 END LOOP;
END $$;

