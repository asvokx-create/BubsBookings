// Civil dates represented as UTC midnight, independent of the browser's DST offset.
export type CalendarView = "day" | "week" | "month";

export function calendarDay(instant: Date, timeZone?: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(instant);
  const part = (name: Intl.DateTimeFormatPartTypes) => Number(parts.find((item) => item.type === name)?.value);
  return Date.UTC(part("year"), part("month") - 1, part("day"));
}

export const dayOffset = (day: number, amount: number) => day + amount * 86_400_000;
const weekStart = (day: number) => dayOffset(day, -new Date(day).getUTCDay());
const monthStart = (day: number, extra = 0) => {
  const date = new Date(day);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + extra, 1);
};

export function calendarRange(day: number, view: CalendarView) {
  if (view === "day") return { start: day, end: dayOffset(day, 1) };
  if (view === "week") {
    const start = weekStart(day);
    return { start, end: dayOffset(start, 7) };
  }
  return { start: monthStart(day), end: monthStart(day, 1) };
}

export function calendarMonthGrid(day: number) {
  const { start, end } = calendarRange(day, "month");
  const first = weekStart(start);
  const after = dayOffset(weekStart(dayOffset(end, -1)), 7);
  return Array.from({ length: (after - first) / 86_400_000 }, (_, index) => dayOffset(first, index));
}

export function moveCalendarPeriod(day: number, view: CalendarView, direction: -1 | 1) {
  if (view !== "month") return dayOffset(day, direction * (view === "week" ? 7 : 1));
  const target = monthStart(day, direction);
  const last = new Date(dayOffset(monthStart(target, 1), -1)).getUTCDate();
  return dayOffset(target, Math.min(new Date(day).getUTCDate(), last) - 1);
}

export function calendarLabel(day: number, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(day);
}
