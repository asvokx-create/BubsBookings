import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("birth date fields have room for labels at small screen widths", () => {
  const source = readFileSync("app/auth-form.tsx", "utf8");
  const fields = source.split("function DateOfBirthFields(")[1].split("function SocialButton(")[0];
  assert.ok(fields.includes("grid-cols-1 gap-2 min-[380px]:grid-cols-2"));
  assert.ok(fields.includes('ariaLabel="Birth month" className="min-[380px]:col-span-2 sm:col-span-1"'));
  assert.ok(fields.includes("sm:grid-cols-[minmax(0,1.25fr)_minmax(0,.8fr)_minmax(0,1fr)]"));
  for (const label of ["Birth month", "Birth day", "Birth year"]) {
    assert.ok(fields.includes('required={required} ariaLabel="' + label + '"'));
  }
});
