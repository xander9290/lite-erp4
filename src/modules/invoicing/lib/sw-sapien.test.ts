import assert from "node:assert/strict";
import { test } from "node:test";
import { swBalance, swStamp } from "./sw-sapien";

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
