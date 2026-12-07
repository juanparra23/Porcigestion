"use client";
import { PiggyBank, Wheat, HeartPulse, Coins, Plus, Users } from "lucide-react";
import { overview, sum } from "@/shared/domain/analytics";
import {
  money,
  number,
  type Snapshot,
  type Row,
} from "@/shared/contracts/farm";
import { Button } from "@/frontend/components/atoms/button";
import { FinancialChart } from "../organisms/financial-chart";
import { PopulationDistribution } from "../organisms/population-distribution";
import { FarmAgenda } from "../organisms/farm-agenda";
import { FarmAlerts } from "../organisms/farm-alerts";
import { ActiveLots } from "../organisms/active-lots";
import { QuickActions } from "../organisms/quick-actions";
import { MetricCard } from "@/frontend/components/molecules/metric-card";
export function Dashboard({
  data,
  go,
  open,
  complete,
  detail,
}: {
  data: Snapshot;
  go: (view: string) => void;
  open: (type: string) => void;
  complete: (id: string) => void;
  detail: (row: Row) => void;
}) {
  const o = overview(data);
  const totalInitial = sum(data.lots, "initial_count");
  const mortality = totalInitial ? (o.mortality / totalInitial) * 100 : 0;
  return (
    <>
      <section className="welcome">
        <div>
          <div className="eyebrow">EL PULSO DE TU GRANJA</div>
          <h1>Cada detalle cuenta.</h1>
          <p>Una visión clara para tomar mejores decisiones, todos los días.</p>
        </div>
        <div className="toolbar-actions">
          {data.farm?.is_admin && (
            <Button variant="outline" onClick={() => go("administration")}>
              <Users size={18} />
              Administrar trabajadores
            </Button>
          )}
          <Button onClick={() => open("feed")}>
            <Plus size={18} />
            Nuevo registro
          </Button>
        </div>
      </section>
      <div className="dashboard-tabs">
        <button className="active">Resumen general</button>
        <button onClick={() => go("lots")}>Producción</button>
        <button onClick={() => go("reproduction")}>Reproducción</button>
        <button onClick={() => go("finance")}>Finanzas</button>
        <span className="live-note">
          <span />
          Actualizado con tus registros
        </span>
      </div>
      <section className="stats-grid">
        <MetricCard
          title="Población actual"
          value={number(o.population)}
          unit="animales"
          icon={<PiggyBank size={22} />}
          foot={`${o.activeLots} lotes activos en producción`}
          tone="green"
        />
        <MetricCard
          title="Conversión alimenticia"
          value={o.conversion ? number(o.conversion, 2) : "—"}
          unit="kg / kg"
          icon={<Wheat size={22} />}
          foot="Consumo / ganancia de peso registrada"
          tone="sage"
        />
        <MetricCard
          title="Mortalidad acumulada"
          value={number(mortality, 2) + "%"}
          icon={<HeartPulse size={22} />}
          foot={`${number(o.mortality)} bajas en los lotes registrados`}
          tone="orange"
        />
        <MetricCard
          title="Balance registrado"
          value={money(o.income - o.expenses)}
          icon={<Coins size={22} />}
          foot="Ingresos menos egresos · todo el historial"
          tone="gold"
        />
      </section>
      <div className="dashboard-main">
        <FinancialChart data={data} />
        <PopulationDistribution data={data} />
      </div>
      <div className="dashboard-bottom">
        <FarmAgenda data={data} go={go} complete={complete} open={open} />
        <FarmAlerts data={data} go={go} />
      </div>
      <ActiveLots data={data} go={go} detail={detail} />
      <QuickActions open={open} />
    </>
  );
}
