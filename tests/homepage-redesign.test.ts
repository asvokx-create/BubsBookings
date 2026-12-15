import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const read = (...parts: string[]) => readFileSync(join(root, ...parts), "utf8");

test("premium homepage retains live marketplace search and eligible listing data", () => {
  const home = read("app", "page.tsx");
  const card = read("components", "service-listing-card.tsx");
  assert.match(home, /<HomeServiceSearch/);
  assert.match(home, /await getServices\(/);
  assert.match(home, /Homepage service loading failed/);
  assert.match(home, /servicesWithinRange\.map/);
  assert.match(home, /maxPrice: input\.maxPrice/);
  assert.match(home, /maxDuration: input\.maxDuration/);
  assert.match(card, /<FavoriteButton serviceId=\{service\.id\}/);
  assert.match(card, /service\.companySlug/);
  assert.doesNotMatch(home, /1,500\+|10,000\+|50\+|testimonial|guaranteed customers|guaranteed bookings/i);
});

test("premium hero uses decorative CSS contours and one discoverable search surface", () => {
  const home = read("app", "page.tsx");
  const search = read("components", "home-service-search.tsx");
  const preview = read("app", "home-marketplace-preview.css");
  assert.doesNotMatch(home, /home-premium-hero\.webp|marketplace-hero-art/);
  assert.match(preview, /\.home-v2-hero-body::before \{[^}]*background: url\("\/home-marketplace-contours\.svg"\)[^}]*pointer-events: none;/);
  assert.match(preview, /\.premium-search-dock \{\s*position: relative;/);
  assert.equal((home.match(/<HomeServiceSearch/g) ?? []).length, 1);
  assert.match(home, /<h1 id="premium-home-heading">Find the right help\.<\/h1>/);
  assert.match(home, /Browse by category/);
  assert.match(search, /<form ref=\{formRef\} action="\/#nearby-listings"/);
  assert.match(search, /<button type="submit"[^>]*>[\s\S]*?Search services/);
});

test("homepage categories use supported searchable values and preserve location", () => {
  const home = read("app", "page.tsx");
  for (const category of ["Home repair", "Car detailing", "Tech help", "Photography", "Personal training", "Pet care", "Tutoring"]) {
    assert.match(home, new RegExp(`category: "${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
    assert.match(home, new RegExp(`label: "${category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
  }
  assert.match(home, /categoryParams\.set\("location", location\)/);
  assert.match(home, /#nearby-listings/);
});

test("homepage has the focused seven-section structure and truthful provider promo", () => {
  const home = read("app", "page.tsx");
  const showcase = read("components", "home-provider-showcase.tsx");
  for (const className of ["premium-hero", "premium-categories", "premium-featured", "premium-how", "premium-provider"]) {
    assert.match(home, new RegExp(`className="${className}(?: |")`));
  }
  assert.match(home, /Never pay for leads/);
  assert.match(home, /<section id="how-it-works"/);
  for (const step of ["1. Find a service", "2. Message or book", "3. Pay securely"]) assert.ok(home.includes(step));
  assert.match(home, /href="\/providers\/join">Create a free listing/);
  assert.match(home, /href="\/pricing">View pricing/);
  assert.match(showcase, /Sample dashboard · illustrative earnings, reviews, and bookings/);
  assert.match(showcase, /The numbers and bookings are fictional/);
  assert.match(showcase, /\$1,250/);
  assert.match(showcase, /4\.9 \/ 5/);
  assert.doesNotMatch(showcase, /<Link|<button/);
  assert.doesNotMatch(home, /home-benefit-band|home-why|home-final-links|What people are saying/);
});

test("desktop navigation matches the premium public information architecture", () => {
  const home = read("app", "page.tsx");
  assert.doesNotMatch(home, />Find a Service<\/Link>/);
  assert.match(home, />Create a listing<\/Link>/);
  assert.match(home, />How It Works<\/Link>/);
  assert.match(home, />Guides<\/Link>/);
  assert.doesNotMatch(home, /premium-header-search|aria-label="Search services"/);
});

test("homepage header keeps its first server and client render stable", () => {
  const accountNav = read("components", "account-nav.tsx");
  const brandMark = read("components", "brand-mark.tsx");
  assert.match(accountNav, /const mounted = useSyncExternalStore/);
  assert.match(accountNav, /if \(!mounted \|\| isPending\)/);
  assert.match(brandMark, /loading=\{priority \? "eager" : "lazy"\}/);
});

test("the shared signed-in account control discloses customer then provider without changing roles", () => {
  const account = read("components", "account-nav.tsx");
  const menu = account.slice(account.indexOf("function AccountDropdown"), account.indexOf("export default function AccountNav"));
  assert.match(menu, /aria-label="My account"\s+aria-expanded=\{open\}\s+aria-controls=\{panelId\}/);
  assert.match(menu, /<nav\s+id=\{panelId\}[\s\S]*hidden=\{!open\}/);
  assert.deepEqual([...menu.matchAll(/<Link href="([^"]+)"[^>]*[\s\S]*?\/>\s*([^<]+)\s*<\/Link>/g)].map(([, href, label]) => [href, label.trim()]), [
    ["/account", "Customer account"],
    ["/provider/dashboard", "Provider account"],
  ]);
  assert.doesNotMatch(menu, /fetch\(|authClient\.|setRole/);
  assert.match(account, /if \(session\)[\s\S]*<AccountDropdown/);
  assert.match(read("components", "provider-dashboard.tsx"), /providerLoaded && !provider[\s\S]*href="\/providers\/join"/);
});

test("signed-in homepage notification control has explicit hero contrast", () => {
  const bell = read("components", "notification-bell.tsx");
  const css = read("app", "globals.css");
  assert.match(bell, /notification-bell-trigger/);
  assert.match(css, /\.premium-home-header \.home-header-account \.notification-bell-trigger \{[\s\S]*?background: rgba\(8, 29, 22, \.66\) !important;[\s\S]*?color: white !important;/);
  assert.match(css, /\.premium-home-header \.home-header-account \.account-nav-trigger \[role="img"\] \{[\s\S]*?background-color: rgba\(20, 58, 44, \.92\);[\s\S]*?color: white;/);
  assert.match(css, /\.notification-bell-trigger:hover \{[\s\S]*?background: var\(--premium-accent\) !important;[\s\S]*?color: #102d22 !important;/);
});

test("responsive homepage has deliberate tablet and phone layouts", () => {
  const css = read("app", "globals.css");
  assert.match(css, /@media \(max-width: 899px\)[\s\S]*?\.premium-provider-inner \{ grid-template-columns: 1fr/);
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*?\.premium-category-row \{ display: flex/);
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*?\.premium-listing-grid \{ grid-template-columns: 1fr/);
  assert.match(css, /@media \(max-width: 359px\)[\s\S]*?\.premium-service-card \{ grid-template-columns: 1fr/);
});

test("homepage clear filters is conditional and retains geographical context", () => {
  const home = read("app", "page.tsx");
  const mobile = read("components", "mobile-site-nav.tsx");
  assert.match(home, /hasSearchFilters && <Link href=\{nearbyServicesHref\}>Clear filters/);
  assert.match(home, /nearbyParams = new URLSearchParams\(\{ radius: String\(radius\) \}\)/);
  assert.match(home, /nearbyParams\.set\("location", location\)/);
  assert.doesNotMatch(home, />Browse all services </);
  assert.match(home, /<MobileSiteNav home \/>/);
  assert.match(mobile, /links\.filter\(\(\[, href\]\) => !home \|\| href !== "\/#nearby-listings"\)/);
  assert.match(mobile, /\["Create a listing", "\/providers\/join"\]/);
  assert.match(mobile, /\["Guides", "\/guides"\]/);
});
