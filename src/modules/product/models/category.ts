import "server-only";
import {
  constraint,
  Fields,
  Model,
  ModelValidationError,
  type ModelContext,
} from "@/lib/orm";

import type { Prisma } from "@/generated/prisma/client";

type CategoryDisplayRecord = Readonly<{
  name: string;
  parent?: CategoryDisplayRecord | null;
}>;

export class Category extends Model {
  name = Fields.Text({
    label: "Nombre",
    required: true,
    maxLength: 120,
    tracking: true,
  });
  parentId = Fields.Many2one("ProductCategory", {
    label: "Categoría superior",
    tracking: true,
    onDelete: "Restrict",
    domain: (d) => d.neq("id", d.record.id),
    candidateDomain: d => d.eq("active", true),
  });
  childIds = Fields.One2many("ProductCategory", {
    label: "Subcategorías",
    inverse: "parentId",
    readonly: true,
  });
  active = Fields.Boolean({ label: "Activo", default: true, tracking: true });

  readonly displayFields = [
    "name",
    "parent.name",
    "parent.parent.name",
    "parent.parent.parent.name",
  ] as const;

  displayName(record: CategoryDisplayRecord): string {
    return [
      record.parent?.parent?.parent?.name,
      record.parent?.parent?.name,
      record.parent?.name,
      record.name,
    ]
      .filter((name): name is string => typeof name === "string")
      .join(" / ");
  }

  @constraint("name", "parentId")
  async validarNombreUnico(
    values: Readonly<Record<string, unknown>>,
    context: ModelContext,
  ): Promise<void> {
    if (typeof values.name !== "string" || !values.name.trim()) return;

    // Text normaliza los espacios exteriores antes de las constraints.
    // equals + insensitive usa ILIKE: los comodines del nombre deben ser literales.
    const nombre = values.name.trim().replace(/[\\%_]/g, "\\$&");
    // Unicidad global, incluidas inactivas/no legibles. Sólo consulta existencia;
    // no devuelve datos ajenos. La lectura y escritura comparten Serializable.
    const repetida = await context.tx.productCategory.findFirst({
      where: {
        parentId: typeof values.parentId === "string" ? values.parentId : null,
        name: { equals: nombre, mode: "insensitive" },
        ...(context.id ? { id: { not: context.id } } : {}),
      },
      select: { id: true },
    });
    if (repetida) {
      throw new ModelValidationError("Revisa el nombre de la categoría.", {
        name: "Ya existe una categoría con este nombre bajo la misma categoría superior.",
      });
    }
  }

  @constraint("parentId")
  async validarCategoriaSuperiorActiva(
    values: Readonly<Record<string, unknown>>,
    context: ModelContext,
  ): Promise<void> {
    if (typeof values.parentId !== "string" || !values.parentId) return;

    // El estado del padre no invalida una relación existente.
    if (
      context.operation === "update" &&
      context.previous?.parentId === values.parentId
    ) return;

    const categoria = await context.env.ProductCategory.read(values.parentId, ["active"]);
    if (!categoria || !categoria.active) {
      throw new ModelValidationError("Revisa la categoría superior.", {
        parentId: "Selecciona una categoría superior activa y disponible.",
      });
    }
  }

  @constraint("parentId")
  async validarJerarquia(
    values: Readonly<Record<string, unknown>>,
    context: ModelContext,
  ): Promise<void> {
    const rechazar = (mensaje: string): never => {
      throw new ModelValidationError("Revisa la categoría superior.", {
        parentId: mensaje,
      });
    };

    const visitados = new Set<string>();
    if (context.id) visitados.add(context.id);

    let siguiente: string | null =
      typeof values.parentId === "string" && values.parentId
        ? values.parentId
        : null;

    let profundidad = 0;

    while (siguiente) {
      if (visitados.has(siguiente)) {
        rechazar("La jerarquía no puede contener ciclos.");
      }

      visitados.add(siguiente);
      profundidad += 1;

      if (profundidad > 3) {
        rechazar("Sólo se permiten cuatro niveles de categorías.");
      }

      const categoria: Readonly<{
        id: string;
        parentId: string | null;
      }> | null = await context.env.ProductCategory.read(siguiente, [
        "parentId",
      ]);

      if (!categoria) {
        throw new ModelValidationError("Revisa la categoría superior.", {
          parentId: "No se puede validar la categoría superior seleccionada.",
        });
      }

      siguiente = categoria.parentId;
    }

    if (!context.id) return;

    // Busca descendientes que excederían el máximo al mover esta rama.
    let filtro: Prisma.ProductCategoryWhereInput = {
      id: context.id,
    };

    const distanciaProhibida = 4 - profundidad;

    for (let salto = 0; salto < distanciaProhibida; salto += 1) {
      filtro = { parent: { is: filtro } };
    }

    const excedeLimite = await context.tx.productCategory.findFirst({
      where: filtro,
      select: { id: true },
    });

    if (excedeLimite) {
      rechazar(
        "Este cambio dejaría alguna subcategoría por debajo del cuarto nivel.",
      );
    }
  }
}
