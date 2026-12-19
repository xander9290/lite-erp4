import "server-only";
import { Fields, Model, ModelValidationError, onchange, type ModelContext, type ReactionContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { assertStep, quantity } from "../lib/arithmetic";
import { resolutionCounters, transitProjection } from "../lib/transit-values";

export class BranchTransferLine extends Model {
  readonly uniqueTogether = [["transferId", "productId"]] as const;
  transferId = Fields.Many2one("InventoryBranchtransfer", { label: "Traslado", required: true, onDelete: "Restrict" });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", candidateDomain: d => d.all(d.eq("active", true), d.eq("type", "goods")) });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  plannedQuantity = Fields.Decimal({ label: "Previsto", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  sendQuantity = Fields.Decimal({ label: "A enviar", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  sentQuantity = Fields.Decimal({ label: "Enviado", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  receivedQuantity = Fields.Decimal({ label: "Recibido", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  cancelledQuantity = Fields.Decimal({ label: "Demanda retirada", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  incomingQuantity = Fields.Decimal({ label: "Por llegar al almacén", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  transitQuantity = Fields.Decimal({ label: "Pendiente en tránsito", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  rejectedQuantity = Fields.Decimal({ label: "Rechazado", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  returnedQuantity = Fields.Decimal({ label: "Regresado", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true });
  lostQuantity = Fields.Decimal({ label: "Pérdida para destino", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true, list: false });
  recoveredQuantity = Fields.Decimal({ label: "Recuperado para destino", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true, list: false });
  returnLostQuantity = Fields.Decimal({ label: "Pérdida de retorno", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true, list: false });
  returnRecoveredQuantity = Fields.Decimal({ label: "Recuperado para retorno", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true, list: false });
  returnQuantity = Fields.Decimal({ label: "Por regresar a origen", precision: 24, scale: 6, required: true, default: "0", min: "0", tracking: true, list: false });

  @onchange({ fields: ["productId"], writes: ["uomId"] })
  async selectProduct(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const product = values.productId ? await context.env.ProductProduct.read(String(values.productId), ["active", "type", "uomId"]) : null;
    if (!product || !product.active || product.type !== "goods") throw new ModelValidationError("Selecciona un producto físico activo.");
    return { uomId: product.uomId };
  }
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const owner = await context.tx.inventoryBranchtransfer.findUniqueOrThrow({ where: { id: String(values.transferId) } });
    const previous = context.previous;
    const executing = ["enviar", "recibir", "recibirTodo", "recibirLlegada", "cancelar"].includes(context.action ?? "");
    const changed = (keys: string[]) => keys.some(key => values[key] !== previous?.[key]);
    if (resolutionCounters.some(key => quantity(String(values[key] ?? "0")) !== quantity(String(previous?.[key] ?? "0")))) throw new ModelValidationError("Las resoluciones de tránsito sólo cambian desde sus documentos vinculados.");
    if (!executing && owner.companyId !== context.company?.id) throw new ModelValidationError("Sólo origen edita la planificación.");
    if (previous && changed(["transferId"])) throw new ModelValidationError("No se pueden mover líneas entre traslados.");
    if (previous && owner.state !== "draft" && changed(["productId", "uomId", "plannedQuantity"])) throw new ModelValidationError("Vuelve a Borrador para cambiar la planificación.");
    if (!executing && ["sentQuantity", "receivedQuantity", "cancelledQuantity"].some(key => quantity(String(values[key])) !== quantity(String(previous?.[key] ?? "0")))) throw new ModelValidationError("Las cantidades ejecutadas sólo cambian mediante acciones.");
    if (!executing && ["transit", "completed", "cancelled"].includes(owner.state) && changed(["sendQuantity", "productId", "uomId", "plannedQuantity"])) throw new ModelValidationError("El envío confirmado es inmutable.");
    const product = await context.env.ProductProduct.read(String(values.productId), ["uomId", "type"]);
    if (!product || product.type !== "goods" || product.uomId !== values.uomId) throw new ModelValidationError("Revisa el producto y su UdM vigente.");
    const unit = await context.env.ProductUom.read(product.uomId, ["quantityStep"]);
    if (!unit) throw new ModelValidationError("Unidad no disponible.");
    for (const field of ["plannedQuantity", "sendQuantity", "sentQuantity", "receivedQuantity", "cancelledQuantity"]) assertStep(String(values[field]), unit.quantityStep, field);
    if (quantity(String(values.sendQuantity)) > quantity(String(values.plannedQuantity)) || quantity(String(values.receivedQuantity)) > quantity(String(values.sentQuantity)) || quantity(String(values.sentQuantity)) + quantity(String(values.cancelledQuantity)) > quantity(String(values.plannedQuantity))) throw new ModelValidationError("Las cantidades superan el remanente del traslado.");
    return { ...values, ...transitProjection(values as unknown as Parameters<typeof transitProjection>[0], owner.state) };
  }
  async beforeRemove(record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    const owner = await context.tx.inventoryBranchtransfer.findUniqueOrThrow({ where: { id: String(record.transferId) } });
    if (owner.companyId !== context.company?.id || owner.state !== "draft") throw new ModelValidationError("Sólo origen quita líneas en Borrador.");
  }
}

