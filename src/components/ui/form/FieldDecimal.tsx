"use client";

import { useId, type InputHTMLAttributes } from "react";
import { useController, useFormContext, type FieldValues } from "react-hook-form";
import { normalizeDecimal } from "@/lib/orm/decimal";
import { useModelField } from "./modelFields";
import FieldVisibility from "./FieldVisibility";
import type { BaseFieldProps } from "./field.types";
import { fieldDirectionClassName, fieldInputClassName, fieldLabelClassName } from "./field.styles";

export type FieldDecimalProps<T extends FieldValues = FieldValues> = BaseFieldProps<T, string> &
  Omit<InputHTMLAttributes<HTMLInputElement>, keyof BaseFieldProps<T> | "type" | "value" | "defaultValue" | "children" | "min" | "max" | "step"> & {
    precision?: number; scale?: number;
  };

/** Exact text control: RHF stores strings, including invalid drafts for Zod to report. */
export default function FieldDecimal<T extends FieldValues = FieldValues>(props: FieldDecimalProps<T>) {
  return <FieldVisibility name={props.name} invisible={props.invisible}><DecimalControl {...props} /></FieldVisibility>;
}

function DecimalControl<T extends FieldValues>(props: FieldDecimalProps<T>) {
  const { name, label, direction = "block", precision = 38, scale = 6, invisible, onChange, onBlur, id, disabled, className = "", "aria-describedby": describedBy, ...inputProps } = useModelField(props, "decimal");
  void invisible;
  const generatedId = useId();
  const inputId = id ?? generatedId, errorId = `${inputId}-error`;
  const { control } = useFormContext<T>();
  const { field, fieldState } = useController({ name, control, disabled });
  const { name: fieldName, value: fieldValue, ref: fieldRef, disabled: fieldDisabled, onChange: updateField, onBlur: blurField } = field;
  const text = label?.trim();
  return <div data-form-field={name} className={fieldDirectionClassName(direction, text)}>
    {text && <label htmlFor={inputId} className={fieldLabelClassName(direction)}>{text}</label>}
    <div className="min-w-0">
      <input {...inputProps} id={inputId} name={fieldName} ref={fieldRef} disabled={fieldDisabled}
        type="text" inputMode="decimal" autoComplete="off" maxLength={inputProps.maxLength ?? 160} value={fieldValue ?? ""}
        className={`${fieldInputClassName} px-1 text-right ${className}`}
        aria-label={inputProps["aria-label"] || (!text && !inputProps["aria-labelledby"] ? name : undefined)}
        aria-invalid={fieldState.invalid || inputProps["aria-invalid"]}
        aria-describedby={[describedBy, fieldState.invalid ? errorId : undefined].filter(Boolean).join(" ") || undefined}
        onChange={event => { updateField(event.currentTarget.value); onChange?.(event.currentTarget.value); }}
        onBlur={event => {
          if (!inputProps.readOnly && event.currentTarget.value.trim()) {
            try {
              const value = normalizeDecimal(event.currentTarget.value, { precision, scale });
              if (value !== event.currentTarget.value) { updateField(value); onChange?.(value); }
            } catch { /* Keep the draft; the schema reports the error. */ }
          }
          blurField(); onBlur?.(event);
        }} />
      {fieldState.invalid && <span id={errorId} className="mt-1 block text-sm text-error" role="alert">{fieldState.error?.message || `${text || name}: valor inválido.`}</span>}
    </div>
  </div>;
}
