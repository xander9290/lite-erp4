import "server-only";
import type { FieldMetadata } from "./fields";

/** Explicit SQL search inputs, independent of a JavaScript label formatter. */
export function identitySearchFields(metadata: Readonly<Record<string, FieldMetadata>>, fields: readonly string[] | undefined): readonly string[] | undefined {
  if (fields === undefined) return undefined;
  if (!Array.isArray(fields) || !fields.length || fields.length > 6 || new Set(fields).size !== fields.length || fields.some(name => {
    const field = Object.hasOwn(metadata, name) ? metadata[name] : undefined;
    return !field || field.kind !== "text" || field.sensitive || field.writeOnly || field.related || field.compute || field.readOnly || field.searchable === false || field.list === false;
  })) throw new Error("identitySearchFields requiere entre 1 y 6 campos Text locales, públicos, persistentes y consultables, sin repetir.");
  return Object.freeze([...fields]);
}

export function assertIdentitySearchPolicy(fields: readonly string[] | undefined, published: readonly string[], search: readonly string[]) {
  if (fields && (fields.some(field => !published.includes(field)) || fields.length !== search.length || fields.some(field => !search.includes(field)))) {
    throw new Error("La búsqueda general y el lookup deben usar los mismos identitySearchFields publicados.");
  }
}
