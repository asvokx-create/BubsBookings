import PublicSiteHeader from "@/components/public-site-header";
import Link from "next/link";
import ExplainedUi from "@/components/explained-ui";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { auth, isAuthConfigured } from "@/lib/auth";
import { formatDuration, getServiceBySlug, getServiceVisual } from "@/lib/marketplace";
import BookingCard from "./booking-card";
import BookingJumpLink from "./booking-jump-link";
import FavoriteButton from "@/components/favorite-button";
import ContactProviderLink from "@/components/contact-provider-link";
import { serviceCategorySlug } from "@/lib/service-categories";
import { getServiceAreaCoordinates, serviceAreaSlug } from "@/lib/service-areas";
import ListingPhotoGallery from "@/components/listing-photo-gallery";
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
import styles from "./listing-detail.module.css";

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

  const visual = getServiceVisual(service.category);
  const duration = formatDuration(service.durationMinutes);
  const priceLabel = formatServicePrice(service);
  const hourlyEstimate = service.pricingType === "HOURLY" ? describeHourlyListingEstimate(service, service.hourlyRateCents) : null;

  const serviceArea = service.deliveryType === "REMOTE" ? undefined : getServiceAreaCoordinates(`${service.city}, ${service.state}`);
  const localCategoryHref = serviceArea ? `/locations/${serviceAreaSlug(serviceArea)}/${serviceCategorySlug(service.category)}` : null;
  const canonical = absolutePublicUrl(`/services/${service.slug}`);
  const providerUrl = service.companySlug
    ? absolutePublicUrl(`/companies/${service.companySlug}`)
    : service.providerProfileVisible && service.providerSlug
      ? absolutePublicUrl(`/providers/${service.providerSlug}`)
      : undefined;
  const providerProfileHref = service.providerProfileVisible && service.providerSlug ? `/providers/${service.providerSlug}` : null;
  const companyHref = service.companySlug ? `/companies/${service.companySlug}` : null;
  const publicProfileHref = companyHref ?? providerProfileHref;
  const initials = service.provider.trim().split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase();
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
    <main className={`service-detail-page ${styles.shell}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PublicSiteHeader activePath="/#nearby-listings" />

      <div className={`service-detail-container ${styles.container}`}>
        <div className={`service-detail-actions ${styles.toolbar}`}>
          <BackButton label={contextualReturn ? "Back to results" : "Back to services"} fallbackHref={servicesReturnPath} contextualListingReturn={Boolean(contextualReturn)} />
          <div className={styles.actions}>
            <FavoriteButton serviceId={service.id} serviceTitle={service.title} showLabel className={styles.save} />
            <ListingShareButton serviceId={service.id} slug={service.slug} title={service.title} description={`Check out ${service.title} by ${service.provider} on BubsBookings.`} />
          </div>
        </div>
        <div className={styles.layout}>
          <div className={styles.hero}>
            <h1 className={styles.title}>{service.title}</h1>
              <div className={`service-detail-meta-primary ${styles.badges}`}>
                  <ExplainedUi id="delivery-type-help" align="start" explanation={service.deliveryType === "BOTH" ? "This service can be delivered either in person or remotely. You choose the delivery method when booking." : service.deliveryType === "REMOTE" ? "This service is delivered online or remotely and does not require an in-person appointment." : "This service is delivered in person at a physical location; it is not a remote or online appointment."}><span className={styles.delivery}>{deliveryLabel(service.deliveryType)}</span></ExplainedUi>
                  {service.deliveryType !== "REMOTE" && <ExplainedUi id="service-map-help" align="end" interactive explanation="Opens Google Maps for the city and state where this service is offered. The exact booking address may be shared later."><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${service.city}, ${service.state}`)}`} target="_blank" rel="noreferrer" className={styles.map}><UiIcon name="map-pin" className="h-4 w-4 shrink-0" /> <span>{service.city}, {service.state} · <span>View map</span></span></a></ExplainedUi>}
                <span className={styles.category}><UiIcon name="services" />{localCategoryHref ? <Link href={localCategoryHref}>{service.category}</Link> : service.category}</span>
              </div>
            <div className={styles.mobileJump}><BookingJumpLink quoteOnly={service.pricingType === "QUOTE_ONLY"} /></div>
            <ListingPhotoGallery images={service.imageUrls} title={service.title} fallbackGradient={visual.gradient} fallbackCategory={service.category} detailVariant />
          </div>

          <aside className={styles.sidebar} aria-label="Booking and provider">
            <section id="listing-booking" aria-label="Booking options" tabIndex={-1} className={styles.booking}>
              <BookingCard serviceId={service.id} price={service.pricingType === "QUOTE_ONLY" ? 0 : service.price} duration={duration} pricingType={service.pricingType} hourlyRateCents={service.hourlyRateCents} minimumDurationMinutes={service.minimumDurationMinutes} maximumDurationMinutes={service.maximumDurationMinutes} billingIncrementMinutes={service.billingIncrementMinutes} defaultDurationMinutes={service.defaultDurationMinutes} serviceTitle={service.title} provider={service.provider} serviceCity={service.city} serviceState={service.state} deliveryType={service.deliveryType} bookingQuestions={service.bookingQuestions} isSignedIn={Boolean(session)} returnPath={`/services/${service.slug}`} cancellationPolicy={service.cancellationPolicy} cancellationWindowHours={service.cancellationWindowHours} noShowPolicy={service.noShowPolicy} parentBookingId={parentBookingId} requestAnotherTimeHref={`/requests?category=${encodeURIComponent(service.category)}&title=${encodeURIComponent(service.title)}&delivery=${service.deliveryType === "REMOTE" ? "REMOTE" : "IN_PERSON"}`} packages={service.pricingType === "QUOTE_ONLY" ? [] : service.packages} addOns={service.pricingType === "QUOTE_ONLY" ? [] : service.addOns} recurrenceOptions={service.pricingType === "QUOTE_ONLY" ? ["one_time"] : service.recurrenceOptions} serviceKind={service.serviceKind} preparationNotes={service.preparationNotes} />
            </section>
            <section className={styles.provider} aria-labelledby="listing-provider-name">
              <p className={styles.eyebrow}>Your provider</p>
              <div className={`service-detail-provider ${styles.providerIdentity}`}>
                <span className={styles.initials} aria-hidden="true">{initials || "•"}</span>
                <div>
                  <h2 id="listing-provider-name">
                    {companyHref ? <ExplainedUi id="service-provider-help" align="start" interactive explanation="This is the business responsible for delivering the service. Open the business name to see its public page and related services."><Link href={companyHref}>{service.provider}</Link></ExplainedUi> : providerProfileHref ? <Link href={providerProfileHref}>{service.provider}</Link> : service.provider}
                  </h2>
                  <p>{service.category}</p>
                </div>
              </div>
              {(service.profileScreened || service.emailVerified || service.businessVerified) && <div className={`service-detail-trust ${styles.trust}`}>
                  {service.profileScreened && <ExplainedUi id="profile-screened-help" explanation="The provider's required profile fields and active listings passed BubsBookings' automated completeness and safety checks. This is not a background check."><span className="trust-badge--verified rounded-full bg-[#edf2e9] px-3 py-1 text-xs font-bold text-[#4f6d5a]">✓ Profile screened</span></ExplainedUi>}
                  {service.emailVerified && <ExplainedUi id="email-verified-help" explanation="The provider confirmed access to the email address on their BubsBookings account."><span className="trust-badge--verified rounded-full bg-[#e5f1e5] px-3 py-1 text-xs font-bold text-[#376447]">✓ Email verified</span></ExplainedUi>}
                  {service.businessVerified && <ExplainedUi id="business-checked-help" align="end" explanation="The business profile has the required company, location, pricing, and listing details. This does not verify licensing or insurance."><span className="trust-badge--warning rounded-full bg-[#fff3b0] px-3 py-1 text-xs font-bold text-[#735f16]">✓ Business profile checked</span></ExplainedUi>}
                </div>}

              {(service.profileScreened || service.emailVerified || service.businessVerified) && <p className={styles.trustNote}>Major edits trigger a new automated check. These checks are not an endorsement and do not verify backgrounds, licenses, or insurance.</p>}
              <div className={styles.providerActions}>
                <ContactProviderLink providerId={service.providerId} serviceId={service.id} label="Message provider" className="service-detail-contact rounded-xl border bg-white px-4 py-2 font-bold" />
                {publicProfileHref && <Link href={publicProfileHref}>{companyHref ? "View business" : "View profile"}</Link>}
                {companyHref && providerProfileHref && <Link href={providerProfileHref}>View provider profile (account-wide)</Link>}
              </div>
            </section>
          </aside>

          <div className={styles.details}>
            <section className={styles.description}><h2>What&apos;s included</h2><p>{service.description}</p></section>
              {service.deliveryType !== "IN_PERSON" && <section className="mt-5 max-w-2xl rounded-2xl border border-[#183126]/10 bg-white p-5"><h2 className="text-sm font-bold">How remote delivery works</h2><p className="mt-2 text-sm leading-6 text-[#5b6d64]">{service.remoteDeliveryDetails || "The provider will coordinate the approved online meeting or digital delivery method through BubsBookings messages after your request is confirmed."}</p><p className="mt-2 text-xs text-[#58675e]">You do not need to share a home or business address for remote bookings.</p></section>}

            <details className={styles.disclosure}>
              <summary><UiIcon name="calendar" /><strong>Booking policies</strong><span>{service.pricingType === "HOURLY" ? "Tracked hourly project" : `${service.cancellationWindowHours}-hour cancellation notice`}</span><UiIcon name="chevron-down" /></summary>
              <div className={styles.policyBody}>{hourlyEstimate && <section className="mt-4 rounded-2xl border border-[#183126]/10 bg-white p-5"><h3 className="font-bold">Provider’s estimated work duration</h3><p className="mt-2 text-lg font-bold">{hourlyEstimate.duration}</p><p className="mt-2 text-sm">Estimated labor: <strong>{hourlyEstimate.labor}</strong></p><p className="mt-1 text-sm">Plus one $2.99 BubsBookings service fee at final payment.</p><p className="mt-2 text-xs leading-5 text-[#58675e]">This is an estimate only, not a minimum purchase, required work limit, or guaranteed total. You set your own maximum work limit and pay for actual approved tracked time.</p></section>}<div className="mt-6 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(24,49,38,.04)]"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">{service.pricingType === "HOURLY" ? "Project billing" : "Estimated duration"}</p><p className="mt-2 font-bold">{service.pricingType === "HOURLY" ? "Actual tracked work" : `About ${duration}`}</p><p className="mt-1 text-xs leading-5 text-[#58675e]">Actual service time and approved billable duration are kept separate.</p></div><div className="rounded-2xl bg-white p-5 shadow-[0_4px_18px_rgba(24,49,38,.04)]"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">{service.pricingType === "QUOTE_ONLY" ? "Pricing" : service.pricingType === "HOURLY" ? "Hourly rate" : "Starting price"}</p><p className="mt-2 font-bold">{priceLabel}</p><p className="mt-1 text-xs leading-5 text-[#58675e]">{service.pricingType === "QUOTE_ONLY" ? "Tell the provider what you need. No payment is requested until you accept a personalized quote." : service.pricingType === "HOURLY" ? "Set a maximum work limit. Review the final timesheet, then pay for completed work. No upfront hours purchase." : "Covers the service described in “What's included.” Any revised quote must be shown before confirmation."}</p></div></div>{service.pricingType === "HOURLY" ? <div className="mt-4 rounded-2xl border border-[#183126]/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">Project hours and corrections</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">You set a maximum work limit. Tracked time cannot exceed that limit unless you increase it. All tracked seconds are added together and rounded up once to the next whole minute, with no minimum hours purchase.</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">Review the final timesheet and request any corrections before approving it. You can cancel a requested or active project only when no timer is running and no tracked time remains.</p><p className="mt-5 text-xs font-bold uppercase tracking-wider text-[#58675e]">Final review and payment</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">Approve and pay once for the completed project. A single $2.99 customer service fee is added to the approved work total. There is no upfront hours purchase or automatic charge.</p></div> : <div className="mt-4 rounded-2xl border border-[#183126]/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#58675e]">Cancellation policy</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">{service.cancellationPolicy}</p><p className="mt-2 text-xs font-semibold text-[#58675e]">Standard notice window: {service.cancellationWindowHours} hours</p><p className="mt-5 text-xs font-bold uppercase tracking-wider text-[#58675e]">No-show policy</p><p className="mt-2 text-sm leading-6 text-[#5f7067]">{service.noShowPolicy}</p></div>}</div>
            </details>
            <details className={styles.disclosure}>
              <summary><UiIcon name="messages" /><strong>Reviews</strong><span>{service.reviewCount > 0 ? `${service.reviewCount} verified ${service.reviewCount === 1 ? "review" : "reviews"}` : "No verified reviews yet"}</span><UiIcon name="chevron-down" /></summary>
              <div className={styles.policyBody}>
                <p>{service.reviewCount > 0 && service.averageRating !== null ? <>{service.averageRating.toFixed(1)} <span aria-hidden="true">★</span><span className="sr-only"> out of 5 stars</span></> : "No verified reviews yet"}</p>
                {service.reviewCount > 0 && <p>{service.reviewCount} verified {service.reviewCount === 1 ? "review" : "reviews"}</p>}
                {service.completedJobCount > 0 && <p>{service.completedJobCount} {service.completedJobCount === 1 ? "completed booking" : "completed bookings"}</p>}
                {publicProfileHref && service.reviewCount > 0 && <Link className={styles.map} href={publicProfileHref}>See the provider’s reviews</Link>}
              </div>
            </details>
          </div>
        </div>
      </div>
    </main>
  );
}
