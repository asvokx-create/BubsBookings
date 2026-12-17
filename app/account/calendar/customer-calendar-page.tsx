"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import UiIcon from "@/components/ui-icon";
import { CustomerAccountHeader, CustomerAccountNavigation } from "../customer-account-navigation";
import accountStyles from "../account-home.module.css";
import CustomerBookingCalendar from "./customer-booking-calendar";
import styles from "./customer-calendar.module.css";

export default function CustomerCalendarPage() {
  const { data: session } = authClient.useSession();
  const [hasProviderProfile, setHasProviderProfile] = useState(false);
  const [isAffiliate, setIsAffiliate] = useState(false);

  useEffect(() => {
    const request = new AbortController();
    const options = { cache: "no-store", signal: request.signal } as const;
    fetch("/api/providers/me", options)
      .then(async (response) => response.ok ? response.json() : null)
      .then((data) => { if (!request.signal.aborted) setHasProviderProfile(Boolean(data)); })
      .catch(() => {});
    fetch("/api/account/navigation", options)
      .then(async (response) => response.ok ? response.json() as Promise<{ authenticated: boolean; isAffiliate: boolean }> : null)
      .then((data) => { if (!request.signal.aborted) setIsAffiliate(Boolean(data?.authenticated && data.isAffiliate)); })
      .catch(() => {});
    return () => request.abort();
  }, [session?.user.id]);

  const isProvider = hasProviderProfile || (session?.user as { role?: string } | undefined)?.role === "provider";

  return (
    <main className={`account-page min-h-screen ${accountStyles.page}`}>
      <CustomerAccountHeader accountName={session?.user.name?.trim()} image={session?.user.image} isProvider={isProvider} />
      <div className={accountStyles.shell}>
        <div className={accountStyles.layout}>
          <CustomerAccountNavigation active="/account/calendar" isAffiliate={isAffiliate} />
          <div className={accountStyles.content}>
            <div className={styles.pageHeading}>
              <h1>Booking calendar</h1>
              <Link href="/services" className={accountStyles.bookButton}><UiIcon name="plus" />Book a service</Link>
            </div>
            <CustomerBookingCalendar />
          </div>
        </div>
      </div>
    </main>
  );
}
