import type { PlatformFarm } from "@/shared/contracts/platform";
import { dateLabel } from "@/shared/contracts/farm";
import { Button } from "@/frontend/components/atoms/button";

export function FarmsList({
  farms,
  onReset,
}: {
  farms: PlatformFarm[];
  onReset?: (farm: PlatformFarm) => void;
}) {
  return (
    <section
      className="panel platform-farms"
      aria-labelledby="platform-farms-title"
    >
      <header className="panel-heading">
        <div>
          <h2 id="platform-farms-title">Granjas registradas</h2>
          <p>
            {farms.length} {farms.length === 1 ? "granja" : "granjas"} en
            PorciGestión
          </p>
        </div>
      </header>
      {farms.length === 0 ? (
        <p className="platform-empty">
          Todavía no hay granjas registradas. Crea la primera con los datos de
          su dueño.
        </p>
      ) : (
        <div className="platform-table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Granja</th>
                <th scope="col">Dueño / acceso</th>
                <th scope="col">Integrantes</th>
                <th scope="col">Creación</th>
              </tr>
            </thead>
            <tbody>
              {farms.map((farm) => (
                <tr key={farm.id}>
                  <td>
                    <strong>{farm.name}</strong>
                    <small>Gestación: {farm.gestation_days} días</small>
                  </td>
                  <td>
                    <strong>{farm.owner_name || "Dueño de la granja"}</strong>
                    <small>{farm.owner_email}</small>
                    {onReset && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onReset(farm)}
                      >
                        Restablecer contraseña
                      </Button>
                    )}
                  </td>
                  <td>{farm.member_count}</td>
                  <td>
                    {dateLabel(farm.created_at)}{" "}
                    {String(farm.created_at).slice(0, 4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
