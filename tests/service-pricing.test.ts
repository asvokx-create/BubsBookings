import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calculateHourlyBasePriceCents, calculateServiceBasePriceCents, hourlyDurationOptions, validateHourlyDuration, formatServicePrice, type HourlyPricingConfig } from "../lib/service-pricing.ts";
import { calculateCommerceSelection, type CouponRule, type ServiceAddOn } from "../lib/service-commerce.ts";
import { calculateBookingFinancialSnapshot, providerNetAfterServiceRefund } from "../lib/booking-financials.ts";

const hourly = (overrides: Partial<HourlyPricingConfig> = {}): HourlyPricingConfig => ({
  pricingType: "HOURLY", hourlyRateCents: 5_000, minimumDurationMinutes: 120,
  maximumDurationMinutes: 480, billingIncrementMinutes: 30, defaultDurationMinutes: 120, ...overrides,
});

test("hourly money uses exact cent calculations", () => {
  assert.equal(calculateHourlyBasePriceCents(5_000, 120), 10_000);
  assert.equal(calculateHourlyBasePriceCents(5_000, 150), 12_500);
  assert.equal(calculateHourlyBasePriceCents(7_500, 30), 3_750);
  assert.equal(calculateHourlyBasePriceCents(9_900, 15), 2_475);
  assert.equal(calculateHourlyBasePriceCents(7_000, 210), 24_500);
});

test("hourly duration enforces minimum, maximum, and increment", () => {
  assert.equal(validateHourlyDuration(hourly(), 210), 210);
  assert.throws(() => validateHourlyDuration(hourly(), 90), /at least/);
  assert.throws(() => validateHourlyDuration(hourly(), 510), /no more than/);
  assert.throws(() => validateHourlyDuration(hourly(), 125), /30-minute/);
});

test("hourly config supports 15, 30, and 60 minute increments", () => {
  assert.equal(calculateServiceBasePriceCents(hourly({ minimumDurationMinutes: 15, defaultDurationMinutes: 15, billingIncrementMinutes: 15 }), 15), 1_250);
  assert.equal(calculateServiceBasePriceCents(hourly(), 150), 12_500);
  assert.equal(calculateServiceBasePriceCents(hourly({ minimumDurationMinutes: 60, defaultDurationMinutes: 60, billingIncrementMinutes: 60 }), 180), 15_000);
});

test("duration options are bounded and increment aligned", () => {
  assert.deepEqual(hourlyDurationOptions(hourly({ minimumDurationMinutes: 120, maximumDurationMinutes: 180 })), [120, 150, 180]);
});

test("hourly labor, add-ons, coupons, fees, payouts, and refunds compose from cents", () => {
  const addOn: ServiceAddOn = { id: "addon", name: "Supplies", description: "", priceCents: 2_000, additionalMinutes: 30, allowsQuantity: false, maxQuantity: 1 };
  const coupon: CouponRule = { id: "coupon", code: "SAVE10", discountType: "percentage", discountValue: 10, minimumSubtotalCents: 0, firstBookingOnly: false, repeatCustomerOnly: false, expiresAt: null, usageLimit: null, redemptionCount: 0 };
  const laborCents = calculateServiceBasePriceCents(hourly(), 150);
  const commerce = calculateCommerceSelection({ servicePriceCents: laborCents, addOns: [{ addOn, quantity: 1 }], coupon });
  const financials = calculateBookingFinancialSnapshot(commerce.serviceSubtotalCents, "starter");

  assert.deepEqual({ laborCents, original: commerce.originalSubtotalCents, discount: commerce.discountCents, subtotal: commerce.serviceSubtotalCents }, { laborCents: 12_500, original: 14_500, discount: 1_450, subtotal: 13_050 });
  assert.equal(financials.customerTotalCents, 13_349);
  assert.equal(financials.providerFeeCents, 1_305);
  assert.equal(financials.providerNetCents, 11_745);
  assert.equal(providerNetAfterServiceRefund(financials, 3_000), 9_045);
});

test("display prices retain whole dollars and preserve fractional cents", () => {
  const fixed = (price: number) => formatServicePrice({ pricingType: "FIXED", price, hourlyRateCents: null });
  assert.equal(fixed(0.5), "$0.50");
  assert.equal(fixed(17.1), "$17.10");
  assert.equal(fixed(30), "$30");
  assert.equal(fixed(0.01), "$0.01");
  assert.equal(fixed(19.99), "$19.99");
  assert.equal(fixed(1600), "$1,600");
  assert.equal(fixed(1600.5), "$1,600.50");
  assert.equal(formatServicePrice({ pricingType: "HOURLY", price: 0.5, hourlyRateCents: 1250 }), "$12.50/hr");
  assert.equal(formatServicePrice({ pricingType: "HOURLY", price: 0.5, hourlyRateCents: 12500 }), "$125/hr");
  assert.equal(formatServicePrice({ pricingType: "QUOTE_ONLY", price: 0.5, hourlyRateCents: null }), "Request a Quote");
  assert.equal(formatServicePrice({ pricingType: "HOURLY", price: 0.5, hourlyRateCents: null }), "$0.50");
});

test("listing card and details share the same displayed price formatter", () => {
  const detail = readFileSync(new URL("../app/services/[slug]/page.tsx", import.meta.url), "utf8");
  const card = readFileSync(new URL("../components/service-listing-card.tsx", import.meta.url), "utf8");
  assert.match(detail, /const priceLabel = formatServicePrice\(service\)/);
  const bookingCard = readFileSync(new URL("../app/services/[slug]/booking-card.tsx", import.meta.url), "utf8");
  assert.match(bookingCard, /quoteOnly \? "Request a Quote" : formatMoney\(displayedServiceSubtotalCents \/ 100\)/);
  assert.match(bookingCard, /CUSTOMER_SERVICE_FEE_CENTS/);
  assert.match(card, /formatServicePrice\(service\)/);
});
