import type { Metadata } from "next";
import "./home-marketplace-preview.css";
import Link from "next/link";
import AccountNav from "@/components/account-nav";
import { HomeAnalyticsChoicesSlot } from "@/components/analytics-consent";
import BrandLockup from "@/components/brand-lockup";
import CustomSelect from "@/components/custom-select";
import HomeExplainerArt from "@/components/home-explainer-art";
import HomeProviderShowcase from "@/components/home-provider-showcase";
import HomeServiceSearch from "@/components/home-service-search";
import MobileSiteNav from "@/components/mobile-site-nav";
import ServiceListingCard from "@/components/service-listing-card";
import ListingResultsReturn from "@/components/listing-results-return";
import SearchResultsAnalytics from "@/components/search-results-analytics";
import ServiceDemandCapture from "@/components/service-demand-capture";
import ServiceCategoryIcon from "@/components/service-category-icon";
import ServiceFiltersMenu from "@/components/service-filters-menu";
import SortSelect from "@/components/sort-select";
import UiIcon from "@/components/ui-icon";
import { getServices } from "@/lib/marketplace";
import { getContextualLocation } from "@/lib/request-location";
import { publicPageMetadata } from "@/lib/seo";
import { hasMarketplaceSearchFilters, marketplaceResultsHeading } from "@/lib/marketplace-display";
import { normalizeSearchRadius } from "@/lib/search-radius";
import { SERVICE_CATEGORIES } from "@/lib/service-categories";
import { deliveryLabel, type ServiceDeliveryType } from "@/lib/service-delivery";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicPageMetadata({
  title: "Find and book local or remote services",
  description: "Compare in-person and remote service listings, message providers, and request bookings across the United States.",
  pathname: "/",
});

const HOME_CATEGORIES = [
  { label: "Home repair", category: "Home repair" },
  { label: "Car detailing", category: "Car detailing" },
  { label: "Tech help", category: "Tech help" },
  { label: "Photography", category: "Photography" },
  { label: "Personal training", category: "Personal training" },
  { label: "Pet care", category: "Pet care" },
  { label: "Tutoring", category: "Tutoring" },
] as const;

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

async function loadHomepageServices(input: { query: string; category: string; delivery: "ALL" | ServiceDeliveryType; location: string; radius: number; maxPrice?: number; maxDuration?: number; hourlyOnly: boolean; sort: string }) {
  try {
    const services = await getServices({
      query: input.query,
      category: input.category,
      delivery: input.delivery,
      ...(input.delivery !== "REMOTE" && input.location ? { location: input.location, radiusMiles: input.radius } : {}),
      maxPrice: input.maxPrice,
      maxDuration: input.maxDuration,
      ...(input.hourlyOnly ? { hourlyOnly: true } : {}),
      sort: input.sort,
      limit: 50,
    });
    if (input.sort === "price-low") services.sort((left, right) => left.price - right.price);
    else if (input.sort === "price-high") services.sort((left, right) => right.price - left.price);
    else if (input.sort === "nearest") services.sort((left, right) => Number(left.distanceMiles === undefined) - Number(right.distanceMiles === undefined) || (left.distanceMiles ?? 0) - (right.distanceMiles ?? 0));
    return services;
  } catch (error) {
    console.error("Homepage service loading failed", error);
    return [];
  }
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const query = getParam(params.q).trim();
  const selectedCategory = getParam(params.category) || "All services";
  const hourlyOnly = getParam(params.hourly) === "1";
  const showFilters = getParam(params.showFilters) === "1";
  const requestedLocation = getParam(params.location);
  const requestedDelivery = getParam(params.delivery).toUpperCase();
  const initialDelivery = requestedDelivery === "REMOTE" || requestedDelivery === "IN_PERSON" ? requestedDelivery : "ALL";
  const location = await getContextualLocation(requestedLocation);
  const requestedRadius = Number(getParam(params.radius));
  const radius = normalizeSearchRadius(requestedRadius);
  const maxPrice = Number(getParam(params.maxPrice)) || undefined;
  const maxDuration = Number(getParam(params.maxDuration)) || undefined;
  const requestedSort = getParam(params.sort);
  const sort = initialDelivery === "REMOTE" && requestedSort === "nearest" ? "newest" : requestedSort || (initialDelivery === "REMOTE" ? "newest" : "nearest");
  const city = location.split(",")[0]?.trim() || "";
  const hasSearchFilters = hourlyOnly || hasMarketplaceSearchFilters({ query, category: selectedCategory, delivery: initialDelivery, maxPrice, maxDuration });
  const resultsHeading = hourlyOnly ? "Hourly services" : marketplaceResultsHeading(hasSearchFilters, initialDelivery === "REMOTE" ? "" : city);
  const servicesWithinRange = await loadHomepageServices({ query, category: selectedCategory, delivery: initialDelivery, location, radius, maxPrice, maxDuration, hourlyOnly, sort });
  const nearbyParams = new URLSearchParams({ radius: String(radius) });
  if (location) nearbyParams.set("location", location);
  const nearbyServicesHref = `/?${nearbyParams.toString()}#nearby-listings`;

  function marketplaceHref(overrides: Partial<{ query: string; category: string; delivery: "ALL" | ServiceDeliveryType; radius: number; maxPrice?: number; maxDuration?: number; hourlyOnly: boolean; sort: string }> = {}) {
    const next = new URLSearchParams();
    const nextQuery = Object.hasOwn(overrides, "query") ? overrides.query : query;
    const nextCategory = overrides.category ?? selectedCategory;
    const nextDelivery = overrides.delivery ?? initialDelivery;
    const nextRadius = overrides.radius ?? radius;
    const nextMaxPrice = Object.hasOwn(overrides, "maxPrice") ? overrides.maxPrice : maxPrice;
    const nextMaxDuration = Object.hasOwn(overrides, "maxDuration") ? overrides.maxDuration : maxDuration;
    const nextSort = overrides.sort ?? sort;
    if (overrides.hourlyOnly ?? hourlyOnly) next.set("hourly", "1");
    if (nextQuery) next.set("q", nextQuery);
    if (nextCategory !== "All services") next.set("category", nextCategory);
    if (nextDelivery !== "ALL") next.set("delivery", nextDelivery);
    if (location && nextDelivery !== "REMOTE") next.set("location", location);
    if (nextDelivery !== "REMOTE") next.set("radius", String(nextRadius));
    if (nextMaxPrice) next.set("maxPrice", String(nextMaxPrice));
    if (nextMaxDuration) next.set("maxDuration", String(nextMaxDuration));
    if (nextSort !== (nextDelivery === "REMOTE" ? "newest" : "nearest")) next.set("sort", nextSort);
    return `/?${next.toString()}#nearby-listings`;
  }
  const currentResultsPath = marketplaceHref();

  return (
    <main className="premium-home home-v2 min-h-screen overflow-x-clip bg-[#faf9f4] text-[#102d22]">
      <SearchResultsAnalytics query={query} category={selectedCategory} delivery={initialDelivery} location={location} radiusMiles={radius} resultCount={servicesWithinRange.length} />
      <section className="premium-hero marketplace-hero" aria-labelledby="premium-home-heading">

        <header className="premium-home-header">
          <div className="narrow-mobile-header site-container flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <Link href="/" aria-label="BubsBookings home" className="premium-header-logo flex min-w-0 items-center gap-2.5"><BrandLockup priority /></Link>
            <nav aria-label="Primary navigation" className="premium-desktop-nav hidden items-center lg:flex">
              <Link href="/providers/join">Create a listing</Link>
              <Link href="/pricing">Pricing</Link>
              <Link href="/#how-it-works">How It Works</Link>
              <Link href="/guides">Guides</Link>
            </nav>
            <div className="premium-header-actions flex items-center gap-2">
              <div className="home-header-account"><AccountNav /></div>
              <MobileSiteNav home />
            </div>
          </div>
        </header>

        <div className="home-v2-hero-body">
          <div className="premium-hero-content site-container px-4 sm:px-6">
            <div className="premium-hero-copy">
              <h1 id="premium-home-heading">Find the right help.</h1>
              <p>Compare local and online services, then book the right provider for the job.</p>
            </div>
          </div>

          <div className="premium-search-dock site-container px-4 sm:px-6">
            <HomeServiceSearch initialDelivery={initialDelivery} initialQuery={query} initialLocation={location} initialRadius={radius} hourlyOnly={hourlyOnly} restoreRemembered={!requestedLocation} />
          </div>
        </div>
      </section>

      <HomeAnalyticsChoicesSlot />

      <section aria-labelledby="category-heading" className="premium-categories site-container px-4 sm:px-6">
        <h2 id="category-heading" className="home-v2-category-heading">Browse by category</h2>
        <div className="premium-category-row">
          {HOME_CATEGORIES.map(({ label, category }) => {
            const categoryParams = new URLSearchParams({ category, radius: String(radius) });
            if (location) categoryParams.set("location", location);
            if (hourlyOnly) categoryParams.set("hourly", "1");
            return (
              <Link key={category} href={`/?${categoryParams.toString()}#nearby-listings`} className="premium-category-link">
                <span className="premium-category-icon"><ServiceCategoryIcon category={category} /></span>
                <span>{label}</span>
              </Link>
            );
          })}
          <Link href={hourlyOnly ? "/?hourly=1&showFilters=1#nearby-listings" : "/?showFilters=1#nearby-listings"} className="premium-category-link">
            <span className="premium-category-icon"><UiIcon name="more" className="h-7 w-7" /></span>
            <span>More</span>
          </Link>
        </div>
      </section>

      <ListingResultsReturn resultsPath={currentResultsPath} />
      <section id="nearby-listings" className="premium-featured site-container scroll-mt-6 px-4 sm:px-6" aria-labelledby="featured-services-heading">
        <div className="premium-section-heading">
          <div><h2 id="featured-services-heading" tabIndex={-1}>{resultsHeading}</h2></div>
          {hasSearchFilters && <Link href={nearbyServicesHref}>Clear filters <UiIcon name="arrow-right" /></Link>}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Service delivery filter">
          {(["ALL", "IN_PERSON", "REMOTE"] as const).map((value) => <Link key={value} href={marketplaceHref({ delivery: value })} aria-current={initialDelivery === value ? "page" : undefined} className={`marketplace-delivery-choice min-h-11 rounded-full border px-5 py-3 text-sm font-bold ${initialDelivery === value ? "border-[#183126] bg-[#183126] text-white" : "border-[#183126]/12 bg-white"}`}>{value === "ALL" ? "All services" : deliveryLabel(value)}</Link>)}
          <ServiceFiltersMenu initiallyOpen={showFilters} trigger={
            <summary className="inline-flex list-none items-center gap-1.5 rounded-full border border-[#183126]/12 bg-white px-5 py-3 text-sm font-bold transition hover:border-[#496958] hover:bg-[#edf3e7] [&::-webkit-details-marker]:hidden"><span>More filters</span><UiIcon name="chevron-down" className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" /></summary>
          }>
            <p className="marketplace-filters-label text-xs font-bold uppercase tracking-[.15em]">All categories</p>
            <div className="mt-4 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:grid-cols-3">{SERVICE_CATEGORIES.map((category) => <Link key={category} href={marketplaceHref({ category })} className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition hover:bg-[#edf3e7] ${selectedCategory === category ? "border-[#183126] bg-[#edf3e7]" : "border-[#183126]/10"}`}><ServiceCategoryIcon category={category} compact /><span className="min-w-0 break-words">{category}</span></Link>)}</div>
            <form action="/#nearby-listings" className="mt-6 grid gap-4 border-t border-[#183126]/10 pt-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              {hourlyOnly && <input type="hidden" name="hourly" value="1" />}{query && <input type="hidden" name="q" value={query} />}{location && initialDelivery !== "REMOTE" && <input type="hidden" name="location" value={location} />}{initialDelivery !== "REMOTE" && <input type="hidden" name="radius" value={radius} />}{initialDelivery !== "ALL" && <input type="hidden" name="delivery" value={initialDelivery} />}{selectedCategory !== "All services" && <input type="hidden" name="category" value={selectedCategory} />}{sort !== (initialDelivery === "REMOTE" ? "newest" : "nearest") && <input type="hidden" name="sort" value={sort} />}
              <label><span className="mb-2 block text-xs font-bold">Maximum displayed price or hourly rate</span><CustomSelect ariaLabel="Maximum displayed price or hourly rate" name="maxPrice" defaultValue={maxPrice ?? ""} buttonClassName="w-full rounded-xl border border-[#183126]/15 bg-[#faf9f5] px-3 py-3 text-sm outline-none"><option value="">Any price or rate</option><option value="50">Up to $50</option><option value="100">Up to $100</option><option value="250">Up to $250</option><option value="500">Up to $500</option></CustomSelect></label>
              <label><span className="mb-2 block text-xs font-bold">Maximum estimated time</span><CustomSelect ariaLabel="Maximum estimated time" name="maxDuration" defaultValue={maxDuration ?? ""} buttonClassName="w-full rounded-xl border border-[#183126]/15 bg-[#faf9f5] px-3 py-3 text-sm outline-none"><option value="">Any estimated time</option><option value="60">Up to 1 hour</option><option value="120">Up to 2 hours</option><option value="240">Up to half day</option><option value="480">Up to full day</option></CustomSelect></label>
              <button type="submit" className="rounded-xl bg-[#eee25a] px-5 py-3 text-sm font-bold transition hover:bg-[#f5ea6b]">Apply filters</button>
            </form>
          </ServiceFiltersMenu>
          <div className="ml-auto"><SortSelect value={sort} remote={initialDelivery === "REMOTE"} pathname="/" anchor="nearby-listings" /></div>
        </div>
        {hasSearchFilters && <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold"><span className="text-[#58675e]">Active filters</span>{hourlyOnly && <Link href={marketplaceHref({ hourlyOnly: false })} className="rounded-full bg-[#fff5b8] px-3 py-2" aria-label="Remove hourly services filter">Hourly services ×</Link>}{query && <span className="rounded-full bg-[#edf3e7] px-3 py-2">{query}</span>}{selectedCategory !== "All services" && <Link href={marketplaceHref({ category: "All services" })} className="rounded-full bg-[#fff5b8] px-3 py-2">{selectedCategory} ×</Link>}{initialDelivery !== "ALL" && <Link href={marketplaceHref({ delivery: "ALL" })} className="rounded-full bg-[#fff5b8] px-3 py-2">{deliveryLabel(initialDelivery)} ×</Link>}{maxPrice && <Link href={marketplaceHref({ maxPrice: undefined })} className="rounded-full bg-[#fff5b8] px-3 py-2">Up to ${maxPrice} ×</Link>}{maxDuration && <Link href={marketplaceHref({ maxDuration: undefined })} className="rounded-full bg-[#fff5b8] px-3 py-2">Est. up to {maxDuration >= 240 ? maxDuration === 480 ? "full day" : "half day" : `${maxDuration / 60} hr`} ×</Link>}</div>}
        {servicesWithinRange.length > 0 ? (
          <div className="premium-listing-grid marketplace-listing-grid">{servicesWithinRange.map((service) => <ServiceListingCard key={service.id} service={service} returnPath={currentResultsPath} showCategoryCover marketplaceLayout />)}</div>
        ) : (
          <div className="premium-empty-state">
            <ServiceCategoryIcon category="Home repair" />
            <h3>{hourlyOnly ? "No hourly services match yet" : "Listings are coming soon"}</h3>
            <p>{hourlyOnly ? "Try changing your filters or browse all services." : "Browse all service categories or list your business as an early provider."}</p>
            <div className="premium-empty-actions mt-5 flex flex-wrap justify-center gap-3">
              <Link href={`/requests?${new URLSearchParams({ ...(selectedCategory !== "All services" ? { category: selectedCategory } : {}), title: query || (selectedCategory !== "All services" ? selectedCategory : initialDelivery === "REMOTE" ? "Remote service request" : "Local service request"), delivery: initialDelivery === "REMOTE" ? "REMOTE" : "IN_PERSON", ...(location && initialDelivery !== "REMOTE" ? { location } : {}), radius: String(radius) }).toString()}`}>Request this service</Link>
              {location && radius < 50 && <Link href={marketplaceHref({ radius: 50 })}>Expand to 50 miles</Link>}
              {selectedCategory !== "All services" && <Link href={marketplaceHref({ category: "All services" })}>Remove category</Link>}
              {query && <Link href={marketplaceHref({ query: "" })}>Clear search</Link>}
            </div>
            {initialDelivery !== "REMOTE" && location ? <ServiceDemandCapture query={query} category={selectedCategory} location={location} radiusMiles={radius} /> : null}
          </div>
        )}
      </section>

      <section id="how-it-works" className="premium-how site-container scroll-mt-24 px-4 sm:px-6" aria-labelledby="how-heading">
        <div className="premium-how-heading"><h2 id="how-heading">How it works</h2></div>
        <ol className="premium-steps" role="list">
          <li><HomeExplainerArt step="find" /><div><h3>1. Find a service</h3><p>Compare providers, prices, and reviews.</p></div></li>
          <li><HomeExplainerArt step="message" /><div><h3>2. Message or book</h3><p>Ask a question, request a quote, or book directly.</p></div></li>
          <li><HomeExplainerArt step="pay" /><div><h3>3. Pay securely</h3><p>Pay for your confirmed booking through Stripe.</p></div></li>
        </ol>
      </section>

      <section className="premium-provider site-container px-4 sm:px-6" aria-labelledby="provider-promo-heading">
        <div className="premium-provider-inner">
          <div className="premium-provider-copy">
            <p>For providers</p>
            <h2 id="provider-promo-heading">Your business, <span>all in one place.</span></h2>
            <p>Create a free business page, manage bookings, and keep track of clients. Never pay for leads.</p>
            <div className="premium-provider-actions">
              <Link href="/providers/join">Create a free listing <UiIcon name="arrow-right" /></Link>
              <Link href="/pricing">View pricing <UiIcon name="arrow-right" /></Link>
            </div>
          </div>
          <HomeProviderShowcase />
        </div>
      </section>
    </main>
  );
}
