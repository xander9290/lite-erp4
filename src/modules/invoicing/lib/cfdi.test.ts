import assert from "node:assert/strict";
import test from "node:test";
import { readCfdi } from "./cfdi";

const voucher = (attributes = 'Version="4.0" Serie="a" Folio="100" Fecha="2026-12-19T10:15:00" SubTotal="580.00" Total="656.805" Moneda="MXN" TipoDeComprobante="I"', extra = "") => `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" ${attributes}>
  ${extra}
  <cfdi:Emisor Rfc="pro010101ab1" Nombre="Proveedor &amp; Hijos" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="MAT010101AA1" Nombre="Matriz"/>
  <cfdi:Complemento><tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital" Version="1.1" UUID="6f0e2b8a-1c3d-4e5f-8a9b-0c1d2e3f4a5b"/></cfdi:Complemento>
</cfdi:Comprobante>`;

test("a CFDI 4.0 gives folio, date, total, issuer and stamp", () => {
  assert.deepEqual(readCfdi(voucher()), {
    version: "4.0", type: "I", currency: "MXN", folio: "A-100", date: "2026-12-19", subtotal: "580.00", total: "656.81",
    issuerRfc: "PRO010101AB1", issuerName: "Proveedor & Hijos", receiverRfc: "MAT010101AA1", uuid: "6F0E2B8A-1C3D-4E5F-8A9B-0C1D2E3F4A5B",
  });
});

test("folio and stamp are optional; the date and amounts are not", () => {
  const plain = readCfdi(voucher('Version="3.3" Fecha="2026-01-02T00:00:00" SubTotal="10" Total="11.6" Moneda="MXN" TipoDeComprobante="I"').replace(/<cfdi:Complemento>.*<\/cfdi:Complemento>/, ""));
  assert.deepEqual([plain.folio, plain.uuid, plain.total], [null, null, "11.60"]);
  assert.throws(() => readCfdi(voucher('Version="4.0" Total="1" SubTotal="1"')), /fecha/);
  assert.throws(() => readCfdi(voucher('Version="4.0" Fecha="2026-01-02T00:00:00" SubTotal="1" Total="-1"')), /total/);
});

test("anything else is rejected before reading", () => {
  assert.throws(() => readCfdi(""), /vacío/);
  assert.throws(() => readCfdi("<factura/>"), /no es un CFDI/);
  assert.throws(() => readCfdi(voucher('Version="2.0" Fecha="2026-01-02T00:00:00" SubTotal="1" Total="1"')), /3\.3 o 4\.0/);
  assert.throws(() => readCfdi(`<!DOCTYPE x [<!ENTITY a "b">]>${voucher()}`), /no permitidas/);
  assert.throws(() => readCfdi(" ".repeat(900_001)), /900 KB/);
});

test("a commented voucher is ignored", () => {
  const hidden = `<!-- <cfdi:Comprobante Version="4.0" Fecha="2020-01-01T00:00:00" SubTotal="1" Total="1"/> -->${voucher()}`;
  assert.equal(readCfdi(hidden).date, "2026-12-19");
});
