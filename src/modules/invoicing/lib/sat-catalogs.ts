import { satKey } from "@/modules/directory/lib/sat-catalogs";

/** How a cash sale was paid. A credit sale is always 99, «por definir». */
export const paymentForms = [
  { value: "p01", label: "01 · Efectivo" },
  { value: "p02", label: "02 · Cheque nominativo" },
  { value: "p03", label: "03 · Transferencia electrónica" },
  { value: "p04", label: "04 · Tarjeta de crédito" },
  { value: "p05", label: "05 · Monedero electrónico" },
  { value: "p06", label: "06 · Dinero electrónico" },
  { value: "p08", label: "08 · Vales de despensa" },
  { value: "p28", label: "28 · Tarjeta de débito" },
  { value: "p29", label: "29 · Tarjeta de servicios" },
] as const;
/** The internal way of paying each SAT key stands for; both are kept in a collection. */
export const methodOfForm = (form: string) => ({ p01: "cash", p02: "check", p03: "transfer", p04: "card", p28: "card", p29: "card" } as Record<string, string>)[form] ?? "other";
/** Collections saved before the SAT key existed. A card may be credit or debit: it has to be chosen. */
export const formOfMethod = (method: string) => ({ cash: "p01", check: "p02", transfer: "p03" } as Record<string, string>)[method] ?? null;
/** 04 belongs to the global invoice, still to come. */
export const cancelReasons = [
  { value: "s01", label: "01 · Con errores, y ya timbré la factura que la sustituye" },
  { value: "s02", label: "02 · Con errores, sin factura que la sustituya" },
  { value: "s03", label: "03 · No se llevó a cabo la operación" },
] as const;
/** A payment complement is cancelled first and issued again later: reason 01 would need both collections at once. */
export const paymentCancelReasons = [
  { value: "s02", label: "02 · Con errores; después registro el cobro correcto" },
  { value: "s03", label: "03 · No se llevó a cabo la operación (pago rebotado)" },
] as const;
/** The SAT wants the local time of the place of issue. */
export const timeZones = [
  { value: "center", label: "Centro (Ciudad de México)", zone: "America/Mexico_City" },
  { value: "pacific", label: "Pacífico (Sinaloa, Nayarit, B.C.S.)", zone: "America/Mazatlan" },
  { value: "sonora", label: "Sonora", zone: "America/Hermosillo" },
  { value: "northwest", label: "Baja California", zone: "America/Tijuana" },
  { value: "southeast", label: "Quintana Roo", zone: "America/Cancun" },
  { value: "juarez", label: "Frontera de Ciudad Juárez", zone: "America/Ciudad_Juarez" },
  { value: "matamoros", label: "Frontera de Coahuila, Nuevo León y Tamaulipas", zone: "America/Matamoros" },
] as const;

export const catalogLabel = (options: readonly { value: string; label: string }[], key: string) => options.find(option => satKey(option.value) === key)?.label ?? key;
