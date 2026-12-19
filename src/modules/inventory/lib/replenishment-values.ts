import { assertStep, decimal, quantity } from "./arithmetic";
import { ModelValidationError } from "@/lib/orm/context";

export function replenishmentAmounts(minimum: string, maximum: string, available: string, incoming: string, step: string) {
  assertStep(minimum, step, "minimumQuantity");
  assertStep(maximum, step, "maximumQuantity");
  const min = quantity(minimum), max = quantity(maximum), stock = quantity(available), transit = quantity(incoming), increment = quantity(step);
  if (max <= min) throw new ModelValidationError("El máximo debe ser mayor que el mínimo.", { maximumQuantity: "Debe superar al mínimo." });
  if (stock < 0n || transit < 0n) throw new ModelValidationError("Revisa las cantidades de reabastecimiento.");
  const considered = stock + transit;
  const gap = considered <= min ? max - considered : 0n;
  // Existing stock may predate a unit refinement; round suggestions up to a valid step.
  const suggested = gap > 0n ? (gap + increment - 1n) / increment * increment : 0n;
  return { consideredQuantity: decimal(considered, 6), suggestedQuantity: decimal(suggested, 6) };
}
