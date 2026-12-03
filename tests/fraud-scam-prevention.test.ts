import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

test("fraud prevention has support, payments, privacy and legal navigation", () => {
  const page = read("app/fraud-scam-prevention/page.tsx");
  assert.match(page, /pathname: "\/fraud-scam-prevention"/);
  assert.match(page, /<LegalPage[^>]*title="Fraud & Scam Prevention"/);
  for (const href of ["/support", "/disputes", "/privacy", "/terms", "/provider-agreement", "/provider-safety", "/ai-transparency", "/payment-billing", "/cancellations-refunds"]) {
    assert.ok(page.includes('href="' + href + '"'), href);
  }
  assert.match(read("app/privacy/page.tsx"), /pathname: "\/privacy"/);
  assert.match(read("components/site-footer.tsx"), /\["Fraud & scam prevention", "\/fraud-scam-prevention"\]/);
  assert.match(read("components/site-footer.tsx"), /const legalLinks = \[[\s\S]*?\["Fraud & scam prevention", "\/fraud-scam-prevention"\]/);
  const current = read("components/legal-policy-current.tsx");
  assert.match(current, /policyPaths = new Set\([^\n]*"\/fraud-scam-prevention"/);
  assert.match(current, /!nav\.querySelector\('a\[href="\/fraud-scam-prevention"\]'\)/);
  assert.match(current, /nav\.append\(link\)/);
  assert.ok(read("app/sitemap.ts").includes('"/fraud-scam-prevention"'));
});

test("fraud prevention preserves safety limits and payment review terms", () => {
  const page = read("app/fraud-scam-prevention/page.tsx");
  assert.match(page, /no marketplace can prevent every scam/);
  assert.match(page, /48-hour review period after the provider marks work complete/);
  assert.match(page, /payout review starts after payment is confirmed/);
  assert.match(page, /not proof of misconduct/);
  assert.match(page, /contact your financial institution promptly/);
});
