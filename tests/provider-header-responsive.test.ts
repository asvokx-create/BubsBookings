import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("provider dashboard header wraps admin, consumer switch, and notification controls on phones", () => {
  const source = readFileSync(new URL("../components/provider-dashboard.tsx", import.meta.url), "utf8");
  assert.match(source, /className="flex min-w-0 flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3">\{provider\?\.isAdmin[\s\S]*?<NotificationBell \/>/);
});
