import assert from "node:assert/strict";
import { test } from "node:test";
import { computeLine, sumLines, type TaxSnapshot } from "@/modules/product/lib/amounts";
import { buildCfdi, issueTime, type CfdiInput } from "./cfdi-build";

const tax = (patch: Partial<TaxSnapshot> = {}): TaxSnapshot => ({ name: "IVA 16 %", kind: "iva", nature: "transfer", factor: "rate", amount: "16", recoverable: true, ...patch });
const line = (quantity: string, unitPrice: string, discount: string, taxes: TaxSnapshot[], patch: object = {}) => {
  const amounts = computeLine({ quantity, packagingQuantity: "1", unitPrice, discount, taxes, applyTaxes: true });
  return { sku: "TOR", product: "Tornillo", satCode: "31161500", unitCode: "H87", unit: "Pieza", quantity, unitPrice, ...amounts, taxDetail: JSON.stringify(taxes), ...patch };
};
const input = (lines: ReturnType<typeof line>[], patch: Partial<CfdiInput> = {}): CfdiInput => ({
  folio: "FC-000012", issuedAt: "2026-12-21T09:30:00", credit: false, paymentForm: "03", applyTaxes: true, total: sumLines(lines).total, placeZip: "44100",
  issuer: { rfc: "EKU9003173C9", name: "ESCUELA KEMPER URGATE", regime: "601" }, receiver: { rfc: "URE180429TM6", name: "UNIVERSIDAD ROBOTICA ESPAÑOLA", zip: "65000", regime: "601", use: "G03" }, lines, ...patch,
});
const built = (value: CfdiInput) => { const result = buildCfdi(value); assert.ok(result.ok, JSON.stringify(result)); return result.payload; };

test("arma una venta de contado con descuento e IVA", () => {
  const cfdi = built(input([line("10", "20", "10", [tax()]), line("1", "100", "0", [])]));
  assert.deepEqual([cfdi.Serie, cfdi.Folio, cfdi.MetodoPago, cfdi.FormaPago], ["FC", "000012", "PUE", "03"]);
  assert.deepEqual([cfdi.SubTotal, cfdi.Descuento, cfdi.Total], ["300.00", "20.00", "308.80"]);
  assert.deepEqual([cfdi.Conceptos[0].Importe, cfdi.Conceptos[0].Descuento, cfdi.Conceptos[0].ObjetoImp, cfdi.Conceptos[1].ObjetoImp], ["200.00", "20.00", "02", "01"]);
  assert.deepEqual(cfdi.Impuestos, { Traslados: [{ Base: "180.00", Impuesto: "002", TipoFactor: "Tasa", TasaOCuota: "0.160000", Importe: "28.80" }], TotalImpuestosTrasladados: "28.80" });
});

test("a crédito siempre es PPD con forma 99", () => {
  const cfdi = built(input([line("1", "100", "0", [tax()])], { credit: true, paymentForm: null }));
  assert.deepEqual([cfdi.MetodoPago, cfdi.FormaPago], ["PPD", "99"]);
});

test("IEPS entra en la base del IVA y las retenciones se resumen por impuesto", () => {
  const cfdi = built(input([line("3", "33.33", "0", [tax(), tax({ name: "IEPS", kind: "ieps", amount: "8" }), tax({ name: "Ret. IVA", nature: "withholding", amount: "10.6667" }), tax({ name: "ISR", kind: "isr", nature: "withholding", amount: "1.25" })])]));
  assert.deepEqual(cfdi.Impuestos?.Traslados?.map(row => [row.Impuesto, row.Base, row.TasaOCuota, row.Importe]), [["002", "107.99", "0.160000", "17.28"], ["003", "99.99", "0.080000", "8.00"]]);
  assert.deepEqual(cfdi.Impuestos?.Retenciones, [{ Impuesto: "002", Importe: "10.67" }, { Impuesto: "001", Importe: "1.25" }]);
  assert.deepEqual([cfdi.Impuestos?.TotalImpuestosTrasladados, cfdi.Impuestos?.TotalImpuestosRetenidos, cfdi.Total], ["25.28", "11.92", "113.35"]);
});

test("sólo exento no lleva total de traslados", () => {
  const cfdi = built(input([line("1", "50", "0", [tax({ name: "Exento", factor: "exempt", amount: "0" })])]));
  assert.deepEqual(cfdi.Impuestos, { Traslados: [{ Base: "50.00", Impuesto: "002", TipoFactor: "Exento" }] });
});

test("la factura que sustituye a otra se relaciona con ella", () => {
  const lines = [line("1", "100", "0", [tax()])];
  assert.deepEqual(built(input(lines, { replacedUuid: "ABC" })).CfdiRelacionados, [{ TipoRelacion: "04", CfdiRelacionado: [{ UUID: "ABC" }] }]);
  assert.equal(built(input(lines)).CfdiRelacionados, undefined);
});

test("informa de una vez todo lo que falta", () => {
  const result = buildCfdi(input([line("1", "100", "0", [tax()], { satCode: null, unitCode: "" })], { paymentForm: null, receiver: { rfc: null, name: "X", zip: "", regime: null, use: null } }));
  assert.ok(!result.ok);
  for (const expected of [/RFC del cliente/, /postal del cliente/, /Régimen fiscal del cliente/, /Uso de CFDI/, /Forma de pago/, /Clave SAT del producto «Tornillo»/, /unidad «Pieza»/]) assert.match(result.missing.join("\n"), expected);
});

test("rechaza lo que todavía no se timbra", () => {
  const missing = (value: CfdiInput) => { const result = buildCfdi(value); assert.ok(!result.ok); return result.missing.join("\n"); };
  assert.match(missing(input([line("1", "100", "0", [tax({ name: "Hospedaje", kind: "other", amount: "3" })])])), /local u otro/);
  assert.match(missing(input([line("1", "100", "0", [tax({ name: "Cuota", kind: "ieps", factor: "fixed", amount: "2" })])])), /por cuota/);
  assert.match(missing(input([line("1", "100", "0", [])], { receiver: { rfc: "XAXX010101000", name: "PUBLICO EN GENERAL", zip: "44100", regime: "616", use: "S01" } })), /factura global/);
  assert.match(missing(input([line("1", "100", "0", [tax()])], { total: "99.00" })), /no coincide/);
});

test("el régimen debe corresponder al tipo de persona del RFC", () => {
  const lines = [line("1", "100", "0", [tax()])], person = "CACX7605101P8";
  const regimes = (issuer: string, receiver: string) => buildCfdi(input(lines, {
    issuer: { rfc: person, name: "XOCHILT CASAS CHAVEZ", regime: issuer }, receiver: { rfc: "URE180429TM6", name: "UNIVERSIDAD ROBOTICA ESPAÑOLA", zip: "65000", regime: receiver, use: "G03" },
  }));
  const wrong = regimes("601", "612");
  assert.ok(!wrong.ok);
  assert.match(wrong.missing.join("\n"), /emisor.*601 es de persona moral[^]*cliente.*612 es de persona física/);
  for (const regime of ["612", "626"]) assert.ok(regimes(regime, "626").ok, regime);
});

test("la hora de emisión es la del lugar, no la del servidor", () => {
  const date = new Date("2026-12-21T06:05:09Z");
  assert.equal(issueTime(date, "America/Mexico_City"), "2026-12-21T00:05:09");
  assert.equal(issueTime(date, "America/Tijuana"), "2026-12-20T22:05:09");
});
