"use client";

import { useWatch } from "react-hook-form";
import { SalesOrderActions as actions } from "@/generated/orm/actions/sales/SalesOrder.actions";
import LineQuantitiesButton, { type PendingRow } from "@/modules/product/components/LineQuantitiesButton";
import { isPositive, remainingQuantity, smallerQuantity } from "@/modules/product/lib/quantities";
import { pendingQuantity, type Progress } from "../lib/pending";
import { saleAvailability } from "../order-actions";

const texts = {
  title: "Entregar pedido", documentLabel: "Guía o quién recibió", quantityLabel: "Entregar", tableLabel: "Productos por entregar",
  confirm: "Confirmar entrega", empty: "Captura al menos una cantidad por entregar.",
  help: "Se propone lo pendiente que alcanza en el almacén; corrige sólo las diferencias. Lo que falte seguirá pendiente en el pedido. Al confirmar, la mercancía sale de existencias y ya no se modifica.",
};

export default function DeliverButton({ invisible }: { invisible: boolean }) {
  const [lines, warehouseId] = useWatch({ name: ["lineIds", "warehouseId"] }) as [(Progress & Record<string, unknown>)[] | undefined, unknown];
  const open = invisible ? [] : (lines ?? []).filter(item => typeof item.id === "string" && isPositive(pendingQuantity(item)));
  const load = async (): Promise<PendingRow[]> => {
    // Fresh stock; without access to it, everything pending is proposed and the server decides.
    const stock = await saleAvailability({ warehouseId, productIds: [...new Set(open.map(item => String(item.productId)))] }).catch(() => null);
    const left: Record<string, string> = { ...stock };
    return open.map(item => {
      const productId = String(item.productId), pending = pendingQuantity(item), free = left[productId];
      const proposal = free === undefined ? pending : smallerQuantity(pending, free);
      // Two lines of one product share its stock.
      if (free !== undefined) left[productId] = remainingQuantity(free, proposal);
      return { lineId: String(item.id), productId, uomId: String(item.uomId), pending, proposal, available: stock?.[productId] ?? null };
    });
  };
  return <LineQuantitiesButton action={actions.entregar} texts={texts} invisible={invisible} disabled={!open.length} load={load} />;
}
