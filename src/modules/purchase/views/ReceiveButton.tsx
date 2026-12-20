"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/ui/alerts/Modal";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import FieldText from "@/components/ui/form/FieldText";
import FormButton from "@/components/ui/form/FormButton";
import FormLayout from "@/components/ui/form/FormLayout";
import { FormActionsContext, type FormActionParametersRequest } from "@/components/ui/form/formActions";
import { FormModelContext, type FormLineModel } from "@/components/ui/form/modelFields";
import { PurchaseOrderActions as actions } from "@/generated/orm/actions/purchase/PurchaseOrder.actions";
import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { Fields } from "@/lib/orm/fields";
import { quantityCell } from "@/modules/product/components/FieldQuantity";
import { isPositive, pendingQuantity, type Progress } from "../lib/pending";

type Row = { lineId: string; productId: string; uomId: string; pendingQuantity: string; receiveQuantity: string };
type Request = { draft?: Record<string, unknown>; errors?: Record<string, string> };

const row = z.object({ lineId: z.string(), productId: z.string(), uomId: z.string(), pendingQuantity: z.string(), receiveQuantity: z.string() });
const schema = z.object({ document: z.string().trim().max(60, "Máximo 60 caracteres."), items: z.array(row).min(1).max(50) }).superRefine((value, ctx) => {
  let received = false;
  value.items.forEach((item, index) => {
    try {
      const amount = normalizeDecimal(item.receiveQuantity.trim() || "0", { precision: 24, scale: 6 });
      if (compareDecimals(amount, "0") < 0 || compareDecimals(amount, item.pendingQuantity) > 0) throw new Error("pending");
      received ||= compareDecimals(amount, "0") > 0;
    } catch { ctx.addIssue({ code: "custom", path: ["items", index, "receiveQuantity"], message: "Entre cero y lo pendiente." }); }
  });
  if (!received) ctx.addIssue({ code: "custom", path: ["items"], message: "Captura al menos una cantidad recibida." });
});

/** Quantities of a rejected attempt, so the user corrects them instead of typing again. */
function previousQuantities(draft: Request["draft"]): Map<string, string> | null {
  if (!draft) return null;
  try {
    const items = z.array(z.object({ lineId: z.string(), quantity: z.string() })).parse(JSON.parse(String(draft.items)));
    return new Map(items.map(item => [item.lineId, item.quantity]));
  } catch { return null; }
}

function ReceiveDialog({ request, rows, line, finish }: { request: Request; rows: Row[]; line: FormLineModel; finish: (params: Record<string, unknown> | null) => void }) {
  const previous = previousQuantities(request.draft);
  const methods = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      document: String(request.draft?.document ?? ""),
      // Everything pending is proposed: usually the whole order arrives.
      items: rows.map(item => ({ ...item, receiveQuantity: previous ? previous.get(item.lineId) ?? "" : item.pendingQuantity })),
    },
  });
  // Unsaved parameter rows: `create` only allows typing in them and grants no permission.
  const model = useMemo(() => ({
    fields: {},
    lines: { items: {
      ...line, minRows: 1, maxRows: 50, fieldAccess: undefined, capabilities: { read: true, create: true, write: true, unlink: false },
      fields: {
        productId: line.fields.productId, uomId: line.fields.uomId,
        pendingQuantity: Fields.Decimal({ label: "Pendiente", precision: 24, scale: 6 }),
        receiveQuantity: Fields.Decimal({ label: "Llegó", precision: 24, scale: 6, min: "0" }),
      },
    } },
  }), [line]);
  useEffect(() => {
    const errors = Object.values(request.errors ?? {});
    if (errors.length) methods.setError("root.server", { type: "server", message: errors.join(" ") });
  }, [request.errors, methods]);
  const submit = ({ document, items }: z.infer<typeof schema>) => finish({
    document: document || null,
    items: JSON.stringify(items.filter(item => isPositive(item.receiveQuantity.trim())).map(item => ({ lineId: item.lineId, quantity: item.receiveQuantity.trim() }))),
  });
  return (
    <Modal open title="Recibir compra" size="xl" onClose={() => finish(null)}>
      <FormActionsContext.Provider value={null}>
        <FormLayout methods={methods} model={model} density="compact" contentClassName="flex flex-col gap-3" onSubmit={submit}>
          <p className="text-sm">Revisa lo que llegó y corrige sólo las diferencias. Lo que falte seguirá pendiente en la orden. La mercancía entra a Recepción y al confirmar ya no se modifica.</p>
          <div className="max-w-md">
            <FieldText name="document" label="Remisión o factura" maxLength={60} placeholder="Opcional" direction="inline" />
          </div>
          <FieldOne2many name="items" label="" aria-label="Productos por recibir" canCreate={false} canDelete={() => false}>
            <FieldOne2many.Column name="productId" readOnly />
            <FieldOne2many.Column name="uomId" width="14%" readOnly />
            <FieldOne2many.Column name="pendingQuantity" width="16%" align="right" readOnly render={quantityCell} />
            <FieldOne2many.Column name="receiveQuantity" width="18%" align="right" render={quantityCell} />
          </FieldOne2many>
          {methods.formState.errors.root?.server && <p role="alert" className="text-sm text-error">{methods.formState.errors.root.server.message}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-soft btn-sm" onClick={() => finish(null)}>Cancelar</button>
            <button type="submit" className="btn btn-primary btn-sm">Confirmar recepción</button>
          </div>
        </FormLayout>
      </FormActionsContext.Provider>
    </Modal>
  );
}

export default function ReceiveButton({ invisible }: { invisible: boolean }) {
  const line = useContext(FormModelContext)?.lines?.lineIds;
  const lines = useWatch({ name: "lineIds" }) as (Progress & Record<string, unknown>)[] | undefined;
  const [request, setRequest] = useState<Request | null>(null);
  const waiter = useRef<((params: Record<string, unknown> | null) => void) | null>(null);
  useEffect(() => () => { waiter.current?.(null); }, []);
  const requestParameters: FormActionParametersRequest = (_action, draft, errors) => new Promise(resolve => {
    waiter.current = resolve;
    setRequest({ draft, errors });
  });
  function finish(params: Record<string, unknown> | null) {
    const resolve = waiter.current;
    waiter.current = null;
    setRequest(null);
    resolve?.(params);
  }
  const rows = invisible ? [] : (lines ?? []).flatMap(item => {
    const pending = pendingQuantity(item);
    if (!isPositive(pending) || typeof item.id !== "string") return [];
    return [{ lineId: item.id, productId: String(item.productId), uomId: String(item.uomId), pendingQuantity: pending, receiveQuantity: "" }];
  });
  return (
    <>
      <FormButton action={actions.recibir} invisible={invisible || !line} disabled={!rows.length} requestParameters={requestParameters} />
      {request && line && <ReceiveDialog request={request} rows={rows} line={line} finish={finish} />}
    </>
  );
}
