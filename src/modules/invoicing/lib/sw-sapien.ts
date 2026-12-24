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

export type CancelOutcome =
  /** The SAT has the request; it may still need the customer's acceptance. `previous`: it was already cancelled. */
  | Readonly<{ status: "received"; previous: boolean; receipt: string | null }>
  | Readonly<{ status: "rejected"; message: string }>
  /** No clear answer: sending the same request again is harmless. */
  | Readonly<{ status: "unknown"; message: string }>;
const folioMessages: Readonly<Record<string, string>> = {
  "203": "El folio fiscal no se encontró o no corresponde al emisor.", "204": "El folio fiscal no se puede cancelar; revisa si tiene otros comprobantes relacionados.",
  "205": "El SAT todavía no tiene la factura; puede tardar hasta 48 horas después de timbrarla.",
};

/** https://developers.sw.com.mx/knowledge-base/cancelacion-cfdi/ (checked 2026-12-24). Uses the certificate loaded in the account. */
export async function swCancel(environment: SwEnvironment, request: Readonly<{ rfc: string; uuid: string; reason: string; substitute?: string | null }>, { env = process.env, fetcher = fetch }: SwOptions = {}): Promise<CancelOutcome> {
  const token = swToken(environment, env);
  const unknown = { status: "unknown", message: "SW sapien no confirmó la solicitud. Pulsa «Consultar SAT» para enviarla de nuevo." } as const;
  const path = [request.rfc, request.uuid, request.reason, ...(request.substitute ? [request.substitute] : [])].map(encodeURIComponent).join("/");
  let response: Response;
  try {
    response = await fetcher(`${stampHosts[environment]}/cfdi33/cancel/${path}`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(45_000) });
  } catch { return unknown; }
  if (response.status === 401 || response.status === 403) return { status: "unknown", message: "SW sapien rechazó el token. Revísalo y pulsa «Consultar SAT»." };
  const body = await response.json().catch(() => null) as { status?: unknown; message?: unknown; messageDetail?: unknown; data?: { acuse?: unknown; uuid?: Record<string, unknown> | null } | null } | null;
  const code = Object.entries(body?.data?.uuid ?? {}).find(([uuid]) => uuid.toUpperCase() === request.uuid.toUpperCase())?.[1];
  if (body?.status === "success" && code) {
    if (code === "201" || code === "202") return { status: "received", previous: code === "202", receipt: typeof body.data?.acuse === "string" ? body.data.acuse : null };
    return { status: "rejected", message: `${folioMessages[String(code)] ?? "El SAT no aceptó la solicitud."} (código ${String(code).slice(0, 10)})` };
  }
  const refused = response.status >= 400 && response.status < 500 && ![408, 429].includes(response.status) && body?.status === "error" && typeof body.message === "string";
  if (!refused) return unknown;
  const detail = typeof body.messageDetail === "string" && body.messageDetail !== "null" ? ` ${body.messageDetail}` : "";
  return { status: "rejected", message: `${body.message}${detail}`.replaceAll(token, "…").replace(/\s+/g, " ").trim().slice(0, 900) };
}

/** Public SAT service, which SW emulates for its test vouchers. It needs no token and is the only proof of a cancellation. */
const statusHosts: Readonly<Record<SwEnvironment, string>> = { test: "https://api.test.sw.com.mx", production: "https://consultaqr.facturaelectronica.sat.gob.mx" };
export type SatStatus = Readonly<{ state: string; cancellation: string }>;

/** Null when the SAT did not answer or does not find the voucher yet. */
export async function satStatus(environment: SwEnvironment, voucher: Readonly<{ issuer: string; receiver: string; total: string; uuid: string; seal: string }>, { fetcher = fetch }: SwOptions = {}): Promise<SatStatus | null> {
  const { issuer, receiver, total, uuid, seal } = voucher;
  // An RFC may contain "&", which also separates the expression's parts: first as the SAT prints it, then URL encoded.
  const writings = `${issuer}${receiver}`.includes("&") ? ["&amp;", "%26"] : ["&"];
  for (const ampersand of writings) {
    const rfc = (value: string) => value.replaceAll("&", ampersand);
    const expression = `?re=${rfc(issuer)}&rr=${rfc(receiver)}&tt=${total}&id=${uuid}&fe=${seal.slice(-8)}`;
    try {
      const response = await fetcher(`${statusHosts[environment]}/ConsultaCFDIService.svc`, {
        method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20_000),
        headers: { Accept: "text/xml", "Content-Type": 'text/xml;charset="utf-8"', SOAPAction: "http://tempuri.org/IConsultaCFDIService/Consulta" },
        body: `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tem="http://tempuri.org/"><soapenv:Header/><soapenv:Body><tem:Consulta><tem:expresionImpresa><![CDATA[${expression}]]></tem:expresionImpresa></tem:Consulta></soapenv:Body></soapenv:Envelope>`,
      });
      const xml = await response.text();
      const read = (tag: string) => new RegExp(`<(?:\\w+:)?${tag}>([^<]*)<`).exec(xml)?.[1].trim() ?? "";
      const state = read("Estado");
      if (response.ok && (state === "Vigente" || state === "Cancelado")) return { state, cancellation: read("EstatusCancelacion") };
    } catch { return null; }
  }
  return null;
}
