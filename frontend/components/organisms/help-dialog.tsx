"use client";
import { ShieldCheck, BookOpen } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/frontend/components/molecules/dialog";
import { useFarm } from "@/frontend/context/farm-context";
export function HelpDialog() {
  const { setHelp } = useFarm();
  return (
    <Dialog open onOpenChange={(v) => !v && setHelp(false)}>
      <DialogContent>
        <DialogTitle>De la planilla al registro</DialogTitle>
        <DialogDescription>
          Un solo registro conecta toda la operación de tu granja.
        </DialogDescription>
        <div className="guide-steps">
          {[
            [
              "1. Organiza tu granja",
              "Crea los corrales, registra reproductores y abre los lotes con sus saldos y pesos iniciales.",
            ],
            [
              "2. Prepara tu bodega",
              "Crea productos y proveedores. Registra una compra para ingresar existencias.",
            ],
            [
              "3. Registra la operación",
              "Alimento, pesajes, mortalidad y ventas actualizan el lote. Los servicios generan actividades en el calendario.",
            ],
            [
              "4. Revisa los resultados",
              "Consulta la eficiencia y los costos de cada lote. Exporta CSV para Excel o usa Imprimir para guardar como PDF.",
            ],
          ].map(([title, body]) => (
            <div key={title}>
              <BookOpen size={20} />
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="info-strip">
          <ShieldCheck size={20} />
          <p>
            Cada integrante accede según su rol. Las operaciones conservan el
            responsable en la auditoría.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
