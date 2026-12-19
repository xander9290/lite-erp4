import { Order } from "./models/order";
import { OrderLine } from "./models/orderline";
import { SupplierPrice } from "./models/supplierprice";
import { PurchaseProduct } from "./models/product-guard";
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
    supplierprice: {
      model: SupplierPrice,
      list: { fields: ["supplierId", "productId", "packagingId", "supplierCode", "price", "active"] },
      views: { form: () => import("./views/SupplierPriceForm") },
    },
  },
  extends: { "product.product": PurchaseProduct },
  groups: { admin: "Administrador", auxiliar: "Auxiliar", read: "Consulta" },
  access: [
    { group: "admin", models: ["order"], perms: "cru" },
    { group: "auxiliar", models: ["order"], perms: "cru" },
    { group: "admin", models: ["orderline", "supplierprice"], perms: "crud" },
    { group: "auxiliar", models: ["orderline"], perms: "crud" },
    { group: "auxiliar", models: ["supplierprice"], perms: "cru" },
    { group: "read", models: ["order", "orderline"], perms: "r" },
  ],
  // Consulta follows orders and deliveries without seeing prices.
  fieldPolicies: [
    { group: "read", model: "order", fields: ["subtotal", "taxTotal", "withheldTotal", "total"], noRead: true },
    { group: "read", model: "orderline", fields: priceFields, noRead: true },
  ],
  rules: [
    { id: "order-company", label: "Órdenes de la sucursal activa", models: ["order"], bypassAdmin: false, domain: d => d.eq("companyId", d.company.id) },
    { id: "price-matrix", label: "Precios de la matriz de la sucursal activa", models: ["supplierprice"], bypassAdmin: false, domain: d => d.eq("matrixId", d.company.parentId) },
  ],
  menu: {
    "Órdenes de compra": "order",
    Configuración: { "Precios por proveedor": "supplierprice" },
  },
});
