import "server-only";
import { defineModule } from "@/lib/modules/define";
import { Delivery } from "./models/delivery";
import { Order } from "./models/order";
import { OrderLine } from "./models/orderline";
import { SalesPartner } from "./models/partner-guard";
import { SalesProduct } from "./models/product-guard";
import { PriceList } from "./models/pricelist";
import { SalePrice } from "./models/saleprice";

const orderForm = () => import("./views/OrderForm"), orderList = () => import("./views/OrderList");

/** Pedidos de venta. La salida la registra Inventario; la factura será de Facturación. */
export default defineModule({
  id: "sales",
  name: "Ventas",
  icon: "store",
  depends: ["company", "directory", "product", "inventory"],
  defaultMenuId: "order-orders-list",
  models: {
    order: {
      model: Order,
      documentTimeoutMs: 15000,
      list: { fields: ["name", "state", "customerId", "warehouseId", "salesAgentId", "attendedById", "paymentMode", "validUntil", "expectedDate", "customerReference", "total", "confirmedAt"] },
      defaultScreen: "orders",
      screens: {
        orders: { label: "Pedidos de venta", view: "list", views: { list: orderList, form: orderForm } },
        // Still being negotiated, or waiting for an authorization.
        quotes: { label: "Cotizaciones", view: "list", domain: d => d.in("state", ["draft", "submitted"]), views: { list: orderList, form: orderForm } },
        pending: { label: "Por entregar", view: "list", domain: d => d.in("state", ["confirmed", "partial"]), views: { list: orderList, form: orderForm } },
      },
    },
    orderline: OrderLine,
    delivery: {
      model: Delivery,
      list: { fields: ["name", "deliveredAt", "productId", "quantity", "uomId", "reference"] },
      views: { form: () => import("./views/DeliveryForm") },
    },
    pricelist: PriceList,
    saleprice: {
      model: SalePrice,
      list: { fields: ["productId", "pricelistId", "minQuantity", "price", "active"] },
      views: { form: () => import("./views/SalePriceForm") },
    },
  },
  extends: {
    // Its prices are captured in the product itself, in the page «Venta».
    "product.product": { model: SalesProduct, insertions: { form: () => import("./views/ProductPrices") } },
    "directory.partner": { model: SalesPartner, insertions: { form: () => import("./views/PartnerPriceList"), modal: () => import("./views/PartnerPriceListModal") } },
  },
  groups: { admin: "Administrador", auxiliar: "Auxiliar", read: "Consulta" },
  access: [
    { group: "admin", models: ["order"], perms: "cru" },
    { group: "auxiliar", models: ["order"], perms: "cru" },
    { group: "admin", models: ["orderline", "saleprice", "pricelist"], perms: "crud" },
    { group: "auxiliar", models: ["orderline"], perms: "crud" },
    { group: "auxiliar", models: ["saleprice", "pricelist"], perms: "r" },
    { group: "read", models: ["order", "orderline"], perms: "r" },
    ...["admin", "auxiliar", "read"].map(group => ({ group, models: ["delivery"], perms: "r" as const })),
  ],
  // Consulta follows sales without seeing prices, as in Compras and Facturación.
  fieldPolicies: [
    { group: "read", model: "order", fields: ["subtotal", "taxTotal", "withheldTotal", "total", "paymentTerms", "paymentDays", "creditReason", "collectedAmount", "invoiceBalance"], noRead: true },
    { group: "read", model: "orderline", fields: ["unitPrice", "discount", "taxDetail", "subtotal", "taxAmount", "withheldAmount", "total"], noRead: true },
  ],
  rules: [
    { id: "order-company", label: "Pedidos y entregas de la sucursal activa", models: ["order", "delivery"], bypassAdmin: false, domain: d => d.eq("companyId", d.company.id) },
    { id: "price-matrix", label: "Precios de la matriz de la sucursal activa", models: ["saleprice"], bypassAdmin: false, domain: d => d.eq("matrixId", d.company.parentId) },
  ],
  menu: {
    Ventas: {
      "Pedidos de venta": { model: "order", screen: "orders" },
      Cotizaciones: { model: "order", screen: "quotes" },
      "Por entregar": { model: "order", screen: "pending" },
    },
    // The amounts (saleprice) are captured in each product, so they have no menu of their own.
    Configuración: { "Precios de venta": "pricelist" },
  },
});
