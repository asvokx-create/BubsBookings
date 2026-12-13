"use client";

import { useEffect, useState } from "react";
import BackButton from "@/components/back-button";
import UiIcon from "@/components/ui-icon";
import styles from "./customer-payments.module.css";

type PaymentMethod = { id: string; brand: string; last4: string; expMonth: number | null; expYear: number | null };
type PaymentMethodResponse = { configured?: boolean; mode?: "test" | "live"; paymentMethods?: PaymentMethod[]; error?: string };

const cardBrandNames: Record<string, string> = {
  amex: "American Express",
  diners: "Diners Club",
  jcb: "JCB",
  mastercard: "Mastercard",
  unionpay: "UnionPay",
  visa: "Visa",
};

function cardBrandName(brand: string) {
  const key = brand.trim().toLowerCase();
  if (!key || key === "unknown") return "Card";
  return Object.hasOwn(cardBrandNames, key) ? cardBrandNames[key] : key[0].toUpperCase() + key.slice(1).replace(/_/g, " ");
}

export default function CustomerPayments() {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [configured, setConfigured] = useState(true);
  const [mode, setMode] = useState<"test" | "live" | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/stripe/payment-methods", { cache: "no-store" })
      .then(async (response) => ({ response, data: await response.json() as PaymentMethodResponse }))
      .catch(() => null)
      .then((result) => {
        if (!active) return;
        if (!result?.response.ok) setError(result?.data.error ?? "We could not load your payment methods.");
        else {
          setMethods(result.data.paymentMethods ?? []);
          setConfigured(result.data.configured !== false);
          setMode(result.data.mode ?? null);
        }
        const setup = new URLSearchParams(window.location.search).get("setup");
        if (setup === "success") setNotice("Your payment method was added securely.");
        if (setup === "cancelled") setNotice("Payment setup was cancelled. Nothing was charged.");
        setLoaded(true);
      });
    return () => { active = false; };
  }, []);

  async function addPaymentMethod() {
    setBusy("add");
    setError("");
    const response = await fetch("/api/stripe/payment-methods", { method: "POST" }).catch(() => null);
    const data = response ? await response.json() as { url?: string; error?: string } : null;
    if (!response?.ok || !data?.url) {
      setError(data?.error ?? "We could not open Stripe payment setup.");
      setBusy("");
      return;
    }
    window.location.assign(data.url);
  }

  async function removePaymentMethod(method: PaymentMethod) {
    if (!window.confirm(`Remove ${method.brand} ending in ${method.last4}?`)) return;
    setBusy(method.id);
    setError("");
    const response = await fetch("/api/stripe/payment-methods", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentMethodId: method.id }),
    }).catch(() => null);
    const data = response ? await response.json() as { error?: string } : null;
    if (!response?.ok) setError(data?.error ?? "We could not remove that payment method.");
    else {
      setMethods((current) => current.filter((item) => item.id !== method.id));
      setNotice("Payment method removed.");
    }
    setBusy("");
  }

  return (
    <div className={styles.page}>
      <BackButton label="Back to my account" fallbackHref="/account" className={styles.back} />
      <div className={styles.intro}>
        <div>
          <h1 className={styles.title}>Payment methods</h1>
          <p className={styles.subtitle}>Manage your saved cards for faster checkout.</p>
        </div>
        {configured && mode && (
          <span className={mode === "live" ? styles.liveBadge : styles.testBadge}>
            <span className={styles.statusDot} aria-hidden="true" />
            {mode === "live" ? "Live payments" : "Test mode"}
          </span>
        )}
      </div>

      {notice && <p role="status" className={styles.notice}><UiIcon name="check" />{notice}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <section className={styles.panel} aria-labelledby="saved-cards-heading" aria-busy={!loaded}>
        <div className={styles.panelHeading}>
          <h2 id="saved-cards-heading">Saved cards</h2>
          <button type="button" disabled={Boolean(busy) || !configured} onClick={() => void addPaymentMethod()} className={styles.add}>
            {busy === "add" ? "Opening Stripe…" : <><UiIcon name="plus" />Add card</>}
          </button>
        </div>
        {!loaded ? (
          <p className={styles.loading} role="status">Loading saved cards…</p>
        ) : methods.length ? (
          <ul className={styles.rows}>
            {methods.map((method) => {
              const brandName = cardBrandName(method.brand);
              const cardLabel = method.last4 ? `${brandName} ending in ${method.last4}` : brandName;
              return (
                <li key={method.id} className={styles.row}>
                  <span className={styles.brand} aria-hidden="true">{brandName}</span>
                  <p className={styles.cardName}>{cardLabel}</p>
                  <p className={styles.expiry}>
                    {method.expMonth && method.expYear
                      ? `Expires ${String(method.expMonth).padStart(2, "0")}/${method.expYear}`
                      : "Expiry unavailable"}
                  </p>
                  <button type="button" disabled={Boolean(busy)} onClick={() => void removePaymentMethod(method)}
                    aria-label={busy === method.id ? `Removing ${cardLabel}` : `Remove ${cardLabel}`} className={styles.remove}>
                    <UiIcon name="trash" />
                    {busy === method.id ? "Removing…" : "Remove"}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className={styles.empty}>
            <UiIcon name="card" className={styles.emptyIcon} />
            <h3>No saved cards yet</h3>
            <p>Add one now, or enter a card when you pay for a confirmed booking.</p>
          </div>
        )}
        {!configured && <p className={styles.configuration}>Secure card setup will be available after the BubsBookings administrator finishes Stripe configuration.</p>}
        <p className={styles.trust}><UiIcon name="lock" />Card details are securely stored by Stripe.</p>
      </section>

      <section className={styles.details} aria-label="About saved cards and payments">
        <div className={styles.detail}>
          <UiIcon name="shield" className={styles.detailIcon} />
          <h2>Card privacy</h2>
          <p>Stripe handles your full card number and security code.</p>
        </div>
        <div className={styles.detail}>
          <UiIcon name="check" className={styles.detailIcon} />
          <h2>No charge to add a card</h2>
          <p>Saving a card is separate from paying for a booking.</p>
        </div>
        <div className={styles.detail}>
          <UiIcon name="arrow-left" className={styles.detailIcon} />
          <h2>Refunds</h2>
          <p>Refunds generally go back to the original payment method.</p>
        </div>
      </section>
    </div>
  );
}
