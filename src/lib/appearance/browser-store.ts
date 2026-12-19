"use client";

import { appearanceId, type Appearance } from "./catalog";
const memory = new Map<string, Appearance>();
const eventName = "liteerp:appearance";
const key = (userId: string) => `liteerp:appearance:${userId}`;

export function readAppearance(userId: string): Appearance {
  if (memory.has(userId)) return memory.get(userId)!;
  try { return appearanceId(window.localStorage.getItem(key(userId))); }
  catch { return "litera"; }
}
export function writeAppearance(userId: string, appearance: Appearance) {
  const value = appearanceId(appearance);
  memory.set(userId, value);
  let persisted = true;
  try { window.localStorage.setItem(key(userId), value); } catch { persisted = false; }
  window.dispatchEvent(new Event(eventName));
  return persisted;
}
export function subscribeAppearance(userId: string, listener: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === key(userId) || event.key === null) { memory.delete(userId); listener(); } };
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(eventName, listener); window.removeEventListener("storage", storage); };
}
