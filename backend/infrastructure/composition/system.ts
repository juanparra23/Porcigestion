import { readiness } from "@/backend/modules/system/service/readiness";
import { readinessRepository } from "@/backend/modules/system/repository/postgres/readiness";
export const systemReadiness = () => readiness(readinessRepository);
