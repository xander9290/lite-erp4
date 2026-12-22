"use client";

import { useWatch } from "react-hook-form";
import NotebookPage from "@/components/ui/form/NotebookPage";
import { Inserter } from "@/components/ui/form/insertions/Insertions";
import { loadSaleInvoices } from "../invoice-actions";
import DocumentInvoices from "./DocumentInvoices";

/** Facturación adds its page to the sales order; Ventas does not know about invoices. */
export default function SaleInvoices() {
  const state = useWatch({ name: "state" });
  if (state !== "partial" && state !== "delivered") return null;
  return (
    <Inserter target="notebook:orderInfo" position="inside">
      <NotebookPage name="invoices" label="Facturas" className="p-2">
        <DocumentInvoices load={loadSaleInvoices} createLabel="Crear factura" denied="No tienes acceso a las facturas de cliente." empty="Todavía no hay facturas de este pedido." />
      </NotebookPage>
    </Inserter>
  );
}
