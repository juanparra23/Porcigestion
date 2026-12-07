"use client";
import { Stethoscope } from "lucide-react";
import { useFarm } from "@/frontend/context/farm-context";
import { EventTable } from "@/frontend/features/records/organisms/event-table";
export function HealthPage() {
  const {} = useFarm();
  return (
    <>
      <div className="info-strip">
        <Stethoscope size={20} />
        <p>
          El plan sanitario y las dosis los define el veterinario. Programa
          próximas aplicaciones en el calendario y registra su ejecución con el
          producto utilizado.
        </p>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Plan vacunal y tratamientos</h2>
        </div>
        {<EventTable kinds={["treatment", "temperature"]} />}
      </section>
    </>
  );
}
