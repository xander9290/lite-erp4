import "server-only";
import { defineModule } from "@/lib/modules/define";
import { extendModel } from "@/lib/modules/extend";
import { Order } from "@/modules/purchase/models/order";
import { Order as SaleOrder } from "@/modules/sales/models/order";
import { CustomerInvoice } from "./models/customerinvoice";
import { CustomerInvoiceLine } from "./models/customerinvoiceline";
import { CustomerPayment } from "./models/customerpayment";
import { CustomerPaymentLine } from "./models/customerpaymentline";
import { CustomerPaymentStamp } from "./models/customerpaymentstamp";
import { CustomerStamp } from "./models/customerstamp";
import { Stamping } from "./models/stamping";
import { SupplierInvoice } from "./models/supplierinvoice";
import { SupplierInvoiceLine } from "./models/supplierinvoiceline";
import { SupplierPayment } from "./models/supplierpayment";
import { SupplierPaymentLine } from "./models/supplierpaymentline";

const amounts = ["supplierTotal", "subtotal", "taxTotal", "withheldTotal", "total", "difference", "differenceReason", "paidAmount", "balance"];
const customerAmounts = ["subtotal", "taxTotal", "withheldTotal", "total", "paidAmount", "balance"];
const lineAmounts = ["unitPrice", "discount", "taxDetail", "subtotal", "taxAmount", "withheldAmount", "total"];
const invoiceForm = () => import("./views/InvoiceForm"), customerForm = () => import("./views/CustomerInvoiceForm");

/** Facturas de proveedor y pagos; facturas y cobros de cliente. Compras y Ventas no dependen de este módulo. */
export default defineModule({
  id: "invoicing",
  name: "Facturación",
  icon: "receipt",
  depends: ["company", "directory", "product", "purchase", "sales"],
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
      views: { form: () => import("./views/SupplierPaymentForm"), list: () => import("./views/PaymentList") },
    },
    supplierpaymentline: SupplierPaymentLine,
    customerinvoice: {
      model: CustomerInvoice,
      documentTimeoutMs: 15000,
      list: { fields: ["name", "state", "customerId", "orderId", "paymentMode", "invoiceDate", "dueDate", "total", "paidAmount", "balance", "paymentState", "stampState"] },
      defaultScreen: "invoices",
      screens: {
        invoices: { label: "Facturas de cliente", view: "list", views: { list: () => import("./views/CustomerInvoiceList"), form: customerForm } },
        receivables: {
          label: "Cuentas por cobrar", view: "list",
          domain: d => d.all(d.eq("state", "confirmed"), d.neq("paymentState", "paid")),
          views: { list: () => import("./views/ReceivablesList"), form: customerForm },
        },
      },
    },
    customerinvoiceline: CustomerInvoiceLine,
    customerpayment: {
      model: CustomerPayment,
      documentTimeoutMs: 15000,
      list: { fields: ["name", "state", "customerId", "paymentDate", "method", "reference", "amount", "stampState"] },
      views: { form: () => import("./views/CustomerPaymentForm"), list: () => import("./views/CustomerPaymentList") },
    },
    customerpaymentline: CustomerPaymentLine,
    // No group opens it: `lib/stamping.ts` writes it and publishes only the stamped voucher.
    customerstamp: { model: CustomerStamp, list: { fields: ["name", "state", "environment", "sentAt", "uuid", "message"] } },
    customerpaymentstamp: { model: CustomerPaymentStamp, list: { fields: ["name", "state", "environment", "sentAt", "uuid", "message"] } },
    stamping: {
      model: Stamping,
      list: { fields: ["name", "provider", "environment", "legalName", "rfc"] },
      views: { form: () => import("./views/StampingForm") },
    },
  },
  // Only a page in each order: its invoices and the button that starts one.
  extends: {
    "purchase.order": { model: extendModel(Order, Base => class extends Base {}), insertions: { form: () => import("./views/OrderInvoices") } },
    "sales.order": { model: extendModel(SaleOrder, Base => class extends Base {}), insertions: { form: () => import("./views/SaleInvoices") } },
  },
  groups: { admin: "Administrador", auxiliar: "Auxiliar", read: "Consulta" },
  access: [
    { group: "admin", models: ["supplierinvoice", "supplierpayment", "customerinvoice", "customerpayment", "stamping"], perms: "cru" },
    { group: "auxiliar", models: ["supplierinvoice", "supplierpayment", "customerinvoice", "customerpayment"], perms: "cru" },
    { group: "admin", models: ["supplierinvoiceline", "supplierpaymentline", "customerinvoiceline", "customerpaymentline"], perms: "crud" },
    { group: "auxiliar", models: ["supplierinvoiceline", "supplierpaymentline", "customerinvoiceline", "customerpaymentline"], perms: "crud" },
    { group: "read", models: ["supplierinvoice", "supplierinvoiceline", "supplierpayment", "supplierpaymentline", "customerinvoice", "customerinvoiceline", "customerpayment", "customerpaymentline"], perms: "r" },
  ],
  // Consulta follows invoices without seeing amounts, as in purchase orders.
  fieldPolicies: [
    { group: "read", model: "supplierinvoice", fields: amounts, noRead: true },
    { group: "read", model: "supplierinvoiceline", fields: lineAmounts, noRead: true },
    { group: "read", model: "customerinvoice", fields: customerAmounts, noRead: true },
    { group: "read", model: "customerinvoiceline", fields: lineAmounts, noRead: true },
    ...["supplierpayment", "customerpayment"].flatMap(model => [
      { group: "read", model, fields: ["amount", "allocatedTotal"], noRead: true as const },
      { group: "read", model: `${model}line`, fields: ["invoiceBalance", "amount"], noRead: true as const },
    ]),
  ],
  rules: [
    { id: "invoice-company", label: "Facturas y pagos de la sucursal activa", models: ["supplierinvoice", "supplierpayment", "customerinvoice", "customerpayment", "customerstamp", "customerpaymentstamp"], bypassAdmin: false, domain: d => d.eq("companyId", d.company.id) },
    { id: "stamping-matrix", label: "Timbrado de la matriz de la sucursal activa", models: ["stamping"], bypassAdmin: false, domain: d => d.eq("matrixId", d.company.parentId) },
  ],
  menu: {
    Clientes: {
      "Cuentas por cobrar": { model: "customerinvoice", screen: "receivables" },
      "Facturas de cliente": { model: "customerinvoice", screen: "invoices" },
      Cobros: "customerpayment",
    },
    Proveedores: {
      "Cuentas por pagar": { model: "supplierinvoice", screen: "payables" },
      Facturas: { model: "supplierinvoice", screen: "invoices" },
      Pagos: "supplierpayment",
    },
    Configuración: { "Timbrado (SW sapien)": "stamping" },
  },
});
