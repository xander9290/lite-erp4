"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { saveMyTheme } from "@/lib/auth/theme-actions";
import { useAlerts } from "./alerts/AlertProvider";
import { appearanceTheme, appearanceCanToggleMode, type Appearance } from "@/lib/appearance/catalog";
import { readAppearance, writeAppearance, subscribeAppearance } from "@/lib/appearance/browser-store";
import { readFieldStyle, writeFieldStyle, subscribeFieldStyle, type FieldStyle } from "@/lib/appearance/field-style";

const ThemeContext = createContext<{ darkMode: boolean; canToggleMode: boolean; saving: boolean; toggle: () => void; appearance: Appearance; selectAppearance: (value: Appearance) => boolean; fieldStyle: FieldStyle; selectFieldStyle: (value: FieldStyle) => boolean } | null>(null);

export function useUserTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("ThemeToggle debe colocarse dentro de UserTheme.");
  return theme;
}

export default function UserTheme({ initialDarkMode, userId, children }: { initialDarkMode: boolean; userId: string; children: ReactNode }) {
  const [preference, setPreference] = useState({ initialDarkMode, darkMode: initialDarkMode });
  const [saving, startTransition] = useTransition();
  const alerts = useAlerts();
  // Accept a refreshed server preference without remounting forms or losing drafts.
  if (preference.initialDarkMode !== initialDarkMode) setPreference({ initialDarkMode, darkMode: initialDarkMode });
  const preferredDarkMode = preference.darkMode;
  const subscribe = useCallback((listener: () => void) => subscribeAppearance(userId, listener), [userId]);
  const snapshot = useCallback(() => readAppearance(userId), [userId]);
  const appearance = useSyncExternalStore(subscribe, snapshot, () => "litera" as Appearance);
  const subscribeFields = useCallback((listener: () => void) => subscribeFieldStyle(userId, listener), [userId]);
  const fieldSnapshot = useCallback(() => readFieldStyle(userId), [userId]);
  const fieldStyle = useSyncExternalStore(subscribeFields, fieldSnapshot, () => "classic" as FieldStyle);
  const canToggleMode = appearanceCanToggleMode(appearance);
  const darkMode = !canToggleMode || preferredDarkMode;
  const theme = appearanceTheme(appearance, darkMode);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.dataset.theme;
    root.dataset.theme = theme;
    return () => { root.dataset.theme = previous ?? "corporate"; };
  }, [theme]);

  // On <html> so portals (dialogs, toasts) share the field style.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.fieldStyle = fieldStyle;
    return () => { delete root.dataset.fieldStyle; };
  }, [fieldStyle]);

  function toggle() {
    if (saving || !canToggleMode) return;
    const next = !preferredDarkMode;
    setPreference({ initialDarkMode, darkMode: next });
    startTransition(async () => {
      try {
        const result = await saveMyTheme(next);
        if (result.ok) return;
        setPreference({ initialDarkMode, darkMode: preferredDarkMode });
        await alerts.error({ title: "No se pudo guardar la apariencia", message: result.error });
      } catch {
        setPreference({ initialDarkMode, darkMode: preferredDarkMode });
        await alerts.error({ title: "No se pudo guardar la apariencia", message: "Revisa tu conexión e intenta nuevamente." });
      }
    });
  }

  return (
    <ThemeContext.Provider value={{ darkMode, canToggleMode, saving, toggle, appearance, selectAppearance: value => writeAppearance(userId, value), fieldStyle, selectFieldStyle: value => writeFieldStyle(userId, value) }}>
      <div data-theme={theme} className="flex-1 flex min-h-0 min-w-0 flex-col overflow-hidden gap-1">
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
