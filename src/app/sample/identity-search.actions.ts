"use server";

import { listStateSchema } from "@/lib/list/query";
import { modelLookupSchema, type ModelLookupRequest } from "@/lib/many2one/model-lookup";
import type { Many2OneResult } from "@/lib/many2one/types";
import type { ListResult, ListState } from "@/lib/list/types";

// Public fictional data only. Production lists/lookups use the authorized model service.
const rows = [
  { id: "identity-drill", sku: "TAL-001", name: "Taladro eléctrico", active: true },
  { id: "identity-hammer", sku: "MAR-002", name: "Martillo", active: true },
];
const label = (row: typeof rows[number]) => `[${row.sku}] ${row.name}`;
const matches = (row: typeof rows[number], value: string) => [row.sku, row.name].some(text => text.toLocaleLowerCase().includes(value.toLocaleLowerCase()));

export async function sampleIdentityList(input: ListState): Promise<ListResult> {
  const parsed = listStateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Consulta inválida." };
  const state = parsed.data;
  let found = rows.filter(row => matches(row, state.query));
  for (const filter of state.filters) {
    if (!["name", "sku"].includes(filter.field) || filter.operator !== "contains" || !filter.value?.trim() || filter.identity && filter.field !== "name") return { ok: false, error: "La demo admite sólo Contiene en Nombre o SKU." };
    const value = filter.value.toLocaleLowerCase();
    found = found.filter(row => filter.identity ? matches(row, value) : row[filter.field as "name" | "sku"].toLocaleLowerCase().includes(value));
  }
  const page = Math.min(state.page, Math.max(1, Math.ceil(found.length / state.pageSize)));
  return { ok: true, data: { page, pageSize: state.pageSize, total: found.length, rows: found.slice((page - 1) * state.pageSize, page * state.pageSize).map(row => ({ ...row, $displayName: label(row) })) } };
}

export async function sampleIdentityLookup(input: ModelLookupRequest): Promise<Many2OneResult> {
  const parsed = modelLookupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Consulta inválida." };
  const request = parsed.data;
  const found = rows.filter(row => (!request.id || request.id === row.id) && (!request.ids || request.ids.includes(row.id)) && matches(row, request.query.trim()));
  return { ok: true, page: 1, pageSize: request.pageSize, total: found.length, items: found.map(row => ({ value: row.id, label: label(row), record: { id: row.id } })) };
}

export async function sampleUnitCandidates(input: ModelLookupRequest): Promise<Many2OneResult> {
  const request = modelLookupSchema.parse(input);
  const units = [{ id: "unit-live", name: "Pieza (pza)", active: true }, { id: "unit-old", name: "Caja conservada (inactiva)", active: false }];
  const found = units.filter(row => (request.id || request.ids ? true : row.active) && (!request.id || request.id === row.id) && (!request.ids || request.ids.includes(row.id)) && row.name.toLocaleLowerCase().includes(request.query.toLocaleLowerCase()));
  return { ok: true, total: found.length, page: 1, pageSize: request.pageSize, items: found.map(row => ({ value: row.id, label: row.name, record: { id: row.id } })) };
}
