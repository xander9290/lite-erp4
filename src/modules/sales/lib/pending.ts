import { isPositive, quantityUnits, remainingQuantity } from "@/modules/product/lib/quantities";

/** Browser-safe. An order line is pending until it is delivered or its remainder is closed. */
export type Progress = Readonly<{ baseQuantity?: unknown; deliveredQuantity?: unknown; closedQuantity?: unknown }>;

export const exceedsOrder = (line: Progress) => quantityUnits(line.deliveredQuantity) + quantityUnits(line.closedQuantity) > quantityUnits(line.baseQuantity);
export const pendingQuantity = (line: Progress) => remainingQuantity(line.baseQuantity, line.deliveredQuantity, line.closedQuantity);
export const progressState = (lines: readonly Progress[]) => lines.every(line => !isPositive(pendingQuantity(line))) ? "delivered" as const : "partial" as const;
