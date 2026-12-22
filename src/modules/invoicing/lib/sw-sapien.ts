import "server-only";

/** https://developers.sw.com.mx/knowledge-base/api-balance-gestion-de-timbres/ (checked 2026-12-21). */
export type SwEnvironment = "test" | "production";
const hosts: Readonly<Record<SwEnvironment, string>> = { test: "https://api.test.sw.com.mx", production: "https://api.sw.com.mx" };
export const tokenVariables: Readonly<Record<SwEnvironment, string>> = { test: "SW_SAPIEN_TEST_TOKEN", production: "SW_SAPIEN_TOKEN" };

export type SwBalance = Readonly<{ stamps: number | null; unlimited: boolean }>;
export class SwError extends Error {}

type Options = Readonly<{ env?: Readonly<Record<string, string | undefined>>; fetcher?: typeof fetch }>;

/** Reads the account's stamps: proves address and token without stamping anything. The token never leaves in a message. */
export async function swBalance(environment: SwEnvironment, { env = process.env, fetcher = fetch }: Options = {}): Promise<SwBalance> {
  // Working copies never hold production credentials.
  if (environment === "production" && env.NODE_ENV !== "production") throw new SwError("El ambiente de Producción sólo se usa en el ERP de producción. Aquí usa Pruebas.");
  const token = env[tokenVariables[environment]]?.trim();
  if (!token) throw new SwError(`Falta el token en el servidor: agrega ${tokenVariables[environment]} y reinicia el ERP.`);
  let response: Response;
  try {
    response = await fetcher(`${hosts[environment]}/management/v2/api/users/balance`, {
      headers: { Authorization: `Bearer ${token}` }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10_000),
    });
  } catch { throw new SwError("No se pudo conectar con SW sapien. Revisa la conexión e intenta de nuevo."); }
  if (response.status === 401 || response.status === 403) throw new SwError("SW sapien rechazó el token. Revisa que sea del mismo ambiente y siga vigente.");
  const body = await response.json().catch(() => null) as { status?: unknown; data?: { stampsBalance?: unknown; isUnlimited?: unknown } | null } | null;
  if (!response.ok || body?.status !== "success" || !body.data) throw new SwError(`SW sapien no pudo consultar la cuenta (respuesta ${response.status}). Intenta más tarde.`);
  return { stamps: typeof body.data.stampsBalance === "number" ? body.data.stampsBalance : null, unlimited: body.data.isUnlimited === true };
}
