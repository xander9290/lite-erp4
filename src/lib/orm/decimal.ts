/** Exact, browser-safe decimal values. No conversion through JavaScript Number. */
export type DecimalShape = { precision: number; scale: number };
export function validateDecimalShape({ precision, scale }: DecimalShape): void {
  if (!Number.isInteger(precision) || precision < 1 || precision > 38 || !Number.isInteger(scale) || scale < 0 || scale > precision) {
    throw new Error("Decimal requiere precision entre 1 y 38 y scale entre 0 y precision.");
  }
}

/** Accept plain decimal strings only; excess nonzero fractional digits are never rounded. */
export function normalizeDecimal(value: unknown, shape: DecimalShape): string {
  validateDecimalShape(shape);
  if (typeof value !== "string" || value.length > 160) throw new Error("Escribe un decimal como texto, con punto y sin separadores de miles.");
  const text = value.trim();
  if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) throw new Error("Escribe un decimal con punto, sin exponentes ni separadores de miles.");
  const negative = text.startsWith("-");
  const [wholeText, fractionText = ""] = text.replace(/^-/, "").split(".");
  const whole = wholeText.replace(/^0+/, "") || "0";
  if ((whole === "0" ? 0 : whole.length) > shape.precision - shape.scale) throw new Error(`Máximo ${shape.precision - shape.scale} dígitos enteros.`);
  if (/[^0]/.test(fractionText.slice(shape.scale))) throw new Error(`Máximo ${shape.scale} decimales; no se redondea automáticamente.`);
  const fraction = fractionText.slice(0, shape.scale).padEnd(shape.scale, "0");
  const sign = negative && /[1-9]/.test(whole + fraction) ? "-" : "";
  return `${sign}${whole}${shape.scale ? `.${fraction}` : ""}`;
}

/** Inputs must be valid plain decimals; useful for bounds and filters of different scales. */
export function compareDecimals(left: string, right: string): number {
  const scale = Math.max(left.split(".")[1]?.length ?? 0, right.split(".")[1]?.length ?? 0);
  const units = (text: string) => {
    if (text.length > 160 || !/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) throw new Error("Decimal inválido.");
    const [whole, fraction = ""] = text.split(".");
    return BigInt(`${whole === "-" ? "-0" : whole || "0"}${fraction.padEnd(scale, "0")}`);
  };
  const a = units(left), b = units(right);
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Monetary/numeric presentation without passing the value through IEEE-754. */
export function formatDecimal(value: string, decimals = 2, currency?: string): string {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 12 || value.length > 160 || !/^-?\d+(?:\.\d+)?$/.test(value)) throw new Error("Formato decimal inválido.");
  const negative = value.startsWith("-"), [whole, fraction = ""] = value.replace(/^-/, "").split(".");
  let scaled = BigInt(whole + fraction.slice(0, decimals).padEnd(decimals, "0"));
  if ((fraction[decimals] ?? "0") >= "5") scaled++;
  const base = 10n ** BigInt(decimals);
  const integer = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0, ...(currency ? { style: "currency", currency } : {}) }).format(scaled / base);
  return `${negative && scaled !== 0n ? "-" : ""}${integer}${decimals ? `.${(scaled % base).toString().padStart(decimals, "0")}` : ""}`;
}

/** Fraction digits left after dropping the zeros that only fill the scale. */
export function significantDecimals(value: string): number {
  return (value.split(".")[1] ?? "").replace(/0+$/, "").length;
}

/** Readonly text with separators, without filler zeros and without hiding significant digits. */
export function formatSignificant(value: string, decimals = 0): string {
  return formatDecimal(value, Math.max(decimals, significantDecimals(value)));
}

/**
 * Editable text without filler zeros: at least `decimals` digits, plus any further
 * significant one. Only `round` hides digits, for calculated readonly values.
 * Drafts that are not plain decimals are returned untouched.
 */
export function presentDecimal(value: string, decimals: number, round = false): string {
  try { return (round ? formatDecimal(value, decimals) : formatSignificant(value, decimals)).replaceAll(",", ""); }
  catch { return value; }
}

/** Prisma Decimal lives only inside the repository; DTOs contain canonical strings. */
export function decimalFromStorage(value: unknown, shape: DecimalShape): string | null {
  if (value == null) return null;
  if (typeof value === "string") return normalizeDecimal(value, shape);
  if (typeof value === "object" && "toFixed" in value && typeof value.toFixed === "function") {
    // Request all stored digits, so a mismatched database scale cannot silently round.
    return normalizeDecimal(value.toFixed(), shape);
  }
  throw new Error("La base devolvió un Decimal inválido.");
}

/** Normalize decimal dependencies in an already authorized display projection. */
export function decimalProjection<T extends Record<string, unknown>>(row: T, shapes: Readonly<Record<string, DecimalShape>>): T {
  for (const [path, shape] of Object.entries(shapes)) {
    const parts = path.split(".");
    let holder: Record<string, unknown> | null = row;
    for (const part of parts.slice(0, -1)) {
      const next: unknown = holder?.[part];
      holder = next && typeof next === "object" && !Array.isArray(next) ? next as Record<string, unknown> : null;
    }
    const name = parts.at(-1)!;
    if (holder && Object.hasOwn(holder, name)) holder[name] = decimalFromStorage(holder[name], shape);
  }
  return row;
}
