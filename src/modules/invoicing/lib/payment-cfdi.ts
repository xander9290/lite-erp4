import { clean, divide, scaled, text, voucherParties, type CfdiInput, type CfdiPayload } from "./cfdi-build";

/** CFDI 4.0 of type P with the SAT's «Recepción de pagos 2.0», as SW sapien's JSON service receives it. MXN only. */
type PaidTax = Readonly<{ BaseDR: string; ImpuestoDR: string; TipoFactorDR: string; TasaOCuotaDR?: string; ImporteDR?: string }>;
type TaxTotal = Readonly<{ BaseP: string; ImpuestoP: string; TipoFactorP: string; TasaOCuotaP?: string; ImporteP?: string }>;
export type PaidDocument = Readonly<{
  IdDocumento: string; Serie?: string; Folio?: string; MonedaDR: "MXN"; EquivalenciaDR: "1"; NumParcialidad: string; ImpSaldoAnt: string; ImpPagado: string; ImpSaldoInsoluto: string; ObjetoImpDR: "01" | "02";
  ImpuestosDR?: Readonly<{ RetencionesDR?: readonly PaidTax[]; TrasladosDR?: readonly PaidTax[] }>;
}>;
export type PaymentNode = Readonly<{
  FechaPago: string; FormaDePagoP: string; MonedaP: "MXN"; TipoCambioP: "1"; Monto: string; NumOperacion?: string; DoctoRelacionado: readonly PaidDocument[];
  ImpuestosP?: Readonly<{ RetencionesP?: readonly Readonly<{ ImpuestoP: string; ImporteP: string }>[]; TrasladosP?: readonly TaxTotal[] }>;
}>;
export type PaymentPayload = Readonly<{
  Version: "4.0"; Serie: string; Folio: string; Fecha: string; Sello: ""; NoCertificado: ""; Certificado: ""; SubTotal: "0"; Moneda: "XXX"; Total: "0"; TipoDeComprobante: "P"; Exportacion: "01"; LugarExpedicion: string;
  Emisor: CfdiPayload["Emisor"]; Receptor: CfdiPayload["Receptor"];
  Conceptos: readonly Readonly<Record<"ClaveProdServ" | "Cantidad" | "ClaveUnidad" | "Descripcion" | "ValorUnitario" | "Importe" | "ObjetoImp", string>>[];
  Complemento: Readonly<{ Any: readonly [Readonly<{ "Pago20:Pagos": Readonly<{ Version: "2.0"; Totales: Readonly<Record<string, string>>; Pago: readonly [PaymentNode] }> }>] }>;
}>;
export const paymentOf = (payload: PaymentPayload) => payload.Complemento.Any[0]["Pago20:Pagos"];

export type PaymentCfdiInput = Readonly<{
  folio: string; issuedAt: string; paymentDate: string; paymentForm: string | null; reference?: string | null; placeZip: CfdiInput["placeZip"];
  issuer: CfdiInput["issuer"]; receiver: Omit<CfdiInput["receiver"], "use">;
  /** Each credit invoice with the voucher that was stamped: its taxes are spread over what is paid. */
  documents: readonly Readonly<{ uuid: string; voucher: CfdiPayload; installment: number; previousBalance: string; paid: string }>[];
}>;

type Share = { withholding: boolean; code: string; factor: string; rate?: string; base: bigint; amount: bigint };
const keyOf = (row: Pick<Share, "withholding" | "code" | "factor" | "rate">) => `${row.withholding}|${row.code}|${row.factor}|${row.rate ?? ""}`;
function group(rows: readonly Share[]) {
  const found = new Map<string, Share>();
  for (const row of rows) {
    const before = found.get(keyOf(row));
    found.set(keyOf(row), before ? { ...before, base: before.base + row.base, amount: before.amount + row.amount } : row);
  }
  return [...found.values()];
}

/** The invoice's taxes in proportion to what is paid. Six decimals: the SAT checks base × rate of each one. */
function shares(voucher: CfdiPayload, paid: bigint): Share[] {
  const total = scaled(voucher.Total, 2);
  const rows = voucher.Conceptos.flatMap(({ Impuestos: taxes }) => ([[false, taxes?.Traslados], [true, taxes?.Retenciones]] as const).flatMap(([withholding, list]) =>
    (list ?? []).map((tax): Share => ({ withholding, code: tax.Impuesto, factor: tax.TipoFactor, rate: tax.TasaOCuota, base: scaled(tax.Base, 2), amount: 0n }))));
  return group(rows).map(row => {
    const base = divide(row.base * paid * 10_000n, total);
    return { ...row, base, amount: row.rate ? divide(base * scaled(row.rate, 6), 1_000_000n) : 0n };
  }).filter(row => row.base > 0n);
}

const withheldTotals: Readonly<Record<string, string>> = { "001": "ISR", "002": "IVA", "003": "IEPS" };
const vatTotals: Readonly<Record<string, string>> = { "0.160000": "IVA16", "0.080000": "IVA8", "0.000000": "IVA0" };

/** Everything missing at once; or the voucher ready to send. */
export function buildPaymentCfdi(input: PaymentCfdiInput): { ok: true; payload: PaymentPayload } | { ok: false; missing: string[] } {
  const missing: string[] = [];
  const { place, emisor, receptor } = voucherParties({ ...input, receiver: { ...input.receiver, use: "CP01" } }, missing);
  if (!input.paymentForm) missing.push("Forma de pago del cobro (si fue con tarjeta, elige crédito o débito)");
  if (input.paymentDate > input.issuedAt.slice(0, 10)) missing.push("Una fecha de cobro que no sea futura");
  if (!input.documents.length) missing.push("Facturas a crédito en el cobro");
  const all: Share[] = [];
  let amount = 0n;
  const documents = input.documents.map(({ uuid, voucher, installment, previousBalance, paid }): PaidDocument => {
    const name = `${voucher.Serie}-${voucher.Folio}`, before = scaled(previousBalance, 2), value = scaled(paid, 2);
    if (voucher.Receptor.Rfc !== receptor.Rfc) missing.push(`El RFC con que se timbró ${name}: es distinto al del cliente`);
    if (voucher.Emisor.Rfc !== emisor.Rfc) missing.push(`El RFC del emisor con que se timbró ${name}: es distinto al de Timbrado`);
    if (value <= 0n || value > before) missing.push(`Un importe de ${name} que no pase de su saldo`);
    const rows = shares(voucher, value);
    amount += value; all.push(...rows);
    const nodes = (withholding: boolean) => rows.filter(row => row.withholding === withholding).map((row): PaidTax => ({
      BaseDR: text(row.base, 6), ImpuestoDR: row.code, TipoFactorDR: row.factor, ...(row.rate ? { TasaOCuotaDR: row.rate, ImporteDR: text(row.amount, 6) } : {}),
    }));
    const RetencionesDR = nodes(true), TrasladosDR = nodes(false);
    return {
      IdDocumento: uuid, ...(voucher.Serie ? { Serie: voucher.Serie } : {}), Folio: voucher.Folio, MonedaDR: "MXN", EquivalenciaDR: "1", NumParcialidad: String(installment),
      ImpSaldoAnt: text(before, 2), ImpPagado: text(value, 2), ImpSaldoInsoluto: text(before > value ? before - value : 0n, 2), ObjetoImpDR: rows.length ? "02" : "01",
      ...(rows.length ? { ImpuestosDR: { ...(RetencionesDR.length ? { RetencionesDR } : {}), ...(TrasladosDR.length ? { TrasladosDR } : {}) } } : {}),
    };
  });
  if (missing.length) return { ok: false, missing: [...new Set(missing)] };

  const taxes = group(all), cents = (value: bigint) => text(divide(value, 10_000n), 2);
  const withheld = new Map<string, bigint>(), totals: Record<string, string> = {};
  for (const row of taxes.filter(item => item.withholding)) withheld.set(row.code, (withheld.get(row.code) ?? 0n) + row.amount);
  for (const [code, value] of withheld) totals[`TotalRetenciones${withheldTotals[code]}`] = cents(value);
  const transferred = taxes.filter(row => !row.withholding);
  // The SAT only totals VAT among the transferred taxes.
  for (const row of transferred.filter(item => item.code === "002")) {
    const name = row.rate ? vatTotals[row.rate] : "IVAExento";
    if (!name) continue;
    totals[`TotalTrasladosBase${name}`] = cents(row.base);
    if (row.rate) totals[`TotalTrasladosImpuesto${name}`] = cents(row.amount);
  }
  const [serie, folio] = input.folio.split(/-(?=[^-]*$)/), operation = clean(input.reference, 100);
  return {
    ok: true,
    payload: {
      Version: "4.0", Serie: folio ? serie : "", Folio: folio ?? serie, Fecha: input.issuedAt, Sello: "", NoCertificado: "", Certificado: "",
      SubTotal: "0", Moneda: "XXX", Total: "0", TipoDeComprobante: "P", Exportacion: "01", LugarExpedicion: place, Emisor: emisor, Receptor: receptor,
      Conceptos: [{ ClaveProdServ: "84111506", Cantidad: "1", ClaveUnidad: "ACT", Descripcion: "Pago", ValorUnitario: "0", Importe: "0", ObjetoImp: "01" }],
      Complemento: { Any: [{ "Pago20:Pagos": {
        Version: "2.0", Totales: { ...totals, MontoTotalPagos: text(amount, 2) },
        Pago: [{
          // Only the day is known; the SAT asks for noon then.
          FechaPago: `${input.paymentDate}T12:00:00`, FormaDePagoP: input.paymentForm!, MonedaP: "MXN", TipoCambioP: "1", Monto: text(amount, 2), ...(operation ? { NumOperacion: operation } : {}),
          DoctoRelacionado: documents,
          ...(taxes.length ? { ImpuestosP: {
            ...(withheld.size ? { RetencionesP: [...withheld].map(([ImpuestoP, value]) => ({ ImpuestoP, ImporteP: text(value, 6) })) } : {}),
            ...(transferred.length ? { TrasladosP: transferred.map(row => ({ BaseP: text(row.base, 6), ImpuestoP: row.code, TipoFactorP: row.factor, ...(row.rate ? { TasaOCuotaP: row.rate, ImporteP: text(row.amount, 6) } : {}) })) } : {}),
          } } : {}),
        }],
      } }] },
    },
  };
}
