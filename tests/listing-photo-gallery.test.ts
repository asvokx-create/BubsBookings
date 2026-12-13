import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("fallback category artwork stays positioned inside the listing gallery", () => {
  const source = readFileSync(new URL("../components/listing-photo-gallery.tsx", import.meta.url), "utf8");

  assert.match(source, /className="!absolute bottom-8 right-10/);
});

test("Videography details reuse the existing category icon and contours only when photos are missing", () => {
  const source = readFileSync(new URL("../components/listing-photo-gallery.tsx", import.meta.url), "utf8");
  const fallback = source.slice(source.indexOf("if (!images.length) {", source.indexOf("const useVideographyCover")), source.indexOf("const selectedImage ="));
  assert.match(fallback, /useVideographyCover \? \([\s\S]*?listing-card-contours\.svg[\s\S]*?<ServiceCategoryIcon category="Videography"/);
  assert.doesNotMatch(source, /listing-category-videography\.svg|listing-category-minimal/);
  assert.match(source, /const selectedImage = images\[selectedIndex\]/);
});
