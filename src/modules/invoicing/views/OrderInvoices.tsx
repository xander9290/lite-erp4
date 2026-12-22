"use client";

import { useWatch } from "react-hook-form";
import NotebookPage from "@/components/ui/form/NotebookPage";
import { Inserter } from "@/components/ui/form/insertions/Insertions";
import { loadOrderInvoices } from "../invoice-actions";
import DocumentInvoices from "./DocumentInvoices";

/** Facturación adds its page to the purchase order; Compras does not know about invoices. */
export default function OrderInvoices() {
  const state = useWatch({ name: "state" });
  if (state !== "partial" && state !== "received") return null;
  return (
    <Inserter target="notebook:orderInfo" position="inside">
      <NotebookPage name="invoices" label="Facturas" className="p-2">
        <DocumentInvoices load={loadOrderInvoices} createLabel="Registrar factura" denied="No tienes acceso a las facturas de proveedor." empty="Todavía no hay facturas de esta orden." />
      </NotebookPage>
    </Inserter>
  );
}
