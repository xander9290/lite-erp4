"use client";

import { useCallback, useEffect, useRef, useState, type ComponentPropsWithoutRef, type FocusEvent, type RefCallback } from "react";
import { CalendarDays } from "lucide-react";
import CalendarPanel from "./CalendarPanel";

export type DateInputProps = Omit<ComponentPropsWithoutRef<"input">, "type" | "value" | "defaultValue" | "onChange" | "onInput" | "onFocus" | "onBlur" | "min" | "max"> & {
  type: "date" | "datetime-local";
  value: string;
  onValueChange: (value: string) => void;
  min?: string;
  max?: string;
  /** Short text shown while the input is not being edited. */
  summary?: string;
  /** Name announced by the calendar and its button. */
  calendarLabel: string;
  inputRef?: RefCallback<HTMLInputElement>;
  /** Focus entered or left the whole control, calendar included. */
  onEnter?: (event: FocusEvent<HTMLElement>) => void;
  onLeave?: (event: FocusEvent<HTMLElement>) => void;
};

/** Typed date input with the ERP calendar instead of the browser's. Works without React Hook Form. */
export default function DateInput({ type, value, onValueChange, min, max, summary, calendarLabel, inputRef, onEnter, onLeave, className = "", disabled, readOnly, required, onClick, onKeyDown, ...inputProps }: DateInputProps) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const [opened, setOpened] = useState<"pointer" | "keyboard" | null>(null);
  const locked = Boolean(disabled || readOnly);
  const open = opened !== null && !locked;

  const setInput = useCallback((element: HTMLInputElement | null) => {
    input.current = element;
    inputRef?.(element);
  }, [inputRef]);
  const close = useCallback(() => {
    setOpened(null);
    input.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!open || !element) return;
    const outside = (event: PointerEvent) => { if (!element.contains(event.target as Node)) setOpened(null); };
    // Native listener: Escape closes only the calendar, never the filter or dialog around it.
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", outside);
    element.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      element.removeEventListener("keydown", escape);
    };
  }, [open, close]);

  return (
    <div
      ref={root}
      className="relative min-w-0"
      onFocus={event => { if (!event.currentTarget.contains(event.relatedTarget)) onEnter?.(event); }}
      onBlur={event => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setOpened(null);
        onLeave?.(event);
      }}
    >
      <input
        {...inputProps}
        ref={setInput}
        type={type}
        autoComplete="off"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        aria-haspopup={locked ? undefined : "dialog"}
        className={`${className} peer pl-1 ${locked ? "pr-1" : "pr-8"} [color-scheme:inherit] transition-[border-color]! [&::-webkit-calendar-picker-indicator]:hidden! ${summary ? "not-focus:text-transparent not-focus:[-webkit-text-fill-color:transparent] not-focus:[&::-webkit-datetime-edit]:opacity-0" : ""}`}
        onChange={event => onValueChange(event.currentTarget.value)}
        onClick={event => {
          onClick?.(event);
          if (locked) return;
          // Some browsers open their own calendar on click.
          event.preventDefault();
          setOpened(current => current ?? "pointer");
        }}
        onKeyDown={event => {
          onKeyDown?.(event);
          if (locked) return;
          if (event.key === "F4" || event.key === " " || (event.altKey && event.key === "ArrowDown")) {
            event.preventDefault();
            setOpened("keyboard");
          }
        }}
      />
      {summary && (
        <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-1 flex min-w-0 items-center text-sm text-base-content peer-focus:invisible peer-disabled:opacity-40 ${locked ? "right-1" : "right-8"}`}>
          <span className="truncate">{summary}</span>
        </span>
      )}
      {!locked && (
        <button type="button" className={`btn btn-circle btn-ghost btn-xs absolute top-1/2 right-1 -translate-y-1/2 ${open ? "text-primary" : "text-base-content/60"}`} aria-label={`Abrir calendario: ${calendarLabel}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => open ? close() : setOpened("keyboard")}>
          <CalendarDays size={15} aria-hidden="true" />
        </button>
      )}
      {open && <CalendarPanel key={opened} anchorRef={root} label={calendarLabel} value={value} withTime={type === "datetime-local"} min={min} max={max} clearable={!required} focusDay={opened === "keyboard"} onPick={onValueChange} onClose={close} />}
    </div>
  );
}
