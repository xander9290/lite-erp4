import "server-only";
import { defineModule } from "@/lib/modules/define";
import { extendModel } from "@/lib/modules/extend";
import { Order } from "@/modules/purchase/models/order";
import { SupplierInvoice } from "./models/supplierinvoice";
import { SupplierInvoiceLine } from "./models/supplierinvoiceline";
import { SupplierPayment } from "./models/supplierpayment";
import { SupplierPaymentLine } from "./models/supplierpaymentline";

const amounts = ["supplierTotal", "subtotal", "taxTotal", "withheldTotal", "total", "difference", "differenceReason", "paidAmount", "balance"];
const lineAmounts = ["unitPrice", "discount", "taxDetail", "subtotal", "taxAmount", "withheldAmount", "total"];
const invoiceForm = () => import("./views/InvoiceForm");

/** Facturas de proveedor ahora; facturas de cliente y cobranza después. Compras no depende de este módulo. */
export default defineModule({
  id: "invoicing",
  name: "Facturación",
  icon: "receipt",
  depends: ["company", "directory", "product", "purchase"],
  defaultMenuId: "supplierinvoice-payables-list",
  models: {
    supplierinvoice: {
      model: SupplierInvoice,
      documentTimeoutMs: 15000,
      list: { fields: ["name", "state", "supplierId", "supplierFolio", "orderId", "invoiceDate", "dueDate", "total", "supplierTotal", "paidAmount", "balance", "paymentState"] },
      defaultScreen: "invoices",
      screens: {
        invoices: { label: "Facturas de proveedor", view: "list", views: { list: () => import("./views/InvoiceList"), form: invoiceForm } },
        // What is still owed: confirmed and not fully paid.
        payables: {
          label: "Cuentas por pagar", view: "list",
          domain: d => d.all(d.eq("state", "confirmed"), d.neq("paymentState", "paid")),
          views: { list: () => import("./views/PayablesList"), form: invoiceForm },
        },
      },
    },
    supplierinvoiceline: SupplierInvoiceLine,
    supplierpayment: {
      model: SupplierPayment,
      documentTimeoutMs: 15000,
      list: { fields: ["name", "state", "supplierId", "paymentDate", "method", "reference", "amount"] },
      views: { form: () => import("./views/PaymentForm"), list: () => import("./views/PaymentList") },
    },
    supplierpaymentline: SupplierPaymentLine,
  },
  // Only a page in the purchase order: its invoices and «Registrar factura».
  extends: { "purchase.order": { model: extendModel(Order, Base => class extends Base {}), insertions: { form: () => import("./views/OrderInvoices") } } },
  groups: { admin: "Administrador", auxiliar: "Auxiliar", read: "Consulta" },
  access: [
    { group: "admin", models: ["supplierinvoice", "supplierpayment"], perms: "cru" },
    { group: "auxiliar", models: ["supplierinvoice", "supplierpayment"], perms: "cru" },
    { group: "admin", models: ["supplierinvoiceline", "supplierpaymentline"], perms: "crud" },
    { group: "auxiliar", models: ["supplierinvoiceline", "supplierpaymentline"], perms: "crud" },
    { group: "read", models: ["supplierinvoice", "supplierinvoiceline", "supplierpayment", "supplierpaymentline"], perms: "r" },
  ],
  // Consulta follows invoices without seeing amounts, as in purchase orders.
  fieldPolicies: [
    { group: "read", model: "supplierinvoice", fields: amounts, noRead: true },
    { group: "read", model: "supplierinvoiceline", fields: lineAmounts, noRead: true },
    { group: "read", model: "supplierpayment", fields: ["amount", "allocatedTotal"], noRead: true },
    { group: "read", model: "supplierpaymentline", fields: ["invoiceBalance", "amount"], noRead: true },
  ],
  rules: [
    { id: "invoice-company", label: "Facturas y pagos de la sucursal activa", models: ["supplierinvoice", "supplierpayment"], bypassAdmin: false, domain: d => d.eq("companyId", d.company.id) },
  ],
  menu: {
    Proveedores: {
      "Cuentas por pagar": { model: "supplierinvoice", screen: "payables" },
      Facturas: { model: "supplierinvoice", screen: "invoices" },
      Pagos: "supplierpayment",
    },
  },
});
