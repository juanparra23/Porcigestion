import type { CommandType } from "./commands";
export const operationRoutes = {
  member_status: {
    module: "team",
    method: "POST",
    path: "/api/team/status",
    controller: "setMemberStatus",
  },
  reset_member_password: {
    module: "team",
    method: "POST",
    path: "/api/team/password",
    controller: "resetMemberPassword",
  },
  area: {
    module: "lots",
    method: "POST",
    path: "/api/areas",
    controller: "createArea",
  },
  reverse_operation: {
    module: "records",
    method: "POST",
    path: "/api/records/reversals",
    controller: "reverseOperation",
  },
  animal: {
    module: "animals",
    method: "POST",
    path: "/api/animals",
    controller: "createAnimal",
  },
  lot: {
    module: "lots",
    method: "POST",
    path: "/api/lots",
    controller: "createLot",
  },
  corral: {
    module: "lots",
    method: "POST",
    path: "/api/corrals",
    controller: "createCorral",
  },
  mortality: {
    module: "lots",
    method: "POST",
    path: "/api/lots/mortalities",
    controller: "recordMortality",
  },
  weight: {
    module: "lots",
    method: "POST",
    path: "/api/lots/weights",
    controller: "recordWeight",
  },
  transfer: {
    module: "lots",
    method: "POST",
    path: "/api/lots/transfers",
    controller: "transferLot",
  },
  heat: {
    module: "reproduction",
    method: "POST",
    path: "/api/reproduction/heats",
    controller: "recordHeat",
  },
  service: {
    module: "reproduction",
    method: "POST",
    path: "/api/reproduction/services",
    controller: "recordService",
  },
  diagnosis: {
    module: "reproduction",
    method: "POST",
    path: "/api/reproduction/diagnoses",
    controller: "recordDiagnosis",
  },
  failure: {
    module: "reproduction",
    method: "POST",
    path: "/api/reproduction/failures",
    controller: "recordFailure",
  },
  farrowing: {
    module: "maternity",
    method: "POST",
    path: "/api/maternity/farrowings",
    controller: "recordFarrowing",
  },
  birth: {
    module: "maternity",
    method: "POST",
    path: "/api/maternity/births",
    controller: "recordBirth",
  },
  temperature: {
    module: "maternity",
    method: "POST",
    path: "/api/maternity/temperatures",
    controller: "recordTemperature",
  },
  adoption: {
    module: "maternity",
    method: "POST",
    path: "/api/maternity/adoptions",
    controller: "adoptPiglets",
  },
  weaning: {
    module: "maternity",
    method: "POST",
    path: "/api/maternity/weanings",
    controller: "weanLitter",
  },
  product: {
    module: "inventory",
    method: "POST",
    path: "/api/inventory/products",
    controller: "createProduct",
  },
  feed: {
    module: "feeding",
    method: "POST",
    path: "/api/feeding",
    controller: "recordFeed",
  },
  treatment: {
    module: "health",
    method: "POST",
    path: "/api/health/treatments",
    controller: "recordTreatment",
  },
  contact: {
    module: "commerce",
    method: "POST",
    path: "/api/commerce/contacts",
    controller: "createContact",
  },
  purchase: {
    module: "commerce",
    method: "POST",
    path: "/api/commerce/purchases",
    controller: "createPurchase",
  },
  sale: {
    module: "commerce",
    method: "POST",
    path: "/api/commerce/sales",
    controller: "createSale",
  },
  expense: {
    module: "finance",
    method: "POST",
    path: "/api/finance/expenses",
    controller: "recordExpense",
  },
  payment: {
    module: "finance",
    method: "POST",
    path: "/api/finance/payments",
    controller: "recordPayment",
  },
  task: {
    module: "calendar",
    method: "POST",
    path: "/api/calendar/tasks",
    controller: "createTask",
  },
  complete_task: {
    module: "calendar",
    method: "POST",
    path: "/api/calendar/tasks/:id/complete",
    controller: "completeTask",
  },
  member: {
    module: "team",
    method: "PUT",
    path: "/api/team/members",
    controller: "assignMember",
  },
  create_worker: {
    module: "team",
    method: "POST",
    path: "/api/team/workers",
    controller: "createWorker",
  },
} as const satisfies Record<
  CommandType,
  { module: string; method: "POST" | "PUT"; path: string; controller: string }
>;
export function operationRoute(type: string, payload: Record<string, unknown>) {
  if (!Object.hasOwn(operationRoutes, type))
    throw new Error("Operación desconocida.");
  const route = operationRoutes[type as CommandType];
  if (
    route.path.includes(":id") &&
    (typeof payload.id !== "string" || !payload.id)
  )
    throw new Error("Falta el identificador de la actividad.");
  return {
    ...route,
    path: route.path.replace(
      ":id",
      encodeURIComponent(String(payload.id || "")),
    ),
  };
}
