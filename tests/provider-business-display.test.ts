import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { providerBusinessDisplay } from "../lib/provider-business-display.ts";

test("shared profiles group each unchanged listing under its own public business name", () => {
  const lawn = { id: "lawn", title: "Lawn mowing", provider: "Illustrative Lawn Care" };
  const detailing = { id: "detail", title: "Car wash", provider: "Example Auto Detail" };
  const cleaning = { id: "clean", title: "Interior detailing", provider: "example auto detail" };
  const result = providerBusinessDisplay("Illustrative Lawn Care", [lawn, detailing, cleaning]);
  assert.equal(result.isMultiBusiness, true);
  assert.equal(result.displayName, "Provider account");
  assert.equal(result.metadataName, "Illustrative Lawn Care and Example Auto Detail");
  assert.deepEqual(result.groups.map(({ name, services }) => ({ name, ids: services.map(s => s.id) })), [
    { name: "Illustrative Lawn Care", ids: ["lawn"] },
    { name: "Example Auto Detail", ids: ["detail", "clean"] },
  ]);
  assert.equal(result.groups[1].services[0], detailing);
  assert.equal(result.groups[1].services[1].provider, "example auto detail");
});

test("one-business and pre-launch profiles retain their existing name", () => {
  const solo = providerBusinessDisplay("Solo", [{ provider: "Solo" }, { provider: " Solo " }]);
  assert.equal(solo.isMultiBusiness, false);
  assert.equal(solo.displayName, "Solo");
  assert.equal(solo.groups.length, 1);
  assert.equal(providerBusinessDisplay("Pre-launch profile", []).displayName, "Pre-launch profile");
});

test("public profile cards preserve the listing label and scope account-wide evidence", () => {
  const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const profile = read("app/providers/[slug]/page.tsx");
  assert.match(profile, /businessDisplay\.groups\.map/);
  assert.match(profile, /\{group\.name\}/);
  assert.match(profile, /Businesses on this account/);
  assert.match(profile, /apply to the shared provider account, not to each business individually/);
  assert.match(profile, /providerAverageRating: businessDisplay\.isMultiBusiness \? null : averageRating/);
  assert.match(profile, /providerReviewCount: businessDisplay\.isMultiBusiness \? 0 : provider\.reviews\.length/);
  assert.doesNotMatch(profile, /provider: provider\.businessName/);
  assert.match(read("app/services/[slug]/page.tsx"), /View provider profile \(account-wide\)/);
  assert.match(read("app/companies/[slug]/page.tsx"), /View full provider profile \(account-wide\)/);
  const serviceQuery = read("lib/marketplace.ts").split("async function getServicesForProvider(")[1].split("export async function getFavoriteServices")[0];
  assert.match(serviceQuery, /s\.business_name, company\.slug AS company_slug/);
  assert.match(serviceQuery, /LEFT JOIN provider_companies company ON company\.id = s\.company_id AND company\.provider_id = p\.id AND company\.is_active = true/);
});
