import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(path, "utf8");
const luminance = (hex: string) => [0, 2, 4].map(i => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
  .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
const contrast = (a: string, b: string) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

test("request-page mobile header preserves its accessible home link and navigation", () => {
  const page = read("app/requests/page.tsx");
  const css = read("app/globals.css");
  assert.match(page, /narrow-mobile-header request-page-header/);
  assert.match(page, /aria-label="BubsBookings home" className="min-w-0"/);
  assert.match(page, /className="flex shrink-0 items-center gap-2"><AccountNav \/><MobileSiteNav \/>/);
  assert.match(css, /@media \(max-width: 420px\)\s*\{\s*\.request-page-header \.brand-wordmark-text \{ display: none; \}/);
  assert.match(css, /@media \(max-width: 340px\)\s*\{\s*\.narrow-mobile-header \.brand-wordmark-text \{ display: none; \}/);
});

test("request form labels and privacy guidance use readable theme-aware text", () => {
  const form = read("components/post-job-form.tsx");
  const page = read("app/requests/page.tsx");
  const date = read("components/date-picker.tsx");
  assert.doesNotMatch(form, /text-\[#(?:78877f|7a8981|718078)\]/);
  assert.match(form, /text-\[#58675e\]">\(optional\)/);
  assert.match(form, /text-\[#58675e\]">Provider responses, availability, prices, and bookings are not guaranteed\./);
  assert.match(date, /min-w-0 truncate text-\[#58675e\]/);
  assert.match(date, /selectedValue \? "min-w-0 truncate font-semibold text-\[#58675e\]"/);
  assert.match(date, /bg-\[#e5eddf\] text-\[#58675e\]"><UiIcon name="calendar"/);
  assert.equal((page.match(/aria-hidden="true" className="font-bold text-\[#34704a\]">✓<\/span>/g) ?? []).length, 3);
  for (const bg of ["ffffff", "faf9f5", "e5eddf"]) assert.ok(contrast("58675e", bg) >= 4.5, bg);
  assert.ok(contrast("a6a6ad", "1d1d20") >= 4.5);
  assert.ok(contrast("34704a", "f4f4ef") >= 4.5);
});
