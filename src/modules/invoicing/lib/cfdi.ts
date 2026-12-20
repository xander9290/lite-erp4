import { normalizeDecimal } from "@/lib/orm/decimal";

/**
 * Minimal reader of a CFDI (versions 3.3 and 4.0): only the attributes of the voucher, issuer,
 * receiver and stamp. It never resolves DOCTYPE or external entities and does not validate the
 * SAT signature: the XML helps capture, the supplier's paper is still what is registered.
 */
export type Cfdi = Readonly<{
  version: string; type: string; currency: string; folio: string | null; date: string; subtotal: string; total: string;
  issuerRfc: string; issuerName: string | null; receiverRfc: string | null; uuid: string | null;
}>;

/** Below the 1 MB default body limit of Server Actions, with room for the request itself. */
export const MAX_XML_LENGTH = 900_000;
const fail = (message: string): never => { throw new Error(message); };

const entities: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
function decode(value: string) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name: string) => {
    if (name[0] === "#") {
      const code = name[1].toLowerCase() === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return Number.isSafeInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return entities[name.toLowerCase()] ?? match;
  });
}

/** Attributes of the first start tag whose local name (without prefix) is `name`. */
function element(xml: string, name: string): Record<string, string> | null {
  const tag = new RegExp(`<(?:[A-Za-z_][\\w.-]*:)?${name}(?=[\\s/>])([^>]*)>`).exec(xml);
  if (!tag) return null;
  const attributes: Record<string, string> = {};
  for (const [, key, double, single] of tag[1].matchAll(/([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    attributes[key.replace(/^.*:/, "")] = decode((double ?? single).trim());
  }
  return attributes;
}

/** Amounts as the voucher prints them, rounded half up to cents. */
function money(value: string | undefined, label: string): string {
  if (!value || !/^\d+(?:\.\d+)?$/.test(value)) return fail(`El XML no tiene un ${label} válido.`);
  const [whole, fraction = ""] = value.split(".");
  const cents = BigInt(whole + fraction.slice(0, 2).padEnd(2, "0")) + ((fraction[2] ?? "0") >= "5" ? 1n : 0n);
  const digits = cents.toString().padStart(3, "0");
  return normalizeDecimal(`${digits.slice(0, -2)}.${digits.slice(-2)}`, { precision: 18, scale: 2 });
}

export function readCfdi(input: string): Cfdi {
  if (typeof input !== "string") return fail("El archivo está vacío.");
  if (input.length > MAX_XML_LENGTH) return fail("El XML supera 900 KB.");
  if (!input.trim()) return fail("El archivo está vacío.");
  const xml = input.replace(/^\uFEFF/, "");
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) return fail("El XML contiene declaraciones no permitidas.");
  // Comments could hide a second voucher's tags.
  const clean = xml.replace(/<!--[\s\S]*?-->/g, "");
  const voucher = element(clean, "Comprobante") ?? fail("El archivo no es un CFDI: falta el Comprobante.");
  const version = voucher.Version ?? voucher.version ?? "";
  if (version !== "4.0" && version !== "3.3") return fail("Sólo se leen CFDI versión 3.3 o 4.0.");
  const issuer = element(clean, "Emisor") ?? fail("El CFDI no tiene Emisor.");
  if (!issuer.Rfc) return fail("El CFDI no tiene el RFC del emisor.");
  const receiver = element(clean, "Receptor");
  const stamp = element(clean, "TimbreFiscalDigital");
  const folio = [voucher.Serie, voucher.Folio].filter(Boolean).join("-").toUpperCase().slice(0, 40) || null;
  const date = /^(\d{4}-\d{2}-\d{2})T/.exec(voucher.Fecha ?? "")?.[1] ?? fail("El CFDI no tiene una fecha válida.");
  return {
    version, type: voucher.TipoDeComprobante ?? "", currency: voucher.Moneda ?? "", folio, date,
    subtotal: money(voucher.SubTotal, "subtotal"), total: money(voucher.Total, "total"),
    issuerRfc: issuer.Rfc.toUpperCase(), issuerName: issuer.Nombre || null, receiverRfc: receiver?.Rfc?.toUpperCase() ?? null,
    uuid: stamp?.UUID?.toUpperCase() ?? null,
  };
}
