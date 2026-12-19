"use client";
import { useState } from "react";
import Modal from "@/components/ui/alerts/Modal";
import ReplenishmentSnapshot from "./ReplenishmentSnapshot";
export default function ReplenishmentRequestCell({ id, quantity }: { id: string; quantity: string }) {
  const [open, setOpen] = useState(false);
  return <div className="space-y-1"><span>{quantity}</span><button type="button" className="btn btn-soft btn-xs block" onClick={() => setOpen(true)}>Revisar / Crear solicitud</button>
    {open && <Modal open title="Reabastecimiento y solicitudes" size="md" onClose={() => setOpen(false)}><ReplenishmentSnapshot id={id} /></Modal>}
  </div>;
}
