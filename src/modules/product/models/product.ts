import "server-only";
import {
  constraint,
  Fields,
  Model,
  ModelContext,
  ModelValidationError,
  type DisplayRecord,
} from "@/lib/orm";
import type { RemoveContext } from "@/lib/orm/context";
import {
  compactBarcode,
  isStepMultiple,
  repeatedPackagingName,
  type PackagingRow,
} from "../lib/packaging";
import { hasSeveralVat } from "../lib/taxes";

/**
 * Existencia global, también en inactivos o no legibles; no publica el otro registro.
 * Los índices únicos conservan la garantía ante escrituras simultáneas.
 */
async function rechazarCodigoRepetido(
  values: Readonly<Record<string, unknown>>,
  context: ModelContext,
): Promise<void> {
  if (typeof values.barcode !== "string" || !values.barcode) return;
  const producto = await context.tx.productProduct.findFirst({
    where: {
      barcode: values.barcode,
      ...(context.id ? { id: { not: context.id } } : {}),
    },
    select: { id: true },
  });
  // Los empaques propios se comparan en validarEmpaques, ya con las líneas guardadas.
  const empaque = producto
    ? null
    : await context.tx.productPackaging.findFirst({
        where: {
          barcode: values.barcode,
          ...(context.id ? { productId: { not: context.id } } : {}),
        },
        select: { id: true },
      });
  if (producto || empaque) {
    throw new ModelValidationError("Revisa el código de barras.", {
      barcode:
        "Este código de barras ya está asignado a otro producto o empaque.",
    });
  }
}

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
  barcode = Fields.Text({
    label: "Código de barras",
    unique: true,
    maxLength: 64,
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
  // Políticas comerciales: las aplican Compras y Ventas. Inventario registra
  // hechos físicos y no rechaza mercancía por ellas.
  canPurchase = Fields.Boolean({
    label: "Se puede comprar",
    default: true,
    tracking: true,
  });
  canSell = Fields.Boolean({
    label: "Se puede vender",
    default: true,
    tracking: true,
  });
  brand = Fields.Text({
    label: "Marca",
    maxLength: 80,
    tracking: true,
  });
  manufacturerReference = Fields.Text({
    label: "Referencia del fabricante",
    maxLength: 80,
    tracking: true,
  });
  description = Fields.Text({
    label: "Descripción",
    maxLength: 2000,
    tracking: true,
  });
  purchaseNotes = Fields.Text({
    label: "Notas para compra",
    maxLength: 1000,
    tracking: true,
  });
  saleNotes = Fields.Text({
    label: "Notas para venta",
    maxLength: 1000,
    tracking: true,
  });
  purchaseTaxIds = Fields.Many2many("ProductTax", {
    label: "Impuestos de compra",
    maxSelected: 6,
    domain: (d) => d.in("scope", ["both", "purchase"]),
    candidateDomain: (d) => d.eq("active", true),
  });
  saleTaxIds = Fields.Many2many("ProductTax", {
    label: "Impuestos de venta",
    maxSelected: 6,
    domain: (d) => d.in("scope", ["both", "sale"]),
    candidateDomain: (d) => d.eq("active", true),
  });
  // Formato de c_ClaveProdServ; no se comprueba contra el catálogo del SAT.
  satCode = Fields.Text({
    label: "Clave SAT",
    maxLength: 8,
    tracking: true,
  });
  packagingIds = Fields.One2many<PackagingRow>("ProductPackaging", {
    label: "Empaques",
    inverse: "productId",
    maxRows: 20,
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  readonly displayFields = ["sku", "name"];
  readonly identitySearchFields = ["sku", "name", "barcode"];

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
      barcode: compactBarcode(values.barcode),
    };
  }

  // Va en beforeSave: con líneas, las constraints corren después de escribir y el
  // índice único respondería antes, sin señalar el campo.
  async beforeSave(
    values: Record<string, unknown>,
    context: ModelContext,
  ): Promise<Record<string, unknown>> {
    await rechazarCodigoRepetido(values, context);
    return values;
  }

  async beforeRemove(
    _record: Readonly<Record<string, unknown>>,
    context: RemoveContext,
  ): Promise<void> {
    if (
      await context.tx.productPackaging.count({
        where: { productId: context.id },
      })
    ) {
      throw new ModelValidationError(
        "Quita los empaques del producto antes de eliminarlo.",
      );
    }
  }

  @constraint("type", "uomId", "barcode", "packagingIds")
  async validarEmpaques(
    values: Readonly<Record<string, unknown>>,
    context: ModelContext,
  ): Promise<void> {
    const empaques = values.packagingIds as readonly PackagingRow[];
    if (!empaques.length) return;

    if (values.type !== "goods") {
      throw new ModelValidationError("Revisa el tipo de producto.", {
        type: "Un servicio no lleva empaques. Quítalos para cambiar el tipo.",
      });
    }

    // Las cantidades están expresadas en la UdM: no se reinterpretan con otra.
    const anteriores = new Set(
      ((context.previous?.packagingIds ?? []) as readonly PackagingRow[]).map(
        (empaque) => empaque.id,
      ),
    );
    if (
      context.previous &&
      context.previous.uomId !== values.uomId &&
      empaques.some((empaque) => anteriores.has(empaque.id))
    ) {
      throw new ModelValidationError("Revisa la unidad de medida.", {
        uomId:
          "Los empaques están expresados en la unidad anterior. Quítalos y captúralos de nuevo para cambiarla.",
      });
    }

    const repetido = repeatedPackagingName(empaques);
    if (repetido >= 0) {
      throw new ModelValidationError("Revisa los empaques.", {
        [`packagingIds.${repetido}.name`]:
          "Ya hay un empaque con este nombre en el producto.",
      });
    }

    const unidad = await context.env.ProductUom.read(String(values.uomId), [
      "quantityStep",
    ]);
    if (!unidad) {
      throw new ModelValidationError("Revisa la unidad de medida.", {
        uomId: "La unidad no está disponible para validar los empaques.",
      });
    }
    for (const [index, empaque] of empaques.entries()) {
      if (!isStepMultiple(empaque.quantity, unidad.quantityStep)) {
        throw new ModelValidationError("Revisa los empaques.", {
          [`packagingIds.${index}.quantity`]:
            "La cantidad debe respetar la fracción mínima de la unidad del producto.",
        });
      }
      if (values.barcode && empaque.barcode === values.barcode) {
        throw new ModelValidationError("Revisa los empaques.", {
          [`packagingIds.${index}.barcode`]:
            "Usa un código distinto al del producto.",
        });
      }
    }
  }

  @constraint("satCode")
  validarClaveSat(values: Readonly<Record<string, unknown>>): void {
    if (typeof values.satCode !== "string" || !values.satCode) return;
    if (!/^\d{8}$/.test(values.satCode)) {
      throw new ModelValidationError("Revisa la clave SAT.", {
        satCode: "La clave SAT de producto o servicio tiene 8 dígitos.",
      });
    }
  }

  @constraint("purchaseTaxIds", "saleTaxIds")
  async validarImpuestos(
    values: Readonly<Record<string, unknown>>,
    context: ModelContext,
  ): Promise<void> {
    for (const field of ["purchaseTaxIds", "saleTaxIds"] as const) {
      const ids = (values[field] ?? []) as readonly string[];
      if (!ids.length) continue;
      const impuestos = await context.env.ProductTax.readMany(
        [...ids],
        ["kind", "nature", "active"],
      );
      if (impuestos.length !== ids.length) {
        throw new ModelValidationError("Revisa los impuestos.", {
          [field]: "Algún impuesto seleccionado no está disponible.",
        });
      }
      // Un impuesto inactivado después de asignarlo permite seguir editando.
      const anteriores = new Set(
        (context.previous?.[field] ?? []) as readonly string[],
      );
      if (
        impuestos.some(
          (impuesto) => !impuesto.active && !anteriores.has(impuesto.id),
        )
      ) {
        throw new ModelValidationError("Revisa los impuestos.", {
          [field]: "Selecciona sólo impuestos activos.",
        });
      }
      if (hasSeveralVat(impuestos)) {
        throw new ModelValidationError("Revisa los impuestos.", {
          [field]: "Elige un solo IVA trasladado: 16 %, 8 %, 0 % o exento.",
        });
      }
    }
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
