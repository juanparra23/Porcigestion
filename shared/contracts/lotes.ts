import type { EtapaProductiva } from "@/generated/prisma/enums";

export type ResumenCorral = {
  id: string;
  codigo: string;
  capacidad: number;
  activo: boolean;
  lote: { id: string; codigo: string; cantidadActual: number } | null;
};

export type ResumenArea = {
  id: string;
  codigo: string;
  nombre: string;
  etapa: EtapaProductiva;
  cantidadAnimales: number;
  corrales: ResumenCorral[];
};
