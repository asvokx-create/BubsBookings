import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const form = readFileSync("app/two-factor/two-factor-form.tsx", "utf8");
const css = readFileSync("app/two-factor/two-factor.module.css", "utf8");

test("six visual cells share a single labelled authenticator field", () => {
  assert.equal((form.match(/id="two-factor-code"/g) ?? []).length, 1);
  assert.match(form, /htmlFor="two-factor-code"/);
  assert.match(form, /const digits = 6;/);
  assert.match(form, /aria-hidden="true">\s*\{Array.from\(\{ length: digits \}/);
  assert.match(form, /autoComplete=\{authenticator \? "one-time-code" : "off"\}/);
  assert.match(form, /inputMode=\{authenticator \? "numeric" : "text"\}/);
  assert.match(form, /pattern=\{authenticator \? "\[0-9\]\{6\}" : undefined\}/);
  assert.match(css, /grid-template-columns: repeat\(6, minmax\(0, 1fr\)\)/);
});

test("verification continues through the existing endpoints and remembering a device is opt-in", () => {
  assert.match(form, /const \[trustDevice, setTrustDevice\] = useState\(false\)/);
  assert.match(form, /verifyTotp\(\{ code, trustDevice \}\)/);
  assert.match(form, /verifyBackupCode\(\{ code: code\.trim\(\), trustDevice, disableSession: false \}\)/);
  assert.match(form, /if \(!ready \|\| submission\.current\) return;/);
  assert.match(form, /role="alert"/);
  assert.match(form, /router\.push\(redirectTo\)/);
});
