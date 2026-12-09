import "server-only";
import { compileListDomain, type ListDomain, type ListDomainContext } from "../orm/domain";
import type { FieldMetadata } from "../orm/fields";
import type { DomainBuilder, DomainExpression } from "../orm/domain-builder";

type RuleDomain = ListDomain | ((context: ListDomainContext & DomainBuilder) => ListDomain | DomainExpression | Promise<ListDomain | DomainExpression>);

export type AccessOperation = "read" | "create" | "write" | "unlink";
export const accessOperations: readonly AccessOperation[] = ["read", "create", "write", "unlink"];
export type AccessPerms = Readonly<Record<AccessOperation, boolean>> & { readonly import?: boolean; readonly export?: boolean };
export const accessPermissionKeys = [...accessOperations, "import", "export"] as const;

/** Manifest declarations (like Odoo's res.groups, ir.model.access and ir.rule). */
export type AccessSpec = {
  /** Minimum field restrictions supplied by the module; stored restrictions may add to them. */
  readonly fieldPolicies?: readonly { readonly group: string; readonly model: string; readonly fields: readonly string[]; readonly noRead?: boolean; readonly noWrite?: boolean; readonly invisible?: boolean; readonly readOnly?: boolean }[];
  /** Local key → label, or `{ label, implies }`; implies takes local keys or `<module>.<group>` ids. */
  readonly groups?: Readonly<Record<string, string | { readonly label: string; readonly implies?: readonly string[] }>>;
  /** Grants per group and model; `perms` is a subset of "crud" (create, read, update=write, delete=unlink). */
  readonly access?: readonly { readonly group: string; readonly models: string | readonly string[]; readonly perms: string; readonly import?: boolean; readonly export?: boolean }[];
  /**
   * Record rules. Without `groups` they apply to everyone (combined with AND);
   * with `groups`, the rules of the user's groups are combined with OR.
   */
  readonly rules?: readonly {
    readonly id: string; readonly label: string; readonly models: string | readonly string[];
    readonly groups?: readonly string[]; readonly operations?: readonly AccessOperation[];
    /** Only global rules may explicitly constrain superusers; omitted preserves their bypass. */
    readonly bypassAdmin?: boolean;
    readonly domain: RuleDomain;
  }[];
};

export type AccessGroup = { readonly id: string; readonly module: string; readonly label: string; readonly implies: readonly string[] };
export type AccessGrant = { readonly group: string; readonly model: string; readonly perms: AccessPerms };
export type AccessRule = {
  readonly id: string; readonly module: string; readonly label: string; readonly models: readonly string[];
  readonly groups?: readonly string[]; readonly operations: readonly AccessOperation[];
  readonly bypassAdmin?: boolean;
  readonly domain: RuleDomain;
};
export type DeclaredFieldPolicy = { readonly groupId: string; readonly model: string; readonly field: string; readonly noRead: boolean; readonly noWrite: boolean; readonly invisible: boolean; readonly readOnly: boolean };
export type ModuleAccess = { readonly groups: readonly AccessGroup[]; readonly grants: readonly AccessGrant[]; readonly rules: readonly AccessRule[]; readonly fieldPolicies?: readonly DeclaredFieldPolicy[] };

const key = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const groupId = (module: string, value: string) => value.includes(".") ? value : `${module}.${value}`;

/** Validate and normalize a module's access declarations to public ids (`<module>.<key>`). */
export function declareAccess(module: string, spec: AccessSpec, models: Readonly<Record<string, Readonly<Record<string, FieldMetadata>>>>, extended: Readonly<Record<string, Readonly<Record<string, FieldMetadata>>>> = {}): ModuleAccess {
  const modelId = (value: string) => {
    if (!Object.hasOwn(models, value)) throw new Error(`${module}: el acceso apunta a un modelo inexistente: ${value}.`);
    return `${module}.${value}`;
  };
  const list = (value: string | readonly string[]) => (typeof value === "string" ? [value] : [...value]);
  const groups = Object.entries(spec.groups ?? {}).map(([name, value]): AccessGroup => {
    if (!key.test(name)) throw new Error(`${module}: clave de grupo inválida: ${name}.`);
    const label = typeof value === "string" ? value : value.label;
    if (typeof label !== "string" || !label.trim()) throw new Error(`${module}.${name}: el grupo necesita una etiqueta.`);
    const implies = typeof value === "string" ? [] : (value.implies ?? []).map(item => groupId(module, item));
    return Object.freeze({ id: `${module}.${name}`, module, label, implies: Object.freeze(implies) });
  });
  const local = new Set(groups.map(group => group.id));
  const known = (id: string) => {
    if (id.startsWith(`${module}.`) && !local.has(id)) throw new Error(`${module}: grupo no declarado: ${id}.`);
    if (!/^[a-z][a-z0-9]*\.[a-z][a-z0-9-]*$/.test(id)) throw new Error(`${module}: identificador de grupo inválido: ${id}.`);
    return id;
  };
  for (const group of groups) for (const implied of group.implies) known(implied);
  const merged = new Map<string, Record<AccessOperation, boolean> & { import?: boolean; export?: boolean }>();
  for (const grant of spec.access ?? []) {
    const group = known(groupId(module, grant.group));
    for (const permission of ["import", "export"] as const) if (grant[permission] !== undefined && typeof grant[permission] !== "boolean") throw new Error(`${module}: ${permission} debe ser booleano.`);
    if (typeof grant.perms !== "string" || !/^[crud]*$/.test(grant.perms) || new Set(grant.perms).size !== grant.perms.length) throw new Error(`${module}: perms usa letras de "crud" sin repetir.`);
    for (const model of list(grant.models).map(modelId)) {
      const current = merged.get(`${group}|${model}`) ?? { read: false, create: false, write: false, unlink: false };
      if (grant.perms.includes("c")) current.create = true;
      if (grant.perms.includes("r")) current.read = true;
      if (grant.perms.includes("u")) current.write = true;
      if (grant.perms.includes("d")) current.unlink = true;
      for (const permission of ["import", "export"] as const) if (grant[permission]) current[permission] = true;
      merged.set(`${group}|${model}`, current);
    }
  }
  const grants = [...merged].map(([pair, perms]) => {
    const [group, model] = pair.split("|");
    return Object.freeze({ group, model, perms: Object.freeze(perms) });
  });
  const ruleIds = new Set<string>();
  const rules = (spec.rules ?? []).map((rule): AccessRule => {
    if (!key.test(rule.id) || ruleIds.has(rule.id)) throw new Error(`${module}: id de regla inválido o duplicado: ${rule.id}.`);
    ruleIds.add(rule.id);
    if (typeof rule.label !== "string" || !rule.label.trim()) throw new Error(`${module}.${rule.id}: la regla necesita una etiqueta.`);
    if (rule.bypassAdmin !== undefined && typeof rule.bypassAdmin !== "boolean" || rule.bypassAdmin === false && rule.groups !== undefined) throw new Error(`${module}.${rule.id}: bypassAdmin:false requiere una regla global sin groups.`);
    const operations = rule.operations ?? accessOperations;
    if (!operations.length || operations.some(operation => !accessOperations.includes(operation))) throw new Error(`${module}.${rule.id}: operaciones inválidas.`);
    const targets = list(rule.models).map(value => Object.hasOwn(extended, value) ? value : modelId(value));
    // Static domains are validated now against every target model; callbacks after session revalidation.
    if (typeof rule.domain !== "function") for (const target of list(rule.models)) compileListDomain(extended[target] ?? models[target], rule.domain);
    return Object.freeze({ id: `${module}.${rule.id}`, module, label: rule.label, models: Object.freeze(targets), operations: Object.freeze([...operations]),
      ...(rule.groups ? { groups: Object.freeze(rule.groups.map(item => known(groupId(module, item)))) } : {}),
      ...(rule.bypassAdmin !== undefined ? { bypassAdmin: rule.bypassAdmin } : {}), domain: rule.domain });
  });
  const fieldPolicies = (spec.fieldPolicies ?? []).flatMap(policy => {
    const group = known(groupId(module, policy.group));
    const model = modelId(policy.model);
    const flags = [policy.noRead, policy.noWrite, policy.invisible, policy.readOnly];
    if (!policy.fields.length || new Set(policy.fields).size !== policy.fields.length || flags.some(value => value !== undefined && typeof value !== "boolean") || !flags.some(Boolean)) throw new Error(`${module}: política de campos inválida.`);
    return policy.fields.map(field => {
      if (!Object.hasOwn(models[policy.model], field) || models[policy.model][field].sensitive) throw new Error(`${model}: campo de política no publicado: ${field}.`);
      return Object.freeze({ groupId: group, model, field, noRead: policy.noRead === true, noWrite: policy.noRead === true || policy.noWrite === true, invisible: policy.invisible === true, readOnly: policy.readOnly === true });
    });
  });
  return Object.freeze({ groups: Object.freeze(groups), grants: Object.freeze(grants), rules: Object.freeze(rules), ...(fieldPolicies.length ? { fieldPolicies: Object.freeze(fieldPolicies) } : {}) });
}

/** Groups that grant `read` on a model in code (used for menu visibility only; the server decides access). */
export function readGroups(access: ModuleAccess, model: string) {
  return access.grants.filter(grant => grant.model === model && grant.perms.read).map(grant => grant.group);
}
