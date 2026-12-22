"use client";

import { useEffect, useState } from "react";
import { useWatch } from "react-hook-form";
import FieldDecimal, { type FieldDecimalProps } from "@/components/ui/form/FieldDecimal";
import type { One2manyCellContext } from "@/components/ui/form/FieldOne2many";
import type { ListColumn, ListRecord } from "@/lib/list/types";
import { formatSignificant } from "@/lib/orm/decimal";
import { unitDecimals } from "../unit-actions";

type Source = "uomId" | "productId";
type Pending = { source: Source; id: string; resolve: (decimals: number | null) => void };
const lifetime = 5 * 60_000, batch = 500;
const cache = new Map<string, { at: number; decimals: Promise<number | null> }>();
let pending: Pending[] = [];

/** One request for everything asked in the same render: a list page may show many products. */
async function flush() {
  const items = pending;
  pending = [];
  for (let start = 0; start < items.length; start += batch) {
    const chunk = items.slice(start, start + batch);
    const idsOf = (source: Source) => chunk.filter(item => item.source === source).map(item => item.id);
    const result = await unitDecimals({ uomIds: idsOf("uomId"), productIds: idsOf("productId") }).catch(() => null);
    for (const { source, id, resolve } of chunk) resolve(result?.[source === "uomId" ? "uoms" : "products"][id] ?? null);
  }
}

function loadDecimals(source: Source, id: string) {
  const key = `${source}:${id}`, saved = cache.get(key);
  if (saved && Date.now() - saved.at < lifetime) return saved.decimals;
  const decimals = new Promise<number | null>(resolve => {
    if (!pending.length) setTimeout(() => void flush(), 0);
    pending.push({ source, id, resolve });
  });
  cache.set(key, { at: Date.now(), decimals });
  void decimals.then(value => { if (value === null) cache.delete(key); });
  return decimals;
}

/** Decimals of a unit, or of a product's unit; 0 while unknown, which never hides significant digits. */
export function useUnitDecimals(id: unknown, source: Source = "uomId"): number {
  const [loaded, setLoaded] = useState<{ key: string; decimals: number } | null>(null);
  const key = typeof id === "string" && id ? `${source}:${id}` : "";
  useEffect(() => {
    if (!key) return;
    let current = true;
    void loadDecimals(source, key.slice(source.length + 1)).then(decimals => {
      if (current && decimals !== null) setLoaded({ key, decimals });
    });
    return () => { current = false; };
  }, [key, source]);
  return loaded?.key === key ? loaded.decimals : 0;
}

/** Quantity shown with the decimals of its unit: none for pieces, three for grams of a kilo. */
export default function FieldQuantity({ unit, product, ...props }: FieldDecimalProps & ({ unit: string; product?: never } | { product: string; unit?: never })) {
  const id = useWatch({ name: unit ?? product ?? "" });
  return <FieldDecimal {...props} decimals={useUnitDecimals(id, unit ? "uomId" : "productId")} />;
}

/** `render` of a FieldOne2many.Column whose line has `uomId`. */
export const quantityCell = ({ cellProps, fieldName }: One2manyCellContext) => <FieldQuantity {...cellProps} unit={fieldName("uomId")} />;

/** Readonly quantity with the decimals of its unit. */
export function QuantityText({ value, uomId, productId }: { value: unknown; uomId?: unknown; productId?: unknown }) {
  const decimals = useUnitDecimals(uomId ?? productId, uomId ? "uomId" : "productId");
  return <>{typeof value === "string" && value ? formatSignificant(value, decimals) : "—"}</>;
}

/** `renderCell` of a list whose records have `productId`; other columns keep their format. */
export const quantityColumns = (...fields: string[]) => function renderQuantity(record: ListRecord, column: ListColumn) {
  return fields.includes(column.field) ? <QuantityText value={record[column.field]} productId={record.productId} /> : undefined;
};
