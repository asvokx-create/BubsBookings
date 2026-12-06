import BrandLockup from "@/components/brand-lockup";
import Link from "next/link";
import ExplainedUi from "@/components/explained-ui";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { auth, isAuthConfigured } from "@/lib/auth";
import { formatDuration, getServiceBySlug, getServiceVisual } from "@/lib/marketplace";
import BookingCard from "./booking-card";
import CalendlyCallRequest from "@/components/calendly-call-request";
import CalendlyAvailabilityPreview from "@/components/calendly-availability-preview";
import { hasPublicCalendlyPreview } from "@/lib/calendly-service-preview";
import BookingJumpLink from "./booking-jump-link";
import StationaryBookingPanel from "@/components/stationary-booking-panel";
import AccountNav from "@/components/account-nav";
import FavoriteButton from "@/components/favorite-button";
import ContactProviderLink from "@/components/contact-provider-link";
import { serviceCategorySlug } from "@/lib/service-categories";
import { getServiceAreaCoordinates, serviceAreaSlug } from "@/lib/service-areas";
import ListingPhotoGallery from "@/components/listing-photo-gallery";
import MobileSiteNav from "@/components/mobile-site-nav";
import BackButton from "@/components/back-button";
import { marketplaceReturnPath } from "@/lib/listing-return";
import ListingShareButton from "@/components/listing-share-button";
import { deliveryLabel } from "@/lib/service-delivery";
import UiIcon from "@/components/ui-icon";
import { describeHourlyListingEstimate } from "@/lib/hourly-listing-estimate";
import { formatServicePrice } from "@/lib/service-pricing";
import { absolutePublicUrl, metadataDescription } from "@/lib/seo";
import { getOwnerPrivateListingStatus } from "@/lib/private-listing-status";
import UnavailableListing from "./unavailable-listing";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) return { title: "Listing unavailable", description: "This listing is not currently available.", robots: { index: false, follow: false } };
  const placeDescription = service.deliveryType === "REMOTE" ? "Available remotely across the United States." : `Available in ${service.city}, ${service.state}.`;
  const priceLabel = service.pricingType === "QUOTE_ONLY" ? "Personalized quote available" : service.pricingType === "HOURLY" && service.hourlyRateCents !== null ? formatServicePrice(service) : `starting at ${formatServicePrice(service)}`;
  const description = metadataDescription([`Explore ${service.title} from ${service.provider}.`, placeDescription, `${priceLabel}.`, service.description]);
  const socialTitle = `${service.title} | BubsBookings`;
  const fallbackImage = `/services/${service.slug}/opengraph-image`;
  const socialImage = service.imageUrls[0] ? { url: service.imageUrls[0], alt: `${service.title} by ${service.provider}` } : { url: fallbackImage, width: 1200, height: 630, alt: `${service.title} on BubsBookings` };
  const canonical = absolutePublicUrl(`/services/${service.slug}`);
  return {
    title: service.deliveryType === "REMOTE" ? service.title : `${service.title} in ${service.city}, ${service.state}`,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: { type: "website", siteName: "BubsBookings", title: socialTitle, description, url: canonical, images: [socialImage] },
    twitter: { card: "summary_large_image", title: socialTitle, description, images: [service.imageUrls[0] ?? fallbackImage] },
  };
}

export default async function ServicePage({ params, searchParams }: PageProps<"/services/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;
  const requestedReturnPath = query.from;
  const returnPathValue = Array.isArray(requestedReturnPath) ? requestedReturnPath[0] : requestedReturnPath;
  const contextualReturn = marketplaceReturnPath(returnPathValue, slug);
  const servicesReturnPath = contextualReturn ?? "/#nearby-listings";
  const parentBookingId = typeof query.repeatOf === "string" ? query.repeatOf : "";
  const service = await getServiceBySlug(slug);
  const session = isAuthConfigured() ? await auth.api.getSession({ headers: await headers() }) : null;
  if (!service) {
    const ownerStatus = session?.user?.id ? await getOwnerPrivateListingStatus(slug, session.user.id) : null;
    if (ownerStatus) return <UnavailableListing ownerStatus={ownerStatus} />;
    notFound();
  }

  const showCalendlyPreview = (service.deliveryType === "REMOTE" || service.deliveryType === "BOTH") && await hasPublicCalendlyPreview(service.id);
  const visual = getServiceVisual(service.category);
  const duration = formatDuration(service.durationMinutes);
  const priceLabel = formatServicePrice(service);
  const hourlyEstimate = service.pricingType === "HOURLY" ? describeHourlyListingEstimate(service, service.hourlyRateCents) : null;
  const startingPrice = service.pricingType === "FIXED"
    ? priceLabel
    : null;
  const serviceArea = service.deliveryType === "REMOTE" ? undefined : getServiceAreaCoordinates(`${service.city}, ${service.state}`);
  const localCategoryHref = serviceArea ? `/locations/${serviceAreaSlug(serviceArea)}/${serviceCategorySlug(service.category)}` : null;
  const canonical = absolutePublicUrl(`/services/${service.slug}`);
  const providerUrl = service.companySlug
    ? absolutePublicUrl(`/companies/${service.companySlug}`)
    : service.providerProfileVisible && service.providerSlug
      ? absolutePublicUrl(`/providers/${service.providerSlug}`)
      : undefined;
  const serviceJsonLd = {
    "@type": "Service",
    "@id": `${canonical}#service`,
    name: service.title,
    description: service.description,
    url: canonical,
    ...(service.imageUrls.length ? { image: service.imageUrls } : {}),
    areaServed: service.deliveryType === "REMOTE" ? { "@type": "Country", name: "United States" } : { "@type": "City", name: `${service.city}, ${service.state}` },
    provider: { "@type": "Organization", name: service.provider, ...(providerUrl ? { url: providerUrl } : {}) },
    ...(service.pricingType === "QUOTE_ONLY" ? {} : { offers: { "@type": "Offer", priceCurrency: "USD", price: service.price,
      priceSpecification: service.pricingType === "HOURLY" ? { "@type": "UnitPriceSpecification", price: service.price, priceCurrency: "USD", unitText: "HOUR" } : undefined,
      description: service.pricingType === "HOURLY" ? "Tracked hourly work with a customer-approved limit and final timesheet payment." : "Starting price; the provider may send a revised quote before confirmation." },
    }),
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      serviceJsonLd,
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "BubsBookings", item: absolutePublicUrl("/") },
        { "@type": "ListItem", position: 2, name: service.title, item: canonical },
      ] },
    ],
  };

  return (
    <main className="service-detail-page min-h-screen bg-[#f8f7f3] text-[#183126]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="relative z-50 border-b border-[#183126]/10 bg-[#f8f7f3]/90 backdrop-blur">
        <div className="site-container flex items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-5">
          <Link href="/" className="flex min-w-0 items-center gap-2 text-xl font-bold tracking-tight sm:gap-2.5 sm:text-2xl"><BrandLockup /></Link>
          <div className="flex items-center gap-1 sm:gap-3"><Link href="/pricing" className="hidden rounded-full px-2 py-2 text-xs font-semibold hover:bg-[#183126]/5 sm:inline-flex sm:px-4 sm:text-sm"><span className="sm:hidden">Pricing</span><span className="hidden sm:inline">Provider pricing</span></Link><Link href="/providers/join" className="hidden rounded-full px-4 py-2 text-sm font-semibold hover:bg-[#183126]/5 md:block">List your service</Link><MobileSiteNav /><div className="service-detail-account"><AccountNav /></div></div>
        </div>
      </header>

      <div className="service-detail-container site-container px-4 py-7 sm:px-6 sm:py-12">
        <div className="service-detail-actions flex items-center justify-between gap-3"><BackButton label={contextualReturn ? "Back to results" : "Back to services"} fallbackHref={servicesReturnPath} contextualListingReturn={Boolean(contextualReturn)} /><ListingShareButton serviceId={service.id} slug={service.slug} title={service.title} description={`Check out ${service.title} by ${service.provider} on BubsBookings.`} /></div>
        <div className="service-detail-layout mt-7 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,25rem)] lg:gap-10">
          <div className="min-w-0">
            <div className="service-detail-summary py-8">
              <p className="text-sm font-bold uppercase tracking-[.15em] text-[#6c7d74]">{localCategoryHref ? <Link href={localCategoryHref} className="hover:underline">{service.category} in {service.city}</Link> : service.category}</p>
              <h1 className="service-detail-title mt-3 text-4xl font-bold tracking-[-.045em] sm:text-5xl">{service.title}</h1>
              <div className="service-detail-meta mt-5 text-sm">
                <div className="service-detail-meta-primary">
                  <ExplainedUi id="delivery-type-help" align="start" explanation={service.deliveryType === "BOTH" ? "This service can be delivered either in person or remotely. You choose the delivery method when booking." : service.deliveryType === "REMOTE" ? "This service is delivered online or remotely and does not require an in-person appointment." : "This service is delivered in person at a physical location; it is not a remote or online appointment."}><span className="rounded-full bg-[#e7efe3] px-3 py-1.5 font-bold text-[#3e6650]">{deliveryLabel(service.deliveryType)}</span></ExplainedUi>
                  {service.deliveryType !== "REMOTE" && <ExplainedUi id="service-map-help" interactive explanation="Opens Google Maps for the city and state where this service is offered. The exact booking address may be shared later."><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${service.city}, ${service.state}`)}`} target="_blank" rel="noreferrer" className="service-detail-map-link rounded-full px-2 py-1 text-[#58675e] transition hover:bg-[#e5eddf] hover:text-[#183126]"><UiIcon name="map-pin" className="h-4 w-4 shrink-0" /> <span>{service.city}, {service.state} · View map</span></a></ExplainedUi>}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <p className="text-base font-semibold">{startingPrice ? "From " + startingPrice : service.pricingType === "HOURLY" && service.hourlyRateCents === null ? "Hourly pricing" : priceLabel}</p>
                  <BookingJumpLink quoteOnly={service.pricingType === "QUOTE_ONLY"} />
                </div>
                <div className="service-detail-provider">
                  <span className="text-[#58675e]">Offered by {service.companySlug ? <ExplainedUi id="service-provider-help" interactive explanation="This is the business responsible for delivering the service. Open the business name to see its public page and related services."><Link href={`/companies/${service.companySlug}`} className="font-bold text-[#183126] underline decoration-[#c7bb41] decoration-2 underline-offset-4">{service.provider}</Link></ExplainedUi> : service.providerProfileVisible ? <ExplainedUi id="service-provider-help" interactive explanation="This is the provider responsible for delivering the service. Open the provider name to see their public profile and other services."><Link href={`/providers/${service.providerSlug}`} className="font-bold text-[#183126] underline decoration-[#c7bb41] decoration-2 underline-offset-4">{service.provider}</Link></ExplainedUi> : <ExplainedUi id="service-provider-help" explanation="This is the provider responsible for delivering the service. Their public provider profile is not currently available."><strong className="text-[#183126]">{service.provider}</strong></ExplainedUi>}</span>
                  {service.companySlug && service.providerProfileVisible && service.providerSlug && <Link href={`/providers/${service.providerSlug}`} className="font-bold text-[#4f6d5a] underline underline-offset-4">View provider profile (account-wide)</Link>}
                </div>
                {(service.profileScreened || service.emailVerified || service.businessVerified) && <div className="service-detail-trust">
                  {service.profileScreened && <ExplainedUi id="profile-screened-help" explanation="The provider's required profile fields and active listings passed BubsBookings' automated completeness and safety checks. This is not a background check."><span className="trust-badge--verified rounded-full bg-[#edf2e9] px-3 py-1 text-xs font-bold text-[#4f6d5a]">✓ Profile screened</span></ExplainedUi>}
                  {service.emailVerified && <ExplainedUi id="email-verified-help" explanation="The provider confirmed access to the email address on their BubsBookings account."><span className="trust-badge--verified rounded-full bg-[#e5f1e5] px-3 py-1 text-xs font-bold text-[#376447]">✓ Email verified</span></ExplainedUi>}
                  {service.businessVerified && <ExplainedUi id="business-checked-help" align="end" explanation="The business profile has the required company, location, pricing, and listing details. This does not verify licensing or insurance."><span className="trust-badge--warning rounded-full bg-[#fff3b0] px-3 py-1 text-xs font-bold text-[#735f16]">✓ Business profile checked</span></ExplainedUi>}
                </div>}
                <ContactProviderLink providerId={service.providerId} serviceId={service.id} className="service-detail-contact rounded-full border border-[#183126]/15 bg-white px-4 py-2 font-bold text-[#183126] transition hover:border-[#597563] hover:bg-[#e5eddf]" />
              </div>
              {(service.profileScreened || service.emailVerified || service.businessVerified) && <p className="mt-3 text-xs leading-5 text-[#58675e]">Major edits trigger a new automated check. These checks are not an endorsement and do not verify backgrounds, licenses, or insurance.</p>}
              <div className="mt-6">
                <ListingPhotoGallery images={service.imageUrls} title={service.title} fallbackGradient={visual.gradient} fallbackCategory={service.category}><FavoriteButton serviceId={service.id} serviceTitle={service.title} className="absolute right-6 top-6 z-20 grid h-12 w-12 place-items-center rounded-full bg-white/90 text-2xl shadow-sm backdrop-blur" /></ListingPhotoGallery>
              </div>
              <section className="mt-7 max-w-2xl"><h2 className="text-sm font-bold uppercase tracking-[.14em] text-[#58675e]">What&apos;s included</h2><p className="mt-2 text-lg leading-8 text-[#5b6d64]">{service.description}</p></section>
              {service.deliveryType !== "IN_PERSON" && <section className="mt-5 max-w-2xl rounded-2xl border border-[#183126]/10 bg-white p-5"><h2 className="text-sm font-bold">How remote delivery works</h2><p className="mt-2 text-sm leading-6 text-[#5b6d64]">{service.remoteDeliveryDetails || "The provider will coordinate the approved online meeting or digital delivery method through BubsBookings messages after your request is confirmed."}</p><p className="mt-2 text-xs text-[#58675e]">You do not need to share a home or business address for remote bookings.</p></section>}
              <div className="mt-6 flex max-w-2xl flex-wrap gap-3">
                {service.completedJobCount > 0 && <div className="min-w-44 flex-1 rounded-2xl border border-[#183126]/10 bg-white p-4"><p className="text-lg font-bold">{service.completedJobCount}</p><p className="mt-1 text-xs text-[#58675e]">{service.completedJobCount === 1 ? "Completed booking" : "Completed bookings"}</p></div>}
                <div className="min-w-44 flex-1 rounded-2xl border border-[#183126]/10 bg-white p-4"><p className="text-lg font-bold">{service.reviewCount > 0 && service.averageRating !== null ? <>{service.averageRating.toFixed(1)} <span aria-hidden="true">★</span><span className="sr-only"> out of 5 stars</span></> : "No verified reviews yet"}</p>{service.reviewCount > 0 && <p className="mt-1 text-xs text-[#58675e]">{service.reviewCount} verified {service.reviewCount === 1 ? "review" : "reviews"}</p>}</div>
              </div>
              <div className="mt-10 border-t border-[#183126]/10 pt-9"><h2 className="text-2xl font-bold tracking-tight">Service details</h2>{hourlyEstimate && <section className="mt-4 rounded-2xl border border-[#183126]/10 bg-white p-5"><h3 className="font-bold">Provider’s estimated work duration</h3><p className="mt-2 text-lg font-bold">{hourlyEstimate.duration}</p><p className="mt-2 text-sm">Estimated labor: <strong>{hourlyEstimate.labor}</strong></p><p className="mt-1 text-sm">Plus one $2.99 BubsBookings service fee at final payment.</p><p className="mt-2 text-xs leading-5 text-[#58675e]">This is an estimate only, not a minimum purchase, required work limit, or guaranteed total. You set your own maximum work limit and pay for actual approved tracked time.</p></section>}<div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(24,49,38,.04)]"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">{service.pricingType === "HOURLY" ? "Project billing" : "Estimated duration"}</p><p className="mt-2 font-bold">{service.pricingType === "HOURLY" ? "Actual tracked work" : `About ${duration}`}</p><p className="mt-1 text-xs leading-5 text-[#58675e]">Actual service time and approved billable duration are kept separate.</p></div><div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(24,49,38,.04)]"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">{service.pricingType === "QUOTE_ONLY" ? "Pricing" : service.pricingType === "HOURLY" ? "Hourly rate" : "Starting price"}</p><p className="mt-2 font-bold">{priceLabel}</p><p className="mt-1 text-xs leading-5 text-[#58675e]">{service.pricingType === "QUOTE_ONLY" ? "Tell the provider what you need. No payment is requested until you accept a personalized quote." : service.pricingType === "HOURLY" ? "Set a maximum work limit. Review the final timesheet, then pay for completed work. No upfront hours purchase." : "Covers the service described in “What's included.” Any revised quote must be shown before confirmation."}</p></div></div>{service.pricingType === "HOURLY" ? <div className="mt-4 rounded-2xl border border-[#183126]/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">Project hours and corrections</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">You set a maximum work limit. Tracked time cannot exceed that limit unless you increase it. All tracked seconds are added together and rounded up once to the next whole minute, with no minimum hours purchase.</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">Review the final timesheet and request any corrections before approving it. You can cancel a requested or active project only when no timer is running and no tracked time remains.</p><p className="mt-5 text-xs font-bold uppercase tracking-wider text-[#58675e]">Final review and payment</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">Approve and pay once for the completed project. A single $2.99 customer service fee is added to the approved work total. There is no upfront hours purchase or automatic charge.</p></div> : <div className="mt-4 rounded-2xl border border-[#183126]/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">Cancellation policy</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">{service.cancellationPolicy}</p><p className="mt-2 text-xs font-semibold text-[#58675e]">Standard notice window: {service.cancellationWindowHours} hours</p><p className="mt-5 text-xs font-bold uppercase tracking-wider text-[#58675e]">No-show policy</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">{service.noShowPolicy}</p></div>}</div>
            </div>
          </div>
          <aside id="listing-booking" aria-label="Booking options" tabIndex={-1} className="service-booking-column min-w-0 scroll-mt-20">
            <StationaryBookingPanel disabled={service.pricingType === "HOURLY"}><BookingCard serviceId={service.id} price={service.pricingType === "QUOTE_ONLY" ? 0 : service.price} duration={duration} pricingType={service.pricingType} hourlyRateCents={service.hourlyRateCents} minimumDurationMinutes={service.minimumDurationMinutes} maximumDurationMinutes={service.maximumDurationMinutes} billingIncrementMinutes={service.billingIncrementMinutes} defaultDurationMinutes={service.defaultDurationMinutes} serviceTitle={service.title} provider={service.provider} serviceCity={service.city} serviceState={service.state} deliveryType={service.deliveryType} bookingQuestions={service.bookingQuestions} isSignedIn={Boolean(session)} returnPath={`/services/${service.slug}`} cancellationPolicy={service.cancellationPolicy} cancellationWindowHours={service.cancellationWindowHours} noShowPolicy={service.noShowPolicy} parentBookingId={parentBookingId} requestAnotherTimeHref={`/requests?category=${encodeURIComponent(service.category)}&title=${encodeURIComponent(service.title)}&delivery=${service.deliveryType === "REMOTE" ? "REMOTE" : "IN_PERSON"}`} packages={service.pricingType === "QUOTE_ONLY" ? [] : service.packages} addOns={service.pricingType === "QUOTE_ONLY" ? [] : service.addOns} recurrenceOptions={service.pricingType === "QUOTE_ONLY" ? ["one_time"] : service.recurrenceOptions} serviceKind={service.serviceKind} preparationNotes={service.preparationNotes} /></StationaryBookingPanel>

            {process.env.CALENDLY_CALL_BOOKINGS_ENABLED === "true" && <CalendlyCallRequest serviceId={service.id} />}
            {showCalendlyPreview && <CalendlyAvailabilityPreview key={service.id} serviceId={service.id} />}

          </aside>
        </div>
      </div>
    </main>
  );
}
