import "server-only";
import { defineModule } from "@/lib/modules/define";
import { extendModel } from "@/lib/modules/extend";
import { Order } from "@/modules/purchase/models/order";
import { SupplierInvoice } from "./models/supplierinvoice";
import { SupplierInvoiceLine } from "./models/supplierinvoiceline";

const amounts = ["supplierTotal", "subtotal", "taxTotal", "withheldTotal", "total", "difference", "differenceReason"];
const lineAmounts = ["unitPrice", "discount", "taxDetail", "subtotal", "taxAmount", "withheldAmount", "total"];

/** Facturas de proveedor ahora; facturas de cliente y cobranza después. Compras no depende de este módulo. */
export default defineModule({
  id: "invoicing",
  name: "Facturación",
  icon: "receipt",
  depends: ["company", "directory", "product", "purchase"],
  defaultMenuId: "supplierinvoice-list",
  models: {
    supplierinvoice: {
      model: SupplierInvoice,
      documentTimeoutMs: 15000,
      list: { fields: ["name", "state", "supplierId", "supplierFolio", "orderId", "invoiceDate", "dueDate", "total"] },
      views: { form: () => import("./views/InvoiceForm"), list: () => import("./views/InvoiceList") },
    },
    supplierinvoiceline: SupplierInvoiceLine,
  },
  // Only a page in the purchase order: its invoices and «Registrar factura».
  extends: { "purchase.order": { model: extendModel(Order, Base => class extends Base {}), insertions: { form: () => import("./views/OrderInvoices") } } },
  groups: { admin: "Administrador", auxiliar: "Auxiliar", read: "Consulta" },
  access: [
    { group: "admin", models: ["supplierinvoice"], perms: "cru" },
    { group: "auxiliar", models: ["supplierinvoice"], perms: "cru" },
    { group: "admin", models: ["supplierinvoiceline"], perms: "crud" },
    { group: "auxiliar", models: ["supplierinvoiceline"], perms: "crud" },
    { group: "read", models: ["supplierinvoice", "supplierinvoiceline"], perms: "r" },
  ],
  // Consulta follows invoices without seeing amounts, as in purchase orders.
  fieldPolicies: [
    { group: "read", model: "supplierinvoice", fields: amounts, noRead: true },
    { group: "read", model: "supplierinvoiceline", fields: lineAmounts, noRead: true },
  ],
  rules: [
    { id: "invoice-company", label: "Facturas de la sucursal activa", models: ["supplierinvoice"], bypassAdmin: false, domain: d => d.eq("companyId", d.company.id) },
  ],
  menu: {
    "Facturas de proveedor": "supplierinvoice",
  },
});
