import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const replacements = [
  [
    "app/auth-form.tsx",
    [
      "718078",
      "849189",
      "74837b",
      "89958f"
    ]
  ],
  [
    "components/custom-select.tsx",
    [
      "718078"
    ]
  ],
  [
    "app/guides/page.tsx",
    [
      "718078",
      "687b70",
      "7a8981"
    ]
  ],
  [
    "app/guides/[slug]/page.tsx",
    [
      "718078",
      "687b70",
      "7a8981",
      "6d8428"
    ]
  ],
  [
    "app/locations/page.tsx",
    [
      "687b70",
      "6b7b73"
    ]
  ],
  [
    "app/promise/page.tsx",
    [
      "718078",
      "61736a"
    ]
  ],
  [
    "app/disputes/page.tsx",
    [
      "687970"
    ]
  ],
  [
    "app/partners/page.tsx",
    [
      "718078",
      "64786d",
      "63756b"
    ]
  ],
  [
    "app/about/page.tsx",
    [
      "718078",
      "60766a"
    ]
  ]
] as const;

const luminance = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((a, b) => b - a);
  return (x + 0.05) / (y + 0.05);
};

test("public helper text and selection placeholders use readable light-theme colors", () => {
  for (const [path, tokens] of replacements) {
    const source = readFileSync(path, "utf8");
    for (const token of tokens) {
      assert.ok(!source.includes(`text-[#${token}]`), `${path}: original low-contrast color ${token}`);
      assert.ok(source.includes(`text-[#${token === "6d8428" ? "526a1e" : "58675e"}]`), path);
    }
  }
  for (const background of ["ffffff", "f8f8f4", "e7eee2", "f2f4ee", "e6eee2", "e6eee1", "faf9f5"]) {
    assert.ok(contrast("58675e", background) >= 4.5, background);
  }
  assert.ok(contrast("526a1e", "ffffff") >= 4.5);
});

test("legal helper contrast is corrected with light-only selectors, without editing legal documents", () => {
  const css = readFileSync("app/globals.css", "utf8");
  assert.ok(css.includes('html:not([data-theme="dark"]) .legal-toc > p,'));
  assert.ok(css.includes('html:not([data-theme="dark"]) nav[aria-label="Additional legal policies"] + p {'));
  assert.match(css, /nav\[aria-label="Additional legal policies"\] \+ p\s*\{\s*color:\s*#58675e;/);
});

test("dark appearance still maps muted green utility text to the readable theme token", () => {
  const css = readFileSync("app/globals.css", "utf8");
  assert.ok(css.includes('[class^="text-[#5"], [class*=" text-[#5"]'));
  assert.match(css, /--text-muted:\s*#a6a6ad/);
  assert.ok(contrast("a6a6ad", "1d1d20") >= 4.5);
});
