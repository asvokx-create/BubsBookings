import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) => readFileSync(new URL(`../app/providers/join/${path}`, import.meta.url), "utf8");
const wizard = read("onboarding-form.tsx");

test("the three-step create-listing design retains the production sign-in gate", () => {
  const page = read("page.tsx");
  assert.match(page, /const session = isAuthConfigured\(\) \? await auth\.api\.getSession/);
  assert.match(page, /if \(session \|\| !isAuthConfigured\(\)\)/);
  assert.match(page, /<OnboardingForm plan=\{requestedPlan === "pro" \? "pro" : "starter"\} returnPath=\{returnPath\}/);
  assert.match(page, /ProviderSignupButton href=\{signupHref\}/);
  assert.match(wizard, /\["Company", "Service details", "Availability"\]/);
});

test("draft picture selection stays local through step navigation until a listing is created", () => {
  assert.match(wizard, /if \(step < 3\)[\s\S]*setStep\(step \+ 1\);\s*return;/);
  assert.match(wizard, /body: JSON\.stringify\(\{ business[\s\S]*acceptedProviderAgreement \}\)/);
  assert.match(wizard, /if \(photos.length > 0 && result.serviceId\)/);
  assert.match(wizard, /URL\.revokeObjectURL\(preview\)/);
  assert.match(wizard, /addPhotos\(event\.dataTransfer\.files\)/);
  assert.match(wizard, /selected\.some\(\(file\)[\s\S]*file\.size > LISTING_IMAGE_MAX_BYTES/);
  assert.match(wizard, /photos\.length \+ selected\.length > 5/);
  assert.match(wizard, /photos\[0\]\.preview/);
});

test("preview represents actual draft fields and never shows a numeric quote or duration for tracked hourly", () => {
  assert.match(wizard, /service\.trim\(\) \|\| "Your service title"/);
  assert.match(wizard, /pricingType === "QUOTE_ONLY" \? <strong>Request a quote<\/strong>/);
  assert.match(wizard, /pricingType !== "HOURLY" && <span className=\{styles\.detail\}><UiIcon name="clock"/);
  assert.match(wizard, /deliveryType === "REMOTE" \? "Remote"/);
  assert.match(wizard, /before you go live/i);
  assert.match(wizard, /acceptedProviderAgreement.*onChange=/);
});
