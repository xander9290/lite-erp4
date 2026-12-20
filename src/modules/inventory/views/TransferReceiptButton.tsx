"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/ui/alerts/Modal";
import FormButton from "@/components/ui/form/FormButton";
import FormLayout from "@/components/ui/form/FormLayout";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import { FormActionsContext, type FormActionParametersRequest } from "@/components/ui/form/formActions";
import { FormModelContext, type FormLineModel } from "@/components/ui/form/modelFields";
import { quantityCell } from "@/modules/product/components/FieldQuantity";
import { Fields } from "@/lib/orm/fields";
import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { InventoryBranchtransferActions as actions } from "@/generated/orm/actions/inventory/InventoryBranchtransfer.actions";

type Row = { productId: string; uomId: string; incomingQuantity: string; receiveQuantity: string };
type Request = { draft?: Record<string, unknown>; errors?: Record<string, string> };
const schema = z.object({ items: z.array(z.object({ productId: z.string(), uomId: z.string(), incomingQuantity: z.string(), receiveQuantity: z.string() })).min(1).max(50) }).superRefine((value, ctx) => {
  let positive = false;
  value.items.forEach((row, index) => {
    try {
      const amount = normalizeDecimal(row.receiveQuantity.trim() || "0", { precision: 24, scale: 6 });
      if (compareDecimals(amount, "0") < 0 || compareDecimals(amount, row.incomingQuantity) > 0) throw new Error("remainder");
      positive ||= compareDecimals(amount, "0") > 0;
    } catch { ctx.addIssue({ code: "custom", path: ["items", index, "receiveQuantity"], message: "Captura una cantidad entre cero y el pendiente, con hasta seis decimales." }); }
  });
  if (!positive) ctx.addIssue({ code: "custom", path: ["items"], message: "Captura al menos una cantidad recibida mayor que cero." });
});

function ReceiptDialog({ request, rows, line, finish }: { request: Request; rows: Row[]; line: FormLineModel; finish: (params: Record<string, unknown> | null) => void }) {
  let previous: { productId: string; quantity: string }[] = [];
  try {
    const saved: unknown = JSON.parse(String(request.draft?.items ?? "[]"));
    if (Array.isArray(saved)) previous = saved.filter((item): item is { productId: string; quantity: string } => Boolean(item && typeof item === "object" && typeof item.productId === "string" && typeof item.quantity === "string"));
  } catch { /* No confirmed quantities yet. */ }
  const methods = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { items: rows.map(row => ({ ...row, receiveQuantity: previous.find(item => item.productId === row.productId)?.quantity ?? "" })) } });
  // These are unsaved parameter rows: create permits editing them, while canCreate=false
  // below prevents adding products. This local model grants no persistence permissions.
  const model = useMemo(() => ({ fields: {}, lines: { items: { ...line, minRows: 1, maxRows: 50, capabilities: { read: true, create: true, write: true, unlink: false },
    fields: { productId: line.fields.productId, uomId: line.fields.uomId, incomingQuantity: line.fields.incomingQuantity, receiveQuantity: Fields.Decimal({ label: "Recibido en esta llegada", precision: 24, scale: 6, min: "0" }) },
  } } }), [line]);
  useEffect(() => { const errors = Object.values(request.errors ?? {}); if (errors.length) methods.setError("root.server", { type: "server", message: errors.join(" ") }); }, [request.errors, methods]);
  return <Modal open title="Registrar diferencias de recepción" size="xl" onClose={() => finish(null)}>
    <FormActionsContext.Provider value={null}>
      <FormLayout methods={methods} model={model} density="compact" contentClassName="flex flex-col gap-3" onSubmit={values => finish({ items: JSON.stringify(values.items.filter(row => compareDecimals(row.receiveQuantity.trim() || "0", "0") > 0).map(row => ({ productId: row.productId, quantity: row.receiveQuantity.trim() }))) })}>
        <p>Indica sólo las cantidades que llegaron. Vacío o cero conserva el pendiente en tránsito. Lo recibido irá a Recepción del almacén destino, sin disponibilidad hasta su revisión.</p>
        <FieldOne2many name="items" label="Productos pendientes" canCreate={false} canDelete={() => false}>
          <FieldOne2many.Column name="productId" readOnly />
          <FieldOne2many.Column name="uomId" readOnly />
          <FieldOne2many.Column name="incomingQuantity" label="Pendiente de recibir" readOnly render={quantityCell} />
          <FieldOne2many.Column name="receiveQuantity" render={quantityCell} />
        </FieldOne2many>
        {methods.formState.errors.root?.server && <p role="alert" className="text-error">{methods.formState.errors.root.server.message}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-soft btn-sm" onClick={() => finish(null)}>Cancelar</button>
          <button type="submit" className="btn btn-primary btn-sm">Confirmar recepción parcial</button>
        </div>
      </FormLayout>
    </FormActionsContext.Provider>
  </Modal>;
}

export default function TransferReceiptButton({ invisible }: { invisible: boolean }) {
  const model = useContext(FormModelContext), line = model?.lines?.lineIds;
  const rows = useWatch({ name: "lineIds" }) as Record<string, unknown>[] | undefined;
  const [request, setRequest] = useState<Request | null>(null);
  const waiter = useRef<((params: Record<string, unknown> | null) => void) | null>(null);
  useEffect(() => () => { waiter.current?.(null); }, []);
  const requestParameters: FormActionParametersRequest = (_action, draft, errors) => new Promise(resolve => { waiter.current = resolve; setRequest({ draft, errors }); });
  function finish(params: Record<string, unknown> | null) { const resolve = waiter.current; waiter.current = null; setRequest(null); resolve?.(params); }
  const readable = line && ["productId", "uomId", "incomingQuantity"].every(name => line.fields[name] && !line.fieldAccess?.[name]?.noRead && !line.fieldAccess?.[name]?.invisible && !line.fields[name].metadata.invisible);
  const pending = (rows ?? []).flatMap(row => {
    if (typeof row.productId !== "string" || typeof row.uomId !== "string" || typeof row.incomingQuantity !== "string") return [];
    try { return compareDecimals(row.incomingQuantity, "0") > 0 ? [{ productId: row.productId, uomId: row.uomId, incomingQuantity: row.incomingQuantity, receiveQuantity: "" }] : []; } catch { return []; }
  });
  return <>
    <FormButton action={actions.recibirLlegada} variant="secondary" invisible={invisible || !readable} disabled={!pending.length} requestParameters={requestParameters} />
    {request && readable && line && <ReceiptDialog request={request} rows={pending} line={line} finish={finish} />}
  </>;
}
