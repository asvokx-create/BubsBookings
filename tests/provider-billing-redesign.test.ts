import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("billing keeps desktop and mobile dashboard navigation without changing access gates", () => {
  const dashboard = read("components/provider-dashboard.tsx");
  const panel = read("components/billing-panel.tsx");
  assert.doesNotMatch(dashboard, /showBillingStandalone/);
  assert.match(dashboard, /<div className="dashboard-shell dashboard-container[^"]*">\s*<aside className="dashboard-sidebar hidden lg:block">/);
  assert.match(dashboard, /<div className="dashboard-content min-w-0 lg:col-start-2">\s*<nav aria-label="Provider dashboard sections" className="mb-6 lg:hidden">/);
  assert.match(dashboard, /section !== "billing" && provider && !isWorker && <ProviderActivationChecklist/);
  assert.match(dashboard, /section === "billing" && !isWorker && \(provider \? <BillingPanel plan=\{provider\.plan\}/);
  assert.match(dashboard, /Owner-only company area/);
  assert.match(panel, /<Link href="\/provider\/dashboard" className="provider-billing-back"/);
  assert.match(panel, /<Link href="\/pricing"/);
});

test("the provider layout distinguishes Stripe mode, payout eligibility and tax setup", () => {
  const panel = read("components/billing-panel.tsx");
  assert.match(panel, /!status\.configured \? "Payments unavailable" : status\.mode === "live" \? "Live payments" : "Test mode"/);
  assert.match(panel, /status\?\.connect\.state === "ready" && providerAgeVerified/);
  assert.match(panel, /status\?\.connect\.taxReportingStatus === "active"/);
  assert.match(panel, /openStripe\("\/api\/stripe\/tax-documents", \{ action: taxReportingReady \? "dashboard" : "setup" \}\)/);
  assert.match(panel, /complimentaryProActive \? 0 : current\.monthlyPrice/);
  assert.match(panel, /PLAN_ENTITLEMENTS\[plan\]/);
});

test("billing design uses its own readable dark palette and collapsible card grid", () => {
  const css = read("components/provider-billing-panel.css");
  assert.match(css, /html\[data-theme="dark"\] \.provider-billing/);
  assert.match(css, /repeat\(auto-fit, minmax\(min\(100%, 22rem\), 1fr\)\)/);
  assert.match(css, /\.provider-billing \.provider-billing-plan/);
  assert.match(css, /\.provider-billing \.provider-billing-button:focus-visible/);
});

test("the payout actions share styling and wrap without changing the Stripe controls", () => {
  const panel = read("components/billing-panel.tsx");
  const css = read("components/provider-billing-panel.css");
  const actions = panel.slice(panel.indexOf('className="provider-billing-payout-actions"'), panel.indexOf('<section className="provider-billing-card provider-billing-tax"'));
  assert.match(actions, /data-paired=\{!providerAgeVerified\}/);
  assert.equal((actions.match(/className="provider-billing-button provider-billing-button--green"/g) ?? []).length, 2);
  assert.match(actions, /!providerAgeVerified && <button[\s\S]*?openStripe\("\/api\/stripe\/provider-age-verification"\)/);
  assert.match(actions, /status\.ageVerification\.status === "pending"\} aria-busy/);
  assert.match(actions, /disabled=\{Boolean\(working\) \|\| status\?\.configured === false\} onClick=\{\(\) => void openStripe\("\/api\/stripe\/connect"\)\}/);
  assert.match(css, /\.provider-billing-payout-actions\[data-paired="true"\] \{[\s\S]*?repeat\(auto-fit, minmax\(min\(100%, 10rem\), 1fr\)\)[\s\S]*?gap: \.6rem;/);
});
