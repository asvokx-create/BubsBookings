import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const component = readFileSync("components/favorite-button.tsx", "utf8");
const css = readFileSync("app/globals.css", "utf8");
const card = readFileSync("components/service-listing-card.tsx", "utf8");
const detail = readFileSync("app/services/[slug]/page.tsx", "utf8");

test("both listing surfaces share the same accessible vector favorite icon", () => {
  assert.match(card, /<FavoriteButton\b/);
  assert.match(detail, /<FavoriteButton\b/);
  assert.match(component, /aria-pressed=\{saved\}/);
  assert.match(component, /viewBox="0 0 24 24"/);
  assert.match(component, /fill=\{saved \? "currentColor" : "none"\}/);
  assert.doesNotMatch(component, /[♥♡]/u);
  assert.match(css, /\.listing-favorite-button > svg\s*\{[^}]*width: 1\.45rem;[^}]*height: 1\.45rem;/);
});

test("favorite surface remains white with distinguishable saved and unsaved colors in dark and light mode", () => {
  assert.match(css, /html\[data-theme="dark"\] \.listing-favorite-button\s*\{[^}]*background-color: #fff !important;[^}]*color: #153c2e !important;/);
  assert.match(css, /html\[data-theme="dark"\] \.listing-favorite-button\[aria-pressed="true"\]\s*\{[^}]*color: #ac3835 !important;/);
  assert.match(css, /html\[data-theme="dark"\] \.listing-favorite-button:not\(:disabled\):hover\s*\{[^}]*background-color: #fff !important;/);
  assert.match(css, /html\[data-theme="dark"\] \.listing-favorite-button:focus-visible\s*\{[^}]*outline: 2px solid #315846 !important;/);
  for (const hex of ["153c2e", "ac3835"]) {
    const rgb = hex.match(/.{2}/g)!.map((channel) => parseInt(channel, 16) / 255);
    const [r, g, b] = rgb.map((v) => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
    const contrast = 1.05 / (.2126 * r + .7152 * g + .0722 * b + .05);
    assert.ok(contrast >= 4.5, `#${hex} on white has contrast ${contrast}`);
  }
});
