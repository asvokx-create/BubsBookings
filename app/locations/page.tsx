import UiIcon from "@/components/ui-icon";
import BrandLockup from "@/components/brand-lockup";
import type { Metadata } from "next";
import Link from "next/link";
import { SERVICE_AREAS, serviceAreaSlug } from "@/lib/service-areas";
import { getServices } from "@/lib/marketplace";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: "Local service areas",
  description: "Explore local professionals and services across the communities served by BubsBookings.",
  pathname: "/locations",
});

// Availability changes whenever a provider publishes or removes a listing.
// Rendering this directory at request time prevents a failed build-time
// database lookup from permanently publishing an empty directory.
export const dynamic = "force-dynamic";

export default async function LocationsPage() {
  const services = await getServices({ delivery: "IN_PERSON", limit: 1000 }).catch(() => []);
  const activeAreas = SERVICE_AREAS.filter((area) => services.some((service) => service.city.toLowerCase() === area.city.toLowerCase() && service.state.toLowerCase() === area.state.toLowerCase()));
  return <main className="min-h-screen bg-[#f8f7f3] text-[#183126]"><header className="border-b border-[#183126]/10 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8"><Link href="/" className="flex items-center gap-2.5 text-xl font-bold"><BrandLockup /></Link><Link href="/services" className="rounded-full px-4 py-2 text-sm font-bold hover:bg-[#eee25a]">Search services</Link></div></header><section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#687b70]">Active service areas</p><h1 className="mt-3 text-4xl font-bold tracking-[-.05em] sm:text-6xl">Find local help near you.</h1><p className="mt-5 max-w-2xl text-lg leading-8 text-[#5d7066]">These city pages are shown only where BubsBookings has active local listings. You can still search any U.S. city and join the availability list when no provider is nearby.</p>{activeAreas.length ? <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{activeAreas.map((area) => <Link key={area.city} href={`/locations/${serviceAreaSlug(area)}`} className="group rounded-[1.5rem] border border-[#183126]/10 bg-white p-6 shadow-[0_5px_18px_rgba(24,49,38,.04)] transition hover:border-[#557463]"><UiIcon name="map-pin" className="h-6 w-6" /><h2 className="mt-4 text-xl font-bold">{area.city}, {area.state}</h2><p className="mt-2 text-sm text-[#6b7b73]">Browse active local services <span className="transition group-hover:translate-x-1">→</span></p></Link>)}</div> : <div className="mt-10 rounded-[2rem] border border-[#183126]/10 bg-white p-8 text-center"><h2 className="text-xl font-bold">Search nationwide</h2><p className="mt-2 text-sm text-[#687970]">Choose any U.S. city to see current availability or tell us which service you need.</p><Link href="/services" className="mt-5 inline-flex rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white">Search services</Link></div>}</section></main>;
}
