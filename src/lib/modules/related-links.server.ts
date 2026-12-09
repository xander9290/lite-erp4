import "server-only";
import { AccessError } from "../auth/policy";
import { authorizeModel, authorizeModelEntry, readActorElementPolicies } from "../access/engine";
import { prisma } from "../prisma";
import type { ModelActor } from "../orm/context";
import { childCollectionList, getModuleModel, installedModules, modelService } from "./registry";
import { projectElementAccess } from "./element-access";
import { relatedHref, type RelatedLinksResult } from "./related-links";

const firstPage = { query: "", page: 1, pageSize: 1, sort: "id", direction: "asc", filters: [] };

/** Both pages are entered explicitly: relation access must not grant general model entry. */
export async function authorizeRelatedLink(model: string, field: string, parentId: string, actor: ModelActor) {
  const found = getModuleModel(model);
  const relation = found && Object.hasOwn(found.entry.contract.childCollections, field) ? found.entry.contract.childCollections[field] : undefined;
  if (!found || found.module.native || !relation || typeof parentId !== "string" || !parentId.trim() || parentId.length > 100) throw new AccessError("DENIED");
  const all = installedModules().flatMap(module => module.models);
  const target = all.find(entry => entry.contract.name === relation.target);
  if (!target || getModuleModel(target.id)?.module.native) throw new AccessError("DENIED");
  await prisma.$transaction(async tx => {
    await authorizeModelEntry(tx, actor, found.entry.id);
    await authorizeModelEntry(tx, actor, target.id);
    await authorizeModel(tx, actor, found.entry.id, "read");
    await authorizeModel(tx, actor, target.id, "read");
    const policies = await readActorElementPolicies(tx, actor);
    const policy = projectElementAccess(found.entry, policies, all);
    if (!policy.canRead([field]) || policy.fields[field]?.invisible || relation.invisible) throw new AccessError("DENIED");
    if (!projectElementAccess(target, policies, all).canRead([relation.inverse])) throw new AccessError("DENIED");
    if (!await modelService(found.entry.id).transaction.snapshot(tx, actor, parentId)) throw new AccessError("DENIED");
  }, { isolationLevel: "RepeatableRead" });
  const parent = await modelService(found.entry.id).read(prisma, actor, parentId);
  if (!parent.ok) throw new Error("No se pudo leer el registro de origen.");
  return { parent: found.entry, target, relation, label: parent.displayName || "Registro", href: relatedHref(found.entry.route, parentId, field) };
}

/** Only count and (when unique) a navigation URL leave the authorized collection service. */
export async function relatedLinkSummaries(model: string, parentId: string, names: unknown, actor: ModelActor): Promise<RelatedLinksResult> {
  if (!Array.isArray(names) || !names.length || names.length > 16 || names.some(name => typeof name !== "string" || !/^[a-z][A-Za-z0-9]*$/.test(name)) || new Set(names).size !== names.length) return { ok: false, error: "Los accesos relacionados no son válidos." };
  const links = [];
  for (const name of names as string[]) {
    try {
      const source = await authorizeRelatedLink(model, name, parentId, actor);
      const result = await childCollectionList(model, name, parentId, actor, firstPage);
      if (!result.ok) return { ok: false, error: "No se pudieron consultar los accesos relacionados. Reintenta." };
      const count = result.data.total;
      links.push({ name, count, ...(count ? { href: count === 1 ? `${relatedHref(source.parent.route, parentId, name, result.data.rows[0].id)}?from=record` : source.href } : {}) });
    } catch (error) {
      if (error instanceof AccessError && error.code === "DENIED") continue;
      if (error instanceof AccessError && error.code === "UNAUTHENTICATED") throw error;
      return { ok: false, error: "No se pudieron consultar los accesos relacionados. Reintenta." };
    }
  }
  return { ok: true, links };
}

/** A guessed child ID cannot escape the fixed inverse, even if otherwise readable. */
export async function relatedRecordExists(model: string, field: string, parentId: string, recordId: string, actor: ModelActor) {
  const source = await authorizeRelatedLink(model, field, parentId, actor);
  return prisma.$transaction(async tx => {
    const parent = await modelService(source.parent.id).transaction.snapshot(tx, actor, parentId);
    const record = await modelService(source.target.id).transaction.snapshot(tx, actor, recordId);
    return Boolean(parent && record && record[source.relation.inverse] === parentId);
  }, { isolationLevel: "RepeatableRead" });
}
