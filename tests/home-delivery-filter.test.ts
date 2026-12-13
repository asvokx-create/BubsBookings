import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read=(...parts:string[])=>readFileSync(new URL(`../${parts.join("/")}`,import.meta.url),"utf8");

test("homepage delivery filter uses an accessible custom listbox instead of OS select chrome",()=>{
  const component=read("components","home-service-search.tsx");
  const customSelect=read("components","custom-select.tsx");
  const styles=read("app","globals.css");
  assert.match(component,/home-search-delivery-select/);
  assert.match(component,/<CustomSelect ariaLabel="Service delivery type"/);
  assert.doesNotMatch(component,/<select[^>]*aria-label="Service delivery type"/);
  assert.match(customSelect,/aria-haspopup="listbox"/);
  assert.match(customSelect,/role="listbox"/);
  assert.match(customSelect,/role="option"/);
  assert.match(customSelect,/event\.key === "ArrowDown"/);
  assert.match(customSelect,/event\.key === "Escape"/);
  assert.match(styles,/\.home-search-delivery-select[\s\S]*?background: transparent !important/);
  assert.match(styles,/\.home-search-delivery:focus-within/);
  assert.match(styles,/html\[data-theme="dark"\] \.home-search-delivery/);
});

test("desktop search bar uses the available hero width without crowding its controls",()=>{
  const component=read("components","home-service-search.tsx");
  assert.match(component,/w-full max-w-6xl/);
  assert.match(component,/px-3\.5 py-2\.5/);
  assert.match(component,/xl:min-w-\[360px\]/);
  assert.match(component,/xl:min-w-\[220px\]/);
  assert.match(component,/xl:min-w-\[365px\]/);
  assert.doesNotMatch(component,/home-search-bar[^\n]*max-w-5xl/);
});

test("homepage marketplace eyebrow blends into the hero background",()=>{
  const styles=read("app","globals.css");
  assert.match(styles,/html:not\(\[data-theme="dark"\]\) \.home-hero-eyebrow,[\s\S]*?html\[data-theme="dark"\] \.home-hero-eyebrow[\s\S]*?background: transparent !important/);
});

test("delivery filter uses matching icons for any, in-person, and remote modes",()=>{
  const component=read("components","home-service-search.tsx");
  assert.match(component,/function DeliveryIcon/);
  assert.match(component,/delivery === "IN_PERSON"/);
  assert.match(component,/delivery === "REMOTE"/);
  assert.doesNotMatch(component,/>◉</);
});

test("homepage search keeps a full desktop query row above the filters", () => {
  const styles = read("app", "home-marketplace-preview.css");
  const component = read("components", "home-service-search.tsx");
  assert.match(styles, /\.home-v2 \.home-search-input \{\s*grid-column: 1 \/ -1;/);
  assert.match(styles, /\.home-v2 \.premium-search-dock \.home-search-bar\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 2\.1fr\) minmax\(0, 1fr\)/);
  assert.match(styles, /\(max-width: 767px\)[\s\S]*?\.home-search-location \.location-filter-city \{\s*grid-column: 1 \/ -1;/);
  assert.match(component, /autoSubmitLocation autoSubmitRadius/);
  assert.match(component, /delivery !== "REMOTE"[\s\S]*?<LocationFilter[\s\S]*?\)\s*:\s*\([\s\S]*?Search without a distance limit/);
});

test("homepage search uses one readable control surface in each theme, including remote", () => {
  const styles = read("app", "home-marketplace-preview.css");
  const light = styles.match(/^\.home-v2 \{([^}]+)\}/m)?.[1] ?? "";
  const dark = styles.match(/^html\[data-theme="dark"\] \.home-v2 \{([^}]+)\}/m)?.[1] ?? "";
  for (const palette of [light, dark]) {
    assert.match(palette, /--v2-paper:/);
    assert.match(palette, /--v2-ink:/);
    assert.match(palette, /--v2-border:/);
    assert.match(palette, /--v2-focus:/);
  }
  assert.notEqual(light.match(/--v2-paper: ([^;]+)/)?.[1], dark.match(/--v2-paper: ([^;]+)/)?.[1]);
  assert.match(styles, /\.home-v2 \.home-search-bar :is\([^)]*\.home-search-remote[^)]*\) \{\s*background: var\(--v2-paper\) !important;\s*color: var\(--v2-ink\) !important;/);
  assert.match(styles, /\):focus-within \{\s*outline: 2px solid var\(--v2-focus\);/);
});
