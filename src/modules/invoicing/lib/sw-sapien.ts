import "server-only";

/** https://developers.sw.com.mx/knowledge-base/api-balance-gestion-de-timbres/ (checked 2026-12-21). */
export type SwEnvironment = "test" | "production";
const hosts: Readonly<Record<SwEnvironment, string>> = { test: "https://api.test.sw.com.mx", production: "https://api.sw.com.mx" };
export const tokenVariables: Readonly<Record<SwEnvironment, string>> = { test: "SW_SAPIEN_TEST_TOKEN", production: "SW_SAPIEN_TOKEN" };

export type SwBalance = Readonly<{ stamps: number | null; unlimited: boolean }>;
export class SwError extends Error {}

export type SwOptions = Readonly<{ env?: Readonly<Record<string, string | undefined>>; fetcher?: typeof fetch }>;

/** The server's token of an environment. Working copies never hold production credentials. */
export function swToken(environment: SwEnvironment, env: Readonly<Record<string, string | undefined>> = process.env): string {
  if (environment === "production" && env.NODE_ENV !== "production") throw new SwError("El ambiente de Producción sólo se usa en el ERP de producción. Aquí usa Pruebas.");
  const token = env[tokenVariables[environment]]?.trim();
  if (!token) throw new SwError(`Falta el token en el servidor: agrega ${tokenVariables[environment]} y reinicia el ERP.`);
  return token;
}

/** Reads the account's stamps: proves address and token without stamping anything. The token never leaves in a message. */
export async function swBalance(environment: SwEnvironment, { env = process.env, fetcher = fetch }: SwOptions = {}): Promise<SwBalance> {
  const token = swToken(environment, env);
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

/** https://developers.sw.com.mx/knowledge-base/timbradov4-customid/ (checked 2026-12-21). */
const stampHosts: Readonly<Record<SwEnvironment, string>> = { test: "https://services.test.sw.com.mx", production: "https://services.sw.com.mx" };
const stampFields = ["cadenaOriginalSAT", "noCertificadoSAT", "noCertificadoCFDI", "selloSAT", "selloCFDI", "fechaTimbrado", "qrCode"] as const;
export type StampData = Readonly<Partial<Record<(typeof stampFields)[number], string>>>;
export type StampOutcome =
  | Readonly<{ status: "stamped"; uuid: string; xml: string | null; data: StampData }>
  /** The provider answered that it did not stamp; `credentials` when it did not even look at the voucher. */
  | Readonly<{ status: "rejected"; message: string; credentials?: boolean }>
  /** No clear answer: it may be stamped. Only the same voucher with the same ID can be sent again. */
  | Readonly<{ status: "unknown"; message: string }>;

/**
 * Stamps a voucher. `payload` and `customId` are kept before calling: repeating both returns the
 * first stamp (307, or CFDI3307 without XML) instead of stamping again.
 */
export async function swStamp(environment: SwEnvironment, payload: string, customId: string, { env = process.env, fetcher = fetch }: SwOptions = {}): Promise<StampOutcome> {
  const token = swToken(environment, env);
  const unknown = { status: "unknown", message: "SW sapien no confirmó el resultado. Pulsa «Timbrar» de nuevo: se consulta el mismo envío, sin timbrar dos veces." } as const;
  let response: Response;
  try {
    response = await fetcher(`${stampHosts[environment]}/v4/cfdi33/issue/json/v4`, {
      method: "POST", body: payload, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(45_000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/jsontoxml", customid: customId },
    });
  } catch { return unknown; }
  if (response.status === 401 || response.status === 403) return { status: "rejected", credentials: true, message: "SW sapien rechazó el token. Revisa que sea del mismo ambiente y siga vigente." };
  const body = await response.json().catch(() => null) as { status?: unknown; message?: unknown; messageDetail?: unknown; data?: Record<string, unknown> | null } | null;
  const message = typeof body?.message === "string" ? body.message : "", uuid = body?.data?.uuid;
  if (body && typeof uuid === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(uuid) && (body.status === "success" || /^\s*(?:CFDI3)?307\b/.test(message))) {
    const data = Object.fromEntries(stampFields.flatMap(field => { const value = body.data?.[field]; return typeof value === "string" && value ? [[field, value]] : []; }));
    const xml = body.data?.cfdi;
    return { status: "stamped", uuid: uuid.toUpperCase(), xml: typeof xml === "string" && xml.trimStart().startsWith("<") ? xml : null, data };
  }
  const refused = response.status >= 400 && response.status < 500 && ![408, 429].includes(response.status) && body?.status === "error" && message;
  if (!refused) return unknown;
  const detail = typeof body.messageDetail === "string" && body.messageDetail !== "null" ? ` ${body.messageDetail}` : "";
  return { status: "rejected", message: `${message}${detail}`.replaceAll(token, "…").replace(/\s+/g, " ").trim().slice(0, 900) };
}
