"use client";

import { useContext, useState, useTransition } from "react";
import { useFormContext } from "react-hook-form";
import { ScanBarcode } from "lucide-react";
import { FormModelContext } from "@/components/ui/form/modelFields";
import { formatSignificant } from "@/lib/orm/decimal";
import { addQuantity } from "../lib/pending";
import { purchaseScan } from "../order-actions";

type Row = Record<string, unknown>;
const MAX_LINES = 50;

/**
 * Scanner or keyboard: Enter adds one unit of the code's packaging (or product) to the draft.
 * A repeated code adds to its line instead of repeating it. Saving recalculates everything.
 */
export default function ScanInput() {
  const createRow = useContext(FormModelContext)?.lines?.lineIds?.createRow;
  const { getValues, setValue } = useFormContext();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [busy, start] = useTransition();
  if (!createRow) return null;
  const scan = () => start(async () => {
    const value = code.trim();
    if (!value || busy) return;
    setMessage(null);
    const supplierId = (getValues("supplierId") as string | null) || null;
    const result = await purchaseScan({ supplierId, code: value }).catch(() => ({ ok: false as const, error: "Sin conexión. Intenta nuevamente." }));
    if (!result.ok) { setMessage({ text: result.error, error: true }); return; }
    const found = result.data, rows = (getValues("lineIds") ?? []) as Row[];
    const index = rows.findIndex(row => row.productId === found.productId && ((row.packagingId as string | null) || null) === found.packagingId);
    if (index >= 0) {
      const quantity = addQuantity(rows[index].quantity, "1");
      setValue(`lineIds.${index}.quantity`, quantity, { shouldDirty: true, shouldValidate: true });
      setMessage({ text: `${found.name}: ahora ${formatSignificant(quantity)}`, error: false });
    } else {
      if (rows.length >= MAX_LINES) { setMessage({ text: `La orden admite hasta ${MAX_LINES} productos.`, error: true }); return; }
      setValue("lineIds", [...rows, {
        ...createRow(), productId: found.productId, packagingId: found.packagingId, uomId: found.uomId, quantity: "1",
        packagingQuantity: found.packagingQuantity, taxDetail: found.taxDetail, unitPrice: found.unitPrice ?? "", discount: found.discount,
      }], { shouldDirty: true });
      setMessage({ text: `${found.name} agregado${found.unitPrice ? "" : "; captura su precio"}.`, error: false });
    }
    setCode("");
  });
  return (
    <div className="flex flex-wrap items-center gap-2 px-2 pt-2">
      <label className="input input-sm w-full max-w-xs">
        <ScanBarcode className="size-4 opacity-60" aria-hidden />
        <input type="text" value={code} placeholder="Escanear código o SKU" aria-label="Escanear código de producto o empaque" autoComplete="off"
          readOnly={busy} onChange={event => setCode(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); scan(); } }} />
      </label>
      {message && <span role={message.error ? "alert" : "status"} className={`text-xs ${message.error ? "text-error" : "text-base-content/70"}`}>{message.text}</span>}
    </div>
  );
}
