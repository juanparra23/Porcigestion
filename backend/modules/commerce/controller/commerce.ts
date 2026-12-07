import "server-only";
import { services } from "@/backend/infrastructure/composition/services";
import { identity } from "@/backend/infrastructure/auth/supabase-identity";
import {
  operationController,
  listController,
} from "@/backend/shared/presentation/operation-controller";
import { createContactDto } from "../dto/create-contact";
import { createPurchaseDto } from "../dto/create-purchase";
import { createSaleDto } from "../dto/create-sale";
export const createContact = operationController(
  createContactDto,
  services.commerce.createContact,
  identity,
);
export const createPurchase = operationController(
  createPurchaseDto,
  services.commerce.createPurchase,
  identity,
);
export const createSale = operationController(
  createSaleDto,
  services.commerce.createSale,
  identity,
);
export const listContacts = listController(
  services.commerce.listContacts,
  identity,
);
export const listPurchases = listController(
  services.commerce.listPurchases,
  identity,
);
export const listSales = listController(services.commerce.listSales, identity);
