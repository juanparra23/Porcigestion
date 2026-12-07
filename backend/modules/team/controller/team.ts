import "server-only";
import { memberStatusDto } from "../dto/member-status";
import { resetMemberPasswordDto } from "../dto/reset-member-password";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { assignMemberDto } from "../dto/assign-member";
import { createWorkerDto } from "../dto/create-worker";

export const setMemberStatus = operationController(
  memberStatusDto,
  services.team.setMemberStatus,
  identity,
);
export const resetMemberPassword = operationController(
  resetMemberPasswordDto,
  services.team.resetMemberPassword,
  identity,
);

export const assignMember = operationController(
  assignMemberDto,
  services.team.assignMember,
  identity,
);
export const createWorker = operationController(
  createWorkerDto,
  services.team.createWorker,
  identity,
);
export const listMembers = listController(services.team.listMembers, identity);
