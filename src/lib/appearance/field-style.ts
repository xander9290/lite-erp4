"use client";

/** Field style is independent from the appearance template and stored the same way:
 *  per user in this browser, without SQL. Applied as data-field-style on <html>. */
export const fieldStyles = [
  { id: "classic", name: "Clásico", description: "Campos con contorno completo, según la plantilla." },
  { id: "underline", name: "Subrayado", description: "Sólo una línea inferior por campo; más ligero, igual de claro." },
  { id: "grid", name: "Rejilla", description: "Los grupos del formulario como ficha de propiedades: etiqueta y valor en celdas, como las líneas." },
] as const;
export type FieldStyle = (typeof fieldStyles)[number]["id"];
export function fieldStyleId(value: unknown): FieldStyle { return fieldStyles.find(entry => entry.id === value)?.id ?? "classic"; }

const memory = new Map<string, FieldStyle>();
const eventName = "liteerp:field-style";
const key = (userId: string) => `liteerp:field-style:${userId}`;

export function readFieldStyle(userId: string): FieldStyle {
  if (memory.has(userId)) return memory.get(userId)!;
  try { return fieldStyleId(window.localStorage.getItem(key(userId))); }
  catch { return "classic"; }
}
export function writeFieldStyle(userId: string, style: FieldStyle) {
  const value = fieldStyleId(style);
  memory.set(userId, value);
  let persisted = true;
  try { window.localStorage.setItem(key(userId), value); } catch { persisted = false; }
  window.dispatchEvent(new Event(eventName));
  return persisted;
}
export function subscribeFieldStyle(userId: string, listener: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === key(userId) || event.key === null) { memory.delete(userId); listener(); } };
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(eventName, listener); window.removeEventListener("storage", storage); };
}
