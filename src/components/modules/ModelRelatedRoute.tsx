import "server-only";
import { notFound, redirect } from "next/navigation";
import { AccessError } from "@/lib/auth/policy";
import { getCurrentAccessUser } from "@/lib/access/current";
import { authorizeRelatedLink, relatedRecordExists } from "@/lib/modules/related-links.server";
import type { RelatedPath } from "@/lib/modules/related-links";
import { modelClientConfig } from "@/lib/modules/registry";
import { modelFormContent } from "./ModelFormSlots";
import ModelRelatedCollection from "./ModelRelatedCollection";

export default async function ModelRelatedRoute({ modelId, relation, from }: { modelId: string; relation: RelatedPath; from?: unknown }) {
  const actor = await getCurrentAccessUser();
  if (!actor) redirect("/auth");
  let source;
  try {
    source = await authorizeRelatedLink(modelId, relation.field, relation.parentId, actor);
    if (relation.recordId && !await relatedRecordExists(modelId, relation.field, relation.parentId, relation.recordId, actor)) notFound();
  } catch (error) {
    if (error instanceof AccessError) { if (error.code === "UNAUTHENTICATED") redirect("/auth"); notFound(); }
    throw error;
  }
  const { parent, target, relation: metadata, label, href } = source;
  const originHref = `${parent.route}/${encodeURIComponent(relation.parentId)}`;
  const config = {
    ...modelClientConfig(target.id, actor),
    relatedNavigation: { returnHref: relation.recordId && from !== "record" ? href : originHref, returnLabel: relation.recordId && from !== "record" ? metadata.label ?? target.label : label, recordHref: `${href}/{id}` },
  };
  if (relation.recordId) return modelFormContent(target, config, relation.recordId);
  return <ModelRelatedCollection config={config} parentModel={parent.id} parentId={relation.parentId} field={relation.field}
    label={metadata.label ?? target.label} originHref={originHref} originLabel={label} />;
}
