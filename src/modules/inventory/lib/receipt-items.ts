import { z } from "zod";
import { ModelValidationError } from "@/lib/orm/context";
import { normalizeDecimal } from "@/lib/orm/decimal";

const schema = z.array(z.strictObject({ productId: z.string().min(1).max(200), quantity: z.string().max(40) })).min(1).max(50);

/** Transport only: quantities and identities are revalidated against the saved transfer. */
export function parseReceiptItems(input: string) {
  try {
    const items = schema.parse(JSON.parse(input));
    if (new Set(items.map(item => item.productId)).size !== items.length) throw new Error("duplicate");
    return items.map(item => ({ ...item, quantity: normalizeDecimal(item.quantity, { precision: 24, scale: 6 }) }));
  } catch {
    throw new ModelValidationError("Revisa las líneas de recepción: máximo 50 productos únicos con cantidades decimales válidas.");
  }
}
