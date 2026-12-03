import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

test("customer, provider, and admin presentation uses vector icons rather than native pictographic glyphs", () => {
  const targets = [
    ["app/locations/page.tsx", "📍", /<UiIcon name="map-pin"/],
    ["app/admin/listings/[serviceId]/page.tsx", "🌐|📍", /<UiIcon name=\{listing.delivery_type === "IN_PERSON" \? "map-pin" : "globe"\}/],
    ["app/promise/page.tsx", "☂", /<UiIcon name="shield"/],
    ["app/provider/services/[serviceId]/edit/listing-editor.tsx", "⚠", /<UiIcon name="alert"/],
    ["app/services/[slug]/booking-card.tsx", "🔒", /<UiIcon name="lock"/],
    ["components/billing-panel.tsx", "💳", /<UiIcon name=\{payoutReady \? "check" : "card"\}/],
    ["components/customer-payments.tsx", "💳", /<UiIcon name="card"/],
    ["components/messaging-center.tsx", "💬|✉", /<UiIcon name="messages"/],
    ["components/booking-details.tsx", "☂|✉", /<UiIcon name="shield"/],
    ["app/account/settings/settings-form.tsx", "☀|◐|◑", /<UiIcon name=\{theme === "light" \? "sun" : theme === "dark" \? "moon" : "monitor"\}/],
  ] as const;
  for (const [path, nativeGlyph, vector] of targets) {
    const source = read(path);
    assert.doesNotMatch(source, new RegExp(nativeGlyph, "u"), path);
    assert.match(source, vector, path);
  }
});

test("vector icons are decorative; appearance options remain named pressed buttons", () => {
  assert.match(read("components/ui-icon.tsx"), /<svg aria-hidden="true" viewBox="0 0 24 24"/);
  const settings = read("app/account/settings/settings-form.tsx");
  assert.match(settings, /aria-pressed=\{settings.theme === theme\}/);
  assert.match(settings, /<span>\{theme === "light" \? "Light" : theme === "dark" \? "Dark" : "System"\}<\/span>/);
  assert.match(settings, /settings-theme-option flex min-w-0 flex-col items-center justify-center gap-1/);
});
