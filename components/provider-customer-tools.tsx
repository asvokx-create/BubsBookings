"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useModalAccessibility } from "@/components/use-modal-accessibility";
import ProfileAvatar from "@/components/profile-avatar";
import CustomSelect from "@/components/custom-select";
import CustomerImportManager from "@/components/customer-import-manager";

type Tag = { id: string; name: string; color: string };
type Client = { customer_id: string; display_name: string; email: string; image: string; first_booking_at: string; last_booking_at: string; last_service_slug?: string; booking_count: number; completed_bookings: number; total_spent_cents: string; last_service: string; marketing_status: "subscribed" | "unsubscribed" };
type Detail = { client: Client; bookings: Array<Record<string, unknown>>; quotes: Array<Record<string, unknown>>; notes: Array<{ id: string; body: string; created_at: string; author: string }>; reviews: Array<Record<string, unknown>>; events: Array<{ campaign: string; event_type: string; created_at: string }>; tags: Tag[]; allTags: Tag[] };
const money = (cents: string | number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(cents) / 100);
const date = (value: unknown) => value ? new Date(String(value)).toLocaleDateString() : "Not available";

export default function ProviderCustomerTools() {
  const [clients, setClients] = useState<Client[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [services, setServices] = useState<Array<{ id: string; title: string }>>([]);
  const [total, setTotal] = useState(0); const [page, setPage] = useState(1); const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); const [search, setSearch] = useState(""); const [state, setState] = useState("");
  const [marketing, setMarketing] = useState(""); const [tag, setTag] = useState(""); const [service, setService] = useState(""); const [sort, setSort] = useState("recent");
  const [detail, setDetail] = useState<Detail | null>(null); const [detailLoading, setDetailLoading] = useState(false); const [working, setWorking] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailError, setDetailError] = useState("");
  const selected = useRef<string | null>(null);
  const pending = useRef<AbortController | null>(null);
  const closeClient = () => {
    pending.current?.abort();
    pending.current = null;
    selected.current = null;
    setSelectedId(null);
    setDetail(null);
    setDetailError("");
    setDetailLoading(false);
  };
  const dialogRef = useModalAccessibility<HTMLDivElement>(Boolean(selectedId), closeClient);
  const tagMenuHostRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const query = useMemo(() => { const value = new URLSearchParams({ page: String(page), sort }); if (search) value.set("search", search); if (state) value.set("state", state); if (marketing) value.set("marketing", marketing); if (tag) value.set("tag", tag); if (service) value.set("service", service); return value.toString(); }, [page, sort, search, state, marketing, tag, service]);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/providers/clients?${query}`, { signal: controller.signal, cache: "no-store" }).then(async (response) => {
      const data = await response.json().catch(() => null) as { clients?: Client[]; tags?: Tag[]; services?: Array<{ id: string; title: string }>; total?: number; error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Clients could not be loaded.");
      setClients(data?.clients || []); setTags(data?.tags || []); setServices(data?.services || []); setTotal(data?.total || 0); setError("");
    }).catch((reason: Error) => { if (reason.name !== "AbortError") setError(reason.message); }).finally(() => setLoading(false));
    return () => controller.abort();
  }, [query]);

  async function openClient(id: string) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    selected.current = id;
    setSelectedId(id);
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const response = await fetch(`/api/providers/clients?customerId=${encodeURIComponent(id)}`, { signal: controller.signal, cache: "no-store" });
      const data = await response.json().catch(() => null) as Detail | null;
      if (!response.ok || data?.client?.customer_id !== id ||
        ![data.bookings, data.quotes, data.notes, data.reviews, data.events, data.tags, data.allTags].every(Array.isArray)) {
        throw new Error("Invalid client profile response.");
      }
      if (pending.current === controller) setDetail(data);
    } catch {
      if (!controller.signal.aborted && pending.current === controller) {
        setDetailError("That client record could not be loaded.");
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setDetailLoading(false);
      }
    }
  }

  async function change(payload: Record<string, unknown>) {
    const id = selected.current;
    setWorking(true);
    const response = await fetch("/api/providers/clients", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => null);
    setWorking(false);
    if (!response?.ok) {
      if (id && selected.current === id) setDetailError("The client update could not be saved.");
      return false;
    }
    if (id && selected.current === id) await openClient(id);
    return true;
  }
  async function addNote(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!detail) return; const formElement = event.currentTarget; const form = new FormData(formElement); if (await change({ action: "note_create", customerId: detail.client.customer_id, note: form.get("note") })) formElement.reset(); }

  return <div className="space-y-6">
    <section className="rounded-[2rem] border border-[#183126]/10 bg-white p-5 sm:p-7">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#718078]">Client relationship management</p><h1 className="mt-2 text-3xl font-bold">Clients</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-[#687970]">Only customers connected to your business through BubsBookings activity appear here. Notes and tags are private to your authorized team.</p></div><Link href="/provider/dashboard/marketing" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#eee25a] px-5 text-sm font-bold">Create a campaign</Link></div>
      <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-6"><label className="xl:col-span-2"><span className="sr-only">Search clients</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, email, service, or notes" className="min-h-12 w-full rounded-2xl border border-[#183126]/15 px-4 text-sm" /></label><Select label="Relationship" value={state} onChange={setState} options={[["", "All clients"], ["repeat", "Repeat clients"], ["one_time", "One-time clients"], ["upcoming", "Upcoming booking"], ["inactive", "Inactive 90+ days"]]} /><Select label="Marketing" value={marketing} onChange={setMarketing} options={[["", "Any marketing status"], ["subscribed", "Subscribed"], ["unsubscribed", "Unsubscribed"], ["never_emailed", "Never emailed"]]} /><Select label="Tag" value={tag} onChange={setTag} options={[["", "Any tag"], ...tags.map((item) => [item.id, item.name])]} /><Select label="Service" value={service} onChange={setService} options={[["", "Any service"], ...services.map((item) => [item.id, item.title])]} /></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-bold">{total.toLocaleString()} {total === 1 ? "client" : "clients"}</p><Select label="Sort clients" value={sort} onChange={setSort} options={[["recent", "Most recent booking"], ["name", "Name"], ["newest", "Newest client"], ["oldest", "Oldest client"], ["most_bookings", "Most bookings"], ["highest_value", "Highest value"], ["recent_contact", "Recently contacted"], ["least_contact", "Least recently contacted"]]} /></div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-[#fff1e8] p-3 text-sm font-bold text-[#9a4e25]">{error}</p>}
    </section>
    <CustomerImportManager search={search} />
    <section aria-busy={loading} className="overflow-hidden rounded-[2rem] border border-[#183126]/10 bg-white">
      {loading ? <p className="p-7 text-sm text-[#687970]">Loading your client relationships…</p> : clients.length ? <><div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-[#f5f5ef] text-xs uppercase tracking-[.1em] text-[#718078]"><tr><th className="p-4">Client</th><th>Relationship</th><th>Last service</th><th>Value</th><th>Marketing</th><th><span className="sr-only">Open</span></th></tr></thead><tbody className="divide-y divide-[#183126]/10">{clients.map((client) => <tr key={client.customer_id}><td className="p-4"><div className="flex items-center gap-3"><ProfileAvatar name={client.display_name} imageUrl={client.image || ""} className="h-10 w-10 shrink-0 text-xs" /><div className="min-w-0"><p className="font-bold">{client.display_name}</p><p className="truncate text-xs text-[#718078]">{client.email}</p></div></div></td><td>{client.booking_count} bookings<br /><span className="text-xs text-[#718078]">Since {date(client.first_booking_at)}</span></td><td>{client.last_service}<br /><span className="text-xs text-[#718078]">{date(client.last_booking_at)}</span></td><td className="font-bold">{money(client.total_spent_cents)}</td><td><Status value={client.marketing_status} /></td><td><button onClick={() => void openClient(client.customer_id)} className="min-h-11 rounded-full border px-4 text-xs font-bold">View profile</button></td></tr>)}</tbody></table></div><div className="grid gap-3 p-4 md:hidden">{clients.map((client) => <article key={client.customer_id} className="rounded-2xl border p-4"><div className="flex items-center gap-3"><ProfileAvatar name={client.display_name} imageUrl={client.image || ""} className="h-11 w-11 shrink-0 text-xs" /><div className="min-w-0"><p className="font-bold">{client.display_name}</p><p className="truncate text-xs text-[#718078]">{client.email}</p></div></div><p className="mt-4 text-sm"><strong>{client.booking_count}</strong> bookings · <strong>{money(client.total_spent_cents)}</strong></p><p className="mt-1 text-xs text-[#718078]">{client.last_service} · {date(client.last_booking_at)}</p><button onClick={() => void openClient(client.customer_id)} className="mt-4 min-h-11 w-full rounded-full bg-[#183126] text-sm font-bold text-white">View client</button></article>)}</div></> : <p className="p-8 text-center text-sm text-[#687970]">No clients match these filters.</p>}
      <div className="flex items-center justify-between border-t p-4"><button disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="min-h-11 rounded-full border px-4 text-xs font-bold disabled:opacity-40">Previous</button><span className="text-xs font-bold">Page {page}</span><button disabled={page * 50 >= total} onClick={() => setPage((value) => value + 1)} className="min-h-11 rounded-full border px-4 text-xs font-bold disabled:opacity-40">Next</button></div>
    </section>
    {selectedId && typeof document !== "undefined" && createPortal(
      <div className="fixed inset-0 z-[100] flex justify-end bg-[#10251c]/55">
        <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Client profile" tabIndex={-1} style={{ backdropFilter: "none", WebkitBackdropFilter: "none" }} className="h-full w-full max-w-3xl overflow-y-auto overscroll-contain bg-[var(--bb-canvas)] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-8">
          <div className="flex items-start gap-4 p-4">
            <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#718078]">Client profile</p>{detail && <><h2 className="mt-2 text-3xl font-bold [overflow-wrap:anywhere]">{detail.client.display_name}</h2><p className="mt-1 break-all text-sm text-[#687970]">{detail.client.email}</p></>}</div>
            <button type="button" onClick={closeClient} data-modal-autofocus aria-label="Close client profile" className="grid min-h-[44px] min-w-[44px] shrink-0 place-items-center rounded-full border bg-white text-xl">×</button>
          </div>
          {detailLoading && <p className="mt-6" role="status">Loading client…</p>}
          {detailError && <div className="mt-6 rounded-xl border p-4"><p role="alert">{detailError}</p>{!detail && <button type="button" onClick={() => void openClient(selectedId)} className="mt-3 min-h-11 rounded-full border px-4 font-bold">Try again</button>}</div>}
          {/* Keep the tag popup in the focus trap without making it a direct dialog card. The opaque drawer needs no backdrop filter, which would rebase its viewport-fixed menu. */}
          <div ref={tagMenuHostRef} className="contents" />
          {detail && <ClientDetail detail={detail} working={working} change={change} addNote={addNote} getPortalContainer={() => tagMenuHostRef.current} />}
        </div>
      </div>, document.body)}
  </div>;
}

function ClientDetail({ detail, working, change, addNote, getPortalContainer }: { detail: Detail; working: boolean; getPortalContainer: () => HTMLDivElement | null; change: (payload: Record<string, unknown>) => Promise<boolean>; addNote: (event: FormEvent<HTMLFormElement>) => Promise<void> }) {
  const events = [...detail.bookings.map((item) => ({ at: String(item.created_at), title: `Booking ${String(item.status)}`, body: `${String(item.service)} · ${item.pricing_type_snapshot === "HOURLY" ? `${Number(item.billable_duration_minutes) / 60} hr at ${money(Number(item.hourly_rate_cents_snapshot))} per hour · ${money(Number(item.base_price_cents))} labor · ` : ""}${money(Number(item.price_cents) - Number(item.refunded_amount_cents || 0))}` })), ...detail.quotes.map((item) => ({ at: String(item.created_at), title: `Quote ${String(item.status)}`, body: String(item.title) })), ...detail.reviews.map((item) => ({ at: String(item.created_at), title: "Review received", body: `${String(item.rating)}/5 · ${String(item.service)}` })), ...detail.events.map((item) => ({ at: item.created_at, title: item.event_type.replaceAll("_", " "), body: item.campaign }))].sort((a, b) => +new Date(b.at) - +new Date(a.at));
  return <><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"><Metric label="Bookings" value={String(detail.client.booking_count)} /><Metric label="Completed" value={String(detail.client.completed_bookings)} /><Metric label="Client value" value={money(detail.client.total_spent_cents)} /><Metric label="Average" value={money(Number(detail.client.total_spent_cents) / Math.max(detail.client.completed_bookings, 1))} /></div><section className="mt-5 rounded-2xl bg-white p-5"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">Private tags</h3><Status value={detail.client.marketing_status} /></div><div className="mt-3 flex flex-wrap gap-2">{detail.tags.map((item) => <button key={item.id} disabled={working} onClick={() => void change({ action: "tag_remove", customerId: detail.client.customer_id, tagId: item.id })} className="rounded-full bg-[#e7eee2] px-3 py-2 text-xs font-bold">{item.name} ×</button>)}<CustomSelect ariaLabel="Assign a tag" getPortalContainer={getPortalContainer} fitMenuToViewport searchable={detail.allTags.length > 8} disabled={working} value="" onChange={(value) => { if (value) void change({ action: "tag_assign", customerId: detail.client.customer_id, tagId: value }); }} buttonClassName="min-h-10 rounded-full border bg-white px-3 text-xs font-bold"><option value="">+ Assign tag</option>{detail.allTags.filter((item) => !detail.tags.some((assigned) => assigned.id === item.id)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</CustomSelect></div></section><section className="mt-5 rounded-2xl bg-white p-5"><h3 className="font-bold">Relationship timeline</h3><div className="mt-4 space-y-3">{events.map((item, index) => <div key={`${item.at}-${index}`} className="border-l-2 border-[#d9e4d7] pl-4"><p className="text-xs font-bold uppercase text-[#718078]">{date(item.at)}</p><p className="mt-1 font-bold capitalize">{item.title}</p><p className="text-sm text-[#687970]">{item.body}</p></div>)}</div></section><section className="mt-5 rounded-2xl bg-white p-5"><h3 className="font-bold">Private notes</h3><form onSubmit={(event) => void addNote(event)} className="mt-3"><textarea name="note" required maxLength={2000} rows={3} placeholder="Add useful context for your team…" className="w-full rounded-2xl border p-3 text-sm" /><button disabled={working} className="mt-2 min-h-11 rounded-full bg-[#183126] px-5 text-sm font-bold text-white">Add note</button></form>{detail.notes.map((item) => <div key={item.id} className="mt-3 rounded-xl bg-[#f5f5ef] p-3"><p className="whitespace-pre-wrap text-sm">{item.body}</p><p className="mt-2 text-xs text-[#718078]">{item.author || "Former team member"} · {date(item.created_at)}</p></div>)}</section><div className="mt-5 flex gap-3"><Link href="/provider/dashboard/messages" className="rounded-full border bg-white px-5 py-3 text-sm font-bold">Open conversations</Link>{detail.client.last_service_slug && <Link href={`/services/${detail.client.last_service_slug}`} className="rounded-full bg-[#eee25a] px-5 py-3 text-sm font-bold">View current service</Link>}</div></>;
}
function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) { return <label><span className="sr-only">{label}</span><CustomSelect ariaLabel={label} value={value} onChange={(value) => onChange(value)} buttonClassName="min-h-12 w-full rounded-2xl border bg-white px-3 text-sm font-bold">{options.map((item) => <option key={item[0]} value={item[0]}>{item[1]}</option>)}</CustomSelect></label>; }
function Status({ value }: { value: string }) { return <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${value === "subscribed" ? "bg-[#e6f1e5] text-[#34704a]" : "bg-[#f0eee8] text-[#6d746f]"}`}>{value === "subscribed" ? "Marketing subscribed" : "Marketing unsubscribed"}</span>; }
function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-2xl bg-white p-4"><p className="text-xs text-[#718078]">{label}</p><p className="mt-1 text-lg font-bold">{value}</p></div>; }
