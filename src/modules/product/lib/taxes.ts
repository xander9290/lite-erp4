import { compareDecimals } from "@/lib/orm/decimal";

export type TaxDefinition = Readonly<{ kind: string; nature: string; factor: string; amount: string }>;

/** First inconsistency of a definition, addressed to its field. Rates are percentages: 16 means 16 %. */
export function taxDefinitionError({ kind, nature, factor, amount }: TaxDefinition): { field: "nature" | "factor" | "amount"; message: string } | null {
  if (kind === "isr" && nature !== "withholding") return { field: "nature", message: "El ISR sólo se maneja como retención." };
  if (factor === "exempt") {
    return nature === "withholding" ? { field: "factor", message: "Una retención necesita tasa o cuota; no puede ser exenta." } : null;
  }
  if (factor === "fixed" && compareDecimals(amount, "0") <= 0) return { field: "amount", message: "Captura una cuota mayor que cero." };
  if (nature === "withholding" && compareDecimals(amount, "0") <= 0) return { field: "amount", message: "Captura un valor mayor que cero para la retención." };
  // Some IEPS rates exceed 100 %.
  if (factor === "rate" && compareDecimals(amount, "1000") > 0) return { field: "amount", message: "Captura la tasa como porcentaje; por ejemplo, 16 para 16 %." };
  return null;
}

export type AssignedTax = Readonly<{ kind: string; nature: string }>;
/** 16 %, 0 % and exempt exclude each other: a line carries a single transferred VAT. */
export const hasSeveralVat = (taxes: readonly AssignedTax[]) => taxes.filter(tax => tax.kind === "iva" && tax.nature === "transfer").length > 1;
