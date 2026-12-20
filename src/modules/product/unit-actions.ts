"use server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/access";
import { significantDecimals } from "@/lib/orm/decimal";
import { prisma } from "@/lib/prisma";

const ids = z.array(z.string().trim().min(1).max(100)).max(500);
const schema = z.strictObject({ uomIds: ids, productIds: ids });
export type UnitDecimals = { uoms: Record<string, number>; products: Record<string, number> };

/** Decimals of each unit's smallest fraction: 1 → 0, 0.001 → 3. Presentation only; unreadable IDs are omitted. */
export async function unitDecimals(input: { uomIds: string[]; productIds: string[] }): Promise<UnitDecimals | null> {
  try {
    const actor = await requireUser();
    const request = schema.parse(input);
    const { modelService } = await import("@/lib/modules/registry");
    return await prisma.$transaction(async tx => {
      // The actor's own permissions apply to both catalogues.
      const products = request.productIds.length
        ? await modelService("product.product").environment(tx, actor).readMany([...new Set(request.productIds)], ["uomId"])
        : [];
      const wanted = [...new Set([...request.uomIds, ...products.map(product => String(product.uomId))])];
      const units = wanted.length ? await modelService("product.uom").environment(tx, actor).readMany(wanted, ["quantityStep"]) : [];
      const uoms = Object.fromEntries(units.map(unit => [unit.id, significantDecimals(String(unit.quantityStep))]));
      return {
        uoms,
        products: Object.fromEntries(products.flatMap(product => {
          const decimals = uoms[String(product.uomId)];
          return decimals === undefined ? [] : [[product.id, decimals]];
        })),
      };
    }, { isolationLevel: "RepeatableRead" });
  } catch {
    return null;
  }
}
