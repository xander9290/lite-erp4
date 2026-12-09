/** Route state names an existing relation; it never supplies a domain. */
export type RelatedPath = { parentId: string; field: string; recordId?: string };
export type RelatedLink = { name: string; count: number; href?: string };
export type RelatedLinksResult = { ok: true; links: readonly RelatedLink[] } | { ok: false; error: string };

export function relatedPath(path: readonly string[]): RelatedPath | null {
  if ((path.length !== 3 && path.length !== 4) || path[1] !== "related") return null;
  const [parentId, , field, recordId] = path;
  if (!parentId?.trim() || parentId === "nuevo" || parentId.length > 100 || !/^[a-z][A-Za-z0-9]*$/.test(field)
    || (recordId !== undefined && (!recordId.trim() || recordId.length > 100 || recordId === "nuevo"))) return null;
  return { parentId, field, ...(recordId ? { recordId } : {}) };
}

export function relatedHref(route: string, parentId: string, field: string, recordId?: string) {
  return `${route}/${encodeURIComponent(parentId)}/related/${encodeURIComponent(field)}${recordId ? `/${encodeURIComponent(recordId)}` : ""}`;
}
