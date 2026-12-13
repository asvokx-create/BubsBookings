import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const luminance = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) =>
  (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

test("marketplace helper labels meet normal-text light-theme contrast", () => {
  const paths = [
    ["app/page.tsx", ["718078"]],
    ["components/location-filter.tsx", ["718078"]],
    ["components/sort-select.tsx", ["6b7c73"]],
    ["app/services/[slug]/page.tsx", ["718078"]],
    ["app/companies/[slug]/page.tsx", ["718078"]],
    ["app/providers/[slug]/page.tsx", ["718078", "708078", "6b7b73"]],
  ] as const;

  for (const [path, replacedColors] of paths) {
    const source = readFileSync(path, "utf8");
    for (const oldColor of replacedColors) {
      assert.ok(!source.includes(`text-[#${oldColor}]`), `${path} still uses ${oldColor}`);
    }
    assert.ok(source.includes("text-[#58675e]"), path);
  }

  const bookingCard = readFileSync("app/services/[slug]/booking-card.tsx", "utf8");
  const detailCss = readFileSync("app/services/[slug]/listing-detail.module.css", "utf8");
  assert.match(bookingCard, /className=\{styles.bookingHint\}>You’ll need an account/);
  assert.match(detailCss, /\.bookingHint \{[^}]*color: var\(--detail-muted\)/);
  assert.match(detailCss, /--detail-muted: #4b5d54/);
  assert.match(detailCss, /--detail-muted: #c0d0c5/);
  assert.ok(contrast("4b5d54", "ffffff") >= 4.5);
  assert.ok(contrast("c0d0c5", "1c2821") >= 4.5);

  for (const background of ["ffffff", "f8f8f4", "f3f3f3", "f5f5ef"]) {
    assert.ok(contrast("58675e", background) >= 4.5, background);
  }
});

test("public placeholder and homepage eyebrow contrast retain separate dark-theme colors", () => {
  const css = readFileSync("app/globals.css", "utf8");
  const location = readFileSync("components/location-filter.tsx", "utf8");
  assert.ok(location.includes('className="location-picker-search w-full'));
  assert.match(css, /\.home-search-input input::placeholder\s*\{\s*color: #58675e;/);
  assert.match(css, /html:not\(\[data-theme="dark"\]\) \.location-picker-search::placeholder\s*\{\s*color: #58675e;/);
  assert.match(css, /html\[data-theme="dark"\] \.home-search-input input::placeholder\s*\{\s*color: #92929a;/);
  assert.match(css, /html\[data-theme="dark"\] \.premium-how-heading > p\s*\{\s*color: var\(--text-muted\);/);
  assert.ok(css.includes('[class^="text-[#5"], [class*=" text-[#5"]'));
  for (const background of ["1d1d20", "222226", "0c110e"]) {
    assert.ok(contrast("92929a", background) >= 4.5, background);
    assert.ok(contrast("a6a6ad", background) >= 4.5, background);
  }
  assert.match(css, /\.premium-footer-badge\s*\{[^}]*background: #ffffff;/);
});


test("provider remote availability uses the theme-aware accessible helper color", () => {
  const profile = readFileSync("app/providers/[slug]/page.tsx", "utf8");
  assert.match(profile, /text-\[#58675e\]"><UiIcon name="globe"[^>]*\/>Remote services available across the supported U\.S\. marketplace/);
  assert.ok(contrast("58675e", "ffffff") >= 4.5);
  assert.ok(contrast("a6a6ad", "1b221e") >= 4.5);
});
