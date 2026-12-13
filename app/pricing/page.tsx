import type { Metadata } from "next";
import Link from "next/link";
import styles from "./pricing.module.css";
import { headers } from "next/headers";
import { auth, isAuthConfigured } from "@/lib/auth";
import { isOwnerEmail } from "@/lib/admin";
import { database } from "@/lib/database";
import { PLAN_ENTITLEMENTS, type ProviderPlan } from "@/lib/plans";
import { EXTRA_TEAM_SEAT_PRICE_CENTS } from "@/lib/team-seat-rules";
import { getStripeMode } from "@/lib/stripe";
import PublicSiteHeader from "@/components/public-site-header";
import { calculateBookingFinancialSnapshot, DEFAULT_CUSTOMER_SERVICE_FEE_CENTS, providerFeeBasisPoints, providerFeeCapCents } from "@/lib/booking-financials";
import { publicPageMetadata } from "@/lib/seo";
import { reconcileExpiredComplimentaryProGrants } from "@/lib/complimentary-pro";

export const metadata: Metadata = publicPageMetadata({
  title: "Provider pricing",
  description: "Choose the BubsBookings plan that fits your service business.",
  pathname: "/pricing",
});

const billingHref = "/provider/dashboard/billing";
const money = (cents: number) => new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
}).format(cents / 100);
const proPrice = money(Math.round(PLAN_ENTITLEMENTS.pro.monthlyPrice * 100));

const plans = [
  {
    id: "starter",
    description: "For solo providers getting started.",
    features: [
      `${PLAN_ENTITLEMENTS.starter.serviceLimit} service listings`,
      `${PLAN_ENTITLEMENTS.starter.photoLimit} photos total across all listings`,
      `${PLAN_ENTITLEMENTS.starter.teamSeatLimit} owner seat`,
      `${PLAN_ENTITLEMENTS.starter.reminderHours[0]}-hour reminders`,
      "Basic analytics",
    ],
  },
  {
    id: "pro",
    description: "For growing businesses and teams.",
    features: [
      "Unlimited services, photos and locations",
      `${PLAN_ENTITLEMENTS.pro.teamSeatLimit} seats included · ${money(EXTRA_TEAM_SEAT_PRICE_CENTS)}/month per extra seat`,
      "Custom booking questions. Coupon promotions & repeat-customer offers",
      "Advanced reminders and analytics",
      "Priority support and browse placement",
    ],
  },
] as const;

const sharedTools = [
  { icon: "calendar", title: "Booking tools", description: "Calendar, messaging, booking links and QR codes." },
  { icon: "people", title: "Client management", description: "Customer records, booking history, private tags & notes." },
  { icon: "mail", title: "Email marketing", description: "Email campaigns with audience segments, branded templates & reporting. Unsubscribe and suppression handling included." },
] as const;

const iconPaths = {
  calendar: "M7 2v4m10-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm-2 2 10 7L22 6",
  check: "m5 12 4 4L19 6",
  arrow: "M4 12h15m-6-6 6 6-6 6",
};

function PricingIcon({ name }: { name: keyof typeof iconPaths }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name]} /></svg>;
}

// An illustration for the same two bookings, not a guarantee about monthly volume.
const exampleBookingCents = 15_000;
const exampleStarterCents = 2 * calculateBookingFinancialSnapshot(exampleBookingCents, "starter").providerFeeCents;
const exampleProCents = 2 * calculateBookingFinancialSnapshot(exampleBookingCents, "pro").providerFeeCents
  + Math.round(PLAN_ENTITLEMENTS.pro.monthlyPrice * 100);

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

type CurrentProviderPlan = { plan: ProviderPlan; trialEligible: boolean };

async function getCurrentProviderPlan(): Promise<CurrentProviderPlan | null> {
  if (!isAuthConfigured()) return null;

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return null;
    if (isOwnerEmail(session.user.email)) return { plan: "owner", trialEligible: false };
    await reconcileExpiredComplimentaryProGrants();
    const result = await database.query<{ plan: ProviderPlan; pro_trial_used_at_test: Date | null; pro_trial_used_at_live: Date | null }>(
      `SELECT plan, pro_trial_used_at_test, pro_trial_used_at_live
       FROM provider_profiles WHERE user_id = $1 AND is_active = true LIMIT 1`,
      [session.user.id],
    );
    const provider = result.rows[0];
    if (!provider) return null;
    const mode = getStripeMode();
    return { plan: provider.plan, trialEligible: mode === "live" ? !provider.pro_trial_used_at_live : !provider.pro_trial_used_at_test };
  } catch {
    return null;
  }
}

export default async function PricingPage({ searchParams }: PageProps<"/pricing">) {
  const selected = getParam((await searchParams).plan).toLowerCase();
  const selectedPlan = plans.find((plan) => plan.id === selected);
  const currentProvider = await getCurrentProviderPlan();
  const currentPlan = currentProvider?.plan ?? null;
  const canStartTrial = currentPlan === "starter" && currentProvider?.trialEligible === true;
  const showPublicTrialTerms = currentPlan === null || canStartTrial;

  const showProAction = currentPlan === null || currentPlan === "starter";
  const monthlyTotal = (cents: number) => new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
  }).format(cents / 100);

  return (
    <main className="pricing-page min-h-screen">
      <PublicSiteHeader />

      <div className={styles.content}>
        <div className={styles.intro}>
          <h1>Simple pricing for providers</h1>
          <p>Never pay for leads, inquiries, messages, or quotes.</p>
        </div>

        <section id="plans" aria-label="Compare provider plans" className={styles.plans}>
          {currentPlan && (
            <div className={styles.current}>
              <div><p>Your current plan</p><strong>{PLAN_ENTITLEMENTS[currentPlan].name}</strong></div>
              <Link href={billingHref} className={styles.action}>Manage billing <PricingIcon name="arrow" /></Link>
            </div>
          )}
          {selectedPlan && <p className={styles.selection}>{PLAN_ENTITLEMENTS[selectedPlan.id].name} selected. Review the plan details below.</p>}

          <div className={styles.planGrid}>
            {plans.map((plan) => {
              const isPro = plan.id === "pro";
              const isCurrent = currentPlan === plan.id;
              const details = PLAN_ENTITLEMENTS[plan.id];
              const feeCap = providerFeeCapCents(plan.id);
              return (
                <article key={plan.id} aria-labelledby={"pricing-" + plan.id} className={`${styles.card} ${isPro ? styles.pro : ""}`}>
                  <div className={styles.cardHeading}>
                    <h2 id={"pricing-" + plan.id}>{details.name}</h2>
                    {isPro && <span className={styles.recommendedBadge}>Recommended</span>}
                    {isCurrent && <span className={styles.badge}>Current plan</span>}
                  </div>
                  <p className={styles.description}>{plan.description}</p>
                  <p className={styles.price}>
                    <strong>{money(Math.round(details.monthlyPrice * 100))}</strong>{" "}
                    <span><span aria-hidden="true">/</span><span className="sr-only">per</span> month</span>
                  </p>
                  <p className={styles.fee}><strong>{providerFeeBasisPoints(plan.id) / 100}% booking fee</strong></p>
                  {feeCap !== null && <p className={styles.description}>Capped at {money(feeCap)} per booking</p>}
                  <ul className={styles.features} role="list">
                    {plan.features.map((feature) => <li key={feature}><PricingIcon name="check" /><span>{feature}</span></li>)}
                  </ul>

                  {isCurrent ? (
                    <p className={styles.planStatus}>You are on this plan.</p>
                  ) : !isPro ? (
                    currentPlan === null && <Link href="/providers/join?plan=starter" className={styles.action}>Start for free <PricingIcon name="arrow" /></Link>
                  ) : !showProAction ? (
                    <p className={styles.planStatus}>Your current plan already includes Pro tools.</p>
                  ) : (
                    <Link href={currentPlan === null ? "/providers/join?plan=pro" : billingHref} aria-describedby="pro-payment-terms" className={styles.action}>
                      {canStartTrial ? "Continue to billing for trial" : "Choose Pro"} <PricingIcon name="arrow" />
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
          <p className={styles.disclosure}>Booking fees apply only to completed, paid bookings. Stripe processing is separate.</p>
          {showProAction && (
            <p id="pro-payment-terms" className={styles.disclosure}>
              {showPublicTrialTerms
                ? <>Eligible providers get one 30-day trial. A card is required. The plan renews at {proPrice}/month unless you cancel in Billing before the trial ends. The Pro booking fee still applies during the trial.</>
                : <>Pro costs {proPrice}/month and renews monthly. Cancel renewal in Billing; access continues through the current billing period.</>}
            </p>
          )}
        </section>

        <section className={styles.shared} aria-labelledby="pricing-shared">
          <h2 id="pricing-shared">Included in both plans</h2>
          <ul className={styles.sharedGrid} role="list">
            {sharedTools.map((tool) => (
              <li key={tool.icon}>
                <PricingIcon name={tool.icon} />
                <h3>{tool.title}</h3>
                <p>{tool.description}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.example} aria-labelledby="pricing-example">
          <div>
            <h2 id="pricing-example">Compare monthly costs</h2>
            <p>Two {money(exampleBookingCents)} completed, paid bookings in one month</p>
            <small>Excludes Stripe processing and any extra seats.</small>
          </div>
          <dl>
            <div><dt>Starter</dt><dd>{monthlyTotal(exampleStarterCents)}</dd></div>
            <div><dt>Pro</dt><dd>{monthlyTotal(exampleProCents)}</dd><dd className={styles.exampleNote}>Includes subscription</dd></div>
          </dl>
        </section>

        <div className={styles.footer}>
          <p>Stripe processing costs are separate from the BubsBookings platform fee. The Stripe processing cost allocated to the service is deducted from provider earnings, varies by transaction, and is not covered by the booking fee cap.</p>
          <p>Customers pay a separate {money(DEFAULT_CUSTOMER_SERVICE_FEE_CENTS)} BubsBookings service fee at checkout, with no separate card-processing surcharge.</p>
          <Link href="/payment-billing">Payment and billing details <PricingIcon name="arrow" /></Link>
        </div>
      </div>
    </main>
  );
}
