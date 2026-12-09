import { normalizeDecimal } from "@/lib/orm/decimal";
import { ModelValidationError } from "@/lib/orm/context";

export const Q_SCALE = 6;
export const V_SCALE = 12;
export const MILLION = 1000000n;
export function units(value: string, scale: number): bigint {
  const canonical = normalizeDecimal(value, { precision: 38, scale });
  return BigInt(canonical.replace(".", ""));
}
export function decimal(value: bigint, scale: number, precision = 38): string {
  const digits = (value < 0n ? -value : value).toString().padStart(scale + 1, "0");
  const result = `${value < 0n ? "-" : ""}${scale ? `${digits.slice(0, -scale)}.${digits.slice(-scale)}` : digits}`;
  try { return normalizeDecimal(result, { precision, scale }); }
  catch { throw new ModelValidationError("La cantidad o valoración supera el rango admitido."); }
}
/** Round halves away from zero; all arithmetic remains integer/exact. */
export function divide(value: bigint, divisor: bigint): bigint {
  if (divisor <= 0n) throw new ModelValidationError("El divisor debe ser positivo.");
  const sign = value < 0n ? -1n : 1n, absolute = value < 0n ? -value : value;
  return sign * (absolute / divisor + (absolute % divisor * 2n >= divisor ? 1n : 0n));
}
export function quantity(value: string): bigint { return units(normalizeDecimal(value, { precision: 24, scale: 6 }), 6); }
export function assertStep(value: string, step: string, field = "plannedQuantity") {
  const amount = quantity(value), increment = quantity(step);
  if (amount < 0n || increment <= 0n || amount % increment !== 0n) throw new ModelValidationError("Revisa las cantidades.", { [field]: "La cantidad debe respetar la fracción mínima de la unidad." });
}
export type CostState = { quantity: bigint; value: bigint; average: bigint };
export function receive(previous: CostState, amount: bigint, unitCost: bigint): CostState {
  if (amount <= 0n || unitCost < 0n) throw new ModelValidationError("La entrada necesita cantidad positiva y costo no negativo.");
  const next = { quantity: previous.quantity + amount, value: previous.value + amount * unitCost, average: 0n };
  next.average = divide(next.value * MILLION, next.quantity);
  return next;
}
export function deliver(previous: CostState, amount: bigint): { next: CostState; value: bigint } {
  if (amount <= 0n || amount > previous.quantity) throw new ModelValidationError("La salida excede las existencias de la matriz.");
  const calculated = amount === previous.quantity ? previous.value : divide(amount * previous.average, MILLION);
  const value = calculated > previous.value ? previous.value : calculated;
  return { value, next: { quantity: previous.quantity - amount, value: previous.value - value, average: amount === previous.quantity ? 0n : previous.average } };
}

/** An inventory surplus at the current 12-decimal average must not round it to input scale. */
export function surplus(previous: CostState, amount: bigint, fallbackCost?: bigint): { next: CostState; unitCost: bigint; value: bigint } {
  if (amount <= 0n) throw new ModelValidationError("El sobrante debe ser positivo.");
  if (previous.quantity > 0n) {
    const value = divide(amount * previous.average, MILLION);
    return { unitCost: previous.average, value, next: { quantity: previous.quantity + amount, value: previous.value + value, average: previous.average } };
  }
  if (fallbackCost === undefined || fallbackCost < 0n) throw new ModelValidationError("La matriz no tiene existencias; captura un costo unitario explícito para el sobrante.");
  return { unitCost: fallbackCost * MILLION, value: amount * fallbackCost, next: receive(previous, amount, fallbackCost) };
}
