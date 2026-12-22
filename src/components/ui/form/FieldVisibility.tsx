"use client";

import { createContext, useContext, type ReactNode } from "react";
import { FormModelContext, lineField } from "./modelFields";
import { InsertionAnchor } from "./insertions/Insertions";

const FieldVisibilityContext = createContext(false);
export const useFieldInvisible = () => useContext(FieldVisibilityContext);

/** Keep controls mounted: visibility must not unregister, clear or disable their values. */
export default function FieldVisibility({ name, invisible, anchor = true, children }: { name?: string; invisible?: boolean; anchor?: boolean; children: ReactNode }) {
  const model = useContext(FormModelContext);
  const inherited = useFieldInvisible();
  const owner = name ? lineField(model, name) : undefined;
  const policy = owner ? (owner.line?.fieldAccess ?? model?.fieldAccess)?.[owner.key] : undefined;
  const line = owner?.line?.fields[owner.key]?.metadata;
  const metadata = name ? (model?.fields[name] ?? model?.readFields?.[name])?.metadata ?? line : undefined;
  const hidden = inherited || policy?.invisible || (invisible ?? metadata?.invisible ?? false);
  // No-read fields are absent from RHF and the DOM; ordinary invisible fields stay mounted.
  if (policy?.noRead) return null;
  // Top-level fields are insertion anchors (`field:<name>`); line cells (dotted names) are not.
  // `anchor={false}`: a second presentation of the same field, such as the title of the record.
  return <InsertionAnchor target={anchor && name && !name.includes(".") ? `field:${name}` : undefined}>
    <FieldVisibilityContext.Provider value={hidden}>
      <div hidden={hidden} className={hidden ? "hidden!" : "contents"}>{children}</div>
    </FieldVisibilityContext.Provider>
  </InsertionAnchor>;
}
