/** Serializable domain declarations. No database, React or server-only imports. */
import { ModelValidationError } from "./context";
export type DomainScalar = string | number | boolean | null;
export type DraftReference = { readonly draft: string };
export type RecordReference = { readonly record: "id" };
export type CompanyReference = { readonly company: "id" | "parentId" };
export type DomainRecord = Readonly<{ id?: string; company?: Readonly<{ id: string; parentId?: string }> | null }>;
type Operand = DomainScalar | DraftReference | RecordReference | CompanyReference;
export type DomainExpression<F extends string = string> =
  | { readonly field: F; readonly operator: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "startsWith" | "endsWith"; readonly value: Operand }
  | { readonly field: F; readonly operator: "in" | "notIn"; readonly value: readonly Exclude<DomainScalar, null>[] }
  | { readonly all: readonly DomainExpression<F>[] }
  | { readonly any: readonly DomainExpression<F>[] }
  | { readonly not: DomainExpression<F> };
export type DomainBuilder<F extends string = string> = {
  readonly [K in "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "startsWith" | "endsWith"]: (field: F, value: Operand) => DomainExpression<F>;
} & {
  in(field: F, values: readonly Exclude<DomainScalar, null>[]): DomainExpression<F>;
  notIn(field: F, values: readonly Exclude<DomainScalar, null>[]): DomainExpression<F>;
  all(...nodes: readonly DomainExpression<F>[]): DomainExpression<F>;
  any(...nodes: readonly DomainExpression<F>[]): DomainExpression<F>;
  not(node: DomainExpression<F>): DomainExpression<F>;
  draft(field: string): DraftReference;
  readonly record: { readonly id: RecordReference };
  readonly company: { readonly id: CompanyReference; readonly parentId: CompanyReference };
};
export type RelationDomain = (d: DomainBuilder) => DomainExpression;
const comparisons = Object.fromEntries(["eq", "neq", "gt", "gte", "lt", "lte", "contains", "startsWith", "endsWith", "in", "notIn"].map(operator => [operator, (field: string, value: unknown) => ({ field, operator, value })]));
export const domainBuilder: DomainBuilder = Object.freeze({ ...comparisons,
  all: (...nodes: DomainExpression[]) => ({ all: nodes }),
  any: (...nodes: DomainExpression[]) => ({ any: nodes }),
  not: (node: DomainExpression) => ({ not: node }),
  draft: (field: string) => ({ draft: field }),
  record: Object.freeze({ id: Object.freeze({ record: "id" as const }) }),
  company: Object.freeze({ id: Object.freeze({ company: "id" as const }), parentId: Object.freeze({ company: "parentId" as const }) }),
}) as unknown as DomainBuilder;

/** Narrow field names when a service already knows its record type. */
export function domainBuilderFor<F extends string>(): DomainBuilder<F> { return domainBuilder as DomainBuilder<F>; }

const invalid = () => new Error("Dominio inválido: revisa estructura, campos y dependencias.");
const safeName = (name: unknown): name is string => typeof name === "string" && /^[a-z][A-Za-z0-9]*$/.test(name) && !["constructor", "prototype", "__proto__"].includes(name);

/** Bounded copy: detects cycles, unknown keys, accessors and non-JSON values before serialization. */
export function snapshotDomain(input: unknown): DomainExpression {
  let count = 0;
  function visit(value: unknown, depth: number): DomainExpression {
    if (++count > 100 || depth > 8 || !value || typeof value !== "object" || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value)) || Object.values(Object.getOwnPropertyDescriptors(value)).some(p => p.get || p.set)) throw invalid();
    const node = value as Record<string, unknown>, keys = Object.keys(node);
    for (const key of ["all", "any", "not"] as const) if (Object.hasOwn(node, key)) {
      if (keys.length !== 1) throw invalid();
      if (key === "not") return Object.freeze({ not: visit(node.not, depth + 1) });
      if (!Array.isArray(node[key]) || node[key].length > 100) throw invalid();
      return Object.freeze({ [key]: Object.freeze(node[key].map(child => visit(child, depth + 1))) }) as DomainExpression;
    }
    if (keys.length !== 3 || !keys.every(key => ["field", "operator", "value"].includes(key)) || !safeName(node.field) || typeof node.operator !== "string" || !Object.hasOwn(comparisons, node.operator)) throw invalid();
    const scalar = (v: unknown) => v === null || typeof v === "string" && v.length <= 16000 || typeof v === "boolean" || typeof v === "number" && Number.isFinite(v);
    let operand: unknown = node.value;
    if (["in", "notIn"].includes(node.operator)) {
      if (!Array.isArray(operand) || operand.length > 100 || operand.some(v => v === null || !scalar(v))) throw invalid();
      operand = Object.freeze([...operand]);
    } else if (!scalar(operand)) {
      if (!operand || typeof operand !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(operand)) || Object.keys(operand).length !== 1 || Object.values(Object.getOwnPropertyDescriptors(operand)).some(p => p.get || p.set)) throw invalid();
      if (Object.hasOwn(operand, "draft") && safeName((operand as DraftReference).draft)) operand = Object.freeze({ draft: (operand as DraftReference).draft });
      else if (Object.hasOwn(operand, "record") && (operand as RecordReference).record === "id" && node.field === "id" && ["eq", "neq"].includes(node.operator)) operand = Object.freeze({ record: "id" });
      else if (Object.hasOwn(operand, "company") && ["id", "parentId"].includes((operand as CompanyReference).company) && ["eq", "neq"].includes(node.operator)) operand = Object.freeze({ company: (operand as CompanyReference).company });
      else throw invalid();
    }
    return Object.freeze({ field: node.field, operator: node.operator, value: operand }) as DomainExpression;
  }
  return visit(input, 1);
}

export function declareRelationDomain(source: RelationDomain | undefined): DomainExpression | undefined {
  if (source === undefined) return undefined;
  if (typeof source !== "function") throw invalid();
  return snapshotDomain(source(domainBuilder));
}

export function domainDependencies(expression: DomainExpression): readonly string[] {
  const result = new Set<string>();
  const walk = (node: DomainExpression): void => {
    if ("all" in node) node.all.forEach(walk);
    else if ("any" in node) node.any.forEach(walk);
    else if ("not" in node) walk(node.not);
    else if (node.value && !Array.isArray(node.value) && typeof node.value === "object" && "draft" in node.value) result.add(node.value.draft);
  };
  walk(expression);
  return Object.freeze([...result]);
}

export function domainUsesRecordId(expression: DomainExpression): boolean {
  if ("all" in expression) return expression.all.some(domainUsesRecordId);
  if ("any" in expression) return expression.any.some(domainUsesRecordId);
  if ("not" in expression) return domainUsesRecordId(expression.not);
  return Boolean(expression.value && !Array.isArray(expression.value) && typeof expression.value === "object" && "record" in expression.value);
}

/** Missing dependencies disable the whole domain, including OR/NOT branches. */
export function resolveDomain(expression: DomainExpression, values: Readonly<Record<string, unknown>>, record: DomainRecord = {}): DomainExpression {
  // Resolve company before simplifying missing draft values: OR/NOT may never erase this requirement.
  if (domainUsesCompany(expression) && !record.company?.id) throw new ModelValidationError("Selecciona una empresa.");
  if (domainDependencies(expression).some(name => !Object.hasOwn(values, name) || values[name] === null || values[name] === undefined || values[name] === "")) return { any: [] };
  const walk = (node: DomainExpression): DomainExpression => {
    if ("all" in node) return { all: node.all.map(walk) };
    if ("any" in node) return { any: node.any.map(walk) };
    if ("not" in node) return { not: walk(node.not) };
    if (node.value && !Array.isArray(node.value) && typeof node.value === "object" && "company" in node.value) {
      const value = record.company![node.value.company];
      if (!value) throw new ModelValidationError("Selecciona una sucursal con matriz.");
      return { ...node, value } as DomainExpression;
    }
    if (node.value && !Array.isArray(node.value) && typeof node.value === "object" && "draft" in node.value) return { ...node, value: values[node.value.draft] } as DomainExpression;
    if (node.value && !Array.isArray(node.value) && typeof node.value === "object" && "record" in node.value) {
      if (!record.id) return node.operator === "neq" ? { all: [] } : { any: [] };
      return { ...node, value: record.id } as DomainExpression;
    }
    return node;
  };
  return walk(expression);
}

export function domainUsesCompany(expression: DomainExpression): boolean {
  if ("all" in expression) return expression.all.some(domainUsesCompany);
  if ("any" in expression) return expression.any.some(domainUsesCompany);
  if ("not" in expression) return domainUsesCompany(expression.not);
  return Boolean(expression.value && !Array.isArray(expression.value) && typeof expression.value === "object" && "company" in expression.value);
}
