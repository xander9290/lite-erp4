import "server-only";
import { Fields, Model, ModelValidationError, onchange, type ModelContext, type ReactionContext } from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import { assertStep, quantity } from "../lib/arithmetic";
import { requestAdministrator } from "../lib/transfer-requests";
export class TransferRequestLine extends Model {
  readonly uniqueTogether = [["requestId", "productId"]] as const;
  requestId = Fields.Many2one("InventoryTransferrequest", { label: "Solicitud", required: true, onDelete: "Restrict" });
  productId = Fields.Many2one("ProductProduct", { label: "Producto", required: true, onDelete: "Restrict", candidateDomain: d => d.all(d.eq("active", true), d.eq("type", "goods")) });
  uomId = Fields.Many2one("ProductUom", { label: "UdM", required: true, onDelete: "Restrict" });
  requestedQuantity = Fields.Decimal({ label: "Solicitado", precision: 24, scale: 6, min: "0", default: "0", required: true, tracking: true });
  authorizedQuantity = Fields.Decimal({ label: "Autorizado", precision: 24, scale: 6, min: "0", default: "0", required: true, tracking: true });
  transferQuantity = Fields.Decimal({ label: "A asignar", precision: 24, scale: 6, min: "0", default: "0", required: true });
  assignedQuantity = Fields.Decimal({ label: "Asignado", precision: 24, scale: 6, min: "0", default: "0", required: true, tracking: true });
  sentQuantity = Fields.Decimal({ label: "Enviado", precision: 24, scale: 6, min: "0", default: "0", required: true, tracking: true });
  receivedQuantity = Fields.Decimal({ label: "Recibido", precision: 24, scale: 6, min: "0", default: "0", required: true, tracking: true });
  closedQuantity = Fields.Decimal({ label: "Pendiente cerrado", precision: 24, scale: 6, min: "0", default: "0", required: true, tracking: true });
  @onchange({ fields: ["productId"], writes: ["uomId"] })
  async selectProduct(values: Readonly<Record<string, unknown>>, context: ReactionContext) {
    const product = values.productId ? await context.env.ProductProduct.read(String(values.productId), ["active", "type", "uomId"]) : null;
    if (!product?.active || product.type !== "goods") throw new ModelValidationError("Selecciona un producto físico activo.");
    return { uomId: product.uomId };
  }
  async beforeSave(values: Record<string, unknown>, context: ModelContext) {
    const owner = await context.tx.inventoryTransferrequest.findUniqueOrThrow({ where: { id: String(values.requestId) } });
    const previous = context.previous;
    const changed = (key: string) => values[key] !== previous?.[key];
    if (previous && changed("requestId")) throw new ModelValidationError("Conserva la solicitud original.");
    const receiver = owner.companyId === context.company?.id, source = owner.supplierCompanyId === context.company?.id;
    if (!context.company || owner.matrixId !== context.company.parentId || (!receiver && !source)) throw new ModelValidationError("La solicitud no está disponible.");
    if (!previous && (owner.state !== "draft" || !receiver)) throw new ModelValidationError("Sólo destino agrega productos en Borrador.");
    for (const key of ["assignedQuantity", "sentQuantity", "receivedQuantity", "closedQuantity"]) {
      if (quantity(String(values[key])) !== quantity(String(previous?.[key] ?? "0")) && !(key === "closedQuantity" && context.action === "cerrarPendientes")) throw new ModelValidationError("El seguimiento cambia únicamente mediante sus documentos y acciones.");
    }
    if (previous && ["productId", "uomId", "requestedQuantity"].some(changed) && (!receiver || owner.state !== "draft")) throw new ModelValidationError("Lo solicitado no se modifica después de enviarlo.");
    if (quantity(String(values.authorizedQuantity)) !== quantity(String(previous?.authorizedQuantity ?? "0"))) {
      if (!source || !["requested", "approved", "rejected"].includes(owner.state) || !(await requestAdministrator(context))) throw new ModelValidationError("Sólo Administrador de la abastecedora define lo autorizado.");
      if (owner.state !== "requested" && !["autorizar", "rechazar"].includes(context.action ?? "")) throw new ModelValidationError("La autorización confirmada es inmutable.");
    }
    if (quantity(String(values.transferQuantity)) !== quantity(String(previous?.transferQuantity ?? "0")) && (!source || !["approved", "attending"].includes(owner.state))) throw new ModelValidationError("Sólo la abastecedora prepara cantidades autorizadas.");
    const product = await context.env.ProductProduct.read(String(values.productId), ["uomId", "type"]);
    const unit = product ? await context.env.ProductUom.read(product.uomId, ["quantityStep"]) : null;
    if (!product || product.type !== "goods" || product.uomId !== values.uomId || !unit) throw new ModelValidationError("Revisa producto y UdM vigentes.");
    for (const key of ["requestedQuantity", "authorizedQuantity", "transferQuantity", "closedQuantity"]) assertStep(String(values[key]), unit.quantityStep, key);
    if (quantity(String(values.authorizedQuantity)) > quantity(String(values.requestedQuantity))) throw new ModelValidationError("No se puede autorizar más de lo solicitado.");
    return values;
  }
  async beforeRemove(_record: Readonly<Record<string, unknown>>, context: RemoveContext) {
    const line = await context.tx.inventoryTransferrequestline.findUniqueOrThrow({ where: { id: context.id }, include: { request: true } });
    if (line.request.state !== "draft" || line.request.companyId !== context.company?.id) throw new ModelValidationError("Sólo destino elimina líneas en Borrador.");
  }
}
