import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("company and provider profile headers reserve space for signed-in mobile controls", () => {
  for (const path of ["app/companies/[slug]/page.tsx", "app/providers/[slug]/page.tsx"]) {
    const source = readFileSync(path, "utf8");
    const header = source.match(/<header className="[^"]*"[^>]*>[^\n]*?<\/header>/)?.[0];
    assert.ok(header, path);
    assert.match(header, /className="public-profile-narrow-header\b/);
    assert.match(header, /<Link href="\/" aria-label="BubsBookings home" className="[^"]*min-w-0[^"]*"><BrandLockup compact \/><\/Link>/);
    assert.match(header, /<div className="flex shrink-0 items-center gap-2"><MobileSiteNav \/><AccountNav \/><\/div>/);
  }
});

test("only public profile wordmarks disappear at the narrow-phone breakpoint", () => {
  const css = readFileSync("app/globals.css", "utf8");
  assert.match(css, /@media \(max-width: 360px\)\s*\{\s*\.public-profile-narrow-header \.brand-wordmark-text \{ display: none; \}\s*\}/);
  const brand = readFileSync("components/brand-lockup.tsx", "utf8");
  assert.match(brand, /<span role="img" aria-label="BubsBookings"/);
  assert.match(brand, /<BrandMark priority=\{priority\}/);
});
