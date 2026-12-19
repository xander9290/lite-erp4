/** Calendar arithmetic on YYYY-MM-DD text. UTC only does the counting: no timezone can move a day. */
export type CalendarView = "days" | "months" | "years";

const pad = (value: number, length = 2) => String(value).padStart(length, "0");
export const calendarMonths = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"] as const;
/** Weeks start on Sunday, the usual layout in Mexico. */
export const calendarWeekdays = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"] as const;

function utc(year: number, month: number, day: number) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}
const read = (day: string) => utc(Number(day.slice(0, 4)), Number(day.slice(5, 7)), Number(day.slice(8, 10)));
function write(date: Date) {
  const year = date.getUTCFullYear();
  if (year < 1) return "0001-01-01";
  if (year > 9999) return "9999-12-31";
  return `${pad(year, 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDays(day: string, amount: number) {
  const date = read(day);
  date.setUTCDate(date.getUTCDate() + amount);
  return write(date);
}

/** Keeps the day number, or uses the last day of a shorter month. */
export function addMonths(day: string, amount: number) {
  const index = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 + amount;
  const year = Math.floor(index / 12), month = index - year * 12 + 1;
  return write(utc(year, month, Math.min(Number(day.slice(8, 10)), utc(year, month + 1, 0).getUTCDate())));
}

export const weekday = (day: string) => read(day).getUTCDay();

/** Six complete weeks, so the panel never changes height between months. */
export function calendarDays(day: string) {
  const first = read(`${day.slice(0, 8)}01`);
  first.setUTCDate(1 - first.getUTCDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(first);
    date.setUTCDate(first.getUTCDate() + index);
    return date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999 ? null : write(date);
  });
}

/** Twelve years per page. */
export const calendarYears = (year: number) => {
  const first = Math.floor(year / 12) * 12;
  return Array.from({ length: 12 }, (_, index) => first + index).filter(value => value >= 1 && value <= 9999);
};

/** True when no part of the period (a day, YYYY-MM or YYYY) is inside the limits. */
export function outsideBounds(period: string, min?: string, max?: string) {
  return Boolean(min && period < min.slice(0, period.length)) || Boolean(max && period > max.slice(0, period.length));
}

export function clampDate(value: string, min?: string, max?: string) {
  return min && value < min ? min : max && value > max ? max : value;
}

export function localNow(date = new Date()) {
  return { day: `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`, time: `${pad(date.getHours())}:${pad(date.getMinutes())}` };
}

export function hourLabel(hour: number) {
  return `${hour % 12 || 12} ${hour < 12 ? "a. m." : "p. m."}`;
}

/** Every five minutes, plus the exact minute already captured. */
export function minuteOptions(selected?: string) {
  const options = Array.from({ length: 12 }, (_, index) => pad(index * 5));
  return selected && !options.includes(selected) ? [...options, selected].sort() : options;
}

/** Below when it fits; otherwise above, always inside the window. */
export function calendarPosition(anchor: { left: number; top: number; bottom: number }, panel: { width: number; height: number }, viewport: { width: number; height: number }) {
  const gap = 4, margin = 8;
  const below = anchor.bottom + gap, above = anchor.top - gap - panel.height;
  const top = below + panel.height <= viewport.height - margin || above < margin ? below : above;
  return {
    left: Math.max(margin, Math.min(anchor.left, viewport.width - panel.width - margin)),
    top: Math.max(margin, Math.min(top, viewport.height - panel.height - margin)),
  };
}
