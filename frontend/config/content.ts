export const titles: Record<string, [string, string]> = {
  animals: [
    "Tus animales, con historia.",
    "Identificación y trazabilidad individual de hembras y reproductores.",
  ],
  lots: [
    "Cada lote, bajo control.",
    "Población, ubicación y eficiencia en cada etapa productiva.",
  ],
  reproduction: [
    "Un ciclo bien acompañado.",
    "Celos, servicios, gestación y fallas reproductivas.",
  ],
  maternity: [
    "El comienzo de cada historia.",
    "Control de gestación y maternidad, desde el parto hasta el destete.",
  ],
  feeding: [
    "Cada kilogramo cuenta.",
    "Consumo de concentrado conectado con tu bodega y los costos del lote.",
  ],
  health: [
    "Cuidar también es registrar.",
    "Aplicaciones, tratamientos y seguimiento del plan sanitario.",
  ],
  inventory: [
    "Tu bodega, en orden.",
    "Existencias, movimientos y alertas para anticipar lo que hace falta.",
  ],
  purchases: [
    "Compras que dejan todo en orden.",
    "Facturas, proveedores e ingresos automáticos al inventario.",
  ],
  sales: [
    "El resultado de tu trabajo.",
    "Salida de animales, comercialización y cuentas por cobrar.",
  ],
  finance: [
    "Conoce lo que produce tu granja.",
    "Ingresos, egresos, costos asignados y cuentas pendientes.",
  ],
  reports: [
    "De los registros a las decisiones.",
    "Consulta las planillas de la granja, exporta datos e imprime tus informes.",
  ],
  calendar: [
    "Una granja que se anticipa.",
    "Partos, destetes, controles y actividades de tu equipo en un solo lugar.",
  ],
  settings: [
    "Una base para trabajar mejor.",
    "Tu cuenta, tu granja y tus permisos de acceso.",
  ],
  administration: [
    "Administración de usuarios",
    "Administra los permisos del equipo y revisa la trazabilidad de tu granja.",
  ],
};
export const eventNames: Record<string, string> = {
  reverse_operation: "Corrección / anulación",
  member_status: "Cambio de acceso",
  reset_member_password: "Restablecimiento de contraseña",
  area: "Área productiva",
  feed: "Suministro de alimento",
  weight: "Pesaje",
  mortality: "Mortalidad",
  sale: "Salida / venta",
  service: "Servicio / monta",
  heat: "Control de celo",
  diagnosis: "Diagnóstico de gestación",
  failure: "Falla reproductiva / salida",
  farrowing: "Parto",
  birth: "Control de nacimiento",
  temperature: "Temperatura post parto",
  adoption: "Traspaso de lechones",
  weaning: "Destete",
  treatment: "Aplicación sanitaria",
  purchase: "Compra",
  expense: "Costo / gasto",
  transfer: "Traslado",
  lot: "Ingreso de lote",
  payment: "Abono",
};
export const actions: Record<string, [string, string][]> = {
  animals: [["animal", "Registrar animal"]],
  lots: [
    ["lot", "Nuevo lote"],
    ["area", "Nueva área"],
    ["corral", "Nuevo corral"],
    ["transfer", "Traslado"],
    ["weight", "Pesaje"],
    ["mortality", "Mortalidad"],
  ],
  reproduction: [
    ["service", "Servicio / monta"],
    ["heat", "Celo"],
    ["diagnosis", "Diagnóstico"],
    ["failure", "Falla / salida"],
  ],
  maternity: [
    ["farrowing", "Registrar parto"],
    ["birth", "Nacimiento"],
    ["adoption", "Adopción"],
    ["temperature", "Temperatura"],
    ["weaning", "Destete"],
  ],
  feeding: [["feed", "Registrar consumo"]],
  health: [
    ["treatment", "Registrar aplicación"],
    ["task", "Programar actividad"],
  ],
  inventory: [
    ["product", "Nuevo producto"],
    ["purchase", "Ingresar compra"],
  ],
  purchases: [
    ["purchase", "Nueva compra"],
    ["contact", "Nuevo proveedor"],
  ],
  sales: [
    ["sale", "Registrar venta"],
    ["contact", "Nuevo cliente"],
  ],
  finance: [
    ["expense", "Registrar gasto"],
    ["payment", "Pago / cobro"],
  ],
  calendar: [["task", "Nueva actividad"]],
  administration: [
    ["create_worker", "Crear trabajador"],
    ["member", "Agregar usuario existente"],
  ],
};
