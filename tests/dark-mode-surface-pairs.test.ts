import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("app/globals.css");
function declarations(selector: string) {
  const start = css.indexOf(selector);
  assert.ok(start >= 0, selector);
  return css.slice(start, css.indexOf("}", start));
}
test("premium listing hearts retain contrasting ink against their white backing in both themes", () => {
  const selector = ".compact-service-card .premium-service-heading > .premium-service-favorite";
  const base = declarations(selector + " {");
  assert.match(base, /background: #fff !important/);
  assert.match(base, /color: #153c2e !important/);
  assert.match(declarations(selector + '[aria-pressed="true"]'), /color: #ac3835 !important/);
  assert.match(base, /position: static !important/);
  assert.match(base, /width: 2.3rem !important;[\s\S]*height: 2.3rem !important/);
  assert.match(declarations(".premium-service-heading {"), /display: flex;[\s\S]*justify-content: space-between/);
  assert.match(declarations(".premium-service-heading > .premium-service-category {"), /min-width: 0/);
  assert.match(read("components/service-listing-card.tsx"), /<div className="premium-service-heading">[\s\S]*?<FavoriteButton[^>]*premium-service-favorite[^>]*\/>\s*<\/div>\s*<ListingResultLink/);
  assert.match(css, /@media \(pointer: coarse\) \{\s*\.compact-service-card \.premium-service-heading > \.premium-service-favorite \{[\s\S]*?width: 2.75rem !important;\s*height: 2.75rem !important/);
});
test("premium white wordmarks do not inherit the dark gradient", () => {
  assert.match(css, /html\[data-theme="dark"\] \.brand-wordmark-bookings:not\(:where\(\.premium-header-logo \*, \.premium-footer-brand \*\)\)/);
  for (const family of ["premium-header-logo", "premium-footer-brand"]) {
    assert.match(declarations(`.${family} .brand-wordmark-bookings {`), /background: none;[\s\S]*-webkit-text-fill-color: white/);
  }
});
test("shared public header dark background overrides main header light fill", () => {
  const block = declarations('html[data-theme="dark"] .public-site-header {');
  assert.match(block, /background: rgba\(15, 19, 17, \.94\) !important/);
  assert.match(block, /color: var\(--text-primary\)/);
  for (const path of ["about", "pricing", "partners", "support", "providers/join"]) assert.match(read(`app/${path}/page.tsx`), /<PublicSiteHeader/);
});
test("admin overview, user hover, and inactive support actions pair dark surface and readable text", () => {
  const dashboard = read("components/admin-dashboard.tsx"); const support = read("components/admin-support-queue.tsx");
  for (const marker of ["admin-metric-card", "admin-refresh-action", "admin-metric-arrow", "admin-account-summary"]) assert.match(dashboard, new RegExp(marker));
  assert.match(support, /admin-support-filter/);
  assert.match(declarations('html[data-theme="dark"] .admin-page .admin-account-summary:hover'), /background-color: #2c3c32 !important;[\s\S]*color: var\(--text-primary\) !important/);
  assert.match(declarations('html[data-theme="dark"] .admin-header-link,'), /background: var\(--bb-surface\) !important;[\s\S]*color: var\(--text-primary\) !important/);
});
test("location summary and radius keep readable dark hover and focus surfaces", () => {
  const block = declarations('html[data-theme="dark"] .home-search-location summary:hover,');
  assert.match(block, /summary:focus-visible/);
  assert.match(block, /div:last-child:focus-within/);
  assert.match(block, /background-color: #2c3c32 !important;[\s\S]*color: var\(--text-primary\) !important/);
  assert.match(read("components/location-filter.tsx"), /location-filter-city/);
});
test("shared secondary buttons take theme surface and hover tokens without changing the light palette", () => {
  assert.match(declarations(':where(main) :where(a, button)[class*="border"][class~="bg-white"] {'), /background: var\(--bb-surface\) !important/);
  assert.match(declarations(':where(main) :where(a, button)[class*="border"][class~="bg-white"]:not(:disabled):hover {'), /background: var\(--bb-secondary-hover, #f4f8f2\) !important/);
  assert.match(css, /--bb-surface: #ffffff;/);
  assert.match(css, /--bb-surface: #1b231e;[\s\S]*?--bb-secondary-hover: #2c3c32;/);
});
test("neutral light hover utilities receive a theme-appropriate dark hover", () => {
  const block = declarations('html[data-theme="dark"] :where(a, button, summary):where(');
  assert.match(block, /\[class~="hover:bg-\[#edf3e7\]"\]/);
  assert.match(block, /\[class~="hover:bg-\[#e3ecde\]"\]/);
  assert.match(block, /:not\(:disabled\):hover \{/);
  assert.match(block, /background-color: var\(--card-hover\) !important/);
  // Bright brand actions, deliberate white heart backing, and warning palettes are distinct.
  assert.doesNotMatch(block, /#eee25a|#fff0e7|#f7f5ed/);
});

test("dark marketplace metadata and title hover maintain legible contrast", () => {
  const block = declarations('html[data-theme="dark"] .premium-service-category,');
  for (const selector of [".premium-provider-row a", ".premium-provider-row > div > p:first-child", ".premium-service-rating", ".premium-service-rating small", ".premium-service-location", ".premium-service-price span"]) assert.ok(block.includes(selector), selector);
  assert.match(block, /color: #b7c5bd/);
  assert.match(declarations('html[data-theme="dark"] .premium-service-content > a:hover h3 {'), /color: #78d698/);
  function luminance(hex: string) {
    const rgb = hex.match(/../g)!.map(s => parseInt(s, 16) / 255).map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  }
  for (const fg of ["b7c5bd", "78d698"]) assert.ok((luminance(fg) + 0.05) / (luminance("191d1b") + 0.05) >= 4.5);
});

test("booking and dashboard status badges pair dark surfaces and legible semantic ink", () => {
  const pairs = [
    ["components/booking-details.tsx", "e3f1e5", "2f6d46", "#19392a", "var(--success)"],
    ["components/booking-details.tsx", "e6ece8", "405f4d", "#26362d", "#b9ddc4"],
    ["components/booking-details.tsx", "f5e5df", "8a4f3d", "#382321", "var(--error)"],
    ["components/admin-dashboard.tsx", "f5f0c9", "78681f", "#332d18", "var(--warning)"],
    ["components/provider-customer-tools.tsx", "f0eee8", "6d746f", "var(--card)", "var(--text-muted)"],
  ];
  const darkTokens = declarations('html[data-theme="dark"] {');
  function resolve(value: string) {
    if (value.startsWith("#")) return value.slice(1);
    const token = value.slice(4, -1);
    const match = darkTokens.match(new RegExp(token + ": #([0-9a-f]{6});"));
    assert.ok(match, token);
    return match[1];
  }
  function luminance(hex: string) {
    const rgb = hex.match(/../g)!.map(s => parseInt(s, 16) / 255).map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
  }
  function contrast(fg: string, bg: string) {
    const a = luminance(fg), b = luminance(bg);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }
  assert.ok(declarations('html:not([data-theme="dark"]) [class~="bg-[#f0eee8]"][class~="text-[#6d746f]"] {').includes("color: #5e6d64 !important;"));
  for (const [path, lightBg, lightFg, darkBg, darkFg] of pairs) {
    const pair = `bg-[#${lightBg}] text-[#${lightFg}]`;
    assert.ok(read(path).includes(pair), pair);
    const selector = `html[data-theme="dark"] [class~="bg-[#${lightBg}]"][class~="text-[#${lightFg}]"] {`;
    const block = declarations(selector);
    assert.ok(block.includes(`background-color: ${darkBg} !important;`), pair);
    assert.ok(block.includes(`color: ${darkFg} !important;`), pair);
    assert.ok(contrast(resolve(darkFg), resolve(darkBg)) >= 4.5, pair);
    const renderedLightFg = lightFg === "6d746f" ? "5e6d64" : lightFg;
    assert.ok(contrast(renderedLightFg, lightBg) >= 4.5, pair);
  }
});

test("live dark-mode dashboard contrast exceptions retain readable semantic ink", () => {
  const darkTokens = declarations('html[data-theme="dark"] {');
  const token = (name: string) => {
    const match = darkTokens.match(new RegExp(name + ": #([0-9a-f]{6});"));
    assert.ok(match, name);
    return match[1];
  };
  const luminance = (hex: string) => hex.match(/../g)!
    .map(v => parseInt(v, 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
  const contrast = (fg: string, bg: string) => {
    const a = luminance(fg), b = luminance(bg);
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  };
  const cases = [
    ["app/account/page.tsx", "text-[#9a5a47]", '.account-page span[class~="text-[#9a5a47]"]', "--error", "1d1d20", false],
    ["components/booking-details.tsx", "text-[#4f6559]", 'main p[class~="text-[#4f6559]"][class~="leading-6"]', "--text-secondary", "1b231e", false],
    ["app/account/bug-reports/page.tsx", "bg-[#e4f3e4] text-[#2f6f46]", '[class~="bg-[#e4f3e4]"][class~="text-[#2f6f46]"]', "--success", "19392a", true],
    ["components/admin-dashboard.tsx", "text-[#9a4e25]", '.admin-page ul[class~="text-[#9a4e25]"]', "--error", "1b231e", false],
    ["components/provider-dashboard.tsx", "text-[#496756]", '.dashboard-page p[class~="text-[#496756]"]', "--text-muted", "1b1b1e", false],
    ["components/booking-calendar.tsx", "bg-[#e3edf6] text-[#315e7a]", '[class~="bg-[#e3edf6]"][class~="text-[#315e7a]"]', "--info", "233349", true],
  ] as const;
  for (const [path, source, selector, color, bg, paired] of cases) {
    assert.ok(read(path).includes(source), path + ": " + source);
    const rule = declarations('html[data-theme="dark"] ' + selector + " {");
    assert.ok(rule.includes("color: var(" + color + ") !important;"), selector);
    if (paired) assert.ok(rule.includes("background-color: #" + bg + " !important;"), selector);
    assert.ok(contrast(token(color), bg) >= 4.5, selector);
  }
});
