"use client";

import Link from "next/link";
import UiIcon from "@/components/ui-icon";
import styles from "./customer-hourly-projects.module.css";
import { liveProjectSeconds } from "@/components/hourly-project-display";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

type Entry = { id: string; description: string; startedAt: string; endedAt: string | null; durationSeconds: number; timerLimitSeconds?: number | null; source: string };
type Project = { id: string; title: string; description?: string; providerName: string; customerName: string; role: "customer" | "provider"; status: "requested" | "active" | "submitted" | "approved" | "cancelled"; hourlyRateCents: number; capMinutes: number; version: number; totalSeconds: number; billableMinutes: number; subtotalCents: number; customerServiceFeeCents: number; customerTotalCents: number; entries: Entry[]; paymentBookingId?: string | null; paymentStatus?: string | null; serverNow?: string; serviceAddress?: string; deliveryMethod?: string; addressLine1?: string; addressLine2?: string; city?: string; state?: string; postalCode?: string; accessInstructions?: string; history?: { action: string; version: number; details?: { description?: string; durationMinutes?: number; capMinutes?: number; entryId?: string; beforeEntries?: { id: string; description: string; duration_seconds: number }[] }; createdAt: string }[] };
const money = (cents: number) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const input = "mt-2 w-full rounded-xl border border-[#183126]/20 bg-white p-3 text-base";
const primary = "min-h-11 rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white disabled:opacity-50";
const secondary = "min-h-11 rounded-full border border-[#183126]/20 bg-white px-5 py-3 text-sm font-bold disabled:opacity-50";
const card = "rounded-2xl border border-[#183126]/10 bg-white p-5 sm:p-7";
const labels: Record<Project["status"], string> = { requested: "Awaiting provider", active: "In progress", submitted: "Ready for review", approved: "Approved", cancelled: "Cancelled" };
function duration(seconds: number) { const s = Math.max(0, Math.floor(seconds)); return `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m ${s % 60}s`; }
function date(value: string) { return new Date(value).toLocaleString(); }
function Shell({ mode, children }: { mode: "customer" | "provider"; children: ReactNode }) { return <main className="min-h-screen bg-[#f4f4ef] px-4 py-7 text-[#183126] sm:px-8"><div className="mx-auto max-w-4xl"><nav className="mb-6 flex flex-wrap gap-4 text-sm font-bold" aria-label="Project navigation"><Link className="underline underline-offset-4" href={mode === "provider" ? "/provider/dashboard" : "/account"}>Back to {mode === "provider" ? "dashboard" : "my account"}</Link><Link className="underline underline-offset-4" href={mode === "provider" ? "/provider/dashboard/projects" : "/account/projects"}>All hourly projects</Link></nav>{children}</div></main>; }
async function readResponse(response: Response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ? `${data.error}${response.status === 409 && /project changed/i.test(data.error) ? " Review the refreshed project before trying again." : ""}` : (response.status === 401 ? "Please log in again to view your projects." : "Could not load this project. Please try again."));
  if (!data) throw new Error("Unexpected response. Refresh to check the latest project status.");
  return data;
}

export function HourlyProjectList({ mode }: { mode: "customer" | "provider" }) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await readResponse(await fetch(`/api/hourly-projects?role=${mode}`, { cache: "no-store" })); setProjects((data.projects as Project[]).filter(project => project.role === mode)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load projects."); }
    finally { setLoading(false); }
  }, [mode]);
  useEffect(() => { const initial = setTimeout(() => void load(), 0); return () => clearTimeout(initial); }, [load]);
  const projectCards = (projects?.map(project => <Link key={project.id} className={`${card} block transition hover:border-[#183126]/40`} href={`${mode === "provider" ? "/provider/dashboard/projects" : "/account/projects"}/${project.id}`}><div className="flex flex-wrap justify-between gap-2"><h2 className="text-lg font-bold">{project.title}</h2><span className="rounded-full bg-[#edf3e7] px-3 py-1 text-xs font-bold">{labels[project.status]}</span></div><p className="mt-2 text-sm">{mode === "customer" ? project.providerName : project.customerName}</p><p className="mt-3 text-sm text-[#687a70]">{money(project.hourlyRateCents)}/hour · {project.billableMinutes ?? 0} recorded minutes · {project.capMinutes} minute limit</p></Link>));
  if (mode === "customer") {
    return (
      <main className={styles.page}>
        <div className={styles.content}>
          <Link href="/account" className={styles.back}><UiIcon name="arrow-left" />Back to my account</Link>
          <div className={styles.heading}>
            <h1>Hourly projects</h1>
            <button type="button" className={styles.refresh} disabled={loading} onClick={() => void load()}>
              <UiIcon name="refresh" />{loading ? "Refreshing…" : "Refresh"}
            </button>
          </div>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          {!projects && !error && <p role="status" className={styles.loading}>Loading projects…</p>}
          {projects?.length === 0 && !error && (
            <section className={styles.empty} aria-labelledby="hourly-projects-empty">
              <span className={styles.clock} aria-hidden="true"><UiIcon name="clock" /></span>
              <h2 id="hourly-projects-empty">No hourly projects yet</h2>
              <p>Set a time limit, track hours, and review the final timesheet before you pay.</p>
              <Link href="/services?hourly=1" className={styles.browse}>Find an hourly service <UiIcon name="arrow-right" /></Link>
            </section>
          )}
          {Boolean(projects?.length) && <div className={styles.cards}>{projectCards}</div>}
          <p className={styles.bookings}>Looking for a prepaid booking? <Link href="/account#my-bookings">View bookings <UiIcon name="arrow-right" /></Link></p>
        </div>
      </main>
    );
  }
  return <Shell mode={mode}><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-3xl font-bold">Hourly projects</h1><p className="mt-2 text-sm leading-6 text-[#687a70]">Tracked work, a clear limit, and one reviewed final payment. Existing prepaid bookings remain in Bookings.</p></div><button className={secondary} disabled={loading} onClick={() => void load()}>{loading ? "Refreshing…" : "Refresh"}</button></div>{error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}{!projects && loading && <p role="status">Loading projects…</p>}{projects?.length === 0 && <section className={card}><h2 className="text-xl font-bold">No hourly projects yet</h2><p className="mt-3 text-sm">{"Customer requests from your hourly listings will appear here."}</p><Link href="/provider/dashboard/services" className={`${primary} mt-5 inline-flex`}>Manage listings</Link></section>}<div className="space-y-3">{projectCards}</div></Shell>;
}

export function HourlyProjectDetail({ projectId, mode }: { projectId: string; mode: "customer" | "provider" }) {
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  const [receivedAt, setReceivedAt] = useState(0);
  const [description, setDescription] = useState("");
  const [minutes, setMinutes] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [cap, setCap] = useState("");
  const [reason, setReason] = useState("");
  const [confirmAction, setConfirmAction] = useState<{ action: "submit" | "checkout" | "cancel"; version: number; billableMinutes: number; totalCents: number } | null>(null);
  const lock = useRef(false);
  const generation = useRef(0);
  const invalidate = useCallback(() => { generation.current++; }, []);
  const url = `/api/hourly-projects/${encodeURIComponent(projectId)}`;
  const load = useCallback(async (quiet = false) => {
    const version = generation.current;
    try { const data = await readResponse(await fetch(url, { cache: "no-store" })); if (version !== generation.current) return; setProject(data.project); setReceivedAt(Date.now()); setNow(Date.now()); if (!quiet) setError(""); }
    catch (cause) { if (version === generation.current) setError(cause instanceof Error ? cause.message : "Could not refresh project."); }
  }, [url]);
  useEffect(() => { const initial = setTimeout(() => void load(), 0); const poll = setInterval(() => { if (!lock.current) void load(true); }, 15000); const tick = setInterval(() => setNow(Date.now()), 1000); return () => { clearTimeout(initial); clearInterval(poll); clearInterval(tick); invalidate(); }; }, [load, invalidate]);
  async function act(action: string, fields: Record<string, unknown> = {}, reviewedVersion?: number) {
    if (!project || lock.current) return;
    lock.current = true; generation.current++; setBusy(true); setError(""); setNotice("");
    try {
      const data = await readResponse(await fetch(action === "checkout" ? `${url}/checkout` : url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, version: reviewedVersion ?? project.version, ...fields }) }));
      if (action === "checkout" && data.url) { window.location.assign(data.url); return; }
      await load(true);
      setNotice(action === "request_changes" ? "Correction request sent. The provider can revise the timesheet." : "Project updated.");
      setConfirmAction(null); setEditing(null); setDescription(""); setMinutes(""); setReason("");
    } catch (cause) { setError(cause instanceof TypeError ? "Connection interrupted. Refresh and check the latest status before trying this action again." : cause instanceof Error ? cause.message : "Could not update project."); await load(true); }
    finally { lock.current = false; setBusy(false); }
  }
  const provider = project?.role === "provider";
  const active = project?.status === "active";
  const running = project?.entries.find(entry => !entry.endedAt && entry.source === "timer");
  const seconds = liveProjectSeconds(project?.totalSeconds ?? 0, project?.capMinutes ?? 0, running ? { durationSeconds: running.durationSeconds, timerLimitSeconds: running.timerLimitSeconds ?? project!.capMinutes * 60 } : null, now - receivedAt);
  const extraSeconds = seconds - (project?.totalSeconds ?? 0);
  const billableMinutes = Math.ceil(seconds / 60);
  const labor = project ? Math.round(project.hourlyRateCents * billableMinutes / 60) : 0;
  const refunded = project?.paymentStatus?.toLowerCase() === "refunded";
  const paid = project?.paymentStatus === "paid" || project?.paymentStatus === "PAID";
  return <Shell mode={mode}>{!project && !error && <p role="status">Loading project…</p>}{error && <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-800"><p>{error}</p><button className={`${secondary} mt-3`} disabled={busy} onClick={() => void load()}>Refresh project</button></div>}{notice && <p role="status" className="mb-4 rounded-xl bg-[#edf3e7] p-4">{notice}</p>}{project && <>
    <header className="mb-6"><p className="text-sm font-bold text-[#687a70]">{labels[project.status]}{project.status === "approved" ? refunded ? " · Refunded" : paid ? " · Paid" : " · Payment pending" : ""}</p><h1 className="mt-2 text-3xl font-bold">{project.title}</h1><p className="mt-2">{provider ? project.customerName : project.providerName}</p><p className="mt-3 whitespace-pre-wrap text-sm leading-6">{project.description}</p></header>
    <section className={`${card} mb-5`} aria-label="Project cost and limit"><div className="grid gap-5 sm:grid-cols-3"><div><p className="text-sm text-[#687a70]">Tracked time{running ? " · Timer running" : ""}</p><p className="mt-1 text-2xl font-bold tabular-nums">{duration(seconds)}</p></div><div><p className="text-sm text-[#687a70]">{project.status === "approved" ? "Approved labor" : "Estimated labor"}</p><p className="mt-1 text-2xl font-bold">{money(labor)}</p><p className="mt-1 text-xs">Locked rate: {money(project.hourlyRateCents)}/hour</p></div><div><p className="text-sm text-[#687a70]">Maximum approved work</p><p className="mt-1 text-2xl font-bold">{project.capMinutes} min</p><p className="mt-1 text-xs">{money(Math.round(project.capMinutes * project.hourlyRateCents / 60))} labor limit</p></div></div><progress className="mt-5 h-3 w-full accent-[#183126]" max={project.capMinutes * 60} value={Math.min(seconds, project.capMinutes * 60)} aria-label="Approved work limit used" /><p className="mt-3 text-sm leading-6">This limit is not prepaid time. Aggregate work is rounded up to the next minute, with one {money(project.customerServiceFeeCents)} service fee. {provider ? "The customer reviews the final timesheet before paying." : "Nothing is charged automatically. You review and pay once the work is complete."}</p>{running && seconds >= project.capMinutes * 60 && <p className="mt-3 font-bold text-amber-800">Work limit reached. The timer is capped; stop it before continuing.</p>}<button className="mt-3 min-h-10 text-sm font-bold underline underline-offset-4 disabled:opacity-50" disabled={busy} onClick={() => void load()}>Refresh totals</button><p className="text-xs text-[#687a70]">Updates every 15 seconds. Live estimates are capped by the approved timer limit.</p></section>
    {project.deliveryMethod && <section className={`${card} mb-5`}><h2 className="font-bold">Work location</h2><p className="mt-2 text-sm">{project.deliveryMethod === "REMOTE" ? "Remote" : project.serviceAddress || [project.addressLine1, project.addressLine2, project.city, project.state, project.postalCode].filter(Boolean).join(", ")}</p>{project.accessInstructions && <p className="mt-2 whitespace-pre-wrap text-sm">{project.accessInstructions}</p>}</section>}
    {provider && project.status === "requested" && <section className={`${card} mb-5`}><h2 className="text-xl font-bold">Review the request</h2><p className="my-3 text-sm">Accept the scope, locked rate and maximum approved work before tracking time. Agree scheduling with the customer separately.</p><button className={primary} disabled={busy} onClick={() => void act("accept")}>Accept project</button></section>}
    {provider && active && <section className={`${card} mb-5`}><h2 className="text-xl font-bold">Track your work</h2><label className="mt-4 block text-sm font-bold">Work description<textarea className={input} value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} disabled={busy} /></label><div className="mt-4 flex flex-wrap gap-3"><button className={primary} disabled={busy || (!running && (seconds >= project.capMinutes * 60 || !description.trim()))} onClick={() => void act(running ? "stop" : "start", { description })}>{running ? "Stop timer" : "Start timer"}</button></div><form className="mt-5 border-t border-[#183126]/10 pt-4" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); void act(editing ? "edit_entry" : "add_entry", { entryId: editing, description, durationMinutes: Number(minutes) }); }}><h3 className="font-bold">{editing ? "Correct time entry" : "Add time manually"}</h3><p className="mt-2 text-xs text-[#687a70]">Use the work description above. All corrections are recorded in project history.</p><label className="mt-3 block text-sm font-bold">Duration in minutes<input className={input} value={minutes} onChange={e => setMinutes(e.target.value)} type="number" required min={1} step={1} max={project.capMinutes} disabled={busy || Boolean(running)} /></label><div className="mt-3 flex flex-wrap gap-3"><button className={secondary} disabled={busy || Boolean(running) || !description.trim()}>{editing ? "Save correction" : "Add entry"}</button>{editing && <button type="button" className={secondary} disabled={busy} onClick={() => { setEditing(null); setMinutes(""); setDescription(""); }}>Cancel edit</button>}</div></form><button className={`${primary} mt-5`} disabled={busy || Boolean(running) || !project.entries.length} onClick={() => setConfirmAction({ action: "submit", version: project.version, billableMinutes: project.billableMinutes, totalCents: project.customerTotalCents })}>Submit final timesheet</button>{running && <p className="mt-2 text-sm">Stop the timer before adding manual time or submitting.</p>}</section>}
    <section className={`${card} mb-5`}><h2 className="text-xl font-bold">Time entries</h2>{!project.entries.length && <p className="mt-3 text-sm text-[#687a70]">No work recorded yet.</p>}<ol className="mt-3 divide-y divide-[#183126]/10">{project.entries.map(entry => <li key={entry.id} className="py-4"><div className="flex flex-wrap items-start justify-between gap-2"><p className="whitespace-pre-wrap font-semibold">{entry.description || "Work session"}</p><p className="text-sm font-bold">{duration(entry.durationSeconds + (entry.id === running?.id ? extraSeconds : 0))}</p></div><p className="mt-2 text-xs text-[#687a70]">{entry.source === "timer" ? "Timer" : "Manual entry"} · {date(entry.startedAt)}{entry.endedAt ? ` to ${date(entry.endedAt)}` : " · Running"}</p>{provider && active && entry.endedAt && !running && <div className="mt-3 flex flex-wrap gap-2"><button className={secondary} disabled={busy} onClick={() => { setEditing(entry.id); setDescription(entry.description); setMinutes(String(Math.ceil(entry.durationSeconds / 60))); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Correct entry</button><button className={secondary} disabled={busy} onClick={() => { if (window.confirm("Remove this time entry? The removal will remain in project history.")) void act("delete_entry", { entryId: entry.id, description: "Removed incorrect time entry" }); }}>Remove entry</button></div>}</li>)}</ol></section>
    {!provider && project.status === "active" && <section className={`${card} mb-5`}><h2 className="text-xl font-bold">Increase approved work limit</h2><p className="mt-2 text-sm">This approves additional work, not an automatic charge. An already running timer keeps its original limit.</p><form onSubmit={e => { e.preventDefault(); void act("increase_cap", { capMinutes: Number(cap) }); }}><label className="mt-3 block text-sm font-bold">New total limit (minutes)<input type="number" required min={project.capMinutes + 1} max={60000} step={1} value={cap} onChange={e => setCap(e.target.value)} disabled={busy} className={input} /></label>{Number(cap) > project.capMinutes && <p className="mt-2 text-sm">New maximum labor: {money(Math.round(Number(cap) * project.hourlyRateCents / 60))}, plus one {money(project.customerServiceFeeCents)} service fee.</p>}<button disabled={busy} className={`${secondary} mt-3`}>Approve increased limit</button></form></section>}
    {!provider && project.status === "submitted" && <section className={`${card} mb-5`}><h2 className="text-xl font-bold">Review the final timesheet</h2><p className="mt-3 text-sm">{project.billableMinutes} billable minutes: {money(project.subtotalCents)} + {money(project.customerServiceFeeCents)} service fee = <strong>{money(project.customerTotalCents)}</strong>.</p><p className="mt-2 text-sm">Approval locks the timesheet and opens secure payment. You complete payment yourself. No automatic charge.</p><button className={`${primary} mt-4`} disabled={busy} onClick={() => setConfirmAction({ action: "checkout", version: project.version, billableMinutes: project.billableMinutes, totalCents: project.customerTotalCents })}>Approve and pay {money(project.customerTotalCents)}</button><form className="mt-5 border-t border-[#183126]/10 pt-4" onSubmit={e => { e.preventDefault(); void act("request_changes", { description: reason }); }}><label className="block text-sm font-bold">Need a correction?<textarea required minLength={3} maxLength={2000} rows={3} value={reason} onChange={e => setReason(e.target.value)} disabled={busy} className={input} placeholder="Explain which entries need to change." /></label><button className={`${secondary} mt-3`} disabled={busy}>Request corrections</button></form></section>}
    {project.status === "approved" && <section className={`${card} mb-5`}><h2 className="text-xl font-bold">{refunded ? "Payment refunded" : paid ? "Payment complete" : "Timesheet approved"}</h2><p className="mt-3 text-sm">The approved timesheet is locked. Total: {money(project.customerTotalCents)}.</p>{!paid && !refunded && !provider && <button className={`${primary} mt-4`} disabled={busy} onClick={() => void act("checkout")}>Continue payment</button>}{project.paymentBookingId && <Link className="mt-4 block text-sm font-bold underline" href={`${provider ? "/provider/dashboard/bookings" : "/account/bookings"}/${project.paymentBookingId}`}>View payment booking</Link>}</section>}
    {(project.status === "requested" || (active && project.totalSeconds === 0 && !running)) && <button className={`${secondary} mb-5`} disabled={busy} onClick={() => setConfirmAction({ action: "cancel", version: project.version, billableMinutes: project.billableMinutes, totalCents: project.customerTotalCents })}>Cancel project request</button>}
    {confirmAction && <section className={`${card} mb-5 border-amber-300`} role="region" aria-label="Confirm project action">{confirmAction.version !== project.version && <p role="alert" className="mb-3 font-bold text-amber-800">The project changed after you opened this confirmation. Go back and review the latest details before confirming.</p>}<h2 className="text-xl font-bold">{confirmAction.action === "submit" ? "Submit final timesheet?" : confirmAction.action === "cancel" ? "Cancel this request?" : "Approve this final timesheet?"}</h2><p className="mt-3 text-sm">{confirmAction.action === "submit" ? "This completes time tracking. Changes will require the customer to request corrections. Only one final timesheet and payment are supported." : confirmAction.action === "checkout" ? `Approve ${confirmAction.billableMinutes} minutes and a total of ${money(confirmAction.totalCents)}, including the service fee. Time entries cannot be edited after approval.` : "This request will be closed without a payment."}</p><div className="mt-4 flex flex-wrap gap-3"><button className={primary} disabled={busy || confirmAction.version !== project.version} onClick={() => void act(confirmAction.action, {}, confirmAction.version)}>{busy ? "Saving…" : confirmAction.action === "checkout" ? "Approve and open payment" : "Confirm"}</button><button className={secondary} disabled={busy} onClick={() => setConfirmAction(null)}>Go back</button></div></section>}
    <section className={card}><h2 className="text-xl font-bold">Project history</h2><p className="mt-2 text-xs text-[#687a70]">Times are shown in your local time zone. Version {project.version}.</p><ol className="mt-3 space-y-3">{project.history?.map((event, index) => <li key={`${event.version}-${index}`} className="border-l-2 border-[#183126]/15 pl-3 text-sm"><p className="font-semibold">{event.action.replaceAll("_", " ")}</p><p className="text-xs text-[#687a70]">{date(event.createdAt)}</p>{event.details?.description && <p className="mt-1 whitespace-pre-wrap">{event.details.description}</p>}{event.details?.durationMinutes != null && <p>Recorded duration: {event.details.durationMinutes} minutes</p>}{event.action === "increase_cap" && <p>New approved limit: {event.details?.capMinutes} minutes</p>}{["edit_entry", "delete_entry"].includes(event.action) && event.details?.beforeEntries?.filter(entry => entry.id === event.details?.entryId).map(entry => <p key={entry.id} className="mt-1 text-xs text-[#687a70]">Previous entry: {entry.description || "Work session"} ({duration(entry.duration_seconds)})</p>)}</li>)}</ol></section>
  </>}</Shell>;
}
