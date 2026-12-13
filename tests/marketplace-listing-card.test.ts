import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import * as pricing from "../lib/service-pricing.ts";
import * as display from "../lib/marketplace-display.ts";

const require = createRequire(import.meta.url);
const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
type StubLink = { href: string; className?: string; children?: ReactNode; "aria-label"?: string };
const link = ({ href, className, children, "aria-label": label }: StubLink) => createElement("a", { href, className, "aria-label": label }, children);
const stubModules = {
  "next/image": ({ src, alt }: { src: string; alt: string }) => createElement("img", { src, alt }),
  "next/link": link,
  "@/components/listing-result-link": link,
  "@/components/favorite-button": ({ serviceTitle }: { serviceTitle: string }) => createElement("button", { type: "button", "aria-label": `Save ${serviceTitle}`, "aria-pressed": false }),
  "@/components/profile-avatar": () => createElement("span", { "aria-hidden": true }, "QA"),
  "@/components/service-category-icon": () => createElement("span", { "aria-hidden": true }, "Icon"),
  "@/components/ui-icon": ({ name }: { name: string }) => createElement("svg", { "aria-hidden": true, "data-icon": name }),
  "@/lib/marketplace-display": display,
  "@/lib/service-category-icons": { getServiceCategoryIconConfig: () => ({ icon: "garden", background: "fixture-garden" }) },
  "@/lib/service-pricing": pricing,
};
const result = { exports: {} };
const src = ts.transpileModule(read("components/service-listing-card.tsx"), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText;
new Function("module", "exports", "require", src)(result, result.exports, (name: keyof typeof stubModules) => stubModules[name] ?? require(name));
const Card = (result.exports as { default: ComponentType<Record<string, unknown>> }).default;
const sample = {
  id: "qa", slug: "quality-lawn", title: "Lawn Care", category: "Lawn & garden", provider: "Evergreen Lawn Care",
  providerSlug: "evergreen-lawn", providerProfileVisible: true, price: 30, pricingType: "FIXED", hourlyRateCents: null,
  deliveryType: "IN_PERSON", city: "Issaquah", state: "WA", distanceMiles: 0.005,
};
const render = (service: Record<string, unknown> = {}, marketplaceLayout = true) => renderToStaticMarkup(createElement(Card, {
  service: { ...sample, ...service }, marketplaceLayout, showCategoryCover: true, returnPath: "/?radius=25#nearby-listings",
}));

test("results opt in, and the refreshed image, title, provider and favorite remain distinct controls", () => {
  const markup = render({ imageUrls: ["/existing-provider-photo.png"] });
  assert.match(markup, /marketplace-listing-card/);
  assert.match(markup, /src="\/existing-provider-photo\.png"/);
  assert.match(markup, /<\/a><div class="premium-service-content">.*In person<\/span><\/div><button/);
  assert.match(markup, /<h3>Lawn Care<\/h3><\/a>/);
  assert.match(markup, /href="\/providers\/evergreen-lawn"/);
  assert.match(markup, /aria-label="Save Lawn Care" aria-pressed="false"/);
  assert.match(markup, /\/services\/quality-lawn\?from=/);
  assert.doesNotMatch(markup, /premium-listing-delivery/);
  assert.doesNotMatch(render({}, false), /class="[^"]*marketplace-listing-card/);
  assert.match(render({}, false), /premium-listing-delivery/);
  assert.match(read("app/page.tsx"), /premium-listing-grid marketplace-listing-grid[\s\S]*?showCategoryCover marketplaceLayout/);
  assert.doesNotMatch(read("app/account/page.tsx"), /marketplaceLayout/);
});

test("price modes, delivery, distance and honest review data survive the new layout", () => {
  assert.match(render(), /<span>From<\/span><strong>\$30<\/strong>/);
  assert.match(render(), /Issaquah, WA · Nearby/);
  const hourly = render({ deliveryType: "REMOTE", pricingType: "HOURLY", hourlyRateCents: 12500, providerAverageRating: 4.8, providerReviewCount: 7 });
  assert.match(hourly, /\$125\/hr<\/strong><span>tracked project/);
  assert.match(hourly, /Available online/);
  assert.match(hourly, /data-icon="globe"/);
  assert.match(hourly, /4\.8 out of 5 stars from 7 verified reviews/);
  assert.doesNotMatch(hourly, /<span>From<\/span>/);
  const quote = render({ deliveryType: "BOTH", pricingType: "QUOTE_ONLY", distanceMiles: 15 });
  assert.match(quote, /Local \+ online/);
  assert.match(quote, /Request a Quote<\/strong><span>custom pricing/);
  assert.match(quote, /15\.0 mi/);
  assert.doesNotMatch(quote, /<span>From<\/span>|verified reviews/);
  assert.match(quote, /data-cover-category="garden"/);
  assert.match(quote, /marketplace-cover-symbol" aria-hidden="true"/);
});
