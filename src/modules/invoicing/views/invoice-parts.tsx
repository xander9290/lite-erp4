"use client";

import { useEffect } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { formatDecimal } from "@/lib/orm/decimal";

/** A value being typed ("12.", "-") is shown as typed until it is a complete number. */
export const show = (value: unknown, currency?: string) => {
  const text = String(value ?? "").trim() || "0";
  return /^-?\d+(?:\.\d+)?$/.test(text) ? formatDecimal(text, 2, currency) : text;
};

/** Stored amounts: the server calculates them on every save. */
export function Money({ name }: { name: string }) {
  const value = useWatch({ name }) as string | undefined;
  return <span className="block text-right tabular-nums">{show(value)}</span>;
}

/** Opened with a relation already chosen (`default_orderId`…): runs its reaction once to bring branch and the rest. */
export function RelationDefaults({ name }: { name: string }) {
  const { getValues, setValue } = useFormContext();
  useEffect(() => {
    // After the form's reaction engine subscribes (parent effects run after this one).
    const timer = setTimeout(() => {
      const [id, value, companyId] = getValues(["id", name, "companyId"]);
      if (!id && value && !companyId) setValue(name, value, { shouldDirty: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [getValues, setValue, name]);
  return null;
}
