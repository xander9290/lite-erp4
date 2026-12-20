import { Order } from "./models/order";
import { OrderLine } from "./models/orderline";
import { OrderTerm } from "./models/orderterm";
import { Receipt } from "./models/receipt";
import { SupplierPrice } from "./models/supplierprice";
import { PurchasePartner } from "./models/partner-guard";
import { PurchaseProduct } from "./models/product-guard";
import { PurchaseReplenishment } from "./models/replenishment";
import "server-only";
import { defineModule } from "@/lib/modules/define";

const priceFields = ["unitPrice", "discount", "taxDetail", "subtotal", "taxAmount", "withheldAmount", "total", "unitCost"];

export default defineModule({
  id: "purchase",
  name: "Compras",
  icon: "shopping-cart",
  depends: ["company", "directory", "product", "inventory"],
  defaultMenuId: "order-list",
  models: {
    order: {
      model: Order,
      documentTimeoutMs: 15000,
      list: { fields: ["name", "state", "supplierId", "warehouseId", "expectedDate", "supplierReference", "total", "confirmedAt"] },
      views: { form: () => import("./views/OrderForm"), list: () => import("./views/OrderList") },
    },
    orderline: OrderLine,
    orderterm: OrderTerm,
    receipt: {
      model: Receipt,
      list: { fields: ["name", "receivedAt", "productId", "quantity", "uomId", "supplierDocument"] },
      views: { form: () => import("./views/ReceiptForm") },
    },
    supplierprice: {
      model: SupplierPrice,
      list: { fields: ["supplierId", "productId", "packagingId", "supplierCode", "price", "active"] },
      views: { form: () => import("./views/SupplierPriceForm") },
    },
  },
  extends: { "product.product": PurchaseProduct, "directory.partner": PurchasePartner, "inventory.replenishmentrule": PurchaseReplenishment },
  groups: { admin: "Administrador", auxiliar: "Auxiliar", read: "Consulta" },
  access: [
    { group: "admin", models: ["order"], perms: "cru" },
    { group: "auxiliar", models: ["order"], perms: "cru" },
    { group: "admin", models: ["orderline", "orderterm", "supplierprice"], perms: "crud" },
    { group: "auxiliar", models: ["orderline", "orderterm"], perms: "crud" },
    { group: "auxiliar", models: ["supplierprice"], perms: "cru" },
    { group: "read", models: ["order", "orderline", "orderterm"], perms: "r" },
    ...["admin", "auxiliar", "read"].map(group => ({ group, models: ["receipt"], perms: "r" as const })),
  ],
  // Consulta follows orders and deliveries without seeing prices.
  fieldPolicies: [
    { group: "read", model: "order", fields: ["subtotal", "taxTotal", "withheldTotal", "total", "paymentTerms", "paymentDays", "earlyDiscount", "earlyDays", "minimumOrder"], noRead: true },
    { group: "read", model: "orderline", fields: priceFields, noRead: true },
    { group: "read", model: "orderterm", fields: ["name", "days", "discount", "dueDate", "saving", "amount", "notes"], noRead: true },
  ],
  rules: [
    { id: "order-company", label: "Órdenes y recepciones de la sucursal activa", models: ["order", "receipt"], bypassAdmin: false, domain: d => d.eq("companyId", d.company.id) },
    { id: "price-matrix", label: "Precios de la matriz de la sucursal activa", models: ["supplierprice"], bypassAdmin: false, domain: d => d.eq("matrixId", d.company.parentId) },
  ],
  menu: {
    "Órdenes de compra": "order",
    Configuración: { "Precios por proveedor": "supplierprice" },
  },
});
