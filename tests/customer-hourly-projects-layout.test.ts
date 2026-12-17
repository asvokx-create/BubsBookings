import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("customer projects use the new header and valid destinations for listings and prepaid bookings", () => {
  const route = source("app/account/projects/page.tsx");
  const view = source("components/hourly-projects.tsx");
  assert.match(route, /<PublicSiteHeader activePath="\/account\/projects" showSearch=\{false\}/);
  assert.match(route, /<HourlyProjectList mode="customer"/);
  assert.match(view, /if \(mode === "customer"\) \{[\s\S]*?href="\/services\?hourly=1"[\s\S]*?Find an hourly service/);
  assert.match(view, /href="\/account#my-bookings">View bookings/);
  assert.match(source("app/account/page.tsx"), /id="my-bookings"[\s\S]*?CustomerAccountNavigation/);
  assert.match(source("app/account/customer-account-navigation.tsx"), /href="\/account#my-bookings"[^>]*><UiIcon name="bookings" \/>My bookings/);
  assert.match(view, /projects\?\.length === 0 && !error/);
});

test("the hourly CTA filters actual service pricing before any result limit", () => {
  const home = source("app/page.tsx");
  assert.match(home, /const hourlyOnly = getParam\(params\.hourly\) === "1"/);
  assert.match(home, /getServices\(\{[\s\S]*?input\.hourlyOnly \? \{ hourlyOnly: true \}/);
  assert.match(home, /overrides\.hourlyOnly \?\? hourlyOnly\) next\.set\("hourly", "1"\)/);
  assert.match(home, /aria-label="Remove hourly services filter"/);
  assert.match(source("components/home-service-search.tsx"), /hourlyOnly && <input type="hidden" name="hourly" value="1"/);
  const serviceQuery = source("lib/marketplace.ts").split("export async function getServices", 2)[1];
  assert.ok(serviceQuery.indexOf("if (options.hourlyOnly) conditions.push") < serviceQuery.indexOf("const limitClause"));
  assert.match(serviceQuery, /if \(options\.hourlyOnly\) conditions\.push\("s\.pricing_type = 'HOURLY'"\)/);
});
