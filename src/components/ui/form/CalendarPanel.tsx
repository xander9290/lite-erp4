"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays, addMonths, calendarDays, calendarMonths, calendarPosition, calendarWeekdays, calendarYears, clampDate, hourLabel,
  localNow, minuteOptions, outsideBounds, weekday, type CalendarView,
} from "./calendar";

type CalendarPanelProps = {
  anchorRef: RefObject<HTMLElement | null>;
  label: string;
  /** Text of the input: YYYY-MM-DD, or YYYY-MM-DDTHH:mm with time. */
  value: string;
  withTime: boolean;
  min?: string;
  max?: string;
  clearable: boolean;
  /** Opened from the button or the keyboard: start on the selected day. */
  focusDay: boolean;
  onPick: (value: string) => void;
  onClose: () => void;
};

const fullDate = new Intl.DateTimeFormat("es-MX", { dateStyle: "full", timeZone: "UTC" });
const pad = (value: number) => String(value).padStart(2, "0");
const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function cellClass({ selected, current, muted, disabled }: { selected: boolean; current?: boolean; muted?: boolean; disabled: boolean }) {
  return `grid h-8 place-items-center rounded-[var(--radius-field)] border text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary motion-reduce:transition-none ${
    selected ? "border-primary bg-primary font-semibold text-primary-content"
      : `${current ? "border-primary font-semibold text-primary" : "border-transparent"} ${disabled ? "" : "hover:bg-primary/10"} ${muted ? "text-base-content/40" : ""}`
  } ${disabled ? "cursor-not-allowed line-through opacity-35" : "cursor-pointer"}`;
}

/** Rendered in the browser's top layer, so tables, scroll areas and dialogs never clip it. */
export default function CalendarPanel({ anchorRef, label, value, withTime, min, max, clearable, focusDay, onPick, onClose }: CalendarPanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(focusDay);
  const [now] = useState(() => localNow());
  const selected = value.slice(0, 10);
  const [cursor, setCursor] = useState(() => selected || clampDate(now.day, min?.slice(0, 10), max?.slice(0, 10)));
  const [view, setView] = useState<CalendarView>("days");
  const [seen, setSeen] = useState(selected);
  // Typing in the input moves the calendar to that date.
  if (seen !== selected) {
    setSeen(selected);
    if (selected) setCursor(selected);
  }

  useLayoutEffect(() => {
    const element = panel.current, anchor = anchorRef.current;
    if (!element || !anchor) return;
    if (element.showPopover && !element.matches(":popover-open")) element.showPopover();
    const place = () => {
      const position = calendarPosition(anchor.getBoundingClientRect(), { width: element.offsetWidth, height: element.offsetHeight }, { width: document.documentElement.clientWidth, height: window.innerHeight });
      element.style.left = `${position.left}px`;
      element.style.top = `${position.top}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(element);
    document.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      document.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [anchorRef]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    panel.current?.querySelector<HTMLElement>("[data-cursor=true]")?.focus({ preventScroll: true });
  }, [cursor, view]);

  const year = Number(cursor.slice(0, 4)), month = Number(cursor.slice(5, 7));
  const years = calendarYears(year);

  function pickDay(day: string) {
    if (outsideBounds(day, min, max)) return;
    setCursor(day);
    if (withTime) return onPick(clampDate(`${day}T${value.slice(11) || now.time}`, min, max));
    onPick(day);
    onClose();
  }
  function pickTime(hour: string, minute: string) {
    onPick(clampDate(`${selected || cursor}T${hour}:${minute}`, min, max));
  }
  function pickNow() {
    const current = localNow();
    setView("days");
    if (!withTime) return pickDay(current.day);
    setCursor(current.day);
    onPick(`${current.day}T${current.time}`);
  }
  function openView(next: CalendarView, day = cursor) {
    moveFocus.current = true;
    setCursor(day);
    setView(next);
  }
  function page(direction: number) {
    setCursor(addMonths(cursor, direction * (view === "days" ? 1 : view === "months" ? 12 : 144)));
  }
  function onGridKey(event: KeyboardEvent) {
    const step = steps[event.key];
    let next: string | null = null;
    if (view === "days") {
      if (step) next = addDays(cursor, step);
      else if (event.key === "Home") next = addDays(cursor, -weekday(cursor));
      else if (event.key === "End") next = addDays(cursor, 6 - weekday(cursor));
      else if (event.key === "PageUp" || event.key === "PageDown") next = addMonths(cursor, (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1));
    } else if (step) {
      // Months and years use three columns.
      next = addMonths(cursor, (Math.abs(step) === 7 ? Math.sign(step) * 3 : step) * (view === "months" ? 1 : 12));
    }
    if (!next) return;
    event.preventDefault();
    moveFocus.current = true;
    setCursor(next);
  }

  const title = view === "days" ? `${calendarMonths[month - 1]} ${year}` : view === "months" ? String(year) : `${years[0]} – ${years.at(-1)}`;
  const hour = value.slice(11, 13), minute = value.slice(14, 16);
  const timeDay = selected || cursor;
  const nowDisabled = withTime ? clampDate(`${now.day}T${now.time}`, min, max) !== `${now.day}T${now.time}` : outsideBounds(now.day, min, max);

  return (
    <div
      ref={panel}
      popover="manual"
      role="dialog"
      aria-label={`Calendario: ${label}`}
      tabIndex={-1}
      data-calendar-panel
      className="fixed inset-auto z-[110] m-0 max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] overflow-y-auto rounded-[var(--radius-box)] border border-base-300 bg-base-100 p-0 text-left text-sm font-normal normal-case text-base-content shadow-xl outline-none"
    >
      <div className="flex flex-col sm:flex-row">
        <div className="w-72 max-w-full p-3">
          <div className="mb-2 flex items-center justify-between gap-1">
            <button type="button" className="btn btn-square btn-ghost btn-sm" aria-label={view === "days" ? "Mes anterior" : view === "months" ? "Año anterior" : "Años anteriores"} onClick={() => page(-1)}><ChevronLeft size={16} aria-hidden="true" /></button>
            <button type="button" className="btn btn-ghost btn-sm font-semibold" disabled={view === "years"} aria-label={`${title}: elegir ${view === "days" ? "mes" : "año"}`} onClick={() => openView(view === "days" ? "months" : "years")}>{title}</button>
            <button type="button" className="btn btn-square btn-ghost btn-sm" aria-label={view === "days" ? "Mes siguiente" : view === "months" ? "Año siguiente" : "Años siguientes"} onClick={() => page(1)}><ChevronRight size={16} aria-hidden="true" /></button>
            <span className="sr-only" aria-live="polite">{title}</span>
          </div>

          {view === "days" && <>
            <div className="grid grid-cols-7 gap-0.5 pb-1 text-center text-xs font-medium text-base-content/55" aria-hidden="true">{calendarWeekdays.map(day => <span key={day}>{day}</span>)}</div>
            <div role="group" aria-label="Días" className="grid grid-cols-7 gap-0.5" onKeyDown={onGridKey}>
              {calendarDays(cursor).map((day, index) => {
                if (!day) return <span key={index} />;
                const disabled = outsideBounds(day, min, max);
                return <button key={day} type="button" tabIndex={day === cursor ? 0 : -1} data-cursor={day === cursor} aria-disabled={disabled} aria-pressed={day === selected} aria-current={day === now.day ? "date" : undefined} aria-label={fullDate.format(new Date(`${day}T00:00:00Z`))}
                  className={cellClass({ selected: day === selected, current: day === now.day, muted: day.slice(0, 7) !== cursor.slice(0, 7), disabled })} onClick={() => pickDay(day)}>{Number(day.slice(8))}</button>;
              })}
            </div>
          </>}

          {view === "months" && <div role="group" aria-label="Meses" className="grid grid-cols-3 gap-1" onKeyDown={onGridKey}>
            {calendarMonths.map((name, index) => {
              const period = `${cursor.slice(0, 4)}-${pad(index + 1)}`, disabled = outsideBounds(period, min, max);
              return <button key={name} type="button" tabIndex={index + 1 === month ? 0 : -1} data-cursor={index + 1 === month} aria-disabled={disabled} aria-pressed={period === selected.slice(0, 7)}
                className={cellClass({ selected: period === selected.slice(0, 7), current: period === now.day.slice(0, 7), disabled })} onClick={() => { if (!disabled) openView("days", addMonths(cursor, index + 1 - month)); }}>{name}</button>;
            })}
          </div>}

          {view === "years" && <div role="group" aria-label="Años" className="grid grid-cols-3 gap-1" onKeyDown={onGridKey}>
            {years.map(item => {
              const period = String(item).padStart(4, "0"), disabled = outsideBounds(period, min, max);
              return <button key={item} type="button" tabIndex={item === year ? 0 : -1} data-cursor={item === year} aria-disabled={disabled} aria-pressed={period === selected.slice(0, 4)}
                className={cellClass({ selected: period === selected.slice(0, 4), current: period === now.day.slice(0, 4), disabled })} onClick={() => { if (!disabled) openView("months", addMonths(cursor, (item - year) * 12)); }}>{item}</button>;
            })}
          </div>}
        </div>

        {withTime && <div className="grid grid-cols-2 gap-1 border-t border-base-300 p-3 sm:w-40 sm:border-t-0 sm:border-l">
          <TimeColumn label="Hora" selected={hour} options={Array.from({ length: 24 }, (_, item) => ({ value: pad(item), label: hourLabel(item), disabled: outsideBounds(`${timeDay}T${pad(item)}`, min, max) }))} onPick={next => pickTime(next, minute || "00")} />
          <TimeColumn label="Minutos" selected={minute} options={minuteOptions(minute).map(item => ({ value: item, label: item, disabled: Boolean(hour) && outsideBounds(`${timeDay}T${hour}:${item}`, min, max) }))} onPick={next => pickTime(hour || now.time.slice(0, 2), next)} />
        </div>}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-base-300 px-3 py-2">
        <button type="button" className="btn btn-ghost btn-xs text-primary" disabled={nowDisabled} onClick={pickNow}>{withTime ? "Ahora" : "Hoy"}</button>
        <span className="flex gap-1">
          {clearable && value && <button type="button" className="btn btn-ghost btn-xs" onClick={() => { onPick(""); onClose(); }}>Limpiar</button>}
          {withTime && <button type="button" className="btn btn-primary btn-xs" onClick={onClose}>Listo</button>}
        </span>
      </div>
    </div>
  );
}

function TimeColumn({ label, selected, options, onPick }: { label: string; selected: string; options: { value: string; label: string; disabled: boolean }[]; onPick: (value: string) => void }) {
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = list.current, option = element?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!element || !option) return;
    if (option.offsetTop < element.scrollTop || option.offsetTop + option.offsetHeight > element.scrollTop + element.clientHeight) {
      element.scrollTop = option.offsetTop - (element.clientHeight - option.offsetHeight) / 2;
    }
  }, [selected]);
  return (
    <div className="flex min-w-0 flex-col">
      <span className="pb-1 text-center text-xs font-medium text-base-content/55">{label}</span>
      <div ref={list} role="group" aria-label={label} className="relative flex h-36 flex-col gap-0.5 overflow-y-auto overscroll-contain [scrollbar-width:thin] sm:h-60">
        {options.map(option => <button key={option.value} type="button" disabled={option.disabled} aria-pressed={option.value === selected}
          className={`${cellClass({ selected: option.value === selected, disabled: option.disabled })} shrink-0 px-1 whitespace-nowrap`} onClick={() => onPick(option.value)}>{option.label}</button>)}
      </div>
    </div>
  );
}
