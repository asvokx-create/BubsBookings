"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import BrandLockup from "@/components/brand-lockup";
import NotificationBell from "@/components/notification-bell";
import ProfileAvatar from "@/components/profile-avatar";
import CustomSelect from "@/components/custom-select";
import UiIcon, { type UiIconName } from "@/components/ui-icon";
import styles from "./account-home.module.css";

const primaryLinks = [
  ["/account/projects", "Hourly projects", "projects"],
  ["/account/requests", "Service requests", "opportunities"],
  ["/account/calendar", "Calendar", "calendar"],
  ["/account/messages", "Messages", "messages"],
] as const satisfies readonly [string, string, UiIconName][];

const settingsLinks = [
  ["/account/payments", "Payments", "card"],
  ["/account/settings", "Settings", "settings"],
  ["/account/bug-reports", "Bug reports", "flag"],
] as const satisfies readonly [string, string, UiIconName][];

function AccountLinks({ links, active }: { links: readonly (readonly [string, string, UiIconName])[]; active?: string }) {
  return links.map(([href, label, icon]) => (
    <Link key={href} href={href} className={styles.navItem} aria-current={active === href ? "page" : undefined}><UiIcon name={icon} />{label}</Link>
  ));
}

function SavedIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 8.5c0 4.5-8.8 10-8.8 10s-8.8-5.5-8.8-10a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" /></svg>;
}


export function CustomerAccountHeader({ accountName, image, isProvider }: { accountName?: string; image?: string | null; isProvider: boolean }) {
  return (
      <header className="relative z-50 border-b border-[#183126]/10 bg-white">
        <div className={styles.headerInner}>
          <Link href="/" aria-label="BubsBookings home" className="flex min-w-0 items-center gap-2 text-lg font-bold tracking-tight sm:gap-2.5 sm:text-xl"><BrandLockup compact markOnlyOnMobile /></Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-10 text-base font-semibold md:flex"><Link href="/services" className="hover:text-[#5b7365]">Explore services</Link><Link href="/providers/join" className="hover:text-[#5b7365]">List your service</Link></nav>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3"><Link href={isProvider ? "/provider/dashboard" : "/providers/join"} aria-label={isProvider ? "Switch to provider" : "Become a provider"} className={styles.providerButton}>{isProvider ? "Switch to provider" : "Become a provider"}</Link><NotificationBell /><ProfileAvatar name={accountName ?? "BubsBookings"} imageUrl={image} className="grid h-9 w-9 shrink-0 text-xs sm:h-11 sm:w-11 sm:text-sm" /></div>
        </div>
      </header>
  );
}

type HomeView = "bookings" | "saved";
type NavigationProps = { isAffiliate: boolean } & (
  { active: "/account/calendar"; homeView?: never; onHomeView?: never } |
  { active?: never; homeView: HomeView; onHomeView: (view: HomeView) => void }
);

export function CustomerAccountNavigation({ isAffiliate, active, homeView, onHomeView }: NavigationProps) {
  const router = useRouter();
  return (
    <nav aria-label="Customer account" className={styles.sidebar}>
      <p className={styles.navTitle}>Customer account</p>
      <div className={styles.viewLinks}>
        {onHomeView ? <>
          <button type="button" onClick={() => onHomeView("bookings")} className={styles.navItem} aria-pressed={homeView === "bookings"} aria-controls="account-view"><UiIcon name="bookings" />My bookings</button>
          <button type="button" onClick={() => onHomeView("saved")} className={styles.navItem} aria-pressed={homeView === "saved"} aria-controls="account-view"><SavedIcon />Saved services</button>
        </> : <>
          <Link href="/account#my-bookings" className={styles.navItem}><UiIcon name="bookings" />My bookings</Link>
          <Link href="/account#saved-services" className={styles.navItem}><SavedIcon />Saved services</Link>
        </>}
      </div>
      <div className={styles.desktopLinks}>
        <AccountLinks links={primaryLinks} active={active} />
        <div className={styles.divider} />
        <AccountLinks links={settingsLinks} active={active} />
        {isAffiliate && <Link href="/affiliate" className={styles.navItem}><UiIcon name="marketing" />Partner dashboard</Link>}
      </div>
      <div className={styles.mobileLinks}>
        <CustomSelect ariaLabel="Customer account navigation" value={active ?? ""} placeholder="Choose an account area" onChange={(href) => router.push(href)} buttonClassName="min-h-12 rounded-xl border-[#183126]/15 bg-white px-4 text-sm font-bold">
          {[...primaryLinks, ...settingsLinks].map(([href, label]) => <option key={href} value={href}>{label}</option>)}
          {isAffiliate && <option value="/affiliate">Partner dashboard</option>}
        </CustomSelect>
      </div>
    </nav>
  );
}
