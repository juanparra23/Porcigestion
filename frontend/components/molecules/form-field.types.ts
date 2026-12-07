export type Field = {
  key: string;
  label: string;
  type?:
    | "text"
    | "number"
    | "date"
    | "select"
    | "textarea"
    | "email"
    | "password"
    | "permissions";
  options?: readonly string[];
  source?: string;
  optional?: boolean;
  min?: number;
  integer?: boolean;
  value?: string | number | readonly string[];
  help?: string;
};
export type FormSpec = { title: string; description: string; fields: Field[] };
