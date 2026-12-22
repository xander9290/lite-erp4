"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Modal from "@/components/ui/alerts/Modal";
import FieldOne2many from "@/components/ui/form/FieldOne2many";
import FieldText from "@/components/ui/form/FieldText";
import FormButton, { type FormButtonProps } from "@/components/ui/form/FormButton";
import FormLayout from "@/components/ui/form/FormLayout";
import { FormActionsContext, type FormActionParametersRequest } from "@/components/ui/form/formActions";
import { FormModelContext, type FormLineModel } from "@/components/ui/form/modelFields";
import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { Fields } from "@/lib/orm/fields";
import { isPositive } from "../lib/quantities";
import { quantityCell } from "./FieldQuantity";

/** What an order line still waits for. `proposal` is what usually moves; `available` is only informative. */
export type PendingRow = Readonly<{ lineId: string; productId: string; uomId: string; pending: string; proposal: string; available?: string | null }>;
export type LineQuantitiesTexts = Readonly<{ title: string; help: string; documentLabel: string; quantityLabel: string; confirm: string; empty: string; tableLabel: string }>;
type Request = { draft?: Record<string, unknown>; errors?: Record<string, string> };

const row = z.object({ lineId: z.string(), productId: z.string(), uomId: z.string(), availableQuantity: z.string().nullable(), pendingQuantity: z.string(), moveQuantity: z.string() });
const schemaFor = (empty: string) => z.object({ document: z.string().trim().max(60, "Máximo 60 caracteres."), items: z.array(row).min(1).max(50) }).superRefine((value, ctx) => {
  let moved = false;
  value.items.forEach((item, index) => {
    try {
      const amount = normalizeDecimal(item.moveQuantity.trim() || "0", { precision: 24, scale: 6 });
      if (compareDecimals(amount, "0") < 0 || compareDecimals(amount, item.pendingQuantity) > 0) throw new Error("pending");
      moved ||= compareDecimals(amount, "0") > 0;
    } catch { ctx.addIssue({ code: "custom", path: ["items", index, "moveQuantity"], message: "Entre cero y lo pendiente." }); }
  });
  if (!moved) ctx.addIssue({ code: "custom", path: ["items"], message: empty });
});
type Values = z.infer<ReturnType<typeof schemaFor>>;

/** Quantities of a rejected attempt, so the user corrects them instead of typing again. */
function previousQuantities(draft: Request["draft"]): Map<string, string> | null {
  if (!draft) return null;
  try {
    const items = z.array(z.object({ lineId: z.string(), quantity: z.string() })).parse(JSON.parse(String(draft.items)));
    return new Map(items.map(item => [item.lineId, item.quantity]));
  } catch { return null; }
}

function LineQuantitiesDialog({ request, rows, texts, line, finish }: { request: Request; rows: readonly PendingRow[]; texts: LineQuantitiesTexts; line: FormLineModel; finish: (params: Record<string, unknown> | null) => void }) {
  const previous = previousQuantities(request.draft);
  const methods = useForm<Values>({
    resolver: zodResolver(schemaFor(texts.empty)),
    defaultValues: {
      document: String(request.draft?.document ?? ""),
      items: rows.map(({ lineId, productId, uomId, pending, proposal, available }) => ({
        lineId, productId, uomId, pendingQuantity: pending, availableQuantity: available ?? null, moveQuantity: previous ? previous.get(lineId) ?? "" : proposal,
      })),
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
        availableQuantity: Fields.Decimal({ label: "Disponible", precision: 24, scale: 6 }),
        moveQuantity: Fields.Decimal({ label: texts.quantityLabel, precision: 24, scale: 6, min: "0" }),
      },
    } },
  }), [line, texts.quantityLabel]);
  useEffect(() => {
    const errors = Object.values(request.errors ?? {});
    if (errors.length) methods.setError("root.server", { type: "server", message: errors.join(" ") });
  }, [request.errors, methods]);
  const submit = ({ document, items }: Values) => finish({
    document: document || null,
    items: JSON.stringify(items.filter(item => isPositive(item.moveQuantity.trim())).map(item => ({ lineId: item.lineId, quantity: item.moveQuantity.trim() }))),
  });
  return (
    <Modal open title={texts.title} size="xl" onClose={() => finish(null)}>
      <FormActionsContext.Provider value={null}>
        <FormLayout methods={methods} model={model} density="compact" contentClassName="flex flex-col gap-3" onSubmit={submit}>
          <p className="text-sm">{texts.help}</p>
          <div className="max-w-md">
            <FieldText name="document" label={texts.documentLabel} maxLength={60} placeholder="Opcional" direction="inline" />
          </div>
          <FieldOne2many name="items" label="" aria-label={texts.tableLabel} canCreate={false} canDelete={() => false}>
            <FieldOne2many.Column name="productId" readOnly />
            <FieldOne2many.Column name="uomId" width="14%" readOnly />
            <FieldOne2many.Column name="availableQuantity" width="16%" align="right" readOnly invisible={rows.every(item => item.available === undefined)} render={quantityCell} />
            <FieldOne2many.Column name="pendingQuantity" width="16%" align="right" readOnly render={quantityCell} />
            <FieldOne2many.Column name="moveQuantity" width="18%" align="right" render={quantityCell} />
          </FieldOne2many>
          {methods.formState.errors.root?.server && <p role="alert" className="text-sm text-error">{methods.formState.errors.root.server.message}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-soft btn-sm" onClick={() => finish(null)}>Cancelar</button>
            <button type="submit" className="btn btn-primary btn-sm">{texts.confirm}</button>
          </div>
        </FormLayout>
      </FormActionsContext.Provider>
    </Modal>
  );
}

/**
 * Asks how much of each pending line moves before running `action`, whose parameters are `items` and
 * `document`. `load` runs when the dialog opens, so it can consult fresh data.
 */
export default function LineQuantitiesButton({ action, texts, invisible, disabled, load }: { action: FormButtonProps["action"]; texts: LineQuantitiesTexts; invisible: boolean; disabled: boolean; load: () => readonly PendingRow[] | Promise<readonly PendingRow[]> }) {
  const line = useContext(FormModelContext)?.lines?.lineIds;
  const [dialog, setDialog] = useState<{ request: Request; rows: readonly PendingRow[] } | null>(null);
  const waiter = useRef<((params: Record<string, unknown> | null) => void) | null>(null);
  useEffect(() => () => { waiter.current?.(null); }, []);
  const requestParameters: FormActionParametersRequest = (_action, draft, errors) => new Promise(resolve => {
    waiter.current = resolve;
    void Promise.resolve(load()).then(rows => { if (waiter.current === resolve) setDialog({ request: { draft, errors }, rows }); }, () => finish(null));
  });
  function finish(params: Record<string, unknown> | null) {
    const resolve = waiter.current;
    waiter.current = null;
    setDialog(null);
    resolve?.(params);
  }
  return (
    <>
      <FormButton action={action} invisible={invisible || !line} disabled={disabled} requestParameters={requestParameters} />
      {dialog && line && <LineQuantitiesDialog request={dialog.request} rows={dialog.rows} texts={texts} line={line} finish={finish} />}
    </>
  );
}
