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

/** Opened from an order (`default_orderId`): runs the order's reaction once to bring branch and contact. */
export function OrderDefaults() {
  const { getValues, setValue } = useFormContext();
  useEffect(() => {
    // After the form's reaction engine subscribes (parent effects run after this one).
    const timer = setTimeout(() => {
      const [id, orderId, companyId] = getValues(["id", "orderId", "companyId"]);
      if (!id && orderId && !companyId) setValue("orderId", orderId, { shouldDirty: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [getValues, setValue]);
  return null;
}
