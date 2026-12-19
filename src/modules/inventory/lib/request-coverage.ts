import { decimal, quantity } from "./arithmetic";

/** Sent units already participate in the physical replenishment projection. */
export function requestCoverage(state: string, line: { requestedQuantity: string; authorizedQuantity: string; closedQuantity: string; sentQuantity: string }) {
  if (state === "requested") return quantity(line.requestedQuantity);
  if (state !== "approved" && state !== "attending") return 0n;
  const remaining = quantity(line.authorizedQuantity) - quantity(line.closedQuantity) - quantity(line.sentQuantity);
  return remaining > 0n ? remaining : 0n;
}

export function requestGap(suggested: string, covered: bigint) {
  const remaining = quantity(suggested) - covered;
  return { coveredQuantity: decimal(covered, 6), remainingQuantity: decimal(remaining > 0n ? remaining : 0n, 6) };
}
