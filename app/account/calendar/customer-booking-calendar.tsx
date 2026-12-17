"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import UiIcon from "@/components/ui-icon";
import { useUserTimeZone } from "@/components/preferences-provider";
import { calendarDay, calendarLabel, calendarMonthGrid, calendarRange, dayOffset, moveCalendarPeriod, type CalendarView } from "@/lib/customer-calendar-dates";
import styles from "./customer-calendar.module.css";

type Booking = { id: string; kind: "booking"; title: string; person: string; startsAt: string; endsAt: string; location: string | null; status: string; assigneeName?: string };
const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const fullDate = { weekday: "long", month: "long", day: "numeric", year: "numeric" } as const;
const views = ["day", "week", "month"] as const;

export default function CustomerBookingCalendar() {
  const timeZone = useUserTimeZone();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [view, setView] = useState<CalendarView>("month");
  const [now, setNow] = useState<Date | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const setup = window.requestAnimationFrame(() => {
      setNow(new Date());
      if (window.matchMedia("(max-width: 640px)").matches) setView("day");
    });
    const clock = window.setInterval(() => setNow(new Date()), 60_000);
    return () => { window.cancelAnimationFrame(setup); window.clearInterval(clock); };
  }, []);

  useEffect(() => {
    let request: AbortController | undefined;
    function load() {
      request?.abort();
      const active = new AbortController();
      request = active;
      setStatus("loading");
      fetch("/api/calendar?role=customer", { cache: "no-store", signal: active.signal }).then(async (response) => {
        if (!response.ok) throw new Error("Calendar unavailable");
        const data = await response.json() as { events: Booking[] };
        if (!Array.isArray(data.events)) throw new Error("Invalid calendar response");
        if (active.signal.aborted) return;
        setBookings(data.events.filter((event) => event.kind === "booking" && Number.isFinite(Date.parse(event.startsAt))));
        setStatus("ready");
      }).catch(() => { if (!active.signal.aborted) setStatus("error"); });
    }
    load();
    window.addEventListener("bubsbookings:calendar-refresh", load);
    return () => { request?.abort(); window.removeEventListener("bubsbookings:calendar-refresh", load); };
  }, [reload]);

  const byDate = useMemo(() => {
    const grouped = new Map<number, Booking[]>();
    for (const booking of [...bookings].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))) {
      const key = calendarDay(new Date(booking.startsAt), timeZone);
      const list = grouped.get(key) ?? [];
      list.push(booking);
      grouped.set(key, list);
    }
    return grouped;
  }, [bookings, timeZone]);

  if (!now) return <section aria-label="Calendar" className={styles.card}><p className={styles.empty} role="status">Loading your calendar…</p></section>;

  const today = calendarDay(now, timeZone);
  const anchor = selected ?? today;
  const { start, end } = calendarRange(anchor, view);
  const week = Array.from({ length: 7 }, (_, i) => dayOffset(start, i));
  const timezoneName = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longGeneric" })
    .formatToParts(now).find((part) => part.type === "timeZoneName")?.value;
  const clock = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });
  const label = view === "month" ? calendarLabel(anchor, { month: "long", year: "numeric" })
    : view === "week" ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).formatRange(start, dayOffset(end, -1))
      : calendarLabel(anchor, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const dateGroups = [...byDate].filter(([date]) => date >= start && date < end);
  const visible = byDate.get(anchor) ?? [];
  const showDay = (date: number) => { setSelected(date); setView("day"); };

  function rows(items: Booking[], compact = false) {
    return items.map((item) => {
      const state = item.status === "requested" ? "Awaiting provider" : item.status.replace(/_/g, " ");
      const endTime = new Date(item.endsAt);
      return (
        <Link href={`/account/bookings/${encodeURIComponent(item.id)}`} key={item.id} className={styles.eventRow} aria-label={`View booking: ${item.title}`}>
          <div className={styles.eventTime}>
            <time dateTime={item.startsAt}>{clock.format(new Date(item.startsAt))}</time>
            {!compact && Number.isFinite(endTime.getTime()) && <time dateTime={item.endsAt}>{clock.format(endTime)}</time>}
          </div>
          <div className={styles.eventInfo}>
            <strong>{item.title}</strong>
            <span>{item.person}</span>
            {!compact && item.assigneeName && item.assigneeName !== item.person && <span>Professional: {item.assigneeName}</span>}
            {!compact && item.location && <span className={styles.location}><UiIcon name="map-pin" />{item.location}</span>}
          </div>
          <div className={styles.eventAction}>
            <span className={styles.eventStatus} data-confirmed={item.status === "confirmed"}>{state}</span>
            {compact ? <UiIcon name="chevron-right" /> : <span className={styles.viewBooking}>View booking <UiIcon name="arrow-right" /></span>}
          </div>
        </Link>
      );
    });
  }

  function dateButton(day: number, className: string, items: Booking[], markers = false, count = true) {
    const date = new Date(day);
    return (
      <button type="button" className={className} onClick={() => showDay(day)} aria-current={day === today ? "date" : undefined} aria-label={`${calendarLabel(day, fullDate)}${count ? `, ${items.length} ${items.length === 1 ? "booking" : "bookings"}` : ""}`}>
        <span className={styles.dateNumber}>{date.getUTCDate()}</span>
        {markers && items.length > 0 && <span className={styles.markers} aria-hidden="true">{items.slice(0, 3).map((item) => <i key={item.id} />)}</span>}
        {!markers && items.length > 0 && <span className={styles.mobileCount} aria-hidden="true">{items.length}</span>}
      </button>
    );
  }

  return (
    <section className={styles.card} aria-label="Calendar">
      <div className={styles.toolbar}>
        <h2 aria-live="polite">{label}</h2>
        <div className={styles.paging} aria-label="Change date" role="group">
          <button type="button" onClick={() => setSelected(moveCalendarPeriod(anchor, view, -1))} aria-label={`Previous ${view}`}><UiIcon name="chevron-left" /></button>
          <button type="button" onClick={() => { setNow(new Date()); setSelected(null); }}>Today</button>
          <button type="button" onClick={() => setSelected(moveCalendarPeriod(anchor, view, 1))} aria-label={`Next ${view}`}><UiIcon name="chevron-right" /></button>
        </div>
        <div className={styles.views} aria-label="Calendar view" role="group">
          {views.map((item) => <button key={item} type="button" aria-pressed={view === item} onClick={() => setView(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}
        </div>
      </div>

      {status === "loading" ? <p className={styles.empty} role="status">Loading your calendar…</p>
        : status === "error" ? <div className={styles.empty}><p role="alert">Couldn’t load your bookings.</p><button type="button" className={styles.retry} onClick={() => setReload((number) => number + 1)}>Try again</button></div>
        : view === "month" ? <>
          <div className={styles.weekdayHeader} aria-hidden="true">{weekdayLabels.map((day) => <span key={day}>{day}</span>)}</div>
          <div className={styles.monthGrid}>
            {calendarMonthGrid(anchor).map((day) => {
              const inMonth = day >= start && day < end;
              const items = inMonth ? byDate.get(day) ?? [] : [];
              return (
                <div key={day} className={styles.monthCell} data-outside={!inMonth}>
                  {dateButton(day, styles.monthDate, items, false, inMonth)}
                  <div className={styles.monthEvents}>
                    {items.slice(0, 2).map((item) => <Link key={item.id} title={item.title} href={`/account/bookings/${encodeURIComponent(item.id)}`} aria-label={`View booking: ${item.title}`}><time dateTime={item.startsAt}>{clock.format(new Date(item.startsAt))}</time><span>{item.title}</span></Link>)}
                    {items.length > 2 && <button type="button" onClick={() => showDay(day)}>+{items.length - 2} more<span className="sr-only"> bookings on {calendarLabel(day, fullDate)}</span></button>}
                  </div>
                </div>
              );
            })}
          </div>
        </> : view === "week" ? <>
          <div className={styles.weekStrip}>{week.map((day, index) => <div key={day}><span>{weekdayLabels[index]}</span>{dateButton(day, styles.weekDate, byDate.get(day) ?? [], true)}</div>)}</div>
          {dateGroups.length > 0 ? <div className={styles.weekGroups}>{dateGroups.map(([day, items]) => (
            <section key={day} className={styles.weekGroup}>
              <h3>{calendarLabel(day, { weekday: "long", month: "long", day: "numeric" })}{day === today && <small>Today</small>}</h3>
              {rows(items, true)}
            </section>
          ))}</div> : <p className={styles.empty}>No bookings this week.</p>}
        </> : <>
          <div className={styles.dayMeta}><strong>{visible.length} {visible.length === 1 ? "booking" : "bookings"}</strong><span><UiIcon name="clock" />{timezoneName}</span></div>
          {visible.length > 0 ? <div className={styles.dayRows}>{rows(visible)}</div> : <p className={styles.empty}>No bookings on this day.</p>}
        </>}
    </section>
  );
}
