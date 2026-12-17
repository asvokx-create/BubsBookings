"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import ServiceListingCard from "@/components/service-listing-card";
import ContactSupportButton from "@/components/contact-support-button";
import { formatInUserTimeZone, useUserTimeZone } from "@/components/preferences-provider";
import AccountLocationReminder from "@/components/account-location-reminder";
import UiIcon from "@/components/ui-icon";
import { CustomerAccountHeader, CustomerAccountNavigation } from "./customer-account-navigation";
import styles from "./account-home.module.css";
import ServiceCategoryIcon from "@/components/service-category-icon";

type BookingState = "confirmed" | "requested" | "completed" | "cancelled";

type Booking = { id: string; serviceId: string; providerId: string; service: string; serviceSlug: string; category: string; provider: string; startsAt: string; price: number; location: string; deliveryMethod: "IN_PERSON" | "REMOTE"; state: BookingState; assigneeName: string };
type SavedService = { id: string; slug: string; title: string; provider: string; price: number; pricingType: "FIXED" | "HOURLY" | "QUOTE_ONLY"; hourlyRateCents: number | null; minimumDurationMinutes: number | null; durationMinutes: number; category: string; city: string; state: string; deliveryType: "IN_PERSON" | "REMOTE" | "BOTH"; imageUrls: string[]; providerProfileImageUrl?: string; providerAverageRating?: number | null; providerReviewCount?: number; providerSlug?: string; providerProfileVisible?: boolean; companySlug?: string };

const initialBookings: Booking[] = [];
export default function AccountPage() {
  const timeZone = useUserTimeZone();
  const { data: session } = authClient.useSession();
  const [activeTab, setActiveTab] = useState<"bookings" | "saved">("bookings");
  const [bookings, setBookings] = useState(initialBookings);
  const [toast, setToast] = useState("");
  const [hasProviderProfile, setHasProviderProfile] = useState(false);
  const [isAffiliate, setIsAffiliate] = useState(false);
  const [accountAgeVerified, setAccountAgeVerified] = useState<boolean | null>(null);
  const [workerCompany, setWorkerCompany] = useState<{ businessName: string; teamRole: string } | null>(null);
  const [savedServices, setSavedServices] = useState<SavedService[]>([]);

  useEffect(() => {
    let active = true;
    async function loadCompany() {
      try {
        const response = await fetch("/api/providers/me", { cache: "no-store" });
        const data = response.ok ? await response.json() : null;
        if (!active) return;
        setHasProviderProfile(Boolean(data));
        setWorkerCompany(data?.accessRole === "worker" ? { businessName: data.businessName, teamRole: data.teamRole } : null);
      } catch { /* Keep the customer's account usable if the company lookup fails. */ }
    }
    void loadCompany();
    window.addEventListener("focus", loadCompany);
    fetch("/api/favorites")
      .then(async (response) => response.ok ? response.json() as Promise<{ services: SavedService[] }> : null)
      .then((data) => { if (active && data) setSavedServices(data.services); });
    fetch("/api/bookings")
      .then(async (response) => response.ok ? response.json() as Promise<{ bookings: Booking[] }> : null)
      .catch(() => null)
      .then((data) => { if (active && data) setBookings(data.bookings); });
    fetch("/api/account/settings", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<{ ageVerified: boolean }> : null)
      .then((data) => { if (active) setAccountAgeVerified(data?.ageVerified ?? null); })
      .catch(() => { if (active) setAccountAgeVerified(null); });
    fetch("/api/account/navigation", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<{ authenticated: boolean; isAffiliate: boolean }> : null)
      .then((data) => { if (active) setIsAffiliate(Boolean(data?.authenticated && data.isAffiliate)); })
      .catch(() => { if (active) setIsAffiliate(false); });
    return () => { active = false; window.removeEventListener("focus", loadCompany); };
  }, [session?.user.id]);

  useEffect(() => {
    const syncView = () => setActiveTab(window.location.hash === "#saved-services" ? "saved" : "bookings");
    const frame = window.requestAnimationFrame(syncView);
    window.addEventListener("hashchange", syncView);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("hashchange", syncView); };
  }, []);

  function selectHomeView(view: "bookings" | "saved") {
    window.history.replaceState(null, "", view === "saved" ? "#saved-services" : "#my-bookings");
    setActiveTab(view);
  }

  const upcoming = bookings.filter((booking) => booking.state !== "completed" && booking.state !== "cancelled");
  const history = bookings.filter((booking) => booking.state === "completed" || booking.state === "cancelled");
  const accountName = session?.user.name?.trim();
  const firstName = accountName?.split(/\s+/)[0] ?? "there";
  const isProvider = hasProviderProfile || (session?.user as { role?: string } | undefined)?.role === "provider";
  const bookingDate = (startsAt: string) => formatInUserTimeZone(startsAt, { month: "short", day: "numeric", year: "numeric" }, timeZone);
  const bookingTime = (startsAt: string) => formatInUserTimeZone(startsAt, { hour: "numeric", minute: "2-digit" }, timeZone);

  return (
    <main className={`account-page min-h-screen ${styles.page}`}>
      <CustomerAccountHeader accountName={accountName} image={session?.user.image} isProvider={isProvider} />

      {toast && <div role="status" className="fixed right-5 top-20 z-50 flex max-w-sm items-start gap-3 rounded-2xl bg-[#183126] p-4 text-sm text-white shadow-2xl"><UiIcon name="check" className="h-4 w-4 shrink-0 text-[#eee25a]" /><p className="font-semibold">{toast}</p><button onClick={() => setToast("")} aria-label="Dismiss" className="ml-2 grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/60 transition hover:bg-white/15 hover:text-white"><UiIcon name="close" className="h-4 w-4" /></button></div>}

      <div className={styles.shell}>
        <AccountLocationReminder />
        {accountAgeVerified === false && <section aria-labelledby="account-age-confirmation-heading" className="mb-8 rounded-3xl border border-[#d6ca65] bg-[#fff8cd] p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.14em] text-[#756d3f]">Action needed</p>
          <h2 id="account-age-confirmation-heading" className="mt-2 text-2xl font-bold">Confirm your age to unlock your account</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6f6840]">Confirm that you are at least 18 in Account Settings. You will enter your complete date of birth there, and BubsBookings does not store the full date.</p>
          <div className="mt-5 flex flex-wrap gap-3"><Link href="/account/settings#age-confirmation" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white">Confirm my age</Link>{isProvider && <Link href="/provider/dashboard/billing#provider-eligibility" className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#183126]/20 bg-white px-5 py-3 text-sm font-bold">Provider verification after this</Link>}</div>
        </section>}
        {workerCompany && <section aria-label="Your company membership" className="mb-8 flex flex-col gap-5 rounded-3xl bg-[#183126] p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-widest text-[#eee25a]">You’re part of a company</p><h2 className="mt-2 break-words text-2xl font-bold">{workerCompany.businessName}</h2><p className="mt-2 text-sm text-[#c3d0c9]">Your role: {workerCompany.teamRole || "Team member"}</p><p className="mt-2 text-sm leading-6 text-[#c3d0c9]">View your assigned jobs and submit your working hours for your owner to approve.</p></div>
          <div className="flex shrink-0 flex-wrap gap-3"><Link href="/provider/dashboard" className="rounded-full bg-[#eee25a] px-5 py-3 text-sm font-bold text-[#183126]">Open my work dashboard</Link><Link href="/provider/dashboard/team" className="rounded-full border border-white/30 px-5 py-3 text-sm font-bold">My team & hours</Link></div>
        </section>}
        <div id="my-bookings" className={styles.layout}>
          <CustomerAccountNavigation isAffiliate={isAffiliate} homeView={activeTab} onHomeView={selectHomeView} />

          <div className={styles.content}>
            <div className={styles.intro}>
              <div><h1>Hi, {firstName}.</h1><p>Keep track of your bookings and favorite providers.</p></div>
              <Link href="/services" className={styles.bookButton}><UiIcon name="plus" />Book a service</Link>
            </div>

            <div id="account-view">
            <span id="saved-services" className="sr-only" aria-hidden="true" />
            {activeTab === "bookings" ? <div className={styles.bookingLayout}>
          <div>
            <div className={styles.sectionHeading}><h2>Coming up</h2><p>{upcoming.length} active</p></div>
            <div className="mt-4 space-y-4">
              {upcoming.length ? upcoming.map((booking) => <article key={booking.id} className="rounded-[2rem] border border-[#183126]/10 bg-white p-5 shadow-[0_5px_22px_rgba(24,49,38,.05)] sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <ServiceCategoryIcon category={booking.category} className="h-20 min-h-20 w-20 min-w-20" />
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${booking.state === "confirmed" ? "bg-[#e3f1e5] text-[#34704a]" : "bg-[#fff1bf] text-[#7e681b]"}`}>{booking.state === "confirmed" ? "Confirmed" : "Awaiting provider"}</span></div><h3 className="mt-2 text-lg font-bold">{booking.service}</h3><p className="mt-1 text-sm text-[#6e7d75]">{booking.provider} · {booking.assigneeName}</p></div>
                  <div className="sm:text-right"><p className="font-bold">{bookingDate(booking.startsAt)}</p><p className="mt-1 text-sm text-[#708078]">{bookingTime(booking.startsAt)} · ${booking.price}</p><p className="mt-1 text-xs text-[#89958f]">{booking.deliveryMethod === "REMOTE" ? "Remote / online" : booking.location}</p></div>
                </div>
                <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-[#183126]/10 pt-4"><Link href={`/account/bookings/${booking.id}?reschedule=1`} className="rounded-full border border-[#183126]/15 px-4 py-2 text-xs font-bold transition hover:bg-[#eee25a]">Reschedule</Link><Link href={`/account/messages?providerId=${booking.providerId}&serviceId=${booking.serviceId}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#183126]/15 px-4 py-2 text-xs font-bold transition hover:bg-[#e5eddf]"><UiIcon name="mail" className="h-3.5 w-3.5" />Message provider</Link><Link href={`/account/bookings/${booking.id}`} className="rounded-full bg-[#183126] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#315846]">Manage booking</Link></div>
              </article>) : <div className={styles.empty}><UiIcon name="bookings" /><h3>Nothing on the calendar</h3><Link href="/services">Find a service</Link></div>}
            </div>

            <h2 className={styles.historyHeading}>History</h2>
            {history.length > 0 ? <div className="mt-4 divide-y divide-[#183126]/10 rounded-2xl border border-[#183126]/10 bg-white px-5">{history.map((booking) => <div key={booking.id} className="flex flex-wrap items-center gap-4 py-4"><Link href={`/account/bookings/${booking.id}`} className="flex min-w-0 flex-1 items-center gap-4 transition hover:opacity-75"><ServiceCategoryIcon category={booking.category} compact /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{booking.service}</p><p className="text-xs text-[#7a8881]">{booking.provider} · {bookingDate(booking.startsAt)}</p></div><span className={`text-xs font-bold capitalize ${booking.state === "cancelled" ? "text-[#9a5a47]" : "text-[#5c7766]"}`}>{booking.state}</span></Link>{booking.state === "completed" && <Link href={`/services/${booking.serviceSlug}?repeatOf=${booking.id}`} className="rounded-full bg-[#eee25a] px-3 py-2 text-xs font-bold">Book again</Link>}<span aria-hidden="true">→</span></div>)}</div> : <div className={styles.empty}><UiIcon name="clock" /><h3>No booking history yet</h3><p>Past bookings will appear here.</p></div>}
          </div>

          <aside aria-label="Booking support" className={styles.support}><div className={styles.promise}><UiIcon name="shield" className="h-7 w-7" /><h2 className="mt-3 max-w-[15ch] text-2xl leading-tight font-bold">Booking support in one place</h2><p className="mt-3 text-base leading-relaxed text-[#f1f6f2]">The BubsBookings Promise keeps booking records, payment status, messages, and support together. It is not insurance or a workmanship guarantee.</p><Link href="/promise" className={styles.promiseLink}>See coverage and limitations <UiIcon name="arrow-right" /></Link></div><div className={styles.help}><p className="text-xs font-bold uppercase tracking-[.14em] text-[#74837b]">Need help?</p><p className="mt-3 text-sm leading-6 text-[#65766d]">Send a message directly to the BubsBookings admin team.</p><ContactSupportButton className={`${styles.bookButton} mt-4`} /></div></aside>
        </div> : <div className="mt-8">
          <div className="flex items-end justify-between"><div><h2 className="text-2xl font-bold tracking-tight">Saved services</h2><p className="mt-1 text-sm text-[#728179]">Your shortlist of favorite services.</p></div><Link href="/services" className="text-sm font-bold underline decoration-[#c8bc43] decoration-2 underline-offset-4">Explore more</Link></div>
          {savedServices.length > 0 ? <div className="premium-listing-grid mt-6">{savedServices.map((service) => <ServiceListingCard key={service.id} service={service} favoriteOnChange={(saved) => { if (!saved) setSavedServices((current) => current.filter((item) => item.id !== service.id)); }} />)}</div> : <div className="mt-6 rounded-[2rem] border border-[#183126]/10 bg-white px-6 py-12 text-center"><p className="text-3xl">♡</p><h3 className="mt-3 font-bold">No saved services yet</h3><p className="mt-2 text-sm text-[#728179]">Services you save will appear here.</p><Link href="/services" className="mt-5 inline-flex rounded-full bg-[#183126] px-5 py-2.5 text-sm font-bold text-white">Find services</Link></div>}
        </div>}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
