import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { getGuide, GUIDES, prioritizeProviderPlanGuide, PROVIDER_PLAN_GUIDE_SLUG } from "../lib/guides.ts";

test("guides and homepage explain current marketplace, partner, and payout behavior", async () => {
  const [guides, indexPage, articlePage, homePage] = await Promise.all([
    readFile(new URL("../lib/guides.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/guides/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/guides/[slug]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/site-footer.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(guides, /creator-partner-earnings-tracking-and-payouts/);
  assert.match(guides, /A click or signup does not create earnings/);
  assert.match(guides, /eligible BubsBookings revenue, not the provider’s gross service price/);
  assert.match(guides, /Do not promise a particular amount, rate, or payout date/);
  assert.match(guides, /protected amount is based on recorded unpaid affiliate obligations/);
  assert.match(guides, /A marketplace request is matched by category and delivery type/);
  assert.match(guides, /a private street address is never needed for remote work/);
  assert.match(guides, /This process is not an escrow, trust, deposit, or bank account/);
  assert.match(indexPage, /audienceValue === "partners"/);
  assert.match(indexPage, /For partners/);
  assert.match(articlePage, /href="\/partner-agreement"/);
  assert.match(articlePage, /current legal policies control/);
  assert.match(homePage, /Partner Program/);
  assert.match(homePage, /\["Partner Program", "\/partners"\]/);
});

test("provider guides distinguish optional hourly estimates from approved tracked billing", async () => {
  const guides = await readFile(new URL("../lib/guides.ts", import.meta.url), "utf8");
  const start = guides.split('slug: "provider-getting-started-guide"')[1].split('slug: "how-provider-booking-requests-and-quotes-work"')[0];
  const bookings = guides.split('slug: "how-provider-booking-requests-and-quotes-work"')[1].split('slug: "provider-payments-fees-and-payouts-explained"')[0];
  assert.match(start, /labor-cost preview are optional, not a minimum purchase or billing limit/);
  assert.match(bookings, /separate maximum work-time limit/);
  assert.match(bookings, /rounded up once to the next minute/);
  assert.match(bookings, /Starting the timer does not charge/);
  assert.match(bookings, /48-hour payout review begins only after payment is confirmed/);
  assert.match(bookings, /Complete fixed-price or legacy prepaid bookings/);
});

test("payment guide and acquisition page distinguish prepaid and tracked project payment timing", async () => {
  const [guides, acquisition, article] = await Promise.all([
    readFile(new URL("../lib/guides.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/providers/join/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/guides/[slug]/page.tsx", import.meta.url), "utf8"),
  ]);
  const payments = guides.split('slug: "provider-payments-fees-and-payouts-explained"')[1].split('slug: "provider-availability-calendar-and-service-locations"')[0];
  assert.match(payments, /fixed-price and legacy prepaid bookings/);
  assert.match(payments, /submit one final timesheet, and wait for the customer to approve it before payment/);
  assert.match(payments, /provider booking fee and cap apply once per project/);
  assert.match(payments, /48-hour review starts after work is marked complete; for new tracked hourly projects, it starts only after confirmed payment/);
  assert.match(acquisition, /tracked hourly projects use an approved work limit and are paid through Stripe after final timesheet approval/);
  assert.match(acquisition, /review starts only after confirmed payment/);
  assert.match(article, /href="\/payment-billing"/);
});


test("tracked hourly customer guide is discoverable and matches the actual request and payment workflow", async () => {
  const slug = "how-tracked-hourly-bookings-work";
  const guide = getGuide(slug);
  assert.ok(guide);
  assert.equal(guide.category, "Booking tips");
  assert.equal(guide.ctaHref, "/account/projects");
  assert.equal(GUIDES.filter((item) => item.slug === slug).length, 1);
  assert.equal(new Set(GUIDES.map((item) => item.slug)).size, GUIDES.length);
  assert.equal(GUIDES.filter((item) => item.category !== "Provider growth" && item.category !== "Partner program").length, 10);
  assert.equal(GUIDES.filter((item) => item.category === "Provider growth").length, 11);
  assert.equal(GUIDES.filter((item) => item.category === "Partner program").length, 3);
  const copy = guide.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(copy, /optional and nonbinding/);
  assert.match(copy, /Maximum approved work time fields/);
  assert.match(copy, /hours and\/or minutes/);
  assert.match(copy, /not prepaid hours/);
  assert.match(copy, /cannot bill above your approved limit/);
  assert.match(copy, /rounded up once to the next whole minute/);
  assert.match(copy, /one final timesheet/);
  assert.match(copy, /correction request on the project before approving/);
  assert.match(copy, /approve the timesheet to lock it and open Stripe Checkout/);
  assert.match(copy, /does not authorize an automatic charge/);
  assert.match(copy, /labor is \$75 and the final total is \$77\.99/);
  assert.match(copy, /one \$2\.99 BubsBookings customer service fee/);
  assert.match(copy, /existing prepaid bookings keep their original recorded terms/);
  const [request, project, index, article, sitemap, policy] = await Promise.all([
    readFile(new URL("../components/hourly-project-request.tsx", import.meta.url), "utf8"),
    readFile(new URL("../components/hourly-projects.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/guides/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/guides/[slug]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/sitemap.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/payment-billing/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(request, /Maximum approved work time/);
  assert.match(request, /Hours<input/);
  assert.match(request, /Minutes<input/);
  assert.match(request, /No upfront payment or automatic charges/);
  assert.match(project, /Approve increased limit/);
  assert.match(project, /Need a correction\?/);
  assert.match(project, /Approval locks the timesheet and opens secure payment/);
  assert.match(policy, /customer reviews one final timesheet and pays only after approval/);
  assert.match(index, /customerGuides = GUIDES.filter/);
  assert.match(index, /audience === "customers" \? customerGuides/);
  assert.match(article, /generateStaticParams\(\) \{ return GUIDES\.map/);
  assert.match(article, /"how-tracked-hourly-bookings-work"\]\.includes\(guide\.slug\).*href="\/payment-billing"/);
  assert.match(sitemap, /GUIDES\.map\(\(guide\) => \(\{ url: `\$\{baseUrl\}\/guides\/\$\{guide\.slug\}`/);
});

test("provider getting-started guide describes marketplace location and separate age and payout checks accurately", async () => {
  const guide = getGuide("provider-getting-started-guide");
  assert.ok(guide);
  const copy = guide.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(copy, /services and users in the United States/);
  assert.match(copy, /remote services within the supported U\.S\. marketplace/);
  assert.match(copy, /at least 18/);
  assert.match(copy, /accurate general U\.S\. account location with city, state, and ZIP code/);
  assert.match(copy, /are not citizenship checks/);
  assert.match(copy, /account age confirmation is separate from the provider age check/);
  assert.match(copy, /Stripe-hosted document check establishing that you are at least 18/);
  assert.match(copy, /documented age-eligibility pass.*independent adult eligibility review/);
  assert.match(copy, /An admin pass is not a Stripe Identity result and does not waive the separate Stripe Connect payout requirements/);
  assert.match(copy, /does not receive or store those documents or store your full date of birth/);
  const [terms, agreement, safety, location, article] = await Promise.all([
    readFile(new URL("../app/terms/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/provider-agreement/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/provider-safety/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/account-location.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/guides/[slug]/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(terms, /intended for services and users in the United States/);
  assert.match(agreement, /Stripe-hosted document check establishing that you are at least 18/);
  assert.match(agreement, /An admin pass is not a Stripe Identity result and does not waive Stripe Connect requirements/);
  assert.match(safety, /does not store the full date of birth or receive or store identity documents/);
  assert.match(location, /currently supports account locations in the United States/);
  assert.match(article, /guide\.slug === "provider-getting-started-guide".*href="\/provider-safety"/);
});

test("Starter vs. Pro is first for eligible audiences without changing other guides", () => {
  for (const guides of [GUIDES, GUIDES.filter((guide) => guide.category === "Provider growth")]) {
    const prioritized = prioritizeProviderPlanGuide(guides);
    assert.equal(prioritized[0].slug, PROVIDER_PLAN_GUIDE_SLUG);
    assert.equal(prioritized.length, guides.length);
    assert.deepEqual(prioritized.slice(1), guides.filter((guide) => guide.slug !== PROVIDER_PLAN_GUIDE_SLUG));
  }
  for (const guides of [GUIDES.filter((guide) => guide.category === "Partner program"), GUIDES.filter((guide) => !["Partner program", "Provider growth"].includes(guide.category))]) {
    assert.deepEqual(prioritizeProviderPlanGuide(guides), guides);
  }
});

test("the plan guide explains the price example, seat costs, and where to compare plans", () => {
  const guide = getGuide(PROVIDER_PLAN_GUIDE_SLUG);
  assert.ok(guide);
  assert.equal(guide.ctaHref, "/pricing");
  const copy = guide.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(copy, /three total team seats|3 seats total, counting the owner/);
  assert.match(copy, /extra employee seat costs \$0\.50 per month/);
  assert.match(copy, /complete two paid bookings of \$150\.00 each in one month/);
  assert.match(copy, /Starter costs \$30\.00 in booking fees/);
  assert.match(copy, /Pro costs \$27\.99 including its \$9\.99 monthly subscription/);
  assert.match(copy, /excludes Stripe processing, extra team seats, and the separate customer service fee/);
});

test("new partner guides are discoverable and give practical, disclosed next steps", () => {
  const first = getGuide("get-your-first-bubsbookings-provider-referral");
  const share = getGuide("share-your-bubsbookings-partner-link-without-spam");
  assert.ok(first && share);
  assert.equal(first.category, "Partner program");
  assert.equal(share.category, "Partner program");
  assert.equal(first.ctaHref, "/affiliate");
  assert.equal(share.ctaHref, "/partner-agreement");
  const referral = first.sections.flatMap((section) => section.paragraphs).join(" ");
  const sharing = share.sections.flatMap((section) => section.paragraphs).join(" ");
  assert.match(referral, /partner status is active/);
  assert.match(referral, /may earn a commission[\s\S]*?\[your referral link\]/);
  assert.match(referral, /click or signup isn't a payable referral/);
  assert.match(sharing, /community allows referral links/);
  assert.match(sharing, /before the link/);
  assert.match(sharing, /in the video, not just the caption/);
  assert.match(sharing, /mass unsolicited DMs/);
  assert.match(sharing, /sender information and opt-outs/);
});
