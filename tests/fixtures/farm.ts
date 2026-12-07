import {
  addDays,
  today,
  type Snapshot,
  type Row,
} from "@/shared/contracts/farm";
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export function createFarmFixture(): Snapshot {
  const date = today();
  const corrals: Row[] = [
    { id: id(1), code: "P-01", stage: "Precebo", capacity: 150 },
    { id: id(2), code: "L-01", stage: "Levante", capacity: 200 },
    { id: id(3), code: "C-01", stage: "Ceba", capacity: 200 },
    { id: id(4), code: "M-01", stage: "Lactancia", capacity: 80 },
  ];
  const animals: Row[] = Array.from({ length: 32 }, (_, i) => ({
    id: id(100 + i),
    tag: `H-${String(201 + i)}`,
    sex: "Hembra",
    breed: i % 2 ? "Landrace × Yorkshire" : "Topigs Norsvin",
    category: i < 5 ? "Hembra de reemplazo" : "Hembra reproductora",
    status:
      i < 5 ? "Activo" : i < 22 ? "Gestante" : i < 27 ? "Lactante" : "Servida",
    parity: i % 5,
    corral_id: id(4),
    born_on: addDays(date, -400 - i * 15),
  }));
  const lots: Row[] = [
    {
      id: id(10),
      code: "PRE-024",
      stage: "Precebo",
      corral_id: id(1),
      initial_count: 128,
      current_count: 126,
      start_date: addDays(date, -35),
      initial_weight: 960,
      current_weight: 2835,
      feed_cost: 3591000,
      other_cost: 3200000,
      revenue: 0,
    },
    {
      id: id(11),
      code: "LEV-018",
      stage: "Levante",
      corral_id: id(2),
      initial_count: 182,
      current_count: 180,
      start_date: addDays(date, -58),
      initial_weight: 4368,
      current_weight: 10800,
      feed_cost: 15960000,
      other_cost: 4200000,
      revenue: 0,
    },
    {
      id: id(12),
      code: "CEB-012",
      stage: "Ceba",
      corral_id: id(3),
      initial_count: 190,
      current_count: 188,
      start_date: addDays(date, -84),
      initial_weight: 11400,
      current_weight: 19740,
      feed_cost: 24640000,
      other_cost: 6800000,
      revenue: 0,
    },
    {
      id: id(13),
      code: "CAM-201",
      stage: "Lactancia",
      corral_id: id(4),
      mother_id: id(122),
      initial_count: 13,
      current_count: 13,
      start_date: addDays(date, -14),
      initial_weight: 18.2,
      current_weight: 57.2,
      feed_cost: 120000,
      other_cost: 40000,
      revenue: 0,
    },
  ];
  const products: Row[] = [
    {
      id: id(20),
      name: "Concentrado precebo",
      category: "Concentrado",
      unit: "kg",
      stock: 680,
      minimum: 400,
      unit_cost: 2850,
      expires_on: addDays(date, 120),
    },
    {
      id: id(21),
      name: "Concentrado levante",
      category: "Concentrado",
      unit: "kg",
      stock: 320,
      minimum: 400,
      unit_cost: 2100,
      expires_on: addDays(date, 100),
    },
    {
      id: id(22),
      name: "Concentrado ceba",
      category: "Concentrado",
      unit: "kg",
      stock: 1240,
      minimum: 800,
      unit_cost: 1925,
      expires_on: addDays(date, 130),
    },
    {
      id: id(23),
      name: "Vacuna · inventario de ejemplo",
      category: "Vacuna",
      unit: "dosis",
      stock: 48,
      minimum: 20,
      unit_cost: 12500,
      expires_on: addDays(date, 8),
    },
    {
      id: id(24),
      name: "Guantes de procedimiento",
      category: "Insumo",
      unit: "unidad",
      stock: 12,
      minimum: 20,
      unit_cost: 800,
      expires_on: null,
    },
  ];
  const tasks: Row[] = [
    {
      id: id(30),
      title: "Control de gestación · H-228",
      kind: "Control de gestación",
      due_date: date,
      status: "Pendiente",
      animal_id: id(127),
      lot_id: null,
    },
    {
      id: id(31),
      title: "Pesaje semanal · PRE-024",
      kind: "Pesaje",
      due_date: date,
      status: "Pendiente",
      lot_id: id(10),
      animal_id: null,
    },
    {
      id: id(32),
      title: "Parto probable · H-206",
      kind: "Parto",
      due_date: addDays(date, 1),
      status: "Pendiente",
      animal_id: id(105),
      lot_id: null,
    },
    {
      id: id(33),
      title: "Destete · CAM-201",
      kind: "Destete",
      due_date: addDays(date, 7),
      status: "Pendiente",
      lot_id: id(13),
      animal_id: id(122),
    },
    {
      id: id(34),
      title: "Revisión de bodega",
      kind: "Otra",
      due_date: addDays(date, 2),
      status: "Pendiente",
      lot_id: null,
      animal_id: null,
    },
  ];
  const events: Row[] = [];
  [1260, 7600, 12800, 48].forEach((kg, i) =>
    events.push({
      id: id(200 + i),
      kind: "feed",
      date: addDays(date, -2),
      lot_id: id(10 + i),
      product_id: id(20 + Math.min(i, 2)),
      quantity: kg,
      weight: 0,
      amount: kg * Number(products[Math.min(i, 2)].unit_cost),
      notes: "Registro acumulado de ejemplo",
      details: {},
      created_at: addDays(date, -2) + "T12:00:00Z",
    }),
  );
  events.unshift(
    {
      id: id(210),
      kind: "weight",
      date,
      lot_id: id(10),
      quantity: 126,
      weight: 2835,
      amount: 0,
      notes: "Pesaje de seguimiento",
      details: {},
      created_at: date + "T10:30:00Z",
    },
    {
      id: id(211),
      kind: "mortality",
      date: addDays(date, -3),
      lot_id: id(10),
      quantity: 2,
      weight: 24,
      amount: 0,
      notes: "Ejemplo de registro",
      details: { cause: "Causa registrada por el responsable" },
      created_at: addDays(date, -3) + "T10:00:00Z",
    },
    {
      id: id(212),
      kind: "service",
      date: addDays(date, -5),
      animal_id: id(127),
      quantity: 0,
      weight: 0,
      amount: 0,
      notes: "Servicio de ejemplo",
      details: { male: "M-01", method: "Inseminación" },
      created_at: addDays(date, -5) + "T10:00:00Z",
    },
  );
  const contacts: Row[] = [
    {
      id: id(40),
      name: "Alimentos del Campo",
      kind: "Proveedor",
      document: "900.000.001",
      phone: "300 000 0000",
    },
    {
      id: id(41),
      name: "Comercializadora El Roble",
      kind: "Cliente",
      document: "900.000.002",
      phone: "310 000 0000",
    },
  ];
  const ledger: Row[] = Array.from({ length: 12 }, (_, i) => ({
    id: id(300 + i),
    date: addDays(date, -(5 - Math.floor(i / 2)) * 30),
    direction: i % 2 ? "Egreso" : "Ingreso",
    category: i % 2 ? "Compra de inventario" : "Venta de animales",
    amount:
      i % 2
        ? [18200000, 22100000, 19800000, 24200000, 21800000, 25300000][
            Math.floor(i / 2)
          ]
        : [24000000, 28700000, 26800000, 32500000, 30900000, 35800000][
            Math.floor(i / 2)
          ],
    paid:
      i > 9
        ? 15000000
        : i % 2
          ? [18200000, 22100000, 19800000, 24200000, 21800000][
              Math.floor(i / 2)
            ]
          : [24000000, 28700000, 26800000, 32500000, 30900000][
              Math.floor(i / 2)
            ],
    contact_id: i % 2 ? id(40) : id(41),
  }));
  return {
    farm: {
      id: id(999),
      name: "Granja El Roble",
      gestation_days: 114,
      role: "Administrador",
      owner_id: id(1000),
      is_owner: true,
      is_admin: true,
      permissions: [],
    },
    corrals,
    animals,
    lots,
    products,
    contacts,
    events,
    tasks,
    ledger,
    movements: [],
    audits: [],
    members: [
      {
        id: id(900),
        user_id: id(1000),
        email: "administrador@ejemplo.co",
        role: "Administrador",
      },
    ],
  };
}
