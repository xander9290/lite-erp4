import "server-only";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import type { ModuleGeneration } from "./generate";
import type { GenerationProfile } from "./profile";
import { artifactPlan, writeArtifacts } from "./write";
import { prepareModuleArtifacts } from "./prepare";
import { readInstallationState, sourceHash } from "./installation-state";
import { lookupProjectionPlan } from "./display";
import { relatedProjectionPlan } from "./related";

export function unboundFiles(profile: ModuleGeneration) {
  return Object.fromEntries(profile.models.map(({ model }) => [`${model.name}.store.ts`, `// Generated binding placeholder. Use orm:bind after migration and db:generate.\nimport "server-only";\nimport { unboundRepository } from "@/lib/orm/repository";\nimport type { ${model.name}Values } from "@/generated/orm/apps/${profile.id}/${model.name}.schema";\nexport const ${model.name}Repository = unboundRepository<${model.name}Values>();\n`]));
}

export function repositoryFiles(profile: ModuleGeneration) {
  const files: Record<string, string> = {};
  for (const { model, clientFields } of profile.models) {
    if (Object.keys(model.many2manyFields ?? {}).length) throw new Error("Many2many requiere módulos declarativos; no usa bindings legacy.");
    if (Object.values(model.metadata).some(field => field.sequence)) throw new Error("sequence requiere módulos declarativos, no bindings legacy.");
    const names = Object.keys(model.fields), n = model.name, delegate = n[0].toLowerCase() + n.slice(1);
    if (clientFields.length !== names.length || names.some(name => !clientFields.includes(name))) throw new Error(`${n}: el repositorio inicial requiere publicar todos sus campos. Los contratos parciales requieren un servicio propio.`);
    const decimals = names.filter(name => model.metadata[name].kind === "decimal");
    const decimalValue = (name: string, expression: string) => {
      const field = model.metadata[name];
      return field?.kind === "decimal" ? `decimalFromStorage(${expression}, {precision:${field.precision},scale:${field.scale}})${field.required ? "!" : ""}` : expression;
    };
    const dates = names.filter(name => model.metadata[name].kind === "date");
    const scalarValue = (name: string, expression: string) => model.metadata[name]?.kind === "date" ? `dateFromStorage(${expression})${model.metadata[name].required ? "!" : ""}` : decimalValue(name, expression);
    const dto = names.map(name => `    ${name}: ${model.metadata[name].kind === "datetime" ? model.metadata[name].required ? `record.${name}.toISOString()` : `record.${name}?.toISOString() ?? null` : scalarValue(name, `record.${name}`)},`).join("\n");
    const data = names.map(name => `    ${name}: ${model.metadata[name].kind === "date" ? `dateToStorage(values.${name})${model.metadata[name].required ? "!" : ""}` : model.metadata[name].kind === "datetime" ? model.metadata[name].required ? `new Date(values.${name})` : `values.${name} === null ? null : new Date(values.${name})` : `values.${name}`},`).join("\n");
    const groupFields = ["id", ...names.filter(name => !["date", "datetime"].includes(model.metadata[name].kind)), "createBy"];
    const groupCases = groupFields.map(field => `      case "${field}": return (await tx.${delegate}.groupBy({ by: ["${field}"], where: query.where as Prisma.${n}WhereInput, orderBy: { ${field}: "asc" }, skip: query.skip, take: query.take, _count: { _all: true } })).map(row => ({ value: ${decimalValue(field, `row.${field}`)}, count: row._count._all }));`).join("\n");
    const display = lookupProjectionPlan(profile, { model, clientFields });
    const displayModels = [...new Set(Object.values(display.policy).flatMap(guards => guards.map(guard => guard.model)))];
    const related = relatedProjectionPlan(profile, {model, clientFields});
    const relatedModels = [...new Set(related.flatMap(group => Object.values(group.policy).flatMap(guards => guards.map(guard => guard.model))))];
    const projectionModels = [...new Set([...displayModels, ...relatedModels])];
    const lookupImports = display.paths.length || related.length ? `import { displayLookupSelect } from "@/lib/orm/display";\n${projectionModels.map(name => `import { ${name}Fields as ${name}DisplayFields } from "@/generated/orm/apps/${profile.id}/${name}.schema";`).join("\n")}\n${related.length ? 'import { relatedValues } from "@/lib/orm/related";\nimport { ModelValidationError } from "@/lib/orm/context";\n' : ""}` : "";
    const relatedCode = related.length ? `  async related(tx, field, id) {\n    switch (field) {\n${related.map(group => {
      const targetDelegate = group.target[0].toLowerCase() + group.target.slice(1);
      const guards = Object.entries(group.policy).map(([path, entries]) => `${JSON.stringify(path)}: [${entries.map(guard => `{metadata: ${guard.model}DisplayFields.${guard.field}.metadata${guard.target ? `, target: ${JSON.stringify(guard.target)}` : ""}}`).join(", ")}]`).join(",\n");
      return `      case ${JSON.stringify(group.root)}: {\n        const select = displayLookupSelect(${JSON.stringify(Object.keys(group.policy))}, {${guards}}) as Prisma.${group.target}Select;\n        const row = await tx.${targetDelegate}.findUnique({where:{id}, select});\n        if (!row) throw new ModelValidationError("El registro relacionado ya no está disponible.");\n        return relatedValues(row, ${JSON.stringify(group.outputs)});\n      }`;
    }).join("\n")}\n      default: throw new Error("Campo related no permitido. Actualiza orm:bind.");\n    }\n  },\n` : "";
    const relatedManyCode = related.length ? `  async relatedMany(tx, field, ids, outputs) {\n    if (!ids.length || ids.length > 100 || !outputs.length || outputs.length > 12) throw new Error("Lote related inválido.");\n    switch (field) {\n${related.map(group => {
      const targetDelegate = group.target[0].toLowerCase() + group.target.slice(1);
      const guards = Object.entries(group.policy).map(([path, entries]) => `${JSON.stringify(path)}: [${entries.map(guard => `{metadata: ${guard.model}DisplayFields.${guard.field}.metadata${guard.target ? `, target: ${JSON.stringify(guard.target)}` : ""}}`).join(", ")}]`).join(",\n");
      return `      case ${JSON.stringify(group.root)}: {\n        const allowed = ${JSON.stringify(group.outputs)};\n        if (outputs.some(name => !Object.hasOwn(allowed, name))) throw new Error("Salida related no permitida.");\n        const selected = Object.fromEntries(Object.entries(allowed).filter(([name]) => outputs.includes(name)));\n        const select = displayLookupSelect([...new Set(Object.values(selected))], {${guards}}) as Prisma.${group.target}Select;\n        const rows = await tx.${targetDelegate}.findMany({where:{id:{in:[...new Set(ids)]}}, select:{...select,id:true}});\n        return Object.fromEntries(rows.map(row => [row.id, relatedValues(row, selected)]));\n      }`;
    }).join("\n")}\n      default: throw new Error("Campo related no permitido. Actualiza orm:bind.");\n    }\n  },\n` : "";
    const policy = Object.entries(display.policy).map(([path, guards]) => `      ${JSON.stringify(path)}: [${guards.map(guard => `{ metadata: ${guard.model}DisplayFields.${guard.field}.metadata${guard.target ? `, target: ${JSON.stringify(guard.target)}` : ""} }`).join(", ")}],`).join("\n");
    const displayDecimals = Object.fromEntries(Object.entries(display.policy).flatMap(([path, guards]) => {
      const guard = guards.at(-1);
      const field = guard ? profile.models.find(item => item.model.name === guard.model)?.model.metadata[guard.field] : undefined;
      return field?.kind === "decimal" ? [[path, {precision:field.precision,scale:field.scale}]] : [];
    }));
    if (!display.paths.length) for (const name of decimals) { const field = model.metadata[name]; if (field.kind === "decimal") displayDecimals[name] = {precision:field.precision,scale:field.scale}; }
    const datePaths = display.paths.length ? Object.entries(display.policy).filter(([, guards]) => {
      const guard = guards.at(-1);
      return guard && profile.models.find(item => item.model.name === guard.model)?.model.metadata[guard.field]?.kind === "date";
    }).map(([path]) => path) : dates;
    const decimalLookup = (Object.keys(displayDecimals).length ? `.then(rows => rows.map(row => decimalProjection(row, ${JSON.stringify(displayDecimals)})))` : "") + (datePaths.length ? `.then(rows => rows.map(row => dateProjection(row, ${JSON.stringify(datePaths)})))` : "");
    const lookupCode = display.paths.length
      ? `  lookupPaths: ${JSON.stringify(display.paths)},\n  async lookup(tx, query) {\n    const projection = displayLookupSelect(query.fields, {\n${policy}\n    }) as Prisma.${n}Select;\n    return tx.${delegate}.findMany({ where: query.where as Prisma.${n}WhereInput, select: projection, orderBy: { id: "asc" }, skip: query.skip, take: query.take })${decimalLookup};\n  },\n`
      : `  async lookup(tx, query) {\n    const allowed = new Set(["id", ${names.filter(name => !model.metadata[name].sensitive).map(name => JSON.stringify(name)).join(", ")}]);\n    if (query.fields.some(field => !allowed.has(field))) throw new Error("Campo de presentación no permitido.");\n    const projection = Object.fromEntries(query.fields.map(field => [field, true])) as Prisma.${n}Select;\n    return tx.${delegate}.findMany({ where: query.where as Prisma.${n}WhereInput, select: projection, orderBy: { id: "asc" }, skip: query.skip, take: query.take })${decimalLookup};\n  },\n`;
    files[`${n}.store.ts`] = `// Generated by orm:bind. Customize the model or service, not this adapter.\nimport "server-only";\n${lookupImports}${dates.length || datePaths.length ? `import { ${[...(dates.length ? ["dateFromStorage", "dateToStorage"] : []), ...(datePaths.length ? ["dateProjection"] : [])].join(", ")} } from "@/lib/orm/date";\n` : ""}${decimals.length || Object.keys(displayDecimals).length ? `import { ${[...(decimals.length ? ["decimalFromStorage"] : []), ...(Object.keys(displayDecimals).length ? ["decimalProjection"] : [])].join(", ")} } from "@/lib/orm/decimal";\n` : ""}import type { Prisma } from "@/generated/prisma/client";\nimport type { ModelRepository } from "@/lib/orm/repository";\nimport type { RecordAudit } from "@/lib/orm/audit";\nimport type { ${n}Values } from "@/generated/orm/apps/${profile.id}/${n}.schema";\n\nconst select = { id: true, updatedAt: true, ${names.map(name => `${name}: true`).join(", ")} } satisfies Prisma.${n}Select;\ntype Row = Prisma.${n}GetPayload<{ select: typeof select }>;\nconst auditSelect = { createdAt: true, updatedAt: true, createBy: true, createByUser: { select: { id: true, login: true, name: true, avatarUrl: true } } } satisfies Prisma.${n}Select;\ntype AuditRow = Prisma.${n}GetPayload<{ select: typeof auditSelect }>;\nfunction auditDto(record: AuditRow): RecordAudit {\n  const user = record.createByUser;\n  return { createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString(), createBy: user ? { id: user.id, login: user.login, name: user.name || user.login, avatarUrl: user.avatarUrl ?? null } : null };\n}\nfunction dto(record: Row) {\n  return { id: record.id, revision: record.updatedAt.toISOString(),\n${dto}\n  };\n}\nfunction data(values: ${n}Values) {\n  return {\n${data}\n  } satisfies Prisma.${n}UncheckedCreateInput;\n}\n\nexport const ${n}Repository: ModelRepository<${n}Values> = {\n  async read(tx, id) { const record = await tx.${delegate}.findUnique({ where: { id }, select }); return record ? dto(record) : null; },\n  async audit(tx, id) { const record = await tx.${delegate}.findUnique({ where: { id }, select: auditSelect }); return record ? auditDto(record) : null; },\n  async create(tx, values, actorId) { return dto(await tx.${delegate}.create({ data: { ...data(values), createBy: actorId }, select })); },\n  async update(tx, id, revision, values) {\n    const updatedAt = new Date(Math.max(Date.now(), Date.parse(revision) + 1));\n    return dto(await tx.${delegate}.update({ where: { id, updatedAt: new Date(revision) }, data: { ...data(values), updatedAt }, select }));\n  },\n  async remove(tx, id, revision) { await tx.${delegate}.delete({ where: { id, updatedAt: new Date(revision) }, select: { id: true } }); },\n  count(tx, where) { return tx.${delegate}.count({ where: where as Prisma.${n}WhereInput }); },\n${lookupCode}${relatedCode}${relatedManyCode}  async groups(tx, query) {\n    switch (query.field) {\n${groupCases}\n      default: throw new Error("La columna de agrupación no está habilitada.");\n    }\n  },\n  async list(tx, query) {\n    // Only the server service supplies these whitelisted scalar predicates and order.\n    const order = query.sort === "createByUser.login" ? { createByUser: { login: query.direction } } : query.sort === "createByUser.name" ? { createByUser: { name: query.direction } } : { [query.sort]: query.direction };\n    const args = { where: query.where as Prisma.${n}WhereInput, orderBy: [order as Prisma.${n}OrderByWithRelationInput, ...(query.sort === "id" ? [] : [{ id: "asc" as const }])], skip: query.skip, take: query.take };\n    if (query.audit) {\n      const rows = await tx.${delegate}.findMany({ ...args, select: { ...select, ...auditSelect } });\n      return rows.map(record => ({ ...dto(record), createdAt: record.createdAt.toISOString(), updatedAt: record.updatedAt.toISOString(), createBy: record.createBy, createByUser: record.createByUser ? { id: record.createByUser.id, login: record.createByUser.login, name: record.createByUser.name, avatarUrl: record.createByUser.avatarUrl } : null }));\n    }\n    const rows = await tx.${delegate}.findMany({ ...args, select });\n    return rows.map(dto);\n  },\n};\n`;
  }
  return files;
}

/** Compile explicit delegate calls against the active generated client before writing. No DB access. */
export async function bindRepositories(root: string, profile: GenerationProfile, write = false) {
  const snapshot = await readInstallationState(root), id = profile.module.id;
  const installation = Object.hasOwn(snapshot.state.modules, id) ? snapshot.state.modules[id] : undefined;
  if (!installation) throw new Error("Primero incorpora el esquema con orm:install, revisa la migración y ejecuta db:generate.");
  const artifacts = await prepareModuleArtifacts(root, profile.module, profile.externalOwners);
  if (installation.hash !== sourceHash(artifacts["models.prisma"])) throw new Error("El modelo y el esquema instalado no coinciden. Completa orm:install --update y la migración antes de enlazar.");
  const clientPlan = await artifactPlan(join(root, "src/generated/orm/apps", id), id, artifacts);
  if (clientPlan.changes.some(change => change.name.endsWith(".schema.ts") && change.action !== "unchanged")) throw new Error("Actualiza los artefactos cliente con orm:generate --write antes de enlazar.");
  const directory = join(root, "src/generated/orm/bindings", id);
  const files = repositoryFiles(profile.module);
  const plan = await artifactPlan(directory, `binding-${id}`, files);
  const temporary = await mkdtemp(join(tmpdir(), "lite-erp-bind-"));
  try {
    const inputs: string[] = [];
    for (const [name, content] of Object.entries(files)) { const path = join(temporary, name); await writeFile(path, content); inputs.push(path); }
    const config = join(temporary, "tsconfig.json");
    await writeFile(config, JSON.stringify({ extends: join(root, "tsconfig.json"), compilerOptions: { incremental: false, noEmit: true }, include: inputs, exclude: [] }));
    const result = spawnSync(process.execPath, [join(root, "node_modules/typescript/bin/tsc"), "--project", config, "--noEmit"], { cwd: root, encoding: "utf8", timeout: 60000 });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`El acceso tipado no compila. Ejecuta orm:generate --write y db:generate y revisa el contrato:\n${result.stdout || result.stderr}`);
    if (write) return writeArtifacts(directory, `binding-${id}`, files);
    return plan;
  } finally { await rm(temporary, { recursive: true, force: true }); }
}
