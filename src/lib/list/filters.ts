import { compareDecimals } from "../orm/decimal";
import { calendarDateSchema, dateToStorage } from "../orm/date";
import { listColumnType, listModels, type ListConfig, type ListDataType, type ListFilter, type ListFilterOperator } from "./types";

export const filterOperators: Record<ListDataType, readonly ListFilterOperator[]> = {
  text: ["contains", "eq", "neq", "startsWith", "endsWith", "empty", "notEmpty"],
  decimal: ["eq", "neq", "gt", "gte", "lt", "lte", "between", "empty", "notEmpty"],
  number: ["eq", "neq", "gt", "gte", "lt", "lte", "between", "empty", "notEmpty"],
  integer: ["eq", "neq", "gt", "gte", "lt", "lte", "between", "empty", "notEmpty"],
  date: ["eq", "gt", "gte", "lt", "lte", "between", "empty", "notEmpty"],
  calendar: ["eq", "neq", "gt", "gte", "lt", "lte", "between", "empty", "notEmpty"],
  datetime: ["eq", "gt", "gte", "lt", "lte", "between", "empty", "notEmpty"],
  boolean: ["eq", "empty", "notEmpty"],
};
/** Relation IDs and selections support identity/emptiness, never textual label predicates. */
export function columnFilterOperators(type: ListDataType, selection = false, identity = false): readonly ListFilterOperator[] {
  if (identity) return ["contains"];
  return selection ? ["eq", "neq", "empty", "notEmpty"] : filterOperators[type];
}

export const filterOperatorLabels: Record<ListFilterOperator, string> = {
  contains: "Contiene", eq: "Es igual a", neq: "Es distinto de", startsWith: "Comienza con", endsWith: "Termina con",
  gt: "Mayor que / después de", gte: "Mayor o igual / desde", lt: "Menor que / antes de", lte: "Menor o igual / hasta",
  between: "Entre", empty: "Está vacío", notEmpty: "Tiene valor",
  any: "Tiene alguna de", all: "Tiene todas",
};
/** Many2many (tags) columns: membership and emptiness only. */
export const many2manyFilterOperators: readonly ListFilterOperator[] = ["any", "all", "empty", "notEmpty"];
export const many2manyFilterLabels: Partial<Record<ListFilterOperator, string>> = { empty: "Sin registros", notEmpty: "Con registros" };
/** IDs of an `any`/`all` filter value; the server validates count and access. */
export function many2manyFilterIds(value: string | undefined): string[] {
  return [...new Set((value ?? "").split(",").map(id => id.trim()).filter(Boolean))];
}

export function columnOperatorLabel(type: ListDataType, operator: ListFilterOperator) {
  const temporal: Partial<Record<ListFilterOperator, string>> = { eq: "En", gt: "Después de", gte: "Desde", lt: "Antes de", lte: "Hasta" };
  const numeric: Partial<Record<ListFilterOperator, string>> = { eq: "Igual (=)", neq: "Distinto (≠)", gt: "Mayor que (>)", gte: "Mayor o igual (≥)", lt: "Menor que (<)", lte: "Menor o igual (≤)" };
  return ((type === "calendar" || type === "date" || type === "datetime") ? temporal[operator] : (type === "decimal" || type === "number" || type === "integer") ? numeric[operator] : undefined) ?? filterOperatorLabels[operator];
}

export function isListFilterShape(value: unknown): value is ListFilter {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const filter = value as Record<string, unknown>;
  return typeof filter.field === "string" && filter.field.length > 0 && filter.field.length <= 60 &&
    typeof filter.operator === "string" && Object.hasOwn(filterOperatorLabels, filter.operator) &&
    [filter.value, filter.to].every(value => value === undefined || (typeof value === "string" && value.length <= 120)) &&
    (filter.precision === undefined || filter.precision === "day" || filter.precision === "instant") &&
    (filter.identity === undefined || filter.identity === true) &&
    Object.keys(filter).every(key => ["field", "operator", "value", "to", "precision", "identity"].includes(key));
}

export function filterValueError(type: ListDataType, filter: ListFilter): string | null {
  if (!filterOperators[type].includes(filter.operator)) return "Ese operador no corresponde al tipo de columna.";
  // The schema admits longer values for Many2many ID lists only.
  if ((filter.value?.length ?? 0) > 120 || (filter.to?.length ?? 0) > 120) return "El valor del filtro es demasiado largo.";
  if (filter.operator === "empty" || filter.operator === "notEmpty") return null;
  if (!filter.value?.trim() || filter.value.length > 120) return "Introduce un valor para el filtro.";
  if (type === "text") return null;
  if (type === "boolean") return ["true", "false"].includes(filter.value) ? null : "Selecciona Sí o No.";
  if (type === "calendar") {
    if (filter.precision !== undefined || !calendarDateSchema.safeParse(filter.value).success || (filter.operator === "between" && !calendarDateSchema.safeParse(filter.to).success)) return "Usa fechas YYYY-MM-DD sin hora.";
    return filter.operator === "between" && filter.value > filter.to! ? "La fecha final no puede ser anterior a la inicial." : null;
  }
  if (type === "decimal") {
    try {
      const check = (value: string | undefined) => {
        if (!value || value.length > 120 || !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) || value.replace(/[^0-9]/g, "").length > 76) throw new Error();
        return value;
      };
      const from = check(filter.value);
      return filter.operator === "between" && compareDecimals(from, check(filter.to)) > 0 ? "El mínimo no puede ser mayor que el máximo." : null;
    } catch { return "Introduce decimales con punto y sin exponentes."; }
  }
  if (type === "number" || type === "integer") {
    const values = filter.operator === "between" ? [filter.value, filter.to] : [filter.value];
    if (values.some(value => !value || !/^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value) || !Number.isFinite(Number(value)) || (type === "integer" && !Number.isSafeInteger(Number(value))))) return type === "integer" ? "Introduce números enteros válidos." : "Introduce números válidos.";
    return filter.operator === "between" && Number(filter.value) > Number(filter.to) ? "El mínimo no puede ser mayor que el máximo." : null;
  }
  const isIso = (value?: string) => Boolean(value && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 19) === value.slice(0, 19));
  if (!isIso(filter.value)) return "La fecha debe incluir su hora UTC.";
  if (type === "date" && filter.precision !== "day") return "Elige un día o un rango de días.";
  if (filter.precision !== "day" && filter.precision !== "instant") return "Selecciona la precisión de la fecha.";
  if ((filter.precision === "day" || filter.operator === "between") && !isIso(filter.to)) return "Completa la fecha final.";
  if (filter.to && (filter.precision === "day" ? Date.parse(filter.to) <= Date.parse(filter.value) : Date.parse(filter.to) < Date.parse(filter.value))) return "La fecha final debe ser posterior a la inicial.";
  return null;
}

export function validateListFilters(config: ListConfig, filters: readonly ListFilter[]): string | null {
  if (filters.length > 12 || new Set(filters.map(filter => filter.field)).size !== filters.length) return "Usa un filtro por columna.";
  for (const filter of filters) {
    if (filter.identity) return "Este proveedor no habilita filtros de identidad.";
    const column = config.columns.find(column => column.field === filter.field && column.filterable !== false);
    if (!column || !(listModels[config.model].fields as readonly string[]).includes(filter.field)) return "La columna del filtro no está habilitada.";
    const error = filterValueError(listColumnType(config.model, column), filter);
    if (error) return error;
  }
  return null;
}

function atRelation(parts: string[], predicate: Record<string, unknown>): Record<string, unknown> {
  return parts.reduceRight((inner, part) => ({ [part]: { is: inner } }), predicate);
}

/** Compile a validated scalar predicate; relation paths use Prisma's to-one `is`. */
export function compileColumnFilter(type: ListDataType, filter: ListFilter, nullable = false, optionalRelations: readonly string[] = []): Record<string, unknown> {
  if (filter.identity) throw new Error("El filtro de identidad requiere su política autorizada.");
  const error = filterValueError(type, filter);
  if (error) throw new Error(error);
  const parts = filter.field.split(".");
  const field = parts.pop()!;
  const nest = (value: unknown) => atRelation(parts, { [field]: value });
  if (filter.operator === "empty" || filter.operator === "notEmpty") {
    const empty = [...(nullable ? [nest(null)] : []), ...(type === "text" ? [nest("")] : [])];
    const absent = parts.flatMap((_part, index) => {
      const prefix = parts.slice(0, index + 1).join(".");
      return optionalRelations.includes(prefix) ? [atRelation(parts.slice(0, index), { [parts[index]]: { is: null } })] : [];
    });
    if (filter.operator === "empty") return empty.length || absent.length ? { OR: [...empty, ...absent] } : { id: { in: [] } };
    return { AND: [...(nullable ? [nest({ not: null })] : []), ...(type === "text" ? [nest({ not: "" })] : []), ...(parts.length ? [atRelation(parts, {})] : [])] };
  }
  if (type === "text") {
    const value = ["eq", "neq"].includes(filter.operator) ? filter.value! : filter.value!.replace(/[\\%_]/g, "\\$&");
    const operator = filter.operator === "eq" ? "equals" : filter.operator === "neq" ? "not" : filter.operator;
    return nest({ [operator]: value, mode: "insensitive" });
  }
  if (type === "boolean") return nest(filter.value === "true");
  if (type === "calendar") return nest(filter.operator === "between" ? { gte: dateToStorage(filter.value), lte: dateToStorage(filter.to) } : { [filter.operator === "eq" ? "equals" : filter.operator === "neq" ? "not" : filter.operator]: dateToStorage(filter.value) });
  if (type === "decimal") return nest(filter.operator === "between" ? { gte: filter.value, lte: filter.to } : { [filter.operator === "eq" ? "equals" : filter.operator === "neq" ? "not" : filter.operator]: filter.value });
  if (type === "number" || type === "integer") {
    const value = Number(filter.value);
    return nest(filter.operator === "between" ? { gte: value, lte: Number(filter.to) } : { [filter.operator === "eq" ? "equals" : filter.operator === "neq" ? "not" : filter.operator]: value });
  }
  const start = new Date(filter.value!);
  const end = filter.to ? new Date(filter.to) : start;
  if (filter.precision === "day") {
    const predicate = filter.operator === "eq" || filter.operator === "between" ? { gte: start, lt: end }
      : filter.operator === "gt" ? { gte: end } : filter.operator === "lte" ? { lt: end } : { [filter.operator]: start };
    return nest(predicate);
  }
  return nest(filter.operator === "between" ? { gte: start, lte: end } : { [filter.operator === "eq" ? "equals" : filter.operator]: start });
}

export function compileListFilters(config: ListConfig, filters: readonly ListFilter[]) {
  const error = validateListFilters(config, filters);
  if (error) throw new Error(error);
  const model = listModels[config.model];
  return filters.map(filter => compileColumnFilter(listColumnType(config.model, config.columns.find(column => column.field === filter.field)!), filter, (model.nullableFields as readonly string[]).includes(filter.field), model.optionalRelations));
}
