import "server-only";
import { Fields, Model, ModelValidationError, onchange, type ModelContext, type ReactionContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { assertStep, quantity } from "../lib/arithmetic";
import { countDifference } from "../lib/count-values";

const comparable = ["productId", "uomId", "plannedQuantity", "doneQuantity", "inputUnitCost", "costReason", "baseQuantity", "baseStockVersion", "countedQuantity"];
export class OperationLine extends Model {
  operationId = Fields.Many2one("InventoryOperation", { label: "Operación", required: true, onDelete: "Restrict", domain: (d) => d.eq("companyId", d.company.id) });
  branchTransferLineKey = Fields.Many2one("InventoryBranchtransferline", { label: "Línea de traslado entre sucursales", onDelete: "Restrict", list: false, invisible: true });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", candidateDomain: (d) => d.all(d.eq("active", true), d.eq("type", "goods")) });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  plannedQuantity = Fields.Decimal({ label: "Cantidad prevista", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  doneQuantity = Fields.Decimal({ label: "Cantidad a ejecutar", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  inputUnitCost = Fields.Decimal({ label: "Costo de entrada · MXN", precision: 24, scale: 6, min: "0", tracking: true });
  costReason = Fields.Text({ label: "Motivo de costo cero", maxLength: 500, tracking: true });
  baseQuantity = Fields.Decimal({ label: "Existencia al iniciar", precision: 24, scale: 6, min: "0", tracking: true, list: false });
  baseStockVersion = Fields.Integer({ label: "Revisión física base", min: 0, list: false, invisible: true });
  countedQuantity = Fields.Decimal({ label: "Cantidad contada", precision: 24, scale: 6, min: "0", tracking: true, list: false });

  @onchange({ fields: ["productId"], writes: ["uomId"] })
  async selectProduct(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    if (!values.productId) return {};
    const product = await context.env.ProductProduct.read(String(values.productId), ["uomId", "type", "active"]);
    if (!product || !product.active || product.type !== "goods") throw new ModelValidationError("Selecciona un producto físico activo.", { productId: "Producto no disponible para inventario." });
    return { uomId: product.uomId };
  }

  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    if (values.branchTransferLineKey || context.previous?.branchTransferLineKey) throw new ModelValidationError("Las aplicaciones de un traslado se generan desde sus acciones y son inmutables.");
    const owner = await context.env.InventoryOperation.read(String(values.operationId), ["state", "type", "companyId"]);
    if (!owner || owner.companyId !== context.company?.id) throw new ModelValidationError("La operación no está disponible en la sucursal activa.");
    const previous = context.previous;
    const changed = comparable.some((field) => values[field] !== previous?.[field]);
    const difference =
      owner.type === "count" && values.baseQuantity != null && values.countedQuantity != null ? quantity(countDifference(String(values.baseQuantity), String(values.countedQuantity))!) : 0n;
    // The parent is persisted before its children. Only its authorized opening
    // confirmation may fill execution from zero; all other closed edits still fail.
    const openingExecution =
      owner.type === "opening" &&
      owner.state === "confirmed" &&
      context.action === "confirmarApertura" &&
      previous &&
      quantity(String(previous.doneQuantity)) === 0n &&
      quantity(String(values.doneQuantity)) === quantity(String(values.plannedQuantity)) &&
      comparable.filter((field) => field !== "doneQuantity").every((field) => values[field] === previous[field]);
    const countExecution =
      owner.type === "count" &&
      owner.state === "confirmed" &&
      context.action === "confirmarConteo" &&
      previous &&
      quantity(String(previous.doneQuantity)) === 0n &&
      quantity(String(previous.plannedQuantity)) === 0n &&
      quantity(String(values.doneQuantity)) === quantity(String(values.plannedQuantity)) &&
      quantity(String(values.doneQuantity)) === (difference < 0n ? -difference : difference) &&
      comparable.filter((field) => !["plannedQuantity", "doneQuantity"].includes(field)).every((field) => values[field] === previous[field]);
    if (["confirmed", "cancelled"].includes(owner.state) && changed && !openingExecution && !countExecution) throw new ModelValidationError("Las líneas de operaciones cerradas son inmutables.");
    if (owner.type !== "count" && ["baseQuantity", "baseStockVersion", "countedQuantity"].some((field) => values[field] != null))
      throw new ModelValidationError("Los datos de conteo sólo pertenecen a un conteo físico.");
    if (owner.type === "count") {
      const capture = context.action === "iniciarConteo" && owner.state === "counting" && previous;
      const reset = context.action === "volverABorrador" && owner.state === "draft" && previous;
      if (!capture && !reset && ["baseQuantity", "baseStockVersion"].some((field) => (values[field] ?? null) !== (previous?.[field] ?? null)))
        throw new ModelValidationError("La base y revisión física sólo se capturan al iniciar un conteo nuevo.");
      if (
        owner.state === "draft" &&
        (["baseQuantity", "baseStockVersion", "countedQuantity"].some((field) => values[field] != null) ||
          quantity(String(values.plannedQuantity)) !== 0n ||
          quantity(String(values.doneQuantity)) !== 0n)
      )
        throw new ModelValidationError("Inicia el conteo antes de capturar cantidades contadas.");
      if (
        owner.state === "counting" &&
        (!previous || ["productId", "uomId"].some((field) => values[field] !== previous[field]) || quantity(String(values.plannedQuantity)) !== 0n || quantity(String(values.doneQuantity)) !== 0n)
      )
        throw new ModelValidationError("Vuelve a Borrador para cambiar productos; las cantidades de ajuste se calculan al confirmar.");
    }
    if (
      owner.type === "opening" &&
      !["confirmed", "cancelled"].includes(owner.state) &&
      quantity(String(values.doneQuantity)) !== (context.action === "confirmarApertura" ? quantity(String(values.plannedQuantity)) : 0n)
    ) {
      throw new ModelValidationError("La cantidad inicial se captura en Cantidad prevista; su ejecución completa se asigna al confirmar la apertura.", {
        doneQuantity: "No captures ejecución manual en una apertura.",
      });
    }
    if (owner.state === "scheduled" && !["confirmar", "confirmarParcial", "confirmarCancelando"].includes(context.action ?? "")) {
      if (!previous || ["productId", "uomId", "plannedQuantity"].some((field) => previous[field] !== values[field]))
        throw new ModelValidationError("Vuelve a Borrador para cambiar la planificación de las líneas.");
    }
    const product = await context.env.ProductProduct.read(String(values.productId), ["type", "active", "uomId"]);
    if (!product || product.type !== "goods") throw new ModelValidationError("Sólo se admiten productos físicos.", { productId: "Selecciona un producto de inventario." });
    if ((!previous || previous.productId !== values.productId) && !product.active) throw new ModelValidationError("Selecciona un producto activo.");
    if (values.uomId !== product.uomId)
      throw new ModelValidationError("La unidad del producto cambió. Selecciona de nuevo el producto y revisa sus cantidades.", { uomId: "La UdM debe coincidir con la del producto." });
    const uom = await context.env.ProductUom.read(product.uomId, ["quantityStep"]);
    if (!uom) throw new ModelValidationError("La unidad del producto no está disponible.");
    assertStep(String(values.plannedQuantity), uom.quantityStep);
    assertStep(String(values.doneQuantity), uom.quantityStep, "doneQuantity");
    if (values.countedQuantity != null) assertStep(String(values.countedQuantity), uom.quantityStep, "countedQuantity");
    if (quantity(String(values.doneQuantity)) > quantity(String(values.plannedQuantity)))
      throw new ModelValidationError("Revisa las cantidades.", { doneQuantity: "No puede superar la cantidad prevista." });
    return ["receipt", "opening", "count"].includes(owner.type) ? values : { ...values, inputUnitCost: null, costReason: null };
  }

  async beforeRemove(record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    const owner = await context.env.InventoryOperation.read(String(record.operationId), ["state", "companyId"]);
    if (!owner || owner.companyId !== context.company?.id || owner.state !== "draft") throw new ModelValidationError("Sólo se pueden quitar líneas en Borrador.");
  }
}
