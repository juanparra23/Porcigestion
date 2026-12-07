import { z } from "zod";
export const operationRequestSchema = z
  .object({
    requestId: z.uuid(),
    payload: z.record(z.string(), z.unknown()),
  })
  .strict();
export type OperationRequestDto<T> = { requestId: string; payload: T };
export type OperationResultDto = { id?: string; duplicate?: boolean };
export const pageQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(25),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .strict()
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "El inicio del periodo debe ser anterior al final.",
    path: ["from"],
  });
export type PageQueryDto = z.output<typeof pageQuerySchema>;
export type PageResultDto<T> = {
  data: T[];
  pagination: { page: number; pageSize: number; total: number; pages: number };
};
