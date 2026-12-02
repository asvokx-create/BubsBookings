import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("admin listings use a shrinkable single-column grid on narrow screens", () => {
  const dashboard = readFileSync(new URL("../components/admin-dashboard.tsx", import.meta.url), "utf8");
  const listingSection = dashboard.slice(
    dashboard.indexOf('{data && section === "listings"'),
    dashboard.indexOf('{data && section === "reviews"'),
  );
  assert.match(listingSection, /className="grid grid-cols-1 gap-4 xl:grid-cols-2"/);
  assert.match(listingSection, /key=\{listing\.id\} className="min-w-0 break-words /);
});
