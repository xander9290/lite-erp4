import { normalizeDecimal } from "@/lib/orm/decimal";
import { regimeMismatch } from "@/modules/directory/lib/sat-catalogs";
import { parseTaxes, type TaxSnapshot } from "@/modules/product/lib/amounts";

/** CFDI 4.0 of an income invoice, as SW sapien's JSON service receives it. Exact arithmetic, amounts in cents. */
export type CfdiTax = Readonly<{ Base: string; Impuesto: string; TipoFactor: string; TasaOCuota?: string; Importe?: string }>;
export type CfdiConcept = Readonly<{
  ClaveProdServ: string; NoIdentificacion?: string; Cantidad: string; ClaveUnidad: string; Unidad?: string; Descripcion: string; ValorUnitario: string; Importe: string; Descuento?: string; ObjetoImp: string;
  Impuestos?: Readonly<{ Traslados?: readonly CfdiTax[]; Retenciones?: readonly CfdiTax[] }>;
}>;
export type CfdiPayload = Readonly<{
  Version: "4.0"; Serie: string; Folio: string; Fecha: string; Sello: ""; NoCertificado: ""; Certificado: ""; FormaPago: string; MetodoPago: string;
  SubTotal: string; Descuento?: string; Moneda: "MXN"; Total: string; TipoDeComprobante: "I"; Exportacion: "01"; LugarExpedicion: string;
  CfdiRelacionados?: readonly Readonly<{ TipoRelacion: "04"; CfdiRelacionado: readonly Readonly<{ UUID: string }>[] }>[];
  Emisor: Readonly<{ Rfc: string; Nombre: string; RegimenFiscal: string }>;
  Receptor: Readonly<{ Rfc: string; Nombre: string; DomicilioFiscalReceptor: string; RegimenFiscalReceptor: string; UsoCFDI: string }>;
  Conceptos: readonly CfdiConcept[];
  Impuestos?: Readonly<{ Retenciones?: readonly Readonly<{ Impuesto: string; Importe: string }>[]; Traslados?: readonly CfdiTax[]; TotalImpuestosRetenidos?: string; TotalImpuestosTrasladados?: string }>;
}>;

type Text = string | null | undefined;
export type CfdiInput = Readonly<{
  folio: string; issuedAt: string; credit: boolean; paymentForm: Text; applyTaxes: boolean; total: string; placeZip: Text;
  /** Fiscal folio of the invoice this one replaces. */
  replacedUuid?: Text;
  issuer: Readonly<{ rfc: Text; name: Text; regime: Text }>;
  receiver: Readonly<{ rfc: Text; name: Text; zip: Text; regime: Text; use: Text }>;
  lines: readonly Readonly<{ sku: Text; product: string; satCode: Text; unitCode: Text; unit: Text; quantity: string; unitPrice: string; subtotal: string; taxAmount: string; withheldAmount: string; total: string; taxDetail: unknown }>[];
}>;

export const scaled = (value: string, scale: number) => BigInt(normalizeDecimal(value, { precision: 38, scale }).replace(".", ""));
export const divide = (value: bigint, divisor: bigint) => (value + divisor / 2n) / divisor;
export function text(value: bigint, scale: number) {
  const digits = value.toString().padStart(scale + 1, "0");
  return `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}
/** The SAT forbids "|" and repeated spaces. */
export const clean = (value: Text, limit: number) => String(value ?? "").replace(/[|\s]+/g, " ").trim().slice(0, limit);
const taxCodes: Readonly<Record<string, string>> = { isr: "001", iva: "002", ieps: "003" };
const genericRfcs = ["XAXX010101000", "XEXX010101000"];

/** Local time of issue as the SAT writes it: 2026-12-21T09:30:00. */
export function issueTime(date: Date, timeZone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(date).map(part => [part.type, part.value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

/** Rate as a fraction with the SAT's six decimals, or null when it would lose digits. */
function rate(percent: string) {
  const value = scaled(percent, 6);
  return value % 100n === 0n ? text(value / 100n, 6) : null;
}

type Charge = { withholding: boolean; code: string; exempt: boolean; rate: string; base: bigint; amount: bigint };
function charges(taxes: readonly TaxSnapshot[], net: bigint): Charge[] | string {
  const unsupported = taxes.find(tax => !taxCodes[tax.kind] || tax.factor === "fixed" || (tax.factor === "rate" && rate(tax.amount) === null));
  if (unsupported) {
    return !taxCodes[unsupported.kind] ? `el impuesto «${unsupported.name}» es local u otro y todavía no se timbra`
      : unsupported.factor === "fixed" ? `el impuesto «${unsupported.name}» es por cuota y todavía no se timbra`
        : `la tasa de «${unsupported.name}» tiene más de 4 decimales`;
  }
  const amount = (tax: TaxSnapshot, base: bigint) => tax.factor === "exempt" ? 0n : divide(base * scaled(tax.amount, 6), 10n ** 8n);
  const excise = taxes.filter(tax => tax.kind === "ieps" && tax.nature === "transfer").reduce((sum, tax) => sum + amount(tax, net), 0n);
  return taxes.map(tax => {
    // Same bases as the sale: transferred VAT includes IEPS.
    const base = tax.kind === "iva" && tax.nature === "transfer" ? net + excise : net;
    return { withholding: tax.nature === "withholding", code: taxCodes[tax.kind], exempt: tax.factor === "exempt", rate: rate(tax.amount) ?? "", base, amount: amount(tax, base) };
  });
}
const node = (charge: Charge): CfdiTax => ({
  Base: text(charge.base, 2), Impuesto: charge.code, TipoFactor: charge.exempt ? "Exento" : "Tasa",
  ...(charge.exempt ? {} : { TasaOCuota: charge.rate, Importe: text(charge.amount, 2) }),
});

/** Issuer, place and receiver of any voucher. What is missing is added to `missing`. */
export function voucherParties({ issuer, receiver, placeZip }: Pick<CfdiInput, "issuer" | "receiver" | "placeZip">, missing: string[]) {
  const need = (value: Text, message: string) => { const result = clean(value, 300); if (!result) missing.push(message); return result; };
  const emisor = {
    Rfc: need(issuer.rfc, "RFC del emisor, en Timbrado"), Nombre: need(issuer.name, "Razón social del emisor, en Timbrado"), RegimenFiscal: need(issuer.regime, "Régimen fiscal del emisor, en Timbrado"),
  };
  const place = need(placeZip, "Código postal de la sucursal o del emisor");
  const receptor = {
    Rfc: need(receiver.rfc, "RFC del cliente"), Nombre: need(receiver.name, "Nombre fiscal del cliente"), DomicilioFiscalReceptor: need(receiver.zip, "Código postal del cliente"),
    RegimenFiscalReceptor: need(receiver.regime, "Régimen fiscal del cliente"), UsoCFDI: need(receiver.use, "Uso de CFDI del cliente"),
  };
  if (genericRfcs.includes(receptor.Rfc)) missing.push("RFC propio del cliente: el genérico se factura con la factura global, todavía no disponible");
  const issuerRegime = regimeMismatch(emisor.Rfc, emisor.RegimenFiscal), receiverRegime = regimeMismatch(receptor.Rfc, receptor.RegimenFiscalReceptor);
  if (issuerRegime) missing.push(`Corregir el régimen fiscal del emisor, en Timbrado: ${issuerRegime}`);
  if (receiverRegime) missing.push(`Corregir el régimen fiscal del cliente: ${receiverRegime}`);
  return { place, emisor, receptor };
}

/** Everything missing at once, so the user fixes it in one pass; or the voucher ready to send. */
export function buildCfdi(input: CfdiInput): { ok: true; payload: CfdiPayload } | { ok: false; missing: string[] } {
  const missing: string[] = [];
  const { place, emisor, receptor } = voucherParties(input, missing);
  const form = input.credit ? "99" : clean(input.paymentForm, 2);
  if (!form) missing.push("Forma de pago de la factura");
  if (scaled(input.total, 2) <= 0n) missing.push("Un total mayor que cero");

  let gross = 0n, discount = 0n, transferred = 0n, withheld = 0n;
  const summary = new Map<string, Charge>(), retained = new Map<string, bigint>();
  const concepts = input.lines.map((line): CfdiConcept => {
    const name = clean(line.product, 1000) || "Producto";
    if (!line.satCode) missing.push(`Clave SAT del producto «${name}»`);
    if (!line.unitCode) missing.push(`Clave SAT de la unidad «${clean(line.unit, 20) || "sin nombre"}»`);
    const amount = divide(scaled(line.quantity, 6) * scaled(line.unitPrice, 6), 10n ** 10n), net = scaled(line.subtotal, 2), saving = amount - net;
    if (net <= 0n) missing.push(`Importe mayor que cero en «${name}»`);
    const taxes = parseTaxes(line.taxDetail);
    if (!input.applyTaxes && taxes.length) missing.push(`«${name}» tiene impuestos y la factura no los aplica`);
    const found = input.applyTaxes ? charges(taxes, net) : [];
    if (typeof found === "string") missing.push(`«${name}»: ${found}`);
    const rows = typeof found === "string" ? [] : found;
    const sum = (withholding: boolean) => rows.filter(row => row.withholding === withholding).reduce((total, row) => total + row.amount, 0n);
    // The voucher must add up to exactly what the ERP charged.
    if (typeof found !== "string" && (saving < 0n || sum(false) !== scaled(line.taxAmount, 2) || sum(true) !== scaled(line.withheldAmount, 2))) missing.push(`«${name}»: sus importes no coinciden con sus impuestos`);
    gross += amount; discount += saving; transferred += sum(false); withheld += sum(true);
    for (const row of rows) {
      if (row.withholding) { retained.set(row.code, (retained.get(row.code) ?? 0n) + row.amount); continue; }
      const key = `${row.code}|${row.exempt}|${row.rate}`, before = summary.get(key);
      summary.set(key, before ? { ...before, base: before.base + row.base, amount: before.amount + row.amount } : row);
    }
    const Traslados = rows.filter(row => !row.withholding).map(node), Retenciones = rows.filter(row => row.withholding).map(node);
    return {
      ClaveProdServ: line.satCode ?? "", ...(clean(line.sku, 100) ? { NoIdentificacion: clean(line.sku, 100) } : {}), Cantidad: normalizeDecimal(line.quantity, { precision: 24, scale: 6 }),
      ClaveUnidad: line.unitCode ?? "", ...(clean(line.unit, 20) ? { Unidad: clean(line.unit, 20) } : {}), Descripcion: name,
      ValorUnitario: normalizeDecimal(line.unitPrice, { precision: 24, scale: 6 }), Importe: text(amount, 2), ...(saving > 0n ? { Descuento: text(saving, 2) } : {}),
      ObjetoImp: rows.length ? "02" : "01",
      ...(rows.length ? { Impuestos: { ...(Traslados.length ? { Traslados } : {}), ...(Retenciones.length ? { Retenciones } : {}) } } : {}),
    };
  });
  if (!concepts.length) missing.push("Productos en la factura");
  if (!missing.length && gross - discount + transferred - withheld !== scaled(input.total, 2)) missing.push("El total de la factura no coincide con sus productos");
  if (missing.length) return { ok: false, missing: [...new Set(missing)] };

  const [serie, folio] = input.folio.split(/-(?=[^-]*$)/);
  const traslados = [...summary.values()];
  return {
    ok: true,
    payload: {
      Version: "4.0", Serie: folio ? serie : "", Folio: folio ?? serie, Fecha: input.issuedAt, Sello: "", NoCertificado: "", Certificado: "",
      FormaPago: form, MetodoPago: input.credit ? "PPD" : "PUE", SubTotal: text(gross, 2), ...(discount > 0n ? { Descuento: text(discount, 2) } : {}),
      Moneda: "MXN", Total: text(scaled(input.total, 2), 2), TipoDeComprobante: "I", Exportacion: "01", LugarExpedicion: place,
      ...(input.replacedUuid ? { CfdiRelacionados: [{ TipoRelacion: "04", CfdiRelacionado: [{ UUID: input.replacedUuid }] }] } : {}), Emisor: emisor, Receptor: receptor, Conceptos: concepts,
      ...(traslados.length || retained.size ? {
        Impuestos: {
          ...(retained.size ? { Retenciones: [...retained].map(([Impuesto, value]) => ({ Impuesto, Importe: text(value, 2) })), TotalImpuestosRetenidos: text(withheld, 2) } : {}),
          ...(traslados.length ? { Traslados: traslados.map(node) } : {}),
          // Only exempt concepts: the SAT forbids the total.
          ...(traslados.some(row => !row.exempt) ? { TotalImpuestosTrasladados: text(transferred, 2) } : {}),
        },
      } : {}),
    },
  };
}
