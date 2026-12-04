import { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import DisputeCenter from "@/components/dispute-center";
import BrandLockup from "@/components/brand-lockup";
import { auth } from "@/lib/auth";
import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Booking disputes and resolution",
  description: "Understand the BubsBookings completion review period, how to raise a booking dispute, what information to provide, and how resolutions are reviewed.",
  pathname: "/disputes",
});
export const dynamic = "force-dynamic";

export default async function DisputesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) return <Suspense fallback={<main className="min-h-screen bg-[#f6f6f1] p-10 text-center text-[#183126]">Loading resolution center…</main>}><DisputeCenter /></Suspense>;

  const steps = [
    ["Provider marks the service complete", "The booking records when completion was submitted and notifies the customer."],
    ["Customer receives a 48-hour review period", "The customer can confirm completion or report a problem before the provider transfer is released."],
    ["A dispute pauses the ordinary release flow", "Eligible service-quality, no-show, damage, or billing concerns can be submitted from the booking record."],
    ["Both sides provide relevant information", "Keep messages, the agreed scope, timing, payment status, and a clear requested resolution together."],
    ["BubsBookings reviews the case", "An administrator reviews the booking record and submitted information, then records the outcome and any available payment action."],
  ];
  return <main className="min-h-screen bg-[#f6f6f1] text-[#183126]"><header className="border-b border-[#183126]/10 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5"><Link href="/" aria-label="BubsBookings home"><BrandLockup /></Link><Link href="/login?redirect=%2Fdisputes" className="rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white">Open resolution center</Link></div></header><section className="mx-auto max-w-6xl px-5 py-12 sm:py-16"><p className="text-xs font-bold uppercase tracking-[.15em] text-[#58675e]">Booking support</p><h1 className="mt-3 max-w-4xl text-4xl font-bold tracking-[-.05em] sm:text-6xl">A clear process when a booking does not go as planned.</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-[#5d7066]">BubsBookings keeps the accepted service request or direct booking, accepted quote, messages, payment status, completion time, and dispute record together so the customer, provider, and support team can review the same booking history.</p><div className="mt-10 grid gap-4 lg:grid-cols-5">{steps.map(([title, description], index) => <article key={title} className="rounded-[1.5rem] border border-[#183126]/10 bg-white p-5"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#eee25a] text-xs font-bold">{index + 1}</span><h2 className="mt-4 text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-[#58675e]">{description}</p></article>)}</div><section className="mt-10 grid gap-6 rounded-[2rem] bg-[#183126] p-7 text-white sm:p-9 lg:grid-cols-[1.2fr_.8fr]"><div><h2 className="text-2xl font-bold">What the process covers</h2><p className="mt-3 text-sm leading-7 text-[#c4d1ca]">Use the resolution center for concerns tied to a paid BubsBookings booking, including service quality, a missed appointment, property damage, or a billing disagreement. A service request or unaccepted quote is not yet a booking and does not have a payment dispute; use messages or support for concerns at that stage. Immediate safety concerns should be reported through the booking or conversation and to emergency services when appropriate.</p><p className="mt-3 text-sm leading-7 text-[#c4d1ca]">BubsBookings is a marketplace, not the service provider. The dispute process is not insurance, a workmanship guarantee, or a promise that every requested remedy will be available.</p><p className="mt-3 text-sm leading-7 text-[#c4d1ca]">For the complete rules, read <Link href="/terms#section-6-completion-cancellation-refunds-and-payment-disputes" className="font-bold text-white underline decoration-[#eee25a] decoration-2 underline-offset-4">Terms section 6 on completion, refunds, and payment disputes</Link>.</p></div><div className="rounded-2xl bg-white/8 p-5"><h3 className="font-bold">Ready to open or review a case?</h3><p className="mt-2 text-sm leading-6 text-[#c4d1ca]">Log in and choose an eligible paid booking. You will be asked what happened and what resolution would help.</p><Link href="/login?redirect=%2Fdisputes" className="mt-5 inline-flex rounded-full bg-[#eee25a] px-5 py-3 text-sm font-bold text-[#183126]">Log in to continue</Link><Link href="/promise" className="ml-3 mt-5 inline-flex text-sm font-bold text-white underline decoration-[#eee25a] decoration-2 underline-offset-4">Read the Promise</Link></div></section></section></main>;
}
