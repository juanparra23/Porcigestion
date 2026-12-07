import { AnimalsPage } from "@/frontend/features/animals/pages/animals-page";
import { LotsPage } from "@/frontend/features/lotes/pages/lots-page";
import { ReproductionPage } from "@/frontend/features/reproduction/pages/reproduction-page";
import { MaternityPage } from "@/frontend/features/maternity/pages/maternity-page";
import { FeedingPage } from "@/frontend/features/feeding/pages/feeding-page";
import { HealthPage } from "@/frontend/features/health/pages/health-page";
import { InventoryPage } from "@/frontend/features/inventory/pages/inventory-page";
import { FinancePage } from "@/frontend/features/finance/pages/finance-page";
import { SettingsPage } from "@/frontend/features/settings/pages/settings-page";
import { AdministrationPage } from "@/frontend/features/administration/pages/administration-page";
import { CommercePage } from "@/frontend/features/commerce/pages/commerce-page";
import { Reports } from "@/frontend/features/reports/pages/reports-page";
import { useFarm } from "@/frontend/context/farm-context";

export function ModuleContent() {
  const { view, data, filtered, setDetail } = useFarm();
  switch (view) {
    case "animals":
      return <AnimalsPage />;
    case "lots":
      return <LotsPage />;
    case "reproduction":
      return <ReproductionPage />;
    case "maternity":
      return <MaternityPage />;
    case "feeding":
      return <FeedingPage />;
    case "health":
      return <HealthPage />;
    case "inventory":
      return <InventoryPage />;
    case "finance":
      return <FinancePage />;
    case "settings":
      return <SettingsPage />;
    case "administration":
      return <AdministrationPage />;
    case "purchases":
    case "sales":
      return <CommercePage />;
    case "reports":
      return (
        <Reports
          data={data}
          filtered={filtered}
          detail={(row) => setDetail({ kind: "lot", row })}
        />
      );
    default:
      return null;
  }
}
