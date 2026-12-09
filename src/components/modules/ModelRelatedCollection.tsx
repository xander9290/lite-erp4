"use client";

import { useMemo } from "react";
import ModelCollection from "./ModelCollection";
import { modelRelatedList, modelRelationLookup } from "@/lib/modules/actions";
import type { ModelClientConfig } from "@/lib/modules/config";
import type { ListState } from "@/lib/list/types";
import type { ModelLookupRequest } from "@/lib/many2one/model-lookup";

/** Fixed relation source survives sorting, filtering, pagination and shared URLs. */
export default function ModelRelatedCollection({ config, parentModel, parentId, field, label, originHref, originLabel }: {
  config: ModelClientConfig; parentModel: string; parentId: string; field: string;
  label: string; originHref: string; originLabel: string;
}) {
  const source = useMemo(() => ({
    load: (state: ListState) => modelRelatedList(parentModel, field, parentId, state),
    filterLookups: Object.fromEntries(Object.keys(config.lookups).map(lookup => [lookup, (request: ModelLookupRequest) => modelRelationLookup(config.id, lookup, { request, draft: {}, filter: true })])),
  }), [config.id, config.lookups, parentModel, field, parentId]);
  return <ModelCollection config={config} title={label} view="list" create={false} delete={false} source={source}
    recordHref={config.relatedNavigation!.recordHref}
    breadcrumbs={[{ label: "Aplicaciones", href: "/erp" }, { label: originLabel, href: originHref }, { label }]} />;
}
