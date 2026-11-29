import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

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
