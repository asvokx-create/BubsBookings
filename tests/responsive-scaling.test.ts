import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const projectRoot = process.cwd();
const read = (...parts: string[]) => readFileSync(join(projectRoot, ...parts), "utf8");

test("shared layout tokens cap reading, content, marketplace, and dashboard widths", () => {
  const css = read("app", "globals.css");

  for (const token of ["--layout-reading", "--layout-content", "--layout-wide", "--layout-dashboard", "--layout-gutter"]) {
    assert.match(css, new RegExp(token));
  }
  assert.match(css, /\.site-container \{ max-width: var\(--layout-content\); \}/);
  assert.match(css, /\.site-container-wide \{ max-width: var\(--layout-wide\); \}/);
  assert.match(css, /\.dashboard-container \{ max-width: var\(--layout-dashboard\); \}/);
  assert.match(css, /\.reading-measure \{ max-width: 72ch; \}/);
});

test("large displays gain useful columns without allowing cards and booking panels to stretch", () => {
  const home = read("app", "page.tsx");
  const listing = read("app", "services", "[slug]", "page.tsx");
  const detailCss = read("app", "services", "[slug]", "listing-detail.module.css");
  const css = read("app", "globals.css");

  assert.match(home, /premium-listing-grid/);
  assert.match(css, /\.premium-listing-grid \{ display: grid; grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); gap: \.9rem; margin-top: 1\.75rem;/);
  assert.match(listing, /styles.sidebar/);
  assert.match(detailCss, /grid-template-columns: minmax\(0,1\.62fr\) minmax\(20rem,1fr\)/);
  assert.match(detailCss, /width: min\(100%, 94rem\)/);
});

test("application shells and messages use bounded wide-screen layouts", () => {
  const account = read("app", "account", "page.tsx");
  const admin = read("components", "admin-dashboard.tsx");
  const provider = read("components", "provider-dashboard.tsx");
  const messages = read("components", "messaging-center.tsx");
  const css = read("app", "globals.css");

  const accountCss = read("app", "account", "account-home.module.css");
  assert.match(account, /className=\{styles\.shell\}/);
  assert.match(accountCss, /\.headerInner, \.shell \{[^}]*max-width: 100rem;[^}]*margin-inline: auto;/);
  assert.match(admin, /dashboard-container/);
  assert.match(provider, /dashboard-shell dashboard-container/);
  assert.match(messages, /message-bubble/);
  assert.match(css, /max-width: min\(82%, 44rem\)/);
});

test("the global responsive system preserves mobile viewport safety", () => {
  const css = read("app", "globals.css");
  const layout = read("app", "layout.tsx");

  assert.match(css, /overflow-x: clip/);
  assert.match(css, /100dvh/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.doesNotMatch(layout, /user-scalable=no/);
});

test("homepage category navigation stays compact without collapsing its icons", () => {
  const home = read("app", "page.tsx");
  const categoryIcon = read("components", "service-category-icon.tsx");
  const css = read("app", "globals.css");

  assert.match(home, /HOME_CATEGORIES\.map/);
  assert.match(home, /premium-category-link/);
  assert.match(css, /\.premium-category-row \{[\s\S]*?grid-template-columns: repeat\(8, minmax\(0, 1fr\)\)/);
  assert.match(categoryIcon, /shrink-0[^\"]*aspect-square/);
  assert.match(categoryIcon, /h-10 min-h-10 w-10 min-w-10/);
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*?\.premium-category-row \{ display: flex/);
});

test("iPhone layouts keep trust points, listing media, and service details readable", () => {
  const card = read("components", "service-listing-card.tsx");
  const listing = read("app", "services", "[slug]", "page.tsx");
  const css = read("app", "globals.css");

  assert.match(css, /\.premium-service-card[\s\S]*?grid-template-columns: minmax\(7rem, 38%\) 1fr/);
  assert.match(css, /\.premium-service-image > div \{[\s\S]*?aspect-ratio: 2 \/ 1/);
  assert.match(card, /\(max-width: 639px\) calc\(100vw - 32px\)/);
  assert.match(listing, /service-detail-meta-primary/);
  assert.match(listing, /service-detail-provider/);
  assert.match(listing, /service-detail-trust/);
  assert.match(listing, /service-detail-contact/);
  assert.match(listing, /<UiIcon name="map-pin"/);
  assert.match(css, /\.service-detail-contact \{ width: 100%; \}/);
});

test("public listing cards use one compact responsive design", () => {
  const card = read("components", "service-listing-card.tsx");
  const css = read("app", "globals.css");
  for (const page of [
    ["app", "page.tsx"],
    ["app", "account", "page.tsx"],
    ["app", "companies", "[slug]", "page.tsx"],
    ["app", "providers", "[slug]", "page.tsx"],
    ["app", "locations", "[city]", "page.tsx"],
    ["app", "locations", "[city]", "[category]", "page.tsx"],
  ]) assert.match(read(...page), /ServiceListingCard/);
  assert.match(card, /object-cover/);
  assert.match(card, /premium-listing-delivery/);
  assert.match(card, /premium-service-favorite/);
  assert.match(card, /providerAverageRating/);
  assert.match(card, /formatServicePrice\(service\)/);
  assert.match(css, /\.premium-service-image > div \{[\s\S]*?aspect-ratio: 2 \/ 1/);
  assert.match(css, /@media \(max-width: 359px\)[\s\S]*?\.premium-service-image > div \{ aspect-ratio: 16 \/ 9; \}/);
  assert.match(css, /\.premium-service-content \{ padding: \.85rem \.9rem \.9rem; \}/);
  assert.match(css, /@media \(max-width: 1199px\)[\s\S]*?\.premium-listing-grid \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 899px\)[\s\S]*?\.premium-listing-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*?\.premium-listing-grid \{ grid-template-columns: 1fr/);
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*?\.premium-listing-grid \{ grid-template-columns: 1fr; margin-top: 1\.25rem;/);
});

test("mobile distance filters keep the complete selected radius visible", () => {
  const css = read("app", "globals.css");
  const locationFilter = read("components", "location-filter.tsx");
  const radiusSelector = read("components", "radius-selector.tsx");

  assert.match(locationFilter, /location-filter-radius/);
  assert.match(locationFilter, /function changeRadius\(nextRadius: number\)[\s\S]*?setRadius\(nextRadius\)[\s\S]*?remember\(location, nextRadius\)[\s\S]*?navigateToLocation\(location, nextRadius\)/);
  assert.match(radiusSelector, /label: `\$\{radius\} miles`/);
  assert.match(radiusSelector, /PRESET_RADII = \[5, 10, 25, 50, 100, 250\]/);
  assert.match(radiusSelector, /min-w-\[7\.5rem\] flex-1/);
  assert.match(css, /\.compact-radius-select > span:first-child \{[\s\S]*?overflow: visible;[\s\S]*?text-overflow: clip;[\s\S]*?white-space: nowrap;/);
  assert.match(css, /\.home-search-location \.location-filter \{ flex-direction: column;/);
  assert.match(css, /\.home-search-location \.location-filter-radius \{ width: 100%;[\s\S]*?justify-content: space-between;/);
  assert.doesNotMatch(css, /\.home-search-location > div > div:last-child[^}]*flex: 0 0 6\.6rem/);
});

test("narrow marketplace controls preserve readable text and stack before they crowd", () => {
  const home = read("components", "home-service-search.tsx");
  const services = read("app", "page.tsx");
  const sort = read("components", "sort-select.tsx");
  const filters = read("components", "service-filters-menu.tsx");
  const css = read("app", "globals.css");

  assert.match(home, /home-search-input flex min-w-0 flex-1/);
  assert.match(css, /@media \(max-width: 360px\)[\s\S]*?\.home-search-input[\s\S]*?padding-inline: \.75rem/);
  assert.match(css, /main > header a[\s\S]*?min-height: 2\.75rem/);
  assert.match(services, /<ServiceFiltersMenu initiallyOpen=\{showFilters\} trigger=\{/);
  assert.match(services, /grid-cols-1 gap-2 min-\[400px\]:grid-cols-2 sm:grid-cols-3/);
  assert.match(filters, /aria-label="Close filters"/);
  assert.match(filters, /group-open:flex sm:group-open:hidden/);
  assert.match(services, /flex min-w-0 items-center gap-2 rounded-xl/);
  assert.match(services, /<div className="ml-auto"><SortSelect/);
  assert.match(sort, /sort-control inline-flex min-h-11 max-w-full/);
  assert.match(sort, /className="w-\[7\.25rem\] shrink-0"/);
  assert.match(sort, /sort-control-select min-w-0/);
  assert.match(css, /\.sort-control \{[\s\S]*?min-height: 2\.75rem;[\s\S]*?padding: \.25rem \.55rem \.25rem \.8rem;/);
  assert.match(css, /\.sort-control \.sort-control-select \{[\s\S]*?display: flex;[\s\S]*?min-height: 2\.15rem !important;[\s\S]*?white-space: nowrap;/);
});

test("the reusable support action keeps card spacing and a full touch target", () => {
  const supportButton = read("components", "contact-support-button.tsx");
  const account = read("app", "account", "page.tsx");

  assert.match(supportButton, /inline-flex min-h-11 items-center justify-center/);
  assert.match(account, /ContactSupportButton className=\{`\$\{styles\.bookButton\} mt-4`\}/);
});


test("phone filter sheet is viewport anchored with its close action inside", () => {
  const filters = read("components", "service-filters-menu.tsx");
  const css = read("app", "home-marketplace-preview.css");
  assert.match(css, /\.home-v2 #nearby-listings \{[^}]*animation: none;/);
  assert.match(css, /#nearby-listings details > \.marketplace-filters-panel \{[^}]*position: fixed;[^}]*100dvh/);
  assert.match(css, /#nearby-listings details:not\(\[open\]\) > \.marketplace-filters-panel \{[^}]*display: none;/);
  assert.match(filters, /className="marketplace-filters-panel"[\s\S]*?aria-label="Close filters"[\s\S]*?className="marketplace-filters-scroll/);
  assert.match(filters, /\.getElementById\(trigger\.getAttribute\("aria-controls"\)/);
  assert.match(filters, /\.focus\(\{ preventScroll: true \}\)/);
});
