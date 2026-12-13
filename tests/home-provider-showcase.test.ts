import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("provider preview uses the real dashboard labels and clearly illustrative activity", () => {
  const preview = read("components/home-provider-showcase.tsx");
  const dashboard = read("components/provider-dashboard.tsx");
  for (const label of ["Paid out this month", "Upcoming jobs", "New requests", "Average rating", "Latest requests", "Quick actions", "What would you like to manage?"]) {
    assert.ok(preview.includes(label), label);
    assert.ok(dashboard.includes(label), `${label} is real dashboard copy`);
  }
  assert.doesNotMatch(preview, /premium-phone|premium-laptop|premium-qr|Good morning|Today&apos;s schedule|Christian|John Doe/);
  assert.match(preview, /Sample dashboard · illustrative earnings, reviews, and bookings/);
  assert.match(preview, /The numbers and bookings are fictional/);
  assert.match(preview, /\$1,250/);
  assert.match(preview, /4\.9 \/ 5/);
});

test("preview is an explained noninteractive figure, not inaccessible fake controls", () => {
  const preview = read("components/home-provider-showcase.tsx");
  assert.match(preview, /<figure/);
  assert.match(preview, /role="img" aria-label="Sample provider dashboard/);
  assert.match(preview, /<div aria-hidden="true">/);
  assert.match(preview, /<figcaption>/);
  assert.doesNotMatch(preview, /<(?:button|a|input|nav)\b|tabIndex|onClick/);
  const css = read("components/home-provider-showcase.module.css");
  assert.match(css, /@media \(max-width:639px\)/);
  assert.match(css, /grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.doesNotMatch(css, /position:\s*absolute|height:\s*[0-9]+px/);
});
