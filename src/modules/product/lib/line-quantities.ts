import "server-only";
import { z } from "zod";
import { ModelValidationError, type ActionContext } from "@/lib/orm";
import { ActionParameterError } from "@/lib/orm/context";
import { compareDecimals, normalizeDecimal } from "@/lib/orm/decimal";
import { isPositive, quantityUnits } from "./quantities";

type Line = Readonly<{ id: string; productId: string; uomId: string }>;
export type LineQuantity<T extends Line> = { line: T; quantity: string };
type Messages = Readonly<{ invalid: string; excess: string; empty: string }>;

const schema = z.array(z.strictObject({ lineId: z.string().min(1).max(100), quantity: z.string().max(40) })).min(1).max(50);
const invalid = (message: string): never => { throw new ActionParameterError(message, { items: message }); };

/** The browser only says how much of each line is received or delivered; everything else comes from the saved order. */
export function readLineQuantities<T extends Line>(input: string, lines: readonly T[], pending: (line: T) => string, messages: Messages): LineQuantity<T>[] {
  let items: z.infer<typeof schema>;
  try {
    items = schema.parse(JSON.parse(input)).map(item => ({ ...item, quantity: normalizeDecimal(item.quantity, { precision: 24, scale: 6 }) }));
  } catch { return invalid(messages.invalid); }
  if (new Set(items.map(item => item.lineId)).size !== items.length) return invalid("Cada renglón se captura una sola vez.");
  const rows = items.flatMap(({ lineId, quantity }) => {
    const line = lines.find(row => row.id === lineId);
    if (!line) return invalid("El documento cambió. Cierra esta ventana y vuelve a abrirla.");
    if (quantity.startsWith("-") || compareDecimals(quantity, pending(line)) > 0) return invalid(messages.excess);
    return isPositive(quantity) ? [{ line, quantity }] : [];
  });
  return rows.length ? rows : invalid(messages.empty);
}

/** Checks the unit's smallest fraction and returns which products are goods; services move no stock. */
export async function physicalProducts<T extends Line>(rows: readonly LineQuantity<T>[], context: ActionContext): Promise<Set<string>> {
  const products = new Map((await context.env.ProductProduct.readMany([...new Set(rows.map(({ line }) => line.productId))], ["type"])).map(product => [product.id, product.type]));
  const steps = new Map((await context.env.ProductUom.readMany([...new Set(rows.map(({ line }) => line.uomId))], ["quantityStep"])).map(unit => [unit.id, unit.quantityStep]));
  for (const { line, quantity } of rows) {
    const step = steps.get(line.uomId);
    if (!products.has(line.productId) || !step) throw new ModelValidationError("Un producto o su unidad no está disponible con tus permisos.");
    if (quantityUnits(quantity) % quantityUnits(step) !== 0n) invalid("Las cantidades deben respetar la fracción mínima de su unidad.");
  }
  return new Set([...products].filter(([, type]) => type === "goods").map(([id]) => id));
}
