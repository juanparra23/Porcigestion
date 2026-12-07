export type Numeric = number | string;
export type Actor = { id: string; email: string };
export const round = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;
export const dateOnly = (value: string | Date) =>
  value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10);
