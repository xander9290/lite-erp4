import assert from "node:assert/strict";
import { test } from "node:test";
import { swBalance } from "./sw-sapien";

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
