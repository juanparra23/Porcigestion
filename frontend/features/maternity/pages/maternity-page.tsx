"use client";
import { sum } from "@/shared/domain/analytics";
import { number } from "@/shared/contracts/farm";
import { useFarm } from "@/frontend/context/farm-context";
import { EventTable } from "@/frontend/features/records/organisms/event-table";
export function MaternityPage() {
  const { data } = useFarm();
  return (
    <>
      <div className="stage-cards">
        {[
          [
            "Hembras lactantes",
            data.animals.filter((a) => a.status === "Lactante").length,
          ],
          [
            "Lechones lactantes",
            sum(
              data.lots.filter((l) => l.stage === "Lactancia"),
              "current_count",
            ),
          ],
          ["Camadas", data.lots.filter((l) => l.stage === "Lactancia").length],
          [
            "Destetes registrados",
            data.events.filter((e) => e.kind === "weaning").length,
          ],
        ].map(([name, value]) => (
          <div className="stage-card" key={String(name)}>
            <span>{name}</span>
            <strong>{number(value)}</strong>
            <small>según registros de la granja</small>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="panel-heading">
          <h2>Control gestación y maternidad</h2>
        </div>
        {
          <EventTable
            kinds={["farrowing", "birth", "temperature", "adoption", "weaning"]}
          />
        }
      </section>
    </>
  );
}
