import { TransferRequest } from "./models/transferrequest";
import { TransferRequestLine } from "./models/transferrequestline";
import { Operation } from "./models/operation";
import { OperationLine } from "./models/operationline";
import { Stock } from "./models/stock";
import { Valuation } from "./models/valuation";
import { Movement } from "./models/movement";
import { InventoryProduct, InventoryUom, InventoryCompany } from "./models/catalog-guards";
import { OperationType } from "./models/operationtype";
import { Location } from "./models/location";
import { Warehouse } from "./models/warehouse";
import { BranchTransfer } from "./models/branchtransfer";
import { BranchTransferLine } from "./models/branchtransferline";
import { TransitResolution } from "./models/transitresolution";
import { ValueAdjustment } from "./models/valueadjustment";
import { StockReturn } from "./models/stockreturn";
import { ReplenishmentRule } from "./models/replenishmentrule";
import { StorageRule } from "./models/storagerule";
import { ReceivingAllocation } from "./models/receivingallocation";
import { operationColumns } from "./lib/operation-columns";
import "server-only";
import { defineModule } from "@/lib/modules/define";

export default defineModule({
  id: "inventory",
  name: "Inventario",
  icon: "circle-pile",
  depends: ["company", "product"],
  defaultMenuId: "stock-list",
  models: {
    transferrequest: { model: TransferRequest, documentTimeoutMs: 15000, list: { fields: ["name", "state", "requesterName", "supplierName", "requiredDate", "reference", "decisionReason"] }, views: { form: () => import("./views/TransferRequestForm"), list: () => import("./views/TransferRequestList") } },
    transferrequestline: TransferRequestLine,
    replenishmentrule: { model: ReplenishmentRule, list: { fields: ["companyId", "warehouseId", "productId", "minimumQuantity", "maximumQuantity", "supplyMethod", "sourceWarehouseId", "active", "availableQuantity", "incomingQuantity", "suggestedQuantity", "suggestionStatus"] }, defaultScreen: "rules", screens: {
      rules: { label: "Reglas de reabastecimiento", views: { form: () => import("./views/ReplenishmentRuleForm"), list: () => import("./views/ReplenishmentRulesList") } },
      suggestions: { label: "Sugerencias de reabastecimiento", domain: d => d.eq("active", true), views: { form: () => import("./views/ReplenishmentRuleForm"), list: () => import("./views/ReplenishmentList") } },
    } },
    storagerule: { model: StorageRule, views: { form: () => import("./views/StorageRuleForm") } },
    receivingallocation: ReceivingAllocation,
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

    location: { model: Location, views: { form: () => import("./views/CatalogForm") } },
    valueadjustment: { model: ValueAdjustment, views: { form: () => import("./views/ValueAdjustmentForm"), list: () => import("./views/ValueAdjustmentList") } },
    stockreturn: { model: StockReturn, views: { form: () => import("./views/StockReturnForm"), list: () => import("./views/StockReturnList") } },
    branchtransfer: { model: BranchTransfer, documentTimeoutMs: 15000, views: { form: () => import("./views/BranchTransferForm"), list: () => import("./views/BranchTransferList") } },
    branchtransferline: BranchTransferLine,
    transitresolution: { model: TransitResolution, views: { form: () => import("./views/TransitResolutionForm"), list: () => import("./views/TransitResolutionList") }, list: { fields: ["name", "type", "state", "transferId", "productId", "quantity", "scheduledDate", "returnedQuantity", "pendingQuantity", "reason"] } },

    operationtype: { model: OperationType, views: { form: () => import("./views/CatalogForm") } },
    operation: { model: Operation, documentTimeoutMs: 15000, list: { fields: [...operationColumns.map(column => column.field), "sourceLocationId", "destinationLocationId"] }, views: { form: () => import("./views/OperationForm"), list: () => import("./views/OperationList") } },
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
    ...["admin", "auxiliar"].map(group => ({ group, models: ["transferrequest"], perms: "cru" as const })),
    ...["admin", "auxiliar"].map(group => ({ group, models: ["transferrequestline"], perms: "crud" as const })),
    { group: "read", models: ["transferrequest", "transferrequestline"], perms: "r" },
    { group: "admin", models: ["replenishmentrule"], perms: "crud" },
    { group: "auxiliar", models: ["replenishmentrule"], perms: "r" },
    { group: "admin", models: ["storagerule"], perms: "crud" },
    ...["auxiliar", "read"].map(group => ({ group, models: ["storagerule"], perms: "r" as const })),
    ...["admin", "auxiliar", "read"].map(group => ({ group, models: ["receivingallocation"], perms: "r" as const })),
    ...["admin", "auxiliar"].map(group => ({ group, models: ["valueadjustment"], perms: "cru" as const })),
    ...["admin", "auxiliar"].map(group => ({ group, models: ["stockreturn"], perms: "cru" as const })),
    { group: "read", models: ["stockreturn"], perms: "r" },
    ...["admin", "auxiliar"].map(group => ({ group, models: ["branchtransfer"], perms: "cru" as const })),
    ...["admin", "auxiliar"].map(group => ({ group, models: ["branchtransferline"], perms: "crud" as const })),
    { group: "read", models: ["branchtransfer", "branchtransferline"], perms: "r" },
    ...["admin", "auxiliar"].map(group => ({ group, models: ["transitresolution"], perms: "cru" as const })),
    { group: "read", models: ["transitresolution"], perms: "r" },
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
    { id: "request-participant", label: "Solicitudes de las dos sucursales participantes", models: ["transferrequest"], bypassAdmin: false, domain: d => d.all(d.eq("matrixId", d.company.parentId), d.any(d.eq("companyId", d.company.id), d.all(d.eq("supplierCompanyId", d.company.id), d.neq("submittedAt", null)))) },
    { id: "resolution-participant", label: "Resoluciones de los dos participantes", models: ["transitresolution"], bypassAdmin: false,
      domain: d => d.all(d.eq("matrixId", d.company.parentId), d.any(d.eq("companyId", d.company.id), d.eq("destinationCompanyId", d.company.id)), d.any(d.eq("ownerCompanyId", d.company.id), d.in("state", ["scheduled", "confirmed"]))) },
    { id: "transfer-participant", label: "Traslados de la sucursal participante", models: ["branchtransfer"], bypassAdmin: false,
      domain: d => d.all(d.eq("matrixId", d.company.parentId), d.any(d.eq("companyId", d.company.id), d.all(d.eq("destinationCompanyId", d.company.id), d.any(d.in("state", ["scheduled", "transit", "completed"]), d.neq("requestId", null))))) },
    {
      id: "warehouse-company",
      label: "Almacenes de la empresa activa",
      models: ["warehouse", "location", "operationtype", "operation", "stock", "movement", "stockreturn", "valueadjustment", "storagerule", "receivingallocation", "replenishmentrule"],
      bypassAdmin: false,
      domain: (d) => d.eq("companyId", d.company.id),
    },
    { id: "valuation-matrix", label: "Costo de la matriz de la sucursal activa", models: ["valuation"], bypassAdmin: false, domain: d => d.eq("matrixId", d.company.parentId) },
  ],
  menu: {
    Operaciones: {
      "Solicitudes de traspaso": "transferrequest",
      "Documentos de inventario": "operation",
      "Traslados entre sucursales": "branchtransfer",
      Devoluciones: "stockreturn",
      "Resoluciones de tránsito": "transitresolution",
    },
    Consultas: {
      Existencias: "stock",
      "Sugerencias de reabastecimiento": { model: "replenishmentrule", screen: "suggestions" },
      Movimientos: "movement",
    },
    Valoración: {
      "Costo promedio": "valuation",
      "Correcciones de valor": "valueadjustment",
    },
    Configuración: {
      Almacenes: { model: "warehouse", screen: "warehouses" },
      Ubicaciones: "location",
      "Reglas de almacenamiento": "storagerule",
      Reabastecimiento: { model: "replenishmentrule", screen: "rules" },
      "Tipos de operación": "operationtype",
    },
  },
});
