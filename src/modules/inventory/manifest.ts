import { Operation } from "./models/operation";
import { OperationLine } from "./models/operationline";
import { Stock } from "./models/stock";
import { Valuation } from "./models/valuation";
import { Movement } from "./models/movement";
import { InventoryProduct, InventoryUom, InventoryCompany } from "./models/catalog-guards";
import { OperationType } from "./models/operationtype";
import { Location } from "./models/location";
import { Warehouse } from "./models/warehouse";
import "server-only";
import { defineModule } from "@/lib/modules/define";

export default defineModule({
  id: "inventory",
  name: "Inventario",
  icon: "circle-pile",
  depends: ["company", "product"],
  models: {
    warehouse: {
      model: Warehouse,
      defaultScreen: "warehouses",
      screens: {
        warehouses: {
          label: "Almacenes",
          views: { form: () => import("./views/WarehouseForm"), list: () => import("./views/WarehouseList") },
          domain: (d) => d.eq("companyId", d.company.id),
        },
      },
    },

    location: Location,

    operationtype: OperationType,
    operation: { model: Operation, documentTimeoutMs: 15000, views: { form: () => import("./views/OperationForm"), list: () => import("./views/OperationList") } },
    operationline: OperationLine,
    stock: { model: Stock, views: { form: () => import("./views/LedgerForm"), list: () => import("./views/StockList") } },
    valuation: { model: Valuation, views: { form: () => import("./views/LedgerForm"), list: () => import("./views/ValuationList") } },
    movement: { model: Movement, views: { form: () => import("./views/LedgerForm"), list: () => import("./views/MovementList") } },
  },
  extends: { "product.product": InventoryProduct, "product.uom": InventoryUom, "company.company": InventoryCompany },
  groups: {
    admin: "Administrador",
    auxiliar: "Auxiliar",
    read: "Consulta",
  },
  access: [
    { group: "admin", models: ["warehouse", "location", "operationtype"], perms: "crud" },
    { group: "auxiliar", models: ["warehouse", "location", "operationtype"], perms: "cru" },
    { group: "read", models: ["warehouse", "location", "operationtype"], perms: "r" },
    { group: "admin", models: ["operation"], perms: "cru" },
    { group: "auxiliar", models: ["operation"], perms: "cru" },
    { group: "admin", models: ["operationline"], perms: "crud" },
    { group: "auxiliar", models: ["operationline"], perms: "crud" },
    { group: "read", models: ["operation", "operationline"], perms: "r" },
    ...["admin", "auxiliar", "read"].map(group => ({ group, models: ["stock", "movement"], perms: "r" })),
    ...["admin", "auxiliar"].map(group => ({ group, models: ["valuation"], perms: "r" })),
  ],
  fieldPolicies: [
    { group: "read", model: "operationline", fields: ["inputUnitCost", "costReason"], noRead: true },
    { group: "read", model: "movement", fields: ["unitCost", "value", "valuationId"], noRead: true },
    { group: "read", model: "valuation", fields: ["quantity", "value", "posting", "averageCost"], noRead: true },
    ...["admin", "auxiliar", "read"].map(group => ({ group, model: "movement", fields: ["posting"], noRead: true })),
    ...["admin", "auxiliar"].map(group => ({ group, model: "valuation", fields: ["quantity", "value", "posting"], noRead: true })),
  ],
  rules: [
    {
      id: "warehouse-company",
      label: "Almacenes de la empresa activa",
      models: ["warehouse", "location", "operationtype", "operation", "stock", "movement"],
      bypassAdmin: false,
      domain: (d) => d.eq("companyId", d.company.id),
    },
    { id: "valuation-matrix", label: "Costo de la matriz de la sucursal activa", models: ["valuation"], bypassAdmin: false, domain: d => d.eq("matrixId", d.company.parentId) },
  ],
  menu: {
    Operaciones: "operation",
    Existencias: "stock",
    Movimientos: "movement",
    "Costo promedio": "valuation",
    Alamacenes: {
      model: "warehouse",
      screen: "warehouses",
    },
    Ubicaciones: "location",
    "Tipos de operación": "operationtype",
  },
});
