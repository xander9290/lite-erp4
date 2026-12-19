import { formatDecimal } from "@/lib/orm/decimal";

export const isQuarantineOperation = (type: string) => type === "quarantine" || type === "release";

/** Read-only presentation. Physical balances remain the sole source of quantities. */
export function stockAvailability(type: string, quantity: string, forecast: string) {
  return {
    availableQuantity: formatDecimal(type === "internal" ? quantity : "0", 6),
    receivingQuantity: formatDecimal(type === "receiving" ? quantity : "0", 6),
    quarantineQuantity: formatDecimal(type === "quarantine" ? quantity : "0", 6),
    availableForecast: formatDecimal(type === "internal" ? forecast : "0", 6),
  };
}
