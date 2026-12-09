export const listModels = {
  user: { fields: ["id", "login", "name", "email", "phone", "lastLogin", "active", "isAdmin", "createdAt"], searchFields: ["login", "name", "email", "phone"], defaultSort: "login", fieldTypes: { id: "text", login: "text", name: "text", email: "text", phone: "text", lastLogin: "datetime", active: "boolean", isAdmin: "boolean", createdAt: "datetime" }, nullableFields: ["lastLogin", "email", "phone"], optionalRelations: [] },
} as const;

export type ListModel = keyof typeof listModels;
export type ListDataType = "text" | "decimal" | "number" | "integer" | "calendar" | "date" | "datetime" | "boolean";
/** `any`/`all`: Many2many columns; value is a comma-separated list of IDs (1–10). */
export type ListFilterOperator = "contains" | "eq" | "neq" | "startsWith" | "endsWith" | "gt" | "gte" | "lt" | "lte" | "between" | "empty" | "notEmpty" | "any" | "all";
export type ListFilter = { field: string; operator: ListFilterOperator; value?: string; to?: string; precision?: "day" | "instant"; identity?: true };
export type BadgeColor = "primary" | "secondary" | "accent" | "info" | "success" | "warning" | "error" | "neutral";
export type ListColumn = {
  field: string;
  label: string;
  /** Use the server record label; defaults to true for name/id. False preserves the field value. */
  displayName?: boolean;
  /** Server-published identity filter. Only contains is supported; no field names from the browser. */
  identityFilter?: boolean;
  /** `tags`: Many2many column; IDs in the row, labels in `$labels` (resolved by the server). */
  widget?: "partner" | "image" | "many2one" | "badge" | "tags";
  /** Selection value → theme color. Badge background with widget badge; text color without a widget. */
  colors?: Readonly<Record<string, BadgeColor>>;
  options?: readonly { value: string; label: string }[];
  imageSize?: "sm" | "md" | "lg";
  imageShape?: "rounded" | "squared";
  avatarField?: string;
  sortable?: boolean;
  filterable?: boolean;
  /** Explicit opt-in; the server must also authorize this scalar field. */
  groupable?: boolean;
  type?: ListDataType;
  align?: "left" | "center" | "right";
  format?: "text" | "decimal" | "number" | "currency" | "date" | "datetime" | "boolean";
  currency?: string;
  decimals?: number;
};

/** Presentation options are bounded, and never choose another field or remote resource. */
export function validImageColumnOptions(column: ListColumn): boolean {
  return (column.imageSize === undefined || (column.widget === "image" && ["sm", "md", "lg"].includes(column.imageSize))) &&
    (column.imageShape === undefined || (column.widget === "image" && ["rounded", "squared"].includes(column.imageShape)));
}
export type ListConfig = {
  model: ListModel;
  columns: readonly ListColumn[];
  searchFields: readonly string[];
  defaultSort?: { field: string; direction: "asc" | "desc" };
};
/** Custom sources supply their own authorized server action; this is presentation metadata. */
export type ListViewConfig = Omit<ListConfig, "model"> & { model: string };
export type ListGroupValue = string | number | boolean | null;
export type ListState = { query: string; page: number; pageSize: number; sort: string; direction: "asc" | "desc"; filters: ListFilter[]; invalidFilters?: boolean; groupBy?: string[]; groupPath?: ListGroupValue[] };
export type ListValue = string | number | boolean | null | ListValue[] | { [key: string]: ListValue };
export type ListRecord = { id: string; [key: string]: ListValue } & { $displayName?: string };
export type ListGroup = { value: ListGroupValue; count: number; label?: string };
export type ListPage = { rows: ListRecord[]; total: number; page: number; pageSize: number; groups?: ListGroup[]; groupField?: string; hasMoreGroups?: boolean };
export type ListResult = { ok: true; data: ListPage } | { ok: false; error: string };

const partnerWidgets: Record<ListModel, Readonly<Record<string, string>>> = {
  user: { "name": "avatarUrl" },
};

/** Auxiliary avatar paths are whitelisted separately from searchable/sortable fields. */
export function listPartnerAvatarField(model: string, column: ListColumn): string | null {
  if (column.widget !== "partner") return null;
  const fields = Object.hasOwn(partnerWidgets, model) ? partnerWidgets[model as ListModel] : {};
  const path = Object.hasOwn(fields, column.field) ? fields[column.field] : null;
  return path && (column.avatarField === undefined || column.avatarField === path) ? path : null;
}

export function listColumnType(model: string, column: ListColumn): ListDataType {
  const types = Object.hasOwn(listModels, model) ? listModels[model as ListModel].fieldTypes as Record<string, ListDataType> : {};
  return column.type ?? (Object.hasOwn(types, column.field) ? types[column.field] : "text");
}

export function listDisplayColumn(model: string, column: ListColumn): ListColumn {
  const type = listColumnType(model, column);
  const avatarField = listPartnerAvatarField(model, column);
  return { ...column, ...(avatarField ? { avatarField } : {}), format: column.format ?? (type === "integer" ? "number" : type === "calendar" ? "date" : type), ...(type === "integer" && column.decimals === undefined ? { decimals: 0 } : {}) };
}

export function readListValue(record: ListRecord, path: string): ListValue {
  let value: ListValue = record;
  for (const part of path.split(".")) {
    if (!value || typeof value !== "object" || Array.isArray(value) || !Object.hasOwn(value, part)) return null;
    value = value[part];
  }
  return value;
}

/** Presentation only: the stored scalar remains available through readListValue. */
export function readListDisplayValue(record: ListRecord, column: ListColumn): ListValue {
  const identity = (column.field === "name" || column.field === "id") && !column.options && (!column.type || column.type === "text") && (!column.format || column.format === "text");
  if (column.widget !== "image" && column.displayName !== false && (column.displayName || identity) && typeof record.$displayName === "string" && record.$displayName.trim()) return record.$displayName;
  const value = readListValue(record, column.field);
  if (column.widget !== "many2one" || value === null || value === "") return value;
  const labels = Object.hasOwn(record, "$labels") ? record.$labels : null;
  const label = labels && typeof labels === "object" && !Array.isArray(labels) && Object.hasOwn(labels, column.field) ? labels[column.field] : null;
  return label && typeof label === "object" && !Array.isArray(label) && label.value === value && typeof label.label === "string" ? label.label : "";
}

/** A record's server label is presentation metadata, never its identity. */
export function recordDisplayName(record: ListRecord, fallback?: string): string {
  const label = typeof record.$displayName === "string" ? record.$displayName.trim() : "";
  return label || (typeof record.name === "string" ? record.name.trim() : "") || fallback?.trim() || record.id;
}
