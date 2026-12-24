import assert from "node:assert/strict";
import { test } from "node:test";
import { satStatus, swBalance, swCancel, swStamp } from "./sw-sapien";

const reply = (status: number, body: unknown) => async () => new Response(JSON.stringify(body), { status });
const env = { SW_SAPIEN_TEST_TOKEN: "secreto-de-prueba" };

test("consulta el saldo en el ambiente de pruebas con el token del servidor", async () => {
  let asked: [string, string | null] | undefined;
  const fetcher = (async (url: string, init: RequestInit) => {
    asked = [url, new Headers(init.headers).get("authorization")];
    return new Response(JSON.stringify({ status: "success", data: { stampsBalance: 12, isUnlimited: false } }));
  }) as unknown as typeof fetch;
  assert.deepEqual(await swBalance("test", { env, fetcher }), { stamps: 12, unlimited: false });
  assert.deepEqual(asked, ["https://api.test.sw.com.mx/management/v2/api/users/balance", "Bearer secreto-de-prueba"]);
});

test("explica el problema sin mostrar el token", async () => {
  const never = (async () => { throw new Error("no debía conectarse"); }) as unknown as typeof fetch;
  await assert.rejects(swBalance("test", { env: {}, fetcher: never }), /SW_SAPIEN_TEST_TOKEN/);
  await assert.rejects(swBalance("production", { env: { ...env, SW_SAPIEN_TOKEN: "x", NODE_ENV: "development" }, fetcher: never }), /ERP de producción/);
  for (const [status, expected] of [[401, /rechazó el token/], [500, /respuesta 500/], [200, /respuesta 200/]] as const) {
    await assert.rejects(swBalance("test", { env, fetcher: reply(status, { status: "error", message: "secreto-de-prueba" }) as typeof fetch }), (error: Error) => expected.test(error.message) && !error.message.includes("secreto"));
  }
  await assert.rejects(swBalance("test", { env, fetcher: never }), /No se pudo conectar/);
});

const uuid = "2ca12fd1-5224-4522-9997-9ba3ed31c4be";
const stamp = (status: number, body: unknown) => swStamp("test", "{}", "erp-1", { env, fetcher: reply(status, body) as typeof fetch });

test("timbra con el identificador del envío", async () => {
  let asked: [string, Headers, unknown] | undefined;
  const fetcher = (async (url: string, init: RequestInit) => {
    asked = [url, new Headers(init.headers), init.body];
    return new Response(JSON.stringify({ status: "success", data: { uuid, cfdi: "<cfdi/>", qrCode: "aaa", otro: "x" } }));
  }) as unknown as typeof fetch;
  assert.deepEqual(await swStamp("test", '{"a":1}', "erp-1", { env, fetcher }), { status: "stamped", uuid: uuid.toUpperCase(), xml: "<cfdi/>", data: { qrCode: "aaa" } });
  assert.deepEqual([asked?.[0], asked?.[1].get("customid"), asked?.[1].get("content-type"), asked?.[2]], ["https://services.test.sw.com.mx/v4/cfdi33/issue/json/v4", "erp-1", "application/jsontoxml", '{"a":1}']);
});

test("un envío repetido devuelve el primer timbre", async () => {
  const again = await stamp(400, { status: "error", message: "307. El comprobante contiene un timbre previo.", data: { uuid, cfdi: "<cfdi/>" } });
  assert.equal(again.status, "stamped");
  const other = await stamp(400, { status: "error", message: "CFDI3307 - Timbre duplicado.", data: { uuid, cfdi: "" } });
  assert.ok(other.status === "stamped" && other.xml === null);
});

test("distingue un rechazo de un resultado desconocido", async () => {
  const refused = await stamp(400, { status: "error", message: "CFDI40147 - secreto-de-prueba", messageDetail: "Régimen inválido", data: null });
  assert.ok(refused.status === "rejected" && refused.message === "CFDI40147 - … Régimen inválido");
  const token = await stamp(401, { status: "error", message: "x" });
  assert.ok(token.status === "rejected" && token.credentials);
  for (const status of [200, 408, 429, 500, 503]) assert.equal((await stamp(status, { status: "error", message: "x" })).status, "unknown", String(status));
  const offline = (async () => { throw new Error("secreto-de-prueba"); }) as unknown as typeof fetch;
  assert.equal((await swStamp("test", "{}", "erp-1", { env, fetcher: offline })).status, "unknown");
});

const cancel = (status: number, body: unknown) => swCancel("test", { rfc: "EKU9003173C9", uuid, reason: "02" }, { env, fetcher: reply(status, body) as typeof fetch });

test("solicita la cancelación con el certificado de la cuenta", async () => {
  let asked = "";
  const fetcher = (async (url: string) => { asked = url; return new Response(JSON.stringify({ status: "success", data: { acuse: "<Acuse/>", uuid: { [uuid.toUpperCase()]: "201" } } })); }) as unknown as typeof fetch;
  assert.deepEqual(await swCancel("test", { rfc: "L&O950913MSA", uuid, reason: "01", substitute: "otro" }, { env, fetcher }), { status: "received", previous: false, receipt: "<Acuse/>" });
  assert.equal(asked, `https://services.test.sw.com.mx/cfdi33/cancel/L%26O950913MSA/${uuid}/01/otro`);
});

test("distingue solicitud recibida, rechazada y sin respuesta", async () => {
  const code = (value: string) => cancel(200, { status: "success", data: { uuid: { [uuid]: value } } });
  const previous = await code("202");
  assert.ok(previous.status === "received" && previous.previous);
  const early = await code("205");
  assert.ok(early.status === "rejected" && /48 horas.*205/.test(early.message));
  const refused = await cancel(400, { status: "error", message: "CACFDI33", messageDetail: "secreto-de-prueba inválido", data: null });
  assert.ok(refused.status === "rejected" && refused.message === "CACFDI33 … inválido");
  assert.equal((await cancel(200, { status: "success", data: null })).status, "unknown");
  for (const status of [401, 429, 500]) assert.equal((await cancel(status, { status: "error", message: "x" })).status, "unknown", String(status));
});

test("consulta el estado ante el SAT", async () => {
  const bodies: string[] = [];
  const answer = (state: string, cancellation: string) => `<s:Envelope><a:Estado>${state}</a:Estado>${cancellation ? `<a:EstatusCancelacion>${cancellation}</a:EstatusCancelacion>` : "<a:EstatusCancelacion/>"}</s:Envelope>`;
  const ask = (receiver: string, ...answers: string[]) => satStatus("test", { issuer: "EKU9003173C9", receiver, total: "20.47", uuid, seal: "xxxxxxxxuDu8/g==" }, {
    fetcher: (async (_url: string, init: RequestInit) => { bodies.push(String(init.body)); return new Response(answers.shift()); }) as unknown as typeof fetch,
  });
  assert.deepEqual(await ask("URE180429TM6", answer("Vigente", "En proceso")), { state: "Vigente", cancellation: "En proceso" });
  assert.ok(bodies[0].includes(`<![CDATA[?re=EKU9003173C9&rr=URE180429TM6&tt=20.47&id=${uuid}&fe=uDu8/g==]]>`), bodies[0]);
  assert.deepEqual(await ask("URE180429TM6", answer("Vigente", "")), { state: "Vigente", cancellation: "" });
  assert.equal(await ask("URE180429TM6", answer("No Encontrado", "")), null);
  assert.equal((await ask("L&O950913MSA", answer("No Encontrado", ""), answer("Cancelado", "Cancelado sin aceptación")))?.state, "Cancelado");
  assert.ok(bodies.at(-2)!.includes("rr=L&amp;O950913MSA&tt") && bodies.at(-1)!.includes("rr=L%26O950913MSA&tt"), "both writings of an RFC with &");
});
