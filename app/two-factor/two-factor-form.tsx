"use client";

import Link from "next/link";
import { type FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BrandLockup from "@/components/brand-lockup";
import UiIcon from "@/components/ui-icon";
import { authClient } from "@/lib/auth-client";
import styles from "./two-factor.module.css";

const digits = 6;
const retryMessage = "That code did not work. Please try again.";

export default function TwoFactorForm() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const submission = useRef(false);
  const [mode, setMode] = useState<"authenticator" | "backup">("authenticator");
  const [code, setCode] = useState("");
  const [slot, setSlot] = useState(0);
  const [trustDevice, setTrustDevice] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const authenticator = mode === "authenticator";
  const ready = authenticator ? code.length === digits : code.trim().length > 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || submission.current) return;
    submission.current = true;
    setError("");
    setLoading(true);
    let verified = false;
    try {
      const result = authenticator
        ? await authClient.twoFactor.verifyTotp({ code, trustDevice })
        : await authClient.twoFactor.verifyBackupCode({ code: code.trim(), trustDevice, disableSession: false });
      if (result.error) {
        setError(result.error.message ?? retryMessage);
        return;
      }
      const redirectTo = sessionStorage.getItem("bookme-post-login-redirect") || "/account";
      sessionStorage.removeItem("bookme-post-login-redirect");
      router.push(redirectTo);
      router.refresh();
      verified = true;
    } catch {
      setError(retryMessage);
    } finally {
      if (!verified) {
        submission.current = false;
        setLoading(false);
      }
    }
  }

  return (
    <main className={styles.screen}>
      <section className={styles.card} aria-labelledby="two-factor-heading">
        <Link href="/" className={styles.brand}><BrandLockup /></Link>
        <span className={styles.badge} aria-hidden="true"><UiIcon name="lock" className={styles.lock} /></span>
        <h1 id="two-factor-heading">Verify it’s you</h1>
        <p id="two-factor-instructions" className={styles.instructions}>
          {authenticator ? "Enter the 6-digit code from your authenticator app." : "Enter one of the backup codes you saved."}
        </p>
        <form onSubmit={submit} className={styles.form}>
          <label htmlFor="two-factor-code" className="sr-only">{authenticator ? "Six-digit authenticator code" : "Backup code"}</label>
          <div className={authenticator ? styles.segmented : undefined}>
            {authenticator && <div className={styles.cells} aria-hidden="true">
              {Array.from({ length: digits }, (_, i) => <span key={i} data-current={i === Math.min(slot, digits - 1)}>{code[i] ?? ""}</span>)}
            </div>}
            <input
              ref={input}
              id="two-factor-code"
              required
              autoFocus
              inputMode={authenticator ? "numeric" : "text"}
              autoComplete={authenticator ? "one-time-code" : "off"}
              pattern={authenticator ? "[0-9]{6}" : undefined}
              maxLength={authenticator ? undefined : 32}
              value={code}
              readOnly={loading}
              aria-describedby={error ? "two-factor-instructions two-factor-error" : "two-factor-instructions"}
              aria-invalid={error ? true : undefined}
              onSelect={(event) => { if (authenticator) setSlot(event.currentTarget.selectionStart ?? code.length); }}
              onChange={(event) => {
                const field = event.currentTarget;
                if (!authenticator) { setCode(field.value); return; }
                const value = field.value.replace(/\D/g, "").slice(0, digits);
                setSlot(Math.min(value.length, (field.value.slice(0, field.selectionStart ?? field.value.length).replace(/\D/g, "")).length));
                setCode(value);
              }}
              placeholder={authenticator ? undefined : "Backup code"}
              className={authenticator ? styles.digitInput : styles.backupInput}
            />
          </div>
          {error && <p id="two-factor-error" role="alert" className={styles.error}>{error}</p>}
          <label className={styles.trust}>
            <input type="checkbox" checked={trustDevice} disabled={loading} onChange={(event) => setTrustDevice(event.target.checked)} />
            <span>Trust this device for 30 days</span>
          </label>
          <button type="submit" disabled={loading || !ready} className={styles.verify}>
            {loading ? "Verifying…" : "Verify and sign in"}{!loading && <UiIcon name="arrow-right" className={styles.arrow} />}
          </button>
        </form>
        <button type="button" className={styles.switch} disabled={loading} onClick={() => {
          setMode(authenticator ? "backup" : "authenticator");
          setCode("");
          setSlot(0);
          setError("");
          input.current?.focus();
        }}>
          {authenticator ? "Use a backup code" : "Use authenticator code"}
        </button>
      </section>
    </main>
  );
}
