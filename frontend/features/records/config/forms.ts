import type { FormSpec } from "@/frontend/components/molecules/form-field.types";
export type {
  Field,
  FormSpec,
} from "@/frontend/components/molecules/form-field.types";
import { animalsForms } from "@/frontend/features/animals/config/forms";
import { lotesForms } from "@/frontend/features/lotes/config/forms";
import { reproductionForms } from "@/frontend/features/reproduction/config/forms";
import { maternityForms } from "@/frontend/features/maternity/config/forms";
import { inventoryForms } from "@/frontend/features/inventory/config/forms";
import { feedingForms } from "@/frontend/features/feeding/config/forms";
import { healthForms } from "@/frontend/features/health/config/forms";
import { commerceForms } from "@/frontend/features/commerce/config/forms";
import { financeForms } from "@/frontend/features/finance/config/forms";
import { calendarForms } from "@/frontend/features/calendar/config/forms";
import { administrationForms } from "@/frontend/features/administration/config/forms";
export const forms: Record<string, FormSpec> = {
  ...animalsForms,
  ...lotesForms,
  ...reproductionForms,
  ...maternityForms,
  ...inventoryForms,
  ...feedingForms,
  ...healthForms,
  ...commerceForms,
  ...financeForms,
  ...calendarForms,
  ...administrationForms,
};
