import PublicSiteHeader from "@/components/public-site-header";
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { auth, isAuthConfigured } from "@/lib/auth";
import OnboardingForm from "./onboarding-form";
import UiIcon from "@/components/ui-icon";
import { publicPageMetadata } from "@/lib/seo";
import { ProviderSignupButton } from "@/components/provider-signup-actions";
import { buildProviderAuthHref, buildProviderJoinDestination } from "@/lib/provider-acquisition";

export const metadata: Metadata = publicPageMetadata({
  title: "Become a provider",
  description: "List your services, message customers, and send quotes without paying for leads. Compare transparent BubsBookings provider plans.",
  pathname: "/providers/join",
});

const providerWorkflow = [
  ["Create your profile", "Add your business information and choose the company that owns each listing."],
  ["List your services", "Choose in-person, remote, or both, then set pricing, availability, photos, and the details customers need."],
  ["Receive inquiries", "Customers can ask about a service without creating a charge for you."],
  ["Chat and send quotes", "Clarify the scope and send a price before either side commits."],
  ["Get booked", "Accept work that fits your schedule. For fixed-price bookings, customers pay before work; tracked hourly projects use an approved work limit and are paid through Stripe after final timesheet approval."],
  ["Complete the job", "For fixed-price and legacy prepaid bookings, mark the service complete when the agreed work is finished. For tracked hourly projects, submit the final timesheet for review and payment."],
  ["Receive your payout", "After the applicable review period, the provider share may be released under the payment and dispute rules. For tracked hourly projects, review starts only after confirmed payment."],
] as const;

const providerFaqs = [
  ["Do I pay for a lead?", "No. Customer inquiries, replies, and quotes do not create a charge."],
  ["When does a booking fee apply?", "The plan percentage applies only to a completed paid marketplace booking. Starter is $0 per month with a 10% BubsBookings platform fee capped at $200 per booking. Pro is $9.99 per month after any eligible trial with a 6% BubsBookings platform fee capped at $100 per booking. The caps apply only to BubsBookings platform fees. Stripe processing costs are separate, are deducted from provider earnings based on the applicable transaction, and are shown as final only after Stripe reports the actual cost."],
  ["Can I choose how and when I work?", "Yes. Offer services in person, remotely, or both, and control your availability, pricing, and service area where applicable."],
  ["Does BubsBookings guarantee work?", "No. Demand varies by category and location, and joining does not guarantee inquiries or bookings."],
] as const;

export default async function ProviderJoinPage({ searchParams }: PageProps<"/providers/join">) {
  const params = await searchParams;
  const { plan: requestedPlan, returnPath, preserved } = buildProviderJoinDestination(params);
  const planName = requestedPlan === "pro" ? "Pro" : requestedPlan === "starter" ? "Starter" : "";
  const session = isAuthConfigured() ? await auth.api.getSession({ headers: await headers() }) : null;
  if (session || !isAuthConfigured()) {
    return (
      <main className="min-h-screen">
        <PublicSiteHeader activePath="/providers/join" />
        <OnboardingForm plan={requestedPlan === "pro" ? "pro" : "starter"} returnPath={returnPath} showSelectedPlan={Boolean(requestedPlan)} />
      </main>
    );
  }
  const signupHref = buildProviderAuthHref("/signup", returnPath, preserved);
  const loginHref = buildProviderAuthHref("/login", returnPath, preserved);
  return (
    <main className="min-h-screen bg-[#f8f7f3] text-[#183126]">
      <PublicSiteHeader activePath="/providers/join" />

      <section className="mx-auto grid max-w-6xl gap-12 px-6 py-12 lg:grid-cols-[.8fr_1.2fr] lg:py-20">
        <div className="lg:pt-10">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#61756a]">For service providers</p>
          {planName && <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#edf3e7] px-4 py-2 text-xs font-bold"><span className="h-2 w-2 rounded-full bg-[#5b9870]" />{planName} plan selected <Link href="/pricing" className="ml-1 underline underline-offset-2">Change</Link></div>}
          <h1 className="type-page-title mt-3">Run your service business.<br /><span className="underline decoration-[#eee25a] decoration-[9px] underline-offset-[-3px]">Get booked.</span></h1>
          <p className="mt-6 max-w-md text-lg leading-8 text-[#617169]">Build a company page, offer services locally or remotely, manage customers and scheduling, share booking links and QR codes, and track payments in one place.</p>
          {!session && isAuthConfigured() && <div className="mt-6 flex flex-wrap items-center gap-3 lg:hidden"><ProviderSignupButton href={signupHref} compact /><span className="text-xs font-semibold text-[#687970]">Starter has no monthly charge.</span></div>}
          <div className="mt-7 max-w-md rounded-xl border border-[#d7ca4d]/45 bg-[#fff9cf] p-5"><p className="text-xs font-extrabold uppercase tracking-[.14em] text-[#716a31]">Provider pricing</p><h2 className="mt-2 text-xl font-bold">No lead fees. No charge to chat.</h2><p className="mt-2 text-sm leading-6 text-[#5f6e62]">Customer inquiries, replies, and quotes are free. Your plan&apos;s booking fee applies only to paid bookings, not to conversations that do not become work.</p><Link href="/pricing#plans" className="mt-3 inline-flex text-sm font-bold underline decoration-[#b4a52d] decoration-2 underline-offset-4">See pricing <UiIcon name="arrow-right" className="ml-1 h-4 w-4" /></Link></div>
          <div className="mt-9 space-y-4">
            {["Create a shareable company page with booking links and QR codes", "Import and manage existing customer records", "Schedule work, message customers, and send quotes for free", "Track bookings, payments, and customer follow-up in one place", "Keep control of your pricing, availability, and service area", "Build trust with reviews from completed bookings"].map((benefit) => <div key={benefit} className="flex items-center gap-3 text-sm font-semibold"><UiIcon name="check" className="h-4 w-4 shrink-0 text-[#37724c]" />{benefit}</div>)}
          </div>
        </div>
        <aside id="provider-start" className="self-start scroll-mt-6 rounded-xl border border-[#183126]/10 bg-white p-7 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[.15em] text-[#687970]">Start your provider profile</p>
          <h2 className="mt-3 text-3xl font-bold tracking-[-.04em]">Create an account, then publish your first service.</h2>
          <p className="mt-4 text-sm leading-7 text-[#617169]">Choose Starter at $0 per month with a 10% BubsBookings platform fee capped at $200 per booking, or Pro at $9.99 per month after any eligible trial with a 6% BubsBookings platform fee capped at $100 per booking. Inquiries, messages, and quotes are free on both plans. Stripe processing costs are separate and are deducted from provider earnings based on the applicable transaction.</p>
          <p className="mt-3 text-sm leading-6 text-[#617169]">BubsBookings is intended for individuals aged 18 and older. You must be at least 18 years old to create an account or use our booking services.</p>
          <ol className="mt-6 space-y-4 text-sm"><li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#183126] text-xs font-bold text-white">1</span><span><strong>Create your account.</strong><br /><span className="text-[#687970]">Use email or an available sign-in option.</span></span></li><li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#183126] text-xs font-bold text-white">2</span><span><strong>Add your business and service.</strong><br /><span className="text-[#687970]">Choose in-person, remote, or both, then add pricing, photos, and availability.</span></span></li><li className="flex gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#183126] text-xs font-bold text-white">3</span><span><strong>Receive real customer requests.</strong><br /><span className="text-[#687970]">Ask questions, send quotes, and accept work that fits.</span></span></li></ol>
          <ProviderSignupButton href={signupHref} />
          <p className="mt-4 text-center text-sm text-[#687970]">Already have an account? <Link href={loginHref} className="font-bold text-[#183126] underline decoration-[#c9be45] decoration-2 underline-offset-4">Log in</Link></p>
        </aside>
      </section>

      <section className="border-y border-[#183126]/10 bg-white/65">
        <div className="mx-auto max-w-6xl px-6 py-14 sm:py-18">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#61756a]">From profile to payout</p>
          <h2 className="mt-3 max-w-3xl text-3xl font-bold tracking-[-.04em] sm:text-4xl">A clear path from first listing to completed work.</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {providerWorkflow.map(([title, description], index) => <li key={title} className="rounded-[1.5rem] border border-[#183126]/10 bg-white p-5"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#eee25a] text-xs font-bold">{index + 1}</span><h3 className="mt-4 font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#687970]">{description}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 py-14 lg:grid-cols-[1.05fr_.95fr] lg:py-18">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#61756a]">Transparent provider pricing</p>
          <h2 className="mt-3 text-3xl font-bold tracking-[-.04em] sm:text-4xl">Choose the fee structure that fits your business.</h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-[#617169]">Both plans include a business profile, customer messaging, quotes, scheduling, reviews, and Stripe-powered payments. Neither plan charges for leads or conversations.</p>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <article className="rounded-[1.5rem] border border-[#183126]/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#687970]">Starter</p><p className="mt-2 text-3xl font-bold">$0 <span className="text-sm font-semibold text-[#687970]">per month</span></p><p className="mt-3 text-sm leading-6 text-[#617169]">10% BubsBookings platform fee, capped at $200 per paid booking. No charge for inquiries, messages, or quotes. Stripe processing costs are separate from this cap and are deducted from provider earnings.</p></article>
            <article className="rounded-[1.5rem] bg-[#183126] p-5 text-white"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#c0d0c7]">Pro</p><p className="mt-2 text-3xl font-bold">$9.99 <span className="text-sm font-semibold text-[#c0d0c7]">per month</span></p><p className="mt-3 text-sm leading-6 text-[#c8d7cf]">6% BubsBookings platform fee, capped at $100 per paid booking after any eligible trial. No charge for inquiries, messages, or quotes. Stripe processing costs are separate from this cap and are deducted from provider earnings.</p></article>
          </div>
          <Link href="/pricing#plans" className="mt-6 inline-flex rounded-full bg-[#eee25a] px-5 py-3 text-sm font-bold text-[#183126]">Compare every plan feature</Link>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#61756a]">Provider questions</p>
          <dl className="mt-4 divide-y divide-[#183126]/10 rounded-[1.75rem] border border-[#183126]/10 bg-white px-6">
            {providerFaqs.map(([question, answer]) => <div key={question} className="py-5"><dt className="font-bold">{question}</dt><dd className="mt-2 text-sm leading-6 text-[#687970]">{answer}</dd></div>)}
          </dl>
        </div>
      </section>
    </main>
  );
}
