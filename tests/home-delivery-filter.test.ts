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

test("homepage search uses a full query row and aligns the second row without changing mobile controls",()=>{
  const styles=read("app","home-marketplace-preview.css");
  const component=read("components","home-service-search.tsx");
  assert.match(styles, /@media \(min-width: 640px\)[\s\S]*?\.home-search-input \{[\s\S]*?grid-column: 1 \/ -1;/);
  assert.match(styles, /@media \(min-width: 900px\)[\s\S]*?grid-template-columns: minmax\(0, 1fr\) minmax\(0, 2\.15fr\) minmax\(0, \.83fr\)/);
  assert.match(styles, /\.location-filter-city > summary,\s*\.marketplace-hero \.home-search-location \.location-filter-radius \{\s*min-height: 3\.5rem;/);
  assert.match(styles, /\.location-filter-city > summary \{ flex: 1; \}/);
  assert.match(styles, /\.home-search-delivery-desktop \.custom-select-trigger > span \{[\s\S]*?white-space: normal;/);
  assert.match(styles, /\.location-filter-city > summary > span \{[\s\S]*?white-space: normal;/);
  assert.match(styles, /\.home-search-submit \{\s*grid-column: auto;\s*align-self: stretch;/);
  assert.match(styles, /html\[data-theme="dark"\] \.marketplace-hero \.home-search-location \.location-filter-city > summary,[\s\S]*?background: #273d30;/);
  assert.match(styles, /outline-color: #eee25a !important;/);
  assert.match(component, /className="home-search-remote flex/);
  assert.match(component, /home-search-delivery-mobile/);
  assert.match(component, /autoSubmitLocation autoSubmitRadius/);
});
