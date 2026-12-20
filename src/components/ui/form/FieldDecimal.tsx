"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { useController, useFormContext, type FieldValues } from "react-hook-form";
import { normalizeDecimal, presentDecimal } from "@/lib/orm/decimal";
import { useModelField } from "./modelFields";
import FieldVisibility from "./FieldVisibility";
import type { BaseFieldProps } from "./field.types";
import { fieldDirectionClassName, fieldInputClassName, fieldLabelClassName } from "./field.styles";

export type FieldDecimalProps<T extends FieldValues = FieldValues> = BaseFieldProps<T, string> &
  Omit<InputHTMLAttributes<HTMLInputElement>, keyof BaseFieldProps<T> | "type" | "value" | "defaultValue" | "children" | "min" | "max" | "step"> & {
    precision?: number; scale?: number;
    /** Minimum visible decimals (default: 2, or the scale if smaller). Further significant digits are always shown. */
    decimals?: number;
    /** Calculated readonly values only: round the text to `decimals`. The form value stays exact. */
    round?: boolean;
  };

/** Exact text control: RHF stores strings, including invalid drafts for Zod to report. */
export default function FieldDecimal<T extends FieldValues = FieldValues>(props: FieldDecimalProps<T>) {
  return <FieldVisibility name={props.name} invisible={props.invisible}><DecimalControl {...props} /></FieldVisibility>;
}

function DecimalControl<T extends FieldValues>(props: FieldDecimalProps<T>) {
  const { name, label, direction = "block", precision = 38, scale = 6, decimals = Math.min(scale, 2), round = false, invisible, onChange, onBlur, id, disabled, className = "", "aria-describedby": describedBy, ...inputProps } = useModelField(props, "decimal");
  void invisible;
  const generatedId = useId();
  const inputId = id ?? generatedId, errorId = `${inputId}-error`;
  const { control } = useFormContext<T>();
  const { field, fieldState } = useController({ name, control, disabled });
  const { name: fieldName, value: fieldValue, ref: fieldRef, disabled: fieldDisabled, onChange: updateField, onBlur: blurField } = field;
  // The typed text is kept until leaving the control; afterwards filler zeros are not shown.
  const [draft, setDraft] = useState<string | null>(null);
  const stored: string = fieldValue ?? "";
  const shown = draft !== null && draft === stored ? draft : presentDecimal(stored, decimals, round && inputProps.readOnly === true);
  const text = label?.trim();
  return <div data-form-field={name} className={fieldDirectionClassName(direction, text)}>
    {text && <label htmlFor={inputId} className={fieldLabelClassName(direction)}>{text}</label>}
    <div className="min-w-0">
      <input {...inputProps} id={inputId} name={fieldName} ref={fieldRef} disabled={fieldDisabled}
        type="text" inputMode="decimal" autoComplete="off" maxLength={inputProps.maxLength ?? 160} value={shown}
        className={`${fieldInputClassName} px-1 text-right ${className}`}
        aria-label={inputProps["aria-label"] || (!text && !inputProps["aria-labelledby"] ? name : undefined)}
        aria-invalid={fieldState.invalid || inputProps["aria-invalid"]}
        aria-describedby={[describedBy, fieldState.invalid ? errorId : undefined].filter(Boolean).join(" ") || undefined}
        onChange={event => { setDraft(event.currentTarget.value); updateField(event.currentTarget.value); onChange?.(event.currentTarget.value); }}
        onBlur={event => {
          setDraft(null);
          if (!inputProps.readOnly && stored.trim()) {
            try {
              const value = normalizeDecimal(stored, { precision, scale });
              if (value !== stored) { updateField(value); onChange?.(value); }
            } catch { /* Keep the draft; the schema reports the error. */ }
          }
          blurField(); onBlur?.(event);
        }} />
      {fieldState.invalid && <span id={errorId} className="mt-1 block text-sm text-error" role="alert">{fieldState.error?.message || `${text || name}: valor inválido.`}</span>}
    </div>
  </div>;
}
