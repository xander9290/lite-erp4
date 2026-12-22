"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/ui/alerts/Modal";
import FieldDecimal from "@/components/ui/form/FieldDecimal";
import FieldMany2One from "@/components/ui/form/FieldMany2One";
import FieldOne2many, { type One2manyColumn } from "@/components/ui/form/FieldOne2many";
import FormLayout from "@/components/ui/form/FormLayout";
import { FormActionsContext } from "@/components/ui/form/formActions";
import type { ModelLookupRequest } from "@/lib/many2one/model-lookup";
import { modelLookup } from "@/lib/modules/actions";
import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { useUnitDecimals } from "@/modules/product/components/FieldQuantity";
import type { PriceRow } from "../lib/price-options";
import { saveSaleProductPrices } from "../order-actions";

const exact = (value: string) => normalizeDecimal(value, { precision: 24, scale: 6 });
const valid = (value: string, accepts: (sign: number) => boolean) => { try { return accepts(compareDecimals(exact(value), "0")); } catch { return false; } };
const schema = z.object({
  rows: z.array(z.object({
    pricelistId: z.string({ error: "Selecciona un precio de venta." }).min(1, "Selecciona un precio de venta."),
    minQuantity: z.string().refine(value => valid(value, sign => sign > 0), "Captura una cantidad mayor que cero."),
    price: z.string().refine(value => valid(value, sign => sign >= 0), "Captura el precio."),
  })).max(50, "Máximo 50 precios."),
}).superRefine(({ rows }, ctx) => {
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    let key: string;
    try { key = `${row.pricelistId}:${exact(row.minQuantity)}`; } catch { return; }
    if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["rows", index, "minQuantity"], message: "Este precio de venta ya está capturado desde esa cantidad." });
    seen.add(key);
  });
});
type Values = z.infer<typeof schema>;

const model = { fields: {} };
const loadLists = (request: ModelLookupRequest) => modelLookup("sales.pricelist", request);

function MinimumCell({ name, uomId }: { name: `rows.${number}.minQuantity`; uomId: unknown }) {
  return <FieldDecimal<Values> name={name} label="" aria-label="Cantidad mínima" precision={24} scale={6} decimals={useUnitDecimals(uomId)} />;
}

/** The whole table is saved at once: removing a row removes that price. */
export default function ProductPriceDialog({ productId, uomId, prices, onClose }: { productId: string; uomId: unknown; prices: readonly PriceRow[]; onClose: (saved: boolean) => void }) {
  // What was shown when opening: the server refuses to overwrite somebody else's change.
  const [shown] = useState(() => prices.map(({ pricelistId, minQuantity, price }) => ({ pricelistId, minQuantity, price })));
  const methods = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { rows: shown.length ? shown : [{ pricelistId: "", minQuantity: "1", price: "" }] } });
  const saving = methods.formState.isSubmitting;
  const columns: One2manyColumn<Values, "rows">[] = [
    { key: "pricelistId", label: "Precio de venta", render: ({ index }) => <FieldMany2One<Values> name={`rows.${index}.pricelistId`} label="" aria-label="Precio de venta" load={loadLists} clearable={false} /> },
    { key: "minQuantity", label: "Cantidad mínima", width: "24%", align: "right", render: ({ index }) => <MinimumCell name={`rows.${index}.minQuantity`} uomId={uomId} /> },
    { key: "price", label: "Precio fijo", width: "26%", align: "right", render: ({ index }) => <FieldDecimal<Values> name={`rows.${index}.price`} label="" aria-label="Precio fijo" precision={24} scale={6} /> },
  ];
  const submit = async ({ rows }: Values) => {
    const result = await saveSaleProductPrices({ productId, shown, rows }).catch(() => ({ ok: false as const, error: "Sin conexión. No se confirmó el guardado: cierra la ventana y revisa los precios antes de repetirlo." }));
    if (result.ok) onClose(true);
    else methods.setError("root.server", { type: "server", message: result.error });
  };
  const close = () => { if (!saving) onClose(false); };
  return (
    <Modal open title="Precios de venta" size="lg" onClose={close} closeOnBackdrop={false} closeDisabled={saving}>
      <FormActionsContext.Provider value={null}>
        <FormLayout methods={methods} model={model} density="compact" contentClassName="flex flex-col gap-3" onSubmit={submit}>
          <p className="text-sm text-base-content/70">Precios en MXN por unidad, sin impuestos. Cada uno aplica desde su cantidad mínima; el de un empaque se calcula con las unidades que contiene.</p>
          <FieldOne2many<Values, "rows"> name="rows" label="" aria-label="Precios de venta" addLabel="Agregar precio" emptyText="Sin precios." maxRows={50} disabled={saving}
            columns={columns} createRow={() => ({ pricelistId: "", minQuantity: "1", price: "" })} />
          {methods.formState.errors.root?.server && <p role="alert" className="text-sm text-error">{methods.formState.errors.root.server.message}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-soft btn-sm" disabled={saving} onClick={close}>Cancelar</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? "Guardando…" : "Guardar precios"}</button>
          </div>
        </FormLayout>
      </FormActionsContext.Provider>
    </Modal>
  );
}
