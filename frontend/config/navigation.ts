import {
  LayoutDashboard,
  PiggyBank,
  Layers3,
  Dna,
  Baby,
  Wheat,
  Package,
  Stethoscope,
  CalendarDays,
  ShoppingCart,
  BadgeDollarSign,
  Wallet,
  FileChartColumn,
} from "lucide-react";
export const navigation = [
  {
    label: "GENERAL",
    items: [
      { id: "dashboard", label: "Panel de control", icon: LayoutDashboard },
      { id: "calendar", label: "Calendario PIG", icon: CalendarDays },
    ],
  },
  {
    label: "PRODUCCIÓN",
    items: [
      { id: "animals", label: "Animales", icon: PiggyBank },
      { id: "lots", label: "Lotes y corrales", icon: Layers3 },
      { id: "reproduction", label: "Reproducción", icon: Dna },
      { id: "maternity", label: "Maternidad", icon: Baby },
      { id: "feeding", label: "Alimentación", icon: Wheat },
      { id: "health", label: "Sanidad", icon: Stethoscope },
    ],
  },
  {
    label: "ADMINISTRACIÓN",
    items: [
      { id: "inventory", label: "Inventario y bodega", icon: Package },
      { id: "purchases", label: "Compras y proveedores", icon: ShoppingCart },
      { id: "sales", label: "Ventas y clientes", icon: BadgeDollarSign },
      { id: "finance", label: "Finanzas", icon: Wallet },
      { id: "reports", label: "Informes y planillas", icon: FileChartColumn },
    ],
  },
];
