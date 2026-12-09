import { z } from "zod";

/** A calendar day, never an instant or a browser-local midnight. */
export const calendarDateSchema = z.iso.date().refine(value => !value.startsWith("0000-"), "Usa un año entre 0001 y 9999.");

export function dateToStorage(value: string | null | undefined): Date | null {
  return value == null ? null : new Date(`${calendarDateSchema.parse(value)}T00:00:00.000Z`);
}

export function dateFromStorage(value: unknown): string | null {
  if (value == null) return null;
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) throw new Error("Fecha SQL inválida.");
  const iso = value.toISOString();
  if (!iso.endsWith("T00:00:00.000Z")) throw new Error("Una fecha SQL no debe contener hora.");
  return calendarDateSchema.parse(iso.slice(0, 10));
}

export function formatCalendarDate(value: string): string {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(dateToStorage(value)!);
}

/** Convert only explicitly published calendar paths, including Many2one projections. */
export function dateProjection<T extends Record<string, unknown>>(row: T, paths: readonly string[]): T {
  const result = { ...row };
  for (const path of paths) {
    const parts = path.split(".");
    let source: Record<string, unknown> | null = row, target: Record<string, unknown> = result;
    for (const part of parts.slice(0, -1)) {
      const next: unknown = source?.[part];
      if (!next || typeof next !== "object" || Array.isArray(next)) { source = null; break; }
      source = next as Record<string, unknown>;
      target[part] = { ...(target[part] as Record<string, unknown> ?? source) };
      target = target[part] as Record<string, unknown>;
    }
    if (source && Object.hasOwn(source, parts.at(-1)!)) target[parts.at(-1)!] = dateFromStorage(source[parts.at(-1)!]);
  }
  return result;
}
