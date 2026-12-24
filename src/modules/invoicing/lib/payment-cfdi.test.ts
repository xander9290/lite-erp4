import assert from "node:assert/strict";
import { test } from "node:test";
import { computeLine, sumLines, type TaxSnapshot } from "@/modules/product/lib/amounts";
import { buildCfdi, type CfdiPayload } from "./cfdi-build";
import { buildPaymentCfdi, paymentOf, type PaymentCfdiInput } from "./payment-cfdi";

const issuer = { rfc: "EKU9003173C9", name: "ESCUELA KEMPER URGATE", regime: "601" }, receiver = { rfc: "URE180429TM6", name: "UNIVERSIDAD ROBOTICA ESPAÑOLA", zip: "86991", regime: "601" };
const tax = (patch: Partial<TaxSnapshot> = {}): TaxSnapshot => ({ name: "IVA 16 %", kind: "iva", nature: "transfer", factor: "rate", amount: "16", recoverable: true, ...patch });
const uuid = "DACA5D85-B8CD-463B-A056-B021FE33C2F9";
function invoice(...lines: [price: string, taxes: TaxSnapshot[]][]): CfdiPayload {
  const rows = lines.map(([unitPrice, taxes]) => {
    const amounts = computeLine({ quantity: "1", packagingQuantity: "1", unitPrice, discount: "0", taxes, applyTaxes: true });
    return { sku: "A", product: "Producto", satCode: "31161500", unitCode: "H87", unit: "Pieza", quantity: "1", unitPrice, ...amounts, taxDetail: JSON.stringify(taxes) };
  });
  const result = buildCfdi({ folio: "FC-000007", issuedAt: "2026-12-01T09:00:00", credit: true, paymentForm: null, applyTaxes: true, total: sumLines(rows).total, placeZip: "64530", issuer, receiver: { ...receiver, use: "G03" }, lines: rows });
  assert.ok(result.ok, JSON.stringify(result));
  return result.payload;
}
const input = (documents: PaymentCfdiInput["documents"], patch: Partial<PaymentCfdiInput> = {}): PaymentCfdiInput => ({
  folio: "CB-000003", issuedAt: "2026-12-24T10:00:00", paymentDate: "2026-12-23", paymentForm: "03", reference: "SPEI 123", placeZip: "64530", issuer, receiver, documents, ...patch,
});
const built = (value: PaymentCfdiInput) => { const result = buildPaymentCfdi(value); assert.ok(result.ok, JSON.stringify(result)); return result.payload; };

test("pago total: comprobante en cero y los impuestos de la factura", () => {
  const cfdi = built(input([{ uuid, voucher: invoice(["100", [tax()]]), installment: 1, previousBalance: "116.00", paid: "116.00" }]));
  assert.deepEqual([cfdi.TipoDeComprobante, cfdi.Moneda, cfdi.SubTotal, cfdi.Total, cfdi.Receptor.UsoCFDI], ["P", "XXX", "0", "0", "CP01"]);
  assert.ok(!("FormaPago" in cfdi) && !("MetodoPago" in cfdi) && !("Impuestos" in cfdi));
  const { Totales, Pago: [payment] } = paymentOf(cfdi);
  assert.deepEqual(Totales, { TotalTrasladosBaseIVA16: "100.00", TotalTrasladosImpuestoIVA16: "16.00", MontoTotalPagos: "116.00" });
  assert.deepEqual([payment.FechaPago, payment.FormaDePagoP, payment.Monto, payment.NumOperacion, payment.TipoCambioP], ["2026-12-23T12:00:00", "03", "116.00", "SPEI 123", "1"]);
  const [row] = payment.DoctoRelacionado;
  assert.deepEqual([row.Serie, row.Folio, row.NumParcialidad, row.ImpSaldoAnt, row.ImpSaldoInsoluto, row.ObjetoImpDR], ["FC", "000007", "1", "116.00", "0.00", "02"]);
  assert.deepEqual(row.ImpuestosDR, { TrasladosDR: [{ BaseDR: "100.000000", ImpuestoDR: "002", TipoFactorDR: "Tasa", TasaOCuotaDR: "0.160000", ImporteDR: "16.000000" }] });
});

test("pago parcial: base proporcional y cada importe dentro de la tolerancia del SAT", () => {
  const cfdi = built(input([
    { uuid, voucher: invoice(["100", [tax()]], ["33.33", [tax({ amount: "0", name: "IVA 0 %" })]]), installment: 2, previousBalance: "100.00", paid: "50.01" },
    { uuid: uuid.replace("DACA", "BACA"), voucher: invoice(["77.77", [tax()]]), installment: 1, previousBalance: "90.21", paid: "10.00" },
  ]));
  const { Totales, Pago: [payment] } = paymentOf(cfdi);
  assert.deepEqual([payment.Monto, Totales.MontoTotalPagos, payment.DoctoRelacionado[0].ImpSaldoInsoluto], ["60.01", "60.01", "49.99"]);
  assert.equal(Totales.TotalTrasladosImpuestoIVA0, "0.00");
  const rows = payment.DoctoRelacionado.flatMap(row => row.ImpuestosDR?.TrasladosDR ?? []);
  for (const row of rows) assert.ok(Math.abs(Number(row.BaseDR) * Number(row.TasaOCuotaDR) - Number(row.ImporteDR)) <= 0.000001, JSON.stringify(row));
  for (const total of payment.ImpuestosP?.TrasladosP ?? []) {
    const same = rows.filter(row => row.TasaOCuotaDR === total.TasaOCuotaP);
    assert.equal(same.reduce((sum, row) => sum + Number(row.BaseDR), 0).toFixed(6), total.BaseP);
    assert.equal(same.reduce((sum, row) => sum + Number(row.ImporteDR), 0).toFixed(6), total.ImporteP);
  }
});

test("exento, IEPS, retenciones y facturas sin impuestos", () => {
  const taxed = built(input([{ uuid, voucher: invoice(["100", [tax(), tax({ name: "IEPS", kind: "ieps", amount: "8" }), tax({ name: "ISR", kind: "isr", nature: "withholding", amount: "10" })]], ["50", [tax({ name: "Exento", factor: "exempt", amount: "0" })]]), installment: 1, previousBalance: "165.28", paid: "165.28" }]));
  const { Totales, Pago: [payment] } = paymentOf(taxed);
  assert.deepEqual(Totales, { TotalRetencionesISR: "10.00", TotalTrasladosBaseIVA16: "108.00", TotalTrasladosImpuestoIVA16: "17.28", TotalTrasladosBaseIVAExento: "50.00", MontoTotalPagos: "165.28" });
  assert.deepEqual(payment.ImpuestosP?.RetencionesP, [{ ImpuestoP: "001", ImporteP: "10.000000" }]);
  assert.deepEqual(payment.ImpuestosP?.TrasladosP?.find(row => row.TipoFactorP === "Exento"), { BaseP: "50.000000", ImpuestoP: "002", TipoFactorP: "Exento" });
  const plain = paymentOf(built(input([{ uuid, voucher: invoice(["100", []]), installment: 1, previousBalance: "100.00", paid: "1.00" }]))).Pago[0];
  assert.deepEqual([plain.DoctoRelacionado[0].ObjetoImpDR, plain.DoctoRelacionado[0].ImpuestosDR, plain.ImpuestosP], ["01", undefined, undefined]);
});

test("informa todo lo que falta", () => {
  const result = buildPaymentCfdi(input([{ uuid, voucher: invoice(["100", [tax()]]), installment: 1, previousBalance: "10.00", paid: "20.00" }], { paymentForm: null, paymentDate: "2026-12-25", receiver: { ...receiver, rfc: "XIA190128J61" } }));
  assert.ok(!result.ok);
  assert.match(result.missing.join("; "), /Forma de pago.*futura.*RFC con que se timbró FC-000007.*no pase de su saldo/);
});
