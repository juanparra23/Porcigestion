"use client";
import { Dna } from "lucide-react";
import { useFarm } from "@/frontend/context/farm-context";
import { EventTable } from "@/frontend/features/records/organisms/event-table";
export function ReproductionPage() {
  const { data } = useFarm();
  return (
    <>
      <div className="info-strip">
        <Dna size={20} />
        <p>
          La fecha probable de parto se proyecta a{" "}
          {data.farm?.gestation_days || 114} días del servicio. Los controles
          aparecen en el Calendario PIG.
        </p>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Control productivo y reproductivo</h2>
        </div>
        {<EventTable kinds={["heat", "service", "diagnosis", "failure"]} />}
      </section>
    </>
  );
}
