import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (name: string) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const css = read("app/sitewide-marketplace-theme.css");

test("the shared page theme uses the approved homepage palette in both modes", () => {
  const home = read("app/home-marketplace-preview.css");
  const layouts = read("app/layout.tsx");
  assert.match(layouts, /import "\.\/globals\.css";\s*import "\.\/sitewide-marketplace-theme\.css";/);
  assert.match(layouts, /className="sitewide-v2 h-full antialiased"/);
  for (const key of ["oat", "paper", "ink", "muted", "line"] as const) {
    const source = key === "line" ? "border" : key;
    const values = [...home.matchAll(new RegExp(`--v2-${source}: (#(?:[0-9a-f]{6}));`, "g"))].map((m) => m[1]);
    assert.equal(values.length, 2, key);
    for (const value of values) assert.match(css, new RegExp(`--site-${key}: ${value};`));
  }
});

test("existing homepage and workflow states do not get visual overrides", () => {
  assert.match(css, /main:not\(\.home-v2\) \{[^}]*background-color: var\(--site-oat\)/);
  assert.doesNotMatch(css, /\b(?:display|position|width|opacity|pointer-events):\s*[^;]+!important/);
  assert.doesNotMatch(css, /--(?:error|success|warning|info|focus-ring):/);
  assert.match(css, /\.admin-nav-shell \[aria-current="page"\][^}]*--site-sage/);
  assert.match(css, /table thead \{[^}]*--site-sage[^}]*--site-moss/);
});


test("oat public heroes and dark activation status pair fill and legible ink", () => {
  assert.match(css, /\.pricing-page \.pricing-hero > div > p \{[^}]*color: var\(--site-muted\) !important;/);
  assert.match(css, /#activation-checklist > div > span \{[^}]*background: var\(--site-sage\)[^}]*color: var\(--site-moss\)/);
});
