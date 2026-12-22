"use client";

import { useWatch } from "react-hook-form";
import { PurchaseOrderActions as actions } from "@/generated/orm/actions/purchase/PurchaseOrder.actions";
import LineQuantitiesButton, { type PendingRow } from "@/modules/product/components/LineQuantitiesButton";
import { isPositive, pendingQuantity, type Progress } from "../lib/pending";

const texts = {
  title: "Recibir compra", documentLabel: "Remisión o factura", quantityLabel: "Llegó", tableLabel: "Productos por recibir",
  confirm: "Confirmar recepción", empty: "Captura al menos una cantidad recibida.",
  help: "Revisa lo que llegó y corrige sólo las diferencias. Lo que falte seguirá pendiente en la orden. La mercancía entra a Recepción y al confirmar ya no se modifica.",
};

/** Everything pending is proposed: usually the whole order arrives. */
export default function ReceiveButton({ invisible }: { invisible: boolean }) {
  const lines = useWatch({ name: "lineIds" }) as (Progress & Record<string, unknown>)[] | undefined;
  const rows = invisible ? [] : (lines ?? []).flatMap((item): PendingRow[] => {
    const pending = pendingQuantity(item);
    return isPositive(pending) && typeof item.id === "string" ? [{ lineId: item.id, productId: String(item.productId), uomId: String(item.uomId), pending, proposal: pending }] : [];
  });
  return <LineQuantitiesButton action={actions.recibir} texts={texts} invisible={invisible} disabled={!rows.length} load={() => rows} />;
}
