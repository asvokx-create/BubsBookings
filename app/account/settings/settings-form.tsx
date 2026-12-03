"use client";

import BrandLockup from "@/components/brand-lockup";
import BackButton from "@/components/back-button";
import UiIcon from "@/components/ui-icon";
import CustomSelect from "@/components/custom-select";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import ProfilePhotoManager from "@/components/profile-photo-manager";
import RadiusSelector from "@/components/radius-selector";
import { applyThemePreference, applyTimeZonePreference, getStoredThemePreference, type ThemePreference } from "@/components/preferences-provider";
import { formatUsPhone } from "@/lib/phone";

type Settings = {
  name: string; email: string; imageUrl: string; phone: string; city: string; state: string; postalCode: string; country: string; locationSource: string | null; locationUpdatedAt: string | null; locationComplete: boolean; radius: number;
  bookingNotifications: boolean; messageNotifications: boolean; requestNotifications: boolean; opportunityNotifications: boolean; isProvider: boolean;
  isProviderOwner: boolean; publicPersonalNameVisible: boolean;
  ageVerified: boolean;
  theme: ThemePreference; timeZone: string;
};

const emptySettings: Settings = { name: "", email: "", imageUrl: "", phone: "", city: "", state: "", postalCode: "", country: "United States", locationSource: null, locationUpdatedAt: null, locationComplete: false, radius: 25, bookingNotifications: true, messageNotifications: true, requestNotifications: true, opportunityNotifications: true, isProvider: false, isProviderOwner: false, publicPersonalNameVisible: false, ageVerified: false, theme: "light", timeZone: "auto" };
const inputClass = "mt-2 w-full rounded-2xl border border-[#183126]/15 bg-[#faf9f5] px-4 py-3.5 text-base outline-none transition focus:border-[#4d725d] focus:ring-2 focus:ring-[#4d725d]/10";
const timeZones = [
  "America/Los_Angeles", "America/Denver", "America/Chicago", "America/New_York",
  "America/Anchorage", "Pacific/Honolulu", "America/Phoenix", "UTC",
];

const settingSearchItems = [
  { id: "age-confirmation", title: "Confirm your age", heading: "Confirm your age", description: "Age eligibility and date of birth", keywords: "age birthday dob adult verify eligibility" },
  { id: "personal-information", title: "Personal information", heading: "Personal information", description: "Name, phone number, email, and profile photo", keywords: "name phone email profile photo contact" },
  { id: "account-location", title: "Location and search radius", heading: "General account location", description: "City, state, ZIP code, country, and marketplace distance", keywords: "location city state zip postal code country radius distance area" },
  { id: "display-time", title: "Display and time", heading: "Display and time", description: "Light mode, dark mode, and time zone", keywords: "theme dark light appearance timezone time zone" },
  { id: "notification-preferences", title: "Notification preferences", heading: "Notification preferences", description: "Booking, message, request, and opportunity updates", keywords: "notifications email alerts messages booking requests opportunities" },
  { id: "password", title: "Password", heading: "Password", description: "Change your password", keywords: "password login credentials" },
  { id: "security", title: "Security", heading: "Security", description: "Authenticator protection and signed-in devices", keywords: "security two factor authenticator devices sessions sign out" },
  { id: "provider-settings", title: "Business settings", heading: "Business settings", description: "Provider profile, services, and availability", keywords: "provider business services listing availability" },
  { id: "account-data", title: "Download or delete", heading: "Download or delete", description: "Download your data or permanently delete your account", keywords: "download export delete remove close data privacy" },
  { id: "privacy-policies", title: "Privacy and policies", heading: "Privacy and policies", description: "Terms, privacy, billing, cookies, and other policies", keywords: "privacy terms policies cookies legal billing refunds" },
] as const;

export default function AccountSettings() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending, refetch } = authClient.useSession();
  const [settings, setSettings] = useState(emptySettings);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityBusy, setSecurityBusy] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [deletionConfirmation, setDeletionConfirmation] = useState("");
  const [deletionBusy, setDeletionBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [pendingSignupLocation, setPendingSignupLocation] = useState(false);
  const [birthMonth, setBirthMonth] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const [ageConfirmationBusy, setAgeConfirmationBusy] = useState(false);
  const [settingsSearch, setSettingsSearch] = useState("");
  const requestedRedirect = searchParams.get("redirect") ?? "";
  const postSignupRedirect = requestedRedirect.startsWith("/providers/join") && !requestedRedirect.startsWith("//") ? requestedRedirect : "";
  const ageConfirmationDate = birthYear && birthMonth && birthDay ? `${birthYear}-${birthMonth.padStart(2, "0")}-${birthDay.padStart(2, "0")}` : "";
  const birthDays = useMemo(() => {
    const month = Number(birthMonth);
    const year = Number(birthYear);
    const daysInMonth = month ? new Date(Date.UTC(year || 2000, month, 0)).getUTCDate() : 31;
    return Array.from({ length: daysInMonth }, (_, index) => String(index + 1));
  }, [birthMonth, birthYear]);
  const birthYears = useMemo(() => Array.from({ length: new Date().getFullYear() - 1899 }, (_, index) => String(new Date().getFullYear() - index)), []);
  const settingsRecommendations = useMemo(() => {
    const query = settingsSearch.trim().toLowerCase();
    if (!query) return [];
    const terms = query.split(/\s+/).filter(Boolean);
    return settingSearchItems
      .filter((item) => item.id !== "age-confirmation" || !settings.ageVerified)
      .map((item) => {
        const haystack = `${item.title} ${item.description} ${item.keywords}`.toLowerCase();
        const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
        return { ...item, score };
      })
      .filter((item) => item.score > 0)
      .sort((first, second) => second.score - first.score || first.title.localeCompare(second.title))
      .slice(0, 5);
  }, [settings.ageVerified, settingsSearch]);

  function openSetting(id: string) {
    setSettingsSearch("");
    window.history.replaceState(null, "", `#${id}`);
    const item = settingSearchItems.find((candidate) => candidate.id === id);
    window.setTimeout(() => {
      const destination = document.getElementById(id)
        ?? Array.from(document.querySelectorAll<HTMLElement>("h2")).find((heading) => heading.textContent === item?.heading);
      destination?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  }

  useEffect(() => {
    if (!isPending && !session) router.replace("/login?redirect=/account/settings");
  }, [isPending, router, session]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    fetch("/api/account/settings", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json() as Settings & { error?: string };
        if (!response.ok) throw new Error(data.error ?? "Settings could not be loaded.");
        if (active) {
          const theme = getStoredThemePreference() ?? data.theme;
          let nextSettings = { ...data, theme };
          const pending = sessionStorage.getItem("bubsbookings-pending-account-location");
          if (pending && !data.locationComplete) {
            try {
              const location = JSON.parse(pending) as { city?: string; state?: string; postalCode?: string; country?: string };
              nextSettings = { ...nextSettings, city: location.city ?? "", state: location.state ?? "", postalCode: location.postalCode ?? "", country: location.country ?? "United States", locationSource: "USER_ENTERED" };
              setPendingSignupLocation(true);
              setMessage("Please confirm or correct your account location, then save your settings.");
            } catch { sessionStorage.removeItem("bubsbookings-pending-account-location"); }
          }
          setSettings(nextSettings);
          applyThemePreference(theme);
          applyTimeZonePreference(data.timeZone);
        }
      })
      .catch(() => { if (active) setError("We couldn't load your account settings. Refresh the page and try again."); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [session]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    const response = await fetch("/api/account/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) }).catch(() => null);
    const data = response ? await response.json() as { error?: string; location?: string; radius?: number; theme?: ThemePreference; timeZone?: string } : null;
    setSaving(false);
    if (!response?.ok || !data) { setError(data?.error ?? "We could not save your settings."); return; }
    localStorage.setItem("bookme-service-area", JSON.stringify({ location: data.location, radius: data.radius }));
    if (data.theme) applyThemePreference(data.theme);
    if (data.timeZone) applyTimeZonePreference(data.timeZone);
    sessionStorage.removeItem("bubsbookings-pending-account-location");
    setPendingSignupLocation(false);
    setMessage("Your account settings have been saved.");
    await refetch();
    if (postSignupRedirect) {
      router.push(postSignupRedirect);
      router.refresh();
      return;
    }
    router.refresh();
  }

  async function completeAgeConfirmation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setMessage("");
    if (!ageConfirmationDate) { setError("Enter your complete date of birth."); return; }
    setAgeConfirmationBusy(true);
    const response = await fetch("/api/age-eligibility", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dateOfBirth: ageConfirmationDate }) }).catch(() => null);
    const data = response ? await response.json() as { error?: string } : null;
    setAgeConfirmationBusy(false);
    if (!response?.ok) { setError(data?.error ?? "We could not confirm your age. Please try again."); return; }
    setSettings((current) => ({ ...current, ageVerified: true }));
    setMessage("Your age confirmation is complete.");
    router.refresh();
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (newPassword.length < 12) { setError("Your new password needs at least 12 characters."); return; }
    if (newPassword !== confirmPassword) { setError("The new passwords do not match."); return; }
    setSecurityBusy(true);
    const { error: authError } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
    setSecurityBusy(false);
    if (authError) { setError(authError.message ?? "We could not change your password."); return; }
    setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    setMessage("Password changed. Your other devices have been signed out.");
  }

  async function requestEmailChange() {
    setError(""); setMessage("");
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail === settings.email.toLowerCase()) {
      setError("Enter a different email address.");
      return;
    }
    setEmailBusy(true);
    const { error: authError } = await authClient.changeEmail({
      newEmail: normalizedEmail,
      callbackURL: "/account/settings?emailChanged=1",
    });
    setEmailBusy(false);
    if (authError) {
      setError(authError.message ?? "We could not start the email change.");
      return;
    }
    setNewEmail("");
    setMessage(`We sent a verification link to ${normalizedEmail}. Your current email stays active until you verify the new one.`);
  }

  async function signOutOtherDevices() {
    setSecurityBusy(true); setError(""); setMessage("");
    const { error: authError } = await authClient.revokeOtherSessions();
    setSecurityBusy(false);
    if (authError) { setError(authError.message ?? "We could not sign out your other devices."); return; }
    setMessage("All other devices have been signed out.");
  }

  async function signOutCurrentDevice() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  function useBrowserLocation() {
    setError(""); setMessage("");
    if (!("geolocation" in navigator)) { setError("Location is not available in this browser. Enter your city, state, and ZIP instead."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const response = await fetch(`/api/locations/cities?lat=${encodeURIComponent(coords.latitude)}&lng=${encodeURIComponent(coords.longitude)}&limit=1`, { cache: "no-store" });
        const data = await response.json() as { cities?: Array<{ city: string; state: string }> };
        const nearest = data.cities?.[0];
        if (!response.ok || !nearest) throw new Error();
        setSettings((current) => ({ ...current, city: nearest.city, state: nearest.state, locationSource: "BROWSER_LOCATION_CONFIRMED" }));
        setMessage("We found your general area. Confirm the city and state, enter your ZIP code, then save.");
      } catch { setError("We could not determine your general area. Enter it manually instead."); }
      finally { setLocating(false); }
    }, () => { setLocating(false); setError("Location access was not granted. You can enter your city, state, and ZIP manually."); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  async function deleteAccount() {
    setError(""); setMessage("");
    if (deletionConfirmation.trim().toLowerCase() !== settings.email.toLowerCase()) {
      setError("Type your account email exactly to confirm deletion.");
      return;
    }
    if (!window.confirm("Permanently delete your BubsBookings account and associated data? This cannot be undone.")) return;
    setDeletionBusy(true);
    const response = await fetch("/api/account", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation: deletionConfirmation }) }).catch(() => null);
    const data = response ? await response.json() as { error?: string } : null;
    if (!response?.ok) {
      setDeletionBusy(false);
      setError(data?.error ?? "We could not delete your account. Please try again.");
      return;
    }
    localStorage.removeItem("bookme-service-area");
    localStorage.removeItem("bookme-location-permission-asked");
    await authClient.signOut().catch(() => undefined);
    router.replace("/?accountDeleted=1");
    router.refresh();
  }

  if (isPending || !session || !loaded) return <main className="grid min-h-screen place-items-center bg-[#f5f4ef] text-[#183126]"><p className="font-semibold">Loading settings…</p></main>;

  return <main className="min-h-screen bg-[#f5f4ef] text-[#183126]">
    <header className="border-b border-[#183126]/10 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8"><Link href="/" className="flex min-w-0 items-center gap-2.5 text-xl font-bold"><BrandLockup /></Link><BackButton label="Back to dashboard" fallbackHref={settings.isProvider ? "/provider/dashboard" : "/account"} /></div></header>
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#718078]">Your account</p><h1 className="mt-2 text-4xl font-bold tracking-[-.045em]">Settings</h1><p className="mt-2 text-[#6b7b73]">Keep your details, preferences, and account security up to date.</p></div>
      <div className="relative mt-6 max-w-xl"><label className="sr-only" htmlFor="settings-search">Search settings</label><div className="relative"><UiIcon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#718078]" /><input id="settings-search" type="search" value={settingsSearch} onChange={(event) => setSettingsSearch(event.target.value)} placeholder="Search settings" autoComplete="off" className="w-full rounded-2xl border border-[#183126]/15 bg-white py-3 pl-11 pr-4 text-base outline-none transition focus:border-[#4d725d] focus:ring-2 focus:ring-[#4d725d]/10" /></div>{settingsSearch.trim() && <div role="listbox" aria-label="Setting recommendations" className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-[#183126]/15 bg-white p-2 shadow-[0_16px_40px_rgba(24,49,38,.14)]">{settingsRecommendations.length ? settingsRecommendations.map((item) => <button key={item.id} type="button" role="option" aria-selected={false} onClick={() => openSetting(item.id)} className="block w-full rounded-xl px-4 py-3 text-left transition hover:bg-[#edf3e9] focus:bg-[#edf3e9] focus:outline-none"><span className="block text-sm font-bold">{item.title}</span><span className="mt-0.5 block text-xs leading-5 text-[#718078]">{item.description}</span></button>) : <p className="px-4 py-3 text-sm text-[#718078]">No matching setting yet. Try words like “password,” “notifications,” or “location.”</p>}</div>}</div>
      {message && <p role="status" className="mt-6 rounded-2xl bg-[#e3f1e5] px-5 py-4 text-sm font-bold text-[#34704a]">✓ {message}</p>}
      {error && <p role="alert" className="mt-6 rounded-2xl bg-[#fff1e8] px-5 py-4 text-sm font-bold text-[#9a4e25]">{error}</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <div className="space-y-6">
          {!settings.ageVerified && <form id="age-confirmation" onSubmit={completeAgeConfirmation} className="scroll-mt-6 rounded-[2rem] border border-[#d9ca55] bg-[#fff8cf] p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#78681f]">Action needed</p><h2 className="mt-2 text-xl font-bold">Confirm your age</h2><p className="mt-2 text-sm leading-6 text-[#52685c]">BubsBookings is for people age 18 and older. Confirm your date of birth to use restricted marketplace features. We do not store your full date of birth.</p><fieldset className="mt-5"><legend className="mb-2 text-sm font-bold">Date of birth</legend><div className="grid w-full grid-cols-[minmax(0,1.25fr)_minmax(0,.8fr)_minmax(0,1fr)] gap-2 sm:gap-3"><CustomSelect required ariaLabel="Birth month" value={birthMonth} onChange={(value) => { setBirthMonth(value); if (birthDay && Number(birthDay) > new Date(Date.UTC(Number(birthYear) || 2000, Number(value), 0)).getUTCDate()) setBirthDay(""); }} options={[{ value: "01", label: "January" }, { value: "02", label: "February" }, { value: "03", label: "March" }, { value: "04", label: "April" }, { value: "05", label: "May" }, { value: "06", label: "June" }, { value: "07", label: "July" }, { value: "08", label: "August" }, { value: "09", label: "September" }, { value: "10", label: "October" }, { value: "11", label: "November" }, { value: "12", label: "December" }]} placeholder="Month" buttonClassName={inputClass} /><CustomSelect required ariaLabel="Birth day" value={birthDay} onChange={setBirthDay} options={birthDays.map((value) => ({ value, label: value }))} placeholder="Day" buttonClassName={inputClass} /><CustomSelect required ariaLabel="Birth year" value={birthYear} onChange={(value) => { setBirthYear(value); if (birthDay && birthMonth && Number(birthDay) > new Date(Date.UTC(Number(value), Number(birthMonth), 0)).getUTCDate()) setBirthDay(""); }} options={birthYears.map((value) => ({ value, label: value }))} placeholder="Year" buttonClassName={inputClass} /></div></fieldset><button disabled={ageConfirmationBusy} className="mt-5 rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315846] disabled:opacity-60">{ageConfirmationBusy ? "Confirming…" : "Confirm age"}</button></form>}
          <form onSubmit={saveProfile} className="space-y-6">
          <section id="personal-information" className="scroll-mt-6 rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8"><h2 className="text-xl font-bold">Personal information</h2><p className="mt-1 text-sm text-[#738179]">This information stays connected to your bookings and messages.</p><ProfilePhotoManager name={settings.name} initialUrl={settings.imageUrl} onChange={(imageUrl) => { setSettings((current) => ({ ...current, imageUrl })); void refetch(); router.refresh(); }} /><div className="mt-6 grid gap-5 sm:grid-cols-2"><label className="text-sm font-bold">Full name<input required value={settings.name} onChange={(event) => setSettings({ ...settings, name: event.target.value })} autoComplete="name" className={inputClass} /></label><label className="text-sm font-bold">Phone number <span className="font-normal text-[#718078]">(optional)</span><input value={settings.phone} onChange={(event) => setSettings({ ...settings, phone: formatUsPhone(event.target.value) })} inputMode="tel" autoComplete="tel" placeholder="(425) 555-0123" className={inputClass} /></label><label className="text-sm font-bold sm:col-span-2">Current email address<input readOnly value={settings.email} className={`${inputClass} cursor-not-allowed text-[#718078]`} /></label></div><div className="mt-5 rounded-2xl bg-[#f5f5ef] p-4"><label className="text-sm font-bold">Change email address <span className="font-normal text-[#718078]">(only if needed)</span><input required form="email-change-form" type="email" autoComplete="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} placeholder="you@yourbusiness.com" className={inputClass} /></label><p className="mt-2 text-xs leading-5 text-[#718078]">We will send a verification link to the new address. Your current email remains active until the link is confirmed.</p><button type="submit" form="email-change-form" disabled={emailBusy || !newEmail.trim()} className="mt-3 rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315846] disabled:opacity-50">{emailBusy ? "Sending…" : "Send verification link"}</button></div></section>
          {settings.isProviderOwner && <section className="rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8" aria-labelledby="public-name-privacy-heading"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#718078]">Privacy</p><h2 id="public-name-privacy-heading" className="mt-2 text-xl font-bold">Public identity</h2><div className="mt-5 border-t border-[#183126]/10 pt-5"><SettingToggle title="Show my personal name publicly" description="When enabled, your personal name may appear on public provider pages. When disabled, BubsBookings uses your business name instead." checked={settings.publicPersonalNameVisible} onChange={(checked) => setSettings({ ...settings, publicPersonalNameVisible: checked })} /></div><p className="mt-4 rounded-2xl bg-[#f5f5ef] px-4 py-3 text-xs leading-5 text-[#65766d]">Your account name stays available privately for account management, billing, support, and identity checks.</p></section>}
          <section id="account-location" className="scroll-mt-6 rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-xl font-bold">General account location</h2><p className="mt-1 text-sm leading-6 text-[#738179]">Your city, state, ZIP, and country help personalize BubsBookings. This is separate from a provider service area and from private service addresses used for bookings.</p></div><button type="button" onClick={useBrowserLocation} disabled={locating} className="settings-secondary-action min-h-11 shrink-0 rounded-full border border-[#183126]/15 bg-[#f5f5ef] px-4 py-2.5 text-sm font-bold transition hover:bg-[#e5eddf] disabled:opacity-60">{locating ? "Finding area…" : "Use my location"}</button></div>
            {pendingSignupLocation && <p className="mt-4 rounded-2xl bg-[#fff8cb] px-4 py-3 text-sm font-semibold">Confirm or correct the location you entered before continuing.</p>}
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="text-sm font-bold sm:col-span-2">City<input required autoComplete="address-level2" value={settings.city} onChange={(event) => setSettings({ ...settings, city: event.target.value, locationSource: "USER_ENTERED" })} placeholder="Issaquah" className={inputClass} /></label>
              <label className="text-sm font-bold">State<input required autoComplete="address-level1" maxLength={2} value={settings.state} onChange={(event) => setSettings({ ...settings, state: event.target.value.toUpperCase(), locationSource: "USER_ENTERED" })} placeholder="WA" className={inputClass} /></label>
              <label className="text-sm font-bold">ZIP code<input required autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{5}(-[0-9]{4})?" value={settings.postalCode} onChange={(event) => setSettings({ ...settings, postalCode: event.target.value, locationSource: "USER_ENTERED" })} placeholder="98027" className={inputClass} /></label>
              <label className="text-sm font-bold sm:col-span-2">Country<input readOnly autoComplete="country-name" value={settings.country} className={`${inputClass} cursor-not-allowed text-[#718078]`} /></label>
            </div>
            <div className="mt-6 border-t border-[#183126]/10 pt-6"><p className="text-sm font-bold">Marketplace search radius</p><p className="mt-1 text-xs leading-5 text-[#718078]">Used with your general account location as the default marketplace area. You can always search a different city.</p><div className="mt-3 max-w-xs"><RadiusSelector value={settings.radius} onChange={(radius) => setSettings({ ...settings, radius })} /></div></div>
          </section>
          <section id="display-time" className="scroll-mt-6 rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8"><h2 className="text-xl font-bold">Display and time</h2><p className="mt-1 text-sm text-[#738179]">Choose how BubsBookings looks and how booking times are displayed.</p><fieldset className="mt-6"><legend className="text-sm font-bold">Appearance</legend><div className="mt-2 grid grid-cols-3 gap-2">{(["light", "dark", "system"] as const).map((theme) => <button key={theme} type="button" aria-pressed={settings.theme === theme} onClick={() => { setSettings({ ...settings, theme }); applyThemePreference(theme); }} className={`settings-theme-option flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border px-1 py-3 text-sm sm:flex-row sm:px-3 font-bold capitalize transition ${settings.theme === theme ? "border-[#183126] bg-[#183126] text-white" : "border-[#183126]/12 bg-[#faf9f5] hover:bg-[#e5eddf]"}`}><UiIcon name={theme === "light" ? "sun" : theme === "dark" ? "moon" : "monitor"} className="h-4 w-4 shrink-0" /><span>{theme === "light" ? "Light" : theme === "dark" ? "Dark" : "System"}</span></button>)}</div></fieldset><label className="mt-6 block text-sm font-bold">Time zone<CustomSelect ariaLabel="Time zone" searchable value={settings.timeZone} onChange={(timeZone) => { setSettings({ ...settings, timeZone }); applyTimeZonePreference(timeZone); }} buttonClassName={inputClass}><option value="auto">Automatic (device time zone)</option>{timeZones.map((timeZone) => <option key={timeZone} value={timeZone}>{timeZone.replaceAll("_", " ")}</option>)}</CustomSelect><span className="mt-2 block text-xs font-normal leading-5 text-[#718078]">Automatic is recommended when you travel. A selected zone keeps booking times fixed to that location.</span></label></section>
          <section id="notification-preferences" className="scroll-mt-6 rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8"><h2 className="text-xl font-bold">Notification preferences</h2><p className="mt-1 text-sm text-[#738179]">Choose what appears in your BubsBookings notification center and email.</p><div className="mt-5 divide-y divide-[#183126]/10"><SettingToggle title="Booking updates" description="Confirmations, changes, reminders, payments, and cancellations." checked={settings.bookingNotifications} onChange={(checked) => setSettings({ ...settings, bookingNotifications: checked })} /><SettingToggle title="Service-request responses" description="New quotes and important updates for requests you post." checked={settings.requestNotifications} onChange={(checked) => setSettings({ ...settings, requestNotifications: checked })} />{settings.isProvider && <SettingToggle title="Matched opportunities" description="New customer requests that match your category, service area, and availability." checked={settings.opportunityNotifications} onChange={(checked) => setSettings({ ...settings, opportunityNotifications: checked })} />}<SettingToggle title="New messages" description="Messages sent between you and a customer or provider." checked={settings.messageNotifications} onChange={(checked) => setSettings({ ...settings, messageNotifications: checked })} /></div></section>
          <button type="submit" disabled={saving} onClick={() => { setError(""); setMessage(""); }} className="w-full rounded-full bg-[#eee25a] px-6 py-4 font-bold transition hover:bg-[#f5ea6b] disabled:opacity-60">{saving ? "Saving…" : "Save account settings"}</button>
        </form>
        </div>

        <div className="space-y-6">
          <form id="email-change-form" className="hidden" onSubmit={(event) => { event.preventDefault(); void requestEmailChange(); }} />
          <section className="rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8"><h2 className="text-xl font-bold">Current session</h2><p className="mt-2 text-sm leading-6 text-[#738179]">Log out of BubsBookings on this device. Your account and saved information will remain available the next time you sign in.</p><button type="button" onClick={() => void signOutCurrentDevice()} className="settings-logout-action mt-5 w-full rounded-full border border-[#8e382f]/25 bg-[#fff3ef] px-5 py-3 text-sm font-bold text-[#8e382f] transition hover:border-[#8e382f]/40 hover:bg-[#ffe8df]">Log out</button></section>
          <section className="rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8"><h2 className="text-xl font-bold">Password</h2><p className="mt-1 text-sm text-[#738179]">Changing it will also sign out your other devices.</p><form onSubmit={changePassword} className="mt-5 space-y-4"><label className="block text-sm font-bold">Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className={inputClass} /></label><label className="block text-sm font-bold">New password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={inputClass} /></label><label className="block text-sm font-bold">Confirm new password<input required type="password" minLength={12} maxLength={128} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className={inputClass} /></label><button disabled={securityBusy} className="w-full rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315846] disabled:opacity-60">Change password</button></form></section>
          <section className="rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8"><h2 className="text-xl font-bold">Security</h2><div className="mt-5 space-y-3"><Link href="/account/security" className="settings-secondary-action flex items-center justify-between rounded-2xl border border-[#183126]/15 bg-[#f5f5ef] p-4 font-bold transition hover:border-[#70877a] hover:bg-[#e3ecde] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eee25a]"><span className="inline-flex items-center gap-2"><UiIcon name="lock" className="h-5 w-5" />Authenticator protection</span><UiIcon name="arrow-right" className="h-4 w-4" /></Link><button type="button" disabled={securityBusy} onClick={signOutOtherDevices} className="settings-secondary-action flex w-full items-center justify-between rounded-2xl border border-[#183126]/15 bg-[#f5f5ef] p-4 text-left font-bold transition hover:border-[#70877a] hover:bg-[#e3ecde] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eee25a] disabled:opacity-60"><span>Sign out other devices</span><UiIcon name="arrow-right" className="h-4 w-4" /></button></div></section>
          {settings.isProvider && <section className="rounded-[2rem] bg-[#183126] p-6 text-white sm:p-8"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#b5c5bd]">Provider tools</p><h2 className="mt-2 text-xl font-bold">Business settings</h2><div className="mt-5 grid gap-3"><Link href="/providers/join" className="flex items-center justify-between rounded-2xl bg-white/10 p-4 font-bold transition hover:bg-white/20">Edit business profile<UiIcon name="arrow-right" className="h-4 w-4" /></Link><Link href="/provider/dashboard/services" className="flex items-center justify-between rounded-2xl bg-white/10 p-4 font-bold transition hover:bg-white/20">Manage services<UiIcon name="arrow-right" className="h-4 w-4" /></Link><Link href="/provider/dashboard/availability" className="flex items-center justify-between rounded-2xl bg-white/10 p-4 font-bold transition hover:bg-white/20">Set availability<UiIcon name="arrow-right" className="h-4 w-4" /></Link></div></section>}
          <section className="rounded-[2rem] border border-[#183126]/10 bg-white p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-[.14em] text-[#718078]">Your data</p><h2 className="mt-2 text-xl font-bold">Download or delete</h2><p className="mt-2 text-sm leading-6 text-[#738179]">Download a JSON copy of the account, bookings, messages, reviews, reports, and provider information connected to you.</p><a href="/api/account/data-export" download className="mt-5 inline-flex rounded-full bg-[#183126] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#315846]">Download my data</a><div className="mt-7 border-t border-[#183126]/10 pt-6"><h3 className="font-bold text-[#8e382f]">Delete account permanently</h3><p className="mt-2 text-xs leading-5 text-[#738179]">This removes your BubsBookings profile and associated marketplace data and cancels connected subscriptions. Active bookings, unresolved disputes, or unsettled payments must be completed first. Some payment records may remain with Stripe where legally required.</p><label className="mt-4 block text-sm font-bold">Type {settings.email} to confirm<input type="email" autoComplete="off" value={deletionConfirmation} onChange={(event) => setDeletionConfirmation(event.target.value)} className={inputClass} /></label><button type="button" onClick={() => void deleteAccount()} disabled={deletionBusy || deletionConfirmation.trim().toLowerCase() !== settings.email.toLowerCase()} className="mt-4 w-full rounded-full bg-[#7b2d27] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#67231f] disabled:cursor-not-allowed disabled:opacity-45">{deletionBusy ? "Deleting account…" : "Permanently delete my account"}</button></div></section>
          <section className="rounded-[2rem] border border-[#183126]/10 bg-white p-6"><h2 className="font-bold">Privacy and policies</h2><div className="mt-3 flex flex-wrap gap-4 text-sm font-bold"><Link href="/privacy" className="underline decoration-[#c8bc43] decoration-2 underline-offset-4">Privacy</Link><Link href="/terms" className="underline decoration-[#c8bc43] decoration-2 underline-offset-4">Terms</Link><Link href="/cancellations-refunds" className="underline decoration-[#c8bc43] decoration-2 underline-offset-4">Cancellations &amp; refunds</Link><Link href="/payment-billing" className="underline decoration-[#c8bc43] decoration-2 underline-offset-4">Payment &amp; billing</Link><Link href="/ai-transparency" className="underline decoration-[#c8bc43] decoration-2 underline-offset-4">AI transparency</Link><Link href="/cookies" className="underline decoration-[#c8bc43] decoration-2 underline-offset-4">Cookies</Link></div></section>
        </div>
      </div>
    </div>
  </main>;
}

function SettingToggle({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="flex cursor-pointer items-center gap-4 py-4 first:pt-0 last:pb-0"><span className="min-w-0 flex-1"><span className="block font-bold">{title}</span><span className="mt-1 block text-xs leading-5 text-[#738179]">{description}</span></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer sr-only" /><span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-[#d8ddd9] transition peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[#4d725d] peer-checked:bg-[#183126] after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" /><span className="w-7 shrink-0 text-xs font-bold" aria-hidden="true">{checked ? "ON" : "OFF"}</span></label>;
}
