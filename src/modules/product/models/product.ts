import "server-only";
import {
  constraint,
  Fields,
  Model,
  ModelContext,
  ModelValidationError,
  type DisplayRecord,
} from "@/lib/orm";

export class Product extends Model {
  name = Fields.Text({
    label: "Nombre",
    required: true,
    maxLength: 120,
    tracking: true,
    searchable: true,
  });
  image = Fields.Image({
    label: "Imagen",
    folder: "lite-erp/product",
    tracking: true,
  });
  sku = Fields.Text({
    label: "Referencia interna (SKU)",
    required: true,
    unique: true,
    maxLength: 40,
    tracking: true,
    searchable: true,
  });
  type = Fields.Selection(
    [
      { label: "Producto", value: "goods" },
      { label: "Servicio", value: "service" },
    ],
    {
      label: "Tipo",
      required: true,
      default: "goods",
      tracking: true,
    },
  );
  uomId = Fields.Many2one("ProductUom", {
    label: "UdM",
    required: true,
    onDelete: "Restrict",
    tracking: true,
    candidateDomain: d => d.eq("active", true),
  });
  categoryId = Fields.Many2one("ProductCategory", {
    label: "Categoría",
    onDelete: "Restrict",
    tracking: true,
    candidateDomain: d => d.eq("active", true),
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  readonly displayFields = ["sku", "name"];
  readonly identitySearchFields = ["sku", "name"];

  displayName(record: DisplayRecord<Product, "sku" | "name">): string {
    return `[${record.sku}] ${record.name}`;
  }

  normalize(values: Readonly<Record<string, unknown>>) {
    return {
      ...values,
      name: typeof values.name === "string" ? values.name.trim() : values.name,
      sku:
        typeof values.sku === "string"
          ? values.sku.trim().toUpperCase()
          : values.sku,
    };
  }

  @constraint("uomId")
  async validarUnidad(
    values: Readonly<Record<string, unknown>>,
    context: ModelContext,
  ): Promise<void> {
    if (typeof values.uomId !== "string" || !values.uomId) return;

    // Permite conservar una unidad que se desactivó posteriormente.
    if (
      context.operation === "update" &&
      context.previous?.uomId === values.uomId
    ) {
      return;
    }

    const unidad = await context.env.ProductUom.read(values.uomId, ["active"]);

    if (!unidad || !unidad.active) {
      throw new ModelValidationError("Revisa la unidad de medida.", {
        uomId: "Selecciona una unidad de medida activa y disponible.",
      });
    }
  }

  @constraint("categoryId")
  async validarCategoria(
    values: Readonly<Record<string, unknown>>,
    context: ModelContext,
  ): Promise<void> {
    if (typeof values.categoryId !== "string" || !values.categoryId) return;

    // Conserva una categoría que se desactivó después de asignarla.
    if (
      context.operation === "update" &&
      context.previous?.categoryId === values.categoryId
    ) return;

    const categoria = await context.env.ProductCategory.read(values.categoryId, ["active"]);
    if (!categoria || !categoria.active) {
      throw new ModelValidationError("Revisa la categoría.", {
        categoryId: "Selecciona una categoría activa y disponible.",
      });
    }
  }
}
