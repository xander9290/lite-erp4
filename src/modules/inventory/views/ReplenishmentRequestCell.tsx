"use client";
import { useState } from "react";
import Modal from "@/components/ui/alerts/Modal";
import { QuantityText } from "@/modules/product/components/FieldQuantity";
import ReplenishmentSnapshot from "./ReplenishmentSnapshot";
export default function ReplenishmentRequestCell({ id, quantity, productId }: { id: string; quantity: unknown; productId: unknown }) {
  const [open, setOpen] = useState(false);
  return <div className="space-y-1"><span><QuantityText value={quantity} productId={productId} /></span><button type="button" className="btn btn-soft btn-xs block" onClick={() => setOpen(true)}>Revisar / Crear solicitud</button>
    {open && <Modal open title="Reabastecimiento y solicitudes" size="md" onClose={() => setOpen(false)}><ReplenishmentSnapshot id={id} productId={productId} /></Modal>}
  </div>;
}
