"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { SERVICE_CATEGORIES } from "@/lib/service-categories";
import { LISTING_IMAGE_MAX_BYTES, LISTING_IMAGE_MAX_MB } from "@/lib/listing-images";
import { ALL_DAY_END_TIME, ALL_DAY_START_TIME } from "@/lib/availability-hours";
import RadiusSelector from "@/components/radius-selector";
import UsCitySelector from "@/components/us-city-selector";
import UiIcon from "@/components/ui-icon";
import TimePicker from "@/components/time-picker";
import CustomSelect from "@/components/custom-select";
import { formatUsPhone } from "@/lib/phone";
import { deliveryLabel, type ServiceDeliveryType } from "@/lib/service-delivery";
import { MAX_HOURLY_RATE_CENTS, previewHourlyBasePriceCents, type PricingType } from "@/lib/service-pricing";
import HourlyEstimateFields from "@/components/hourly-estimate-fields";
import { parseHourlyEstimateInputs, type HourlyListingEstimate } from "@/lib/hourly-listing-estimate";
import { recordProviderOnboardingStarted } from "@/components/provider-signup-actions";
import styles from "./onboarding.module.css";

const stepNames = ["Company", "Service details", "Availability"];
const dayNames: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
const deliveryIcons = { IN_PERSON: "map-pin", REMOTE: "monitor", BOTH: "overview" } as const;
const pricingChoices = [
  ["FIXED", "Fixed price", "billing"],
  ["HOURLY", "Hourly rate", "clock"],
  ["QUOTE_ONLY", "Custom quote", "messages"],
] as const;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function OnboardingForm({ plan = "starter", returnPath = "/providers/join", showSelectedPlan = false }: { plan?: "starter" | "pro"; returnPath?: string; showSelectedPlan?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStepRef = useRef(step);
  const stepStatusId = useId();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const editingPhotosRef = useRef(false);
  const [photoError, setPhotoError] = useState("");
  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;
    if (editingPhotosRef.current && step === 1) {
      editingPhotosRef.current = false;
      photoInputRef.current?.focus({ preventScroll: true });
      photoInputRef.current?.scrollIntoView({ block: "nearest" });
      return;
    }
    stepHeadingRef.current?.focus({ preventScroll: true });
    stepHeadingRef.current?.scrollIntoView({ block: "nearest" });
  }, [step]);
  const [error, setError] = useState("");
  const [business, setBusiness] = useState("");
  type CompanyChoice = { id: string; name: string; slug: string; location: string; serviceRadiusMiles: number; listingCount: number; locations: Array<{ id: string; name: string; location: string; serviceRadiusMiles: number; primary?: boolean }> };
  const [companies, setCompanies] = useState<CompanyChoice[]>([]);
  const [useNewCompany, setUseNewCompany] = useState(true);
  const [locationId, setLocationId] = useState("");
  const [category, setCategory] = useState("");
  const [deliveryType, setDeliveryType] = useState<ServiceDeliveryType>("IN_PERSON");
  const [remoteDeliveryDetails, setRemoteDeliveryDetails] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [city, setCity] = useState("");
  const [serviceRadiusMiles, setServiceRadiusMiles] = useState("25");
  const [service, setService] = useState("");
  const [price, setPrice] = useState("");
  const [pricingType, setPricingType] = useState<PricingType>("FIXED");
  const [estimateShorter, setEstimateShorter] = useState("");
  const [estimateLonger, setEstimateLonger] = useState("");
  const [minimumDurationHours] = useState("2");
  const [billingIncrementMinutes] = useState<15 | 30 | 60>(30);
  const [maximumDurationHours] = useState("8");
  const [durationAmount, setDurationAmount] = useState("2");
  const hourlyPreview = previewHourlyBasePriceCents(Math.round(Number(price) * 100), 60);
  const [durationUnit, setDurationUnit] = useState<"hours" | "days">("hours");
  const [phone, setPhone] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [description, setDescription] = useState("");
  const [selectedDays, setSelectedDays] = useState(["Mon", "Tue", "Wed", "Thu", "Fri"]);
  const [dayHours, setDayHours] = useState<Record<string, { startTime: string; endTime: string; open24Hours: boolean }>>(() => Object.fromEntries(days.map((day) => [day, { startTime: "09:00", endTime: "17:00", open24Hours: false }])));
  const [acceptedProviderAgreement, setAcceptedProviderAgreement] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState<Array<{ file: File; preview: string }>>([]);
  const previewUrls = useRef<string[]>([]);
  const onboardingRecorded = useRef(false);

  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  useEffect(() => {
    fetch("/api/account/settings", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<{ phone?: string; city?: string; state?: string }> : null)
      .then((data) => { if (data?.phone) setPhone(formatUsPhone(data.phone)); if (data?.city && data?.state) setCity((current) => current || `${data.city}, ${data.state}`); })
      .catch(() => null);
  }, []);
  useEffect(() => {
    let active = true;
    fetch("/api/providers/companies", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<{ companies: CompanyChoice[] }> : null)
      .then((data) => {
        if (!active || !data?.companies.length) return;
        setCompanies(data.companies);
        setBusiness(data.companies[0].name);
        const firstLocation = data.companies[0].locations?.find((item) => item.primary) ?? data.companies[0].locations?.[0];
        setLocationId(firstLocation?.id ?? "");
        setCity(firstLocation?.location ?? data.companies[0].location);
        setServiceRadiusMiles(String(firstLocation?.serviceRadiusMiles ?? data.companies[0].serviceRadiusMiles));
        setUseNewCompany(false);
      })
      .catch(() => null);
    return () => { active = false; };
  }, []);

  function addPhotos(files: FileList | null) {
    const selected = Array.from(files ?? []);
    if (saving || !selected.length) return;
    if (selected.some((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > LISTING_IMAGE_MAX_BYTES)) {
      setPhotoError(`Use JPG, PNG, or WebP photos under ${LISTING_IMAGE_MAX_MB} MB each.`);
      return;
    }
    if (photos.length + selected.length > 5) {
      setPhotoError(`You can add up to 5 photos.`);
      return;
    }
    setPhotoError("");
    const additions = selected.map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrls.current.push(preview);
      return { file, preview };
    });
    setPhotos((current) => [...current, ...additions]);
  }

  function removePhoto(preview: string) {
    setPhotoError("");
    URL.revokeObjectURL(preview);
    previewUrls.current = previewUrls.current.filter((url) => url !== preview);
    setPhotos((current) => current.filter((photo) => photo.preview !== preview));
  }

  async function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const phoneDigits = phone.replace(/\D/g, "");
    if (step === 1 && (!business.trim() || (deliveryType !== "REMOTE" && !city.trim()) || phoneDigits.length !== 10)) {
      setError(phoneDigits.length !== 10 ? "Enter a valid 10-digit contact number, such as (425) 555-0123." : "Complete each field to continue.");
      return;
    }
    const finalCategory = category === "__custom__" ? customCategory.trim() : category;
    const durationMinutes = Math.round(Number(durationAmount) * (durationUnit === "days" ? 1440 : 60));
    const minimumMinutes = Math.round(Number(minimumDurationHours) * 60);
    const maximumMinutes = maximumDurationHours ? Math.round(Number(maximumDurationHours) * 60) : null;
    const invalidHourly = pricingType === "HOURLY" && (!Number.isInteger(minimumMinutes) || minimumMinutes < billingIncrementMinutes || minimumMinutes % billingIncrementMinutes !== 0 || durationMinutes < minimumMinutes || durationMinutes % billingIncrementMinutes !== 0 || (maximumMinutes !== null && (!Number.isInteger(maximumMinutes) || maximumMinutes < durationMinutes || maximumMinutes % billingIncrementMinutes !== 0)));
    let estimate: HourlyListingEstimate = { estimatedMinMinutes: null, estimatedMaxMinutes: null };
    if (pricingType === "HOURLY" && step >= 2) {
      try { estimate = parseHourlyEstimateInputs(estimateShorter, estimateLonger); }
      catch (cause) { setError(cause instanceof Error ? cause.message : "Check the estimated duration."); return; }
      if (hourlyPreview === null) { setError("Enter a valid hourly rate ($0.50–$100,000)."); return; }
    }
    const invalidPrice = pricingType === "HOURLY" ? hourlyPreview === null : pricingType !== "QUOTE_ONLY" && (!price || Number(price) < 0.5);
    if (step === 2 && (!finalCategory || finalCategory.length > 80 || !service.trim() || invalidPrice || !Number.isFinite(durationMinutes) || durationMinutes < 15 || invalidHourly || description.trim().length < 30)) {
      setError(pricingType === "QUOTE_ONLY" ? "Add a service title, estimated duration, and a clear description of at least 30 characters." : "Add a service title, price, and a clear description of at least 30 characters.");
      return;
    }
    const invalidDay = selectedDays.find((day) => !dayHours[day].open24Hours && dayHours[day].startTime >= dayHours[day].endTime);
    if (step === 3 && (selectedDays.length === 0 || invalidDay)) {
      setError(selectedDays.length === 0 ? "Choose at least one available day." : `${invalidDay} needs a start time earlier than its end time.`);
      return;
    }
    if (step === 3 && !acceptedProviderAgreement) {
      setError("Read and accept the Provider Agreement to finish setup.");
      return;
    }
    setError("");
    if (step < 3) {
      if (step === 1 && !onboardingRecorded.current) {
        onboardingRecorded.current = true;
        recordProviderOnboardingStarted();
      }
      setStep(step + 1);
      return;
    }

    setSaving(true);
    const response = await fetch("/api/providers/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ business, locationId, category: finalCategory, deliveryType, remoteDeliveryDetails, city, serviceRadiusMiles: Number(serviceRadiusMiles), phone, referralCode, service, price, durationMinutes, pricingType, ...estimate, hourlyRate: pricingType === "HOURLY" ? Number(price) : null, minimumDurationMinutes: pricingType === "HOURLY" ? minimumMinutes : null, billingIncrementMinutes: pricingType === "HOURLY" ? billingIncrementMinutes : null, defaultDurationMinutes: pricingType === "HOURLY" ? durationMinutes : null, maximumDurationMinutes: pricingType === "HOURLY" ? maximumMinutes : null, description, availabilitySlots: selectedDays.map((day) => ({ day, startTime: dayHours[day].open24Hours ? ALL_DAY_START_TIME : dayHours[day].startTime, endTime: dayHours[day].open24Hours ? ALL_DAY_END_TIME : dayHours[day].endTime })), plan, acceptedProviderAgreement }),
    });
    const result = (await response.json()) as { error?: string; serviceId?: string };

    if (response.status === 401) {
      router.push(`/login?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (!response.ok) {
      setSaving(false);
      setError(result.error ?? "We could not save your profile. Please try again.");
      return;
    }

    let photoUploadFailed = false;
    if (photos.length > 0 && result.serviceId) {
      for (const photo of photos) {
        const formData = new FormData();
        formData.set("image", photo.file);
        const imageResponse = await fetch(`/api/providers/services/${result.serviceId}/images`, { method: "POST", body: formData });
        if (!imageResponse.ok) {
          photoUploadFailed = true;
          break;
        }
      }
    }

    router.push(`/provider/dashboard?welcome=1${photoUploadFailed ? "&photos=failed" : ""}`);
    router.refresh();
  }

  function toggleDay(day: string) {
    setSelectedDays((current) => current.includes(day) ? current.filter((item) => item !== day) : [...current, day]);
  }

  function updateDayHours(day: string, changes: Partial<{ startTime: string; endTime: string; open24Hours: boolean }>) {
    setDayHours((current) => ({ ...current, [day]: { ...current[day], ...changes } }));
  }

  const inputClass = styles.input;
  const previewAmount = Number(price);
  const pricedDraft = price !== "" && Number.isFinite(previewAmount) && previewAmount >= 0.5;
  const duration = Number(durationAmount);
  const durationLabel = duration > 0 && Number.isFinite(duration) ? `${duration} ${duration === 1 ? durationUnit.slice(0, -1) : durationUnit}` : "Duration not set";
  const previewLocation = deliveryType === "REMOTE" ? "Remote" : [city, deliveryType === "BOTH" ? "Remote" : ""].filter(Boolean).join(" · ") || "Location not set";

  function editPhotos() {
    editingPhotosRef.current = true;
    setError("");
    setStep(1);
  }

  return (
    <section className={`provider-onboarding ${styles.shell}`} aria-labelledby="listing-wizard-title">
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 id="listing-wizard-title">Create a listing</h1>
          <ol className={styles.progress} aria-label="Listing setup progress">
            {stepNames.map((name, index) => (
              <li key={name} aria-current={index + 1 === step ? "step" : undefined} data-complete={index + 1 < step}>
                <span className={styles.stepNumber} aria-hidden="true">{index + 1 < step ? <UiIcon name="check" /> : index + 1}</span>
                <span>{name}{index + 1 < step && <span className="sr-only"> (completed)</span>}</span>
              </li>
            ))}
          </ol>
        </div>
        <form onSubmit={next} className={styles.layout}>
          <div className={styles.mainPanel}>
            <div className={styles.panelBody}>
              <p id={stepStatusId} className="sr-only">Step {step} of 3</p>
              <div className={styles.panelTitle}>
                <h2 ref={stepHeadingRef} tabIndex={-1} aria-describedby={stepStatusId}>{step === 1 ? "Company details" : step === 2 ? "Service details" : "Set your availability"}</h2>
                {step === 2 && <span className={styles.detail}><UiIcon name="services" />{business}</span>}
                {step === 3 && <span className={styles.detail}><UiIcon name="globe" />Pacific Time</span>}
              </div>
        {step === 1 && <div className="space-y-5">
          {companies.length > 0 && <div><div className={styles.fieldHeading}><span>Company</span>{!useNewCompany && <button type="button" className={styles.textButton} onClick={() => { setUseNewCompany(true); setBusiness(""); setLocationId(""); }}>+ New company</button>}</div><CustomSelect ariaLabel="Company page" searchable={companies.length > 8} value={useNewCompany ? "__new__" : business} onChange={(value) => { if (value === "__new__") { setUseNewCompany(true); setBusiness(""); setLocationId(""); } else { const company = companies.find((item) => item.name === value); const firstLocation = company?.locations?.find((item) => item.primary) ?? company?.locations?.[0]; setUseNewCompany(false); setBusiness(value); setLocationId(firstLocation?.id ?? ""); if (company) { setCity(firstLocation?.location ?? company.location); setServiceRadiusMiles(String(firstLocation?.serviceRadiusMiles ?? company.serviceRadiusMiles)); } } }} buttonClassName={inputClass}>{companies.map((company) => <option key={company.id} value={company.name}>{company.name} · {company.listingCount} {company.listingCount === 1 ? "listing" : "listings"}</option>)}<option value="__new__">+ Create another company page</option></CustomSelect></div>}
          {(useNewCompany || companies.length === 0) && <label className="block"><span className="mb-2 block text-sm font-bold">Company name</span><input value={business} onChange={(event) => setBusiness(event.target.value)} placeholder="e.g. BubsBookings" className={inputClass} /><span className={styles.help}>This creates the main public page that holds the company&apos;s listings, team, and identity.</span></label>}
          <fieldset><legend className="mb-2 text-sm font-bold">How do you provide this service?</legend><div className={styles.choices}>{(["IN_PERSON", "REMOTE", "BOTH"] as const).map((value) => <label key={value} className={styles.choice} data-selected={deliveryType === value}><input type="radio" name="deliveryType" value={value} checked={deliveryType === value} onChange={() => setDeliveryType(value)} className="sr-only" /><span className={styles.choiceTitle}><UiIcon name={deliveryIcons[value]} />{deliveryLabel(value)}{deliveryType === value && <UiIcon name="check" className={styles.choiceCheck} />}</span><span className={styles.help}>{value === "IN_PERSON" ? "You travel to the customer or they come to you." : value === "REMOTE" ? "The service is completed online within the U.S. marketplace." : "Customers can choose online or in person."}</span></label>)}</div></fieldset>
          {deliveryType !== "REMOTE" ? <div className={styles.fields}>{!useNewCompany && (companies.find((item) => item.name === business)?.locations.length ?? 0) > 0 ? <label className="block"><span className="mb-2 block text-sm font-bold">Service location</span><CustomSelect ariaLabel="Service location" searchable value={locationId} onChange={(value) => { const company = companies.find((item) => item.name === business); const selected = company?.locations.find((item) => item.id === value); setLocationId(value); if (selected) { setCity(selected.location); setServiceRadiusMiles(String(selected.serviceRadiusMiles)); } }} buttonClassName={inputClass}>{companies.find((item) => item.name === business)?.locations.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.location}</option>)}</CustomSelect><span className={styles.help}>Add or edit branches from Service locations in your dashboard.</span></label> : <label className="block"><span className="mb-2 block text-sm font-bold">Primary service area</span><UsCitySelector value={city} onChange={setCity} className={inputClass} /><span className={styles.help}>Choose where customers can book the in-person service.</span></label>}<div className="block"><p className="mb-2 text-sm font-bold">Working radius</p><RadiusSelector value={Number(serviceRadiusMiles)} onChange={(value) => setServiceRadiusMiles(String(value))} /><span className={styles.help}>Your in-person listing appears to customers in this range.</span></div></div> : <div className={styles.inlineNote}><strong>No service radius needed.</strong> Your account location remains private and is used only for account, payment, and marketplace eligibility, not remote search distance.</div>}
          <label className="block"><span className="mb-2 block text-sm font-bold">Business contact number</span><input type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(formatUsPhone(event.target.value))} placeholder="(425) 555-0123" className={inputClass} /><span className={styles.help}>Required for provider screening. We check it here so you can fix it before continuing.</span></label>
          {companies.length === 0 && <label className="block"><span className="mb-2 block text-sm font-bold">Creator or partner referral code <span className="font-normal text-[#74827b]">(optional)</span></span><input value={referralCode} onChange={(event) => setReferralCode(event.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32))} autoCapitalize="characters" autoComplete="off" placeholder="e.g. MIKE" className={inputClass} /><span className={styles.help}>If you followed a partner link, we already saved it. Entering a valid code here intentionally replaces that saved referral before your provider profile is created. Attribution locks after setup.</span></label>}
        </div>}

        {step === 2 && <div className="space-y-5">
          <div className={styles.fields}>
          <label className="block"><span className="mb-2 block text-sm font-bold">Service category</span><CustomSelect ariaLabel="Service category" searchable value={category} onChange={(value) => setCategory(value)} buttonClassName={inputClass}><option value="">Choose a category</option>{SERVICE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}<option value="__custom__">Other / custom category…</option></CustomSelect>{category === "__custom__" && <input aria-label="Custom service category" value={customCategory} onChange={(event) => setCustomCategory(event.target.value)} maxLength={80} placeholder="Type your service category" className={`${inputClass} mt-3`} />}</label>
          <label className="block"><span className="mb-2 block text-sm font-bold">Service title</span><input value={service} onChange={(event) => setService(event.target.value)} placeholder="e.g. Weekly lawn care" className={inputClass} /></label>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Pricing type</legend>
            <div className={styles.choices}>{pricingChoices.map(([value, label, icon]) => (
              <label key={value} className={styles.choice} data-selected={pricingType === value}>
                <input type="radio" className="sr-only" name="pricingType" value={value} checked={pricingType === value} onChange={() => { setPricingType(value); if (value === "HOURLY") { setDurationUnit("hours"); setDurationAmount("2"); } }} />
                <span className={styles.choiceTitle}><UiIcon name={icon} />{label}{pricingType === value && <UiIcon name="check" className={styles.choiceCheck} />}</span>
              </label>
            ))}</div>
            {pricingType === "QUOTE_ONLY" && <p className={styles.help}>Customers will contact you for a personalized quote instead of booking at a fixed price.</p>}
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">{pricingType !== "QUOTE_ONLY" && <label className="block"><span className="mb-2 block text-sm font-bold">{pricingType === "HOURLY" ? "Hourly rate" : "Starting price"}</span><div className="relative"><span className="absolute left-4 top-3.5 text-sm text-[#65766d]">$</span><input type="number" min="0.50" max={pricingType === "HOURLY" ? MAX_HOURLY_RATE_CENTS / 100 : undefined} step="0.01" value={price} onChange={(event) => { setPrice(event.target.value); if (error === "Enter a valid hourly rate ($0.50–$100,000).") setError(""); }} placeholder="e.g. 75.00" className={`${inputClass} pl-8`} /></div><span className={styles.help}>{pricingType === "HOURLY" ? "The rate for one hour." : "Decimals are allowed."}</span></label>}{pricingType !== "HOURLY" && <label className="block"><span className="mb-2 block text-sm font-bold">Estimated job duration</span><div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2"><input aria-label="Estimated job duration" type="number" min={durationUnit === "hours" ? "0.25" : "0.01"} step={durationUnit === "hours" ? "0.25" : "0.01"} value={durationAmount} onChange={(event) => setDurationAmount(event.target.value)} placeholder="2" className={inputClass} /><CustomSelect ariaLabel="Duration unit" value={durationUnit} onChange={(value) => setDurationUnit(value as "hours" | "days")} buttonClassName={inputClass}><option value="hours">Hours</option><option value="days">Days</option></CustomSelect></div><span className={styles.help}>This duration is reserved on the provider calendar.</span></label>}</div>
          {pricingType === "HOURLY" && price.trim() !== "" && hourlyPreview === null && <p role="alert" className="text-sm font-bold text-[#9b4934]">Enter a valid hourly rate ($0.50–$100,000).</p>}
          {pricingType === "HOURLY" && hourlyPreview !== null && <p aria-live="polite" className="text-sm font-bold">Rate preview: ${(hourlyPreview / 100).toFixed(2)}/hr. Final payment is based on the approved timesheet.</p>}
          {pricingType === "HOURLY" && <HourlyEstimateFields shorter={estimateShorter} longer={estimateLonger} onShorter={setEstimateShorter} onLonger={setEstimateLonger} inputClass={inputClass} />}
          {pricingType === "HOURLY" && <p className={styles.inlineNote}>Customers request a project with a maximum approved work limit, not prepaid hours. Track time, submit one final timesheet, and get paid after review. The rate is locked per project. No minimum duration, old billing increments, or automatic charges apply.</p>}
          <label className="block"><span className="mb-2 block text-sm font-bold">What&apos;s included?</span><textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe what customers can expect..." rows={3} minLength={30} maxLength={2000} className={`${inputClass} resize-none`} /><span className={styles.fieldHeading}><span className={styles.help}>Minimum 30 characters</span><span className={styles.help}>{description.length.toLocaleString("en-US")} / 2,000</span></span></label>
          {deliveryType !== "IN_PERSON" && <label className="block"><span className="mb-2 block text-sm font-bold">How remote delivery works <span className="font-normal text-[#74827b]">(optional)</span></span><textarea value={remoteDeliveryDetails} onChange={(event) => setRemoteDeliveryDetails(event.target.value)} placeholder="For example: We meet by video call and share final files through an agreed secure method." rows={3} maxLength={1000} className={`${inputClass} resize-none`} /></label>}
        </div>}

        {step === 3 && <div>
          <p className={styles.intro}>Choose the days and hours you accept bookings.</p>
          <div className={styles.schedule}>{days.map((day) => {
            const enabled = selectedDays.includes(day);
            const hours = dayHours[day];
            return (
              <div key={day} className={styles.day}>
                <button type="button" aria-pressed={enabled} aria-label={`${dayNames[day]} availability`} onClick={() => toggleDay(day)} className={styles.dayToggle}>
                  <span className={styles.switch} aria-hidden="true" />{dayNames[day]}
                </button>
                {enabled ? <>
                  <div className={styles.times}>
                    {hours.open24Hours ? <span className={styles.help}>Available all day</span> : <>
                      <TimePicker ariaLabel={`${day} start time`} value={hours.startTime} onChange={(startTime) => updateDayHours(day, { startTime })} minuteStep={5} buttonClassName={inputClass} />
                      <span className={styles.help}>to</span>
                      <TimePicker ariaLabel={`${day} end time`} value={hours.endTime} onChange={(endTime) => updateDayHours(day, { endTime })} minuteStep={5} buttonClassName={inputClass} />
                    </>}
                  </div>
                  <label className={styles.allDay}><input type="checkbox" aria-label={`${dayNames[day]}: Open 24 hours`} checked={hours.open24Hours} onChange={(event) => updateDayHours(day, { open24Hours: event.target.checked })} />Open 24 hours</label>
                </> : <span className={styles.help}>Unavailable</span>}
              </div>
            );
          })}</div>
          <label className={styles.agreement}><input type="checkbox" required checked={acceptedProviderAgreement} onChange={(event) => setAcceptedProviderAgreement(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#183126]" /><span className="text-sm leading-6">I have read and agree to the <Link href="/provider-agreement" target="_blank" className={styles.link}>Provider Agreement</Link>, including the <Link href="/payment-billing" target="_blank" className={styles.link}>payment and billing</Link>, payout-delay, refund, and transfer-reversal terms.</span></label>
        </div>}

        {error && <p role="alert" className={styles.error}>{error}</p>}
            </div>
          </div>
          <aside className={styles.aside} aria-label={step === 1 ? "Listing photos and pricing" : "Listing preview and guidance"}>
            {step === 1 ? (
              <section className={styles.sideCard} aria-labelledby="wizard-photos-heading">
                <div className={styles.fieldHeading}>
                  <h3 id="wizard-photos-heading">Listing photos <span>(optional)</span></h3>
                  <span className={styles.count} aria-live="polite">{photos.length} of 5</span>
                </div>
                <p className={styles.intro}>The first photo is your cover.</p>
                <div className={styles.dropZone} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }} onDrop={(event) => { event.preventDefault(); addPhotos(event.dataTransfer.files); }}>
                  <label className={styles.photoPicker}>
                    <UiIcon name="upload" />Choose photos
                    <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={saving} onChange={(event) => { addPhotos(event.currentTarget.files); event.currentTarget.value = ""; }} className="sr-only" />
                  </label>
                  <p>or drag and drop here</p>
                  <p className={styles.help}>JPG, PNG or WebP · Up to {LISTING_IMAGE_MAX_MB} MB each</p>
                </div>
                {photoError && <p role="alert" className={styles.photoError}>{photoError}</p>}
                {photos.length > 0 && <ul className={styles.thumbnails} aria-label="Selected photos">{photos.map((photo, index) =>
                  <li key={photo.preview} className={styles.thumb}>
                    <div role="img" aria-label={`Selected listing photo ${index + 1}`} style={{ backgroundImage: `url("${photo.preview}")` }} />
                    {index === 0 && <span className={styles.cover}>Cover</span>}
                    <button type="button" onClick={() => removePhoto(photo.preview)} aria-label={`Remove photo ${index + 1}`} className={styles.remove}><UiIcon name="close" /></button>
                  </li>
                )}</ul>}
              </section>
            ) : (
              <section className={styles.sideCard} aria-labelledby="wizard-preview-heading">
                <div className={styles.fieldHeading}>
                  <h3 id="wizard-preview-heading"><UiIcon name="search" />Listing preview</h3>
                  <button type="button" disabled={saving} className={styles.textButton} onClick={editPhotos}>Edit photos</button>
                </div>
                {photos[0] ?
                  <div className={styles.previewPhoto} role="img" aria-label="Listing cover photo" style={{ backgroundImage: `url("${photos[0].preview}")` }}><span className={styles.cover}>1 / {photos.length}</span></div>
                  : <div className={styles.previewPlaceholder}><UiIcon name="camera" />No cover photo yet</div>}
                <p className={styles.previewTitle}>{service.trim() || "Your service title"}</p>
                <p>{business.trim() || "Your company"}</p>
                <p className={styles.detail}><UiIcon name={deliveryType === "REMOTE" ? "monitor" : "map-pin"} />{previewLocation}</p>
                <div className={styles.previewFacts}>
                  {pricingType === "QUOTE_ONLY" ? <strong>Request a quote</strong> : pricingType === "HOURLY" ? (
                    hourlyPreview !== null ? <span><strong>{money.format(hourlyPreview / 100)}</strong> / hr</span> : <span>Hourly rate not set</span>
                  ) : pricedDraft ? <span>From <strong>{money.format(previewAmount)}</strong></span> : <span>Starting price not set</span>}
                  {pricingType !== "HOURLY" && <span className={styles.detail}><UiIcon name="clock" />{durationLabel}</span>}
                </div>
              </section>
            )}
            <section className={styles.callout} aria-labelledby="wizard-tip-heading">
              <h3 id="wizard-tip-heading"><UiIcon name={(["billing", "info", "shield"] as const)[step - 1]} />{step === 1 ? "Free to list. No lead fees." : step === 2 ? "Pricing tip" : "Before you go live"}</h3>
              <p>{step === 1 ? "Messages and quotes are free. Booking fees apply to completed paid bookings. Stripe processing is separate." : step === 2 ? "Tell customers what your price covers and what might cost extra." : "When you finish, BubsBookings checks your verified email, contact number, profile completeness, and listing language. Your listing stays private until you complete Stripe’s document check confirming you are at least 18 and finish any required payout setup."}</p>
              {step === 1 && <>
                {showSelectedPlan && <p><strong>{plan === "pro" ? "Pro" : "Starter"} plan selected</strong></p>}
                <Link href="/pricing" className={styles.calloutLink}>View pricing <UiIcon name="external-link" /></Link>
              </>}
            </section>
          </aside>
          <div className={styles.footer}>
            {step > 1 && <button type="button" disabled={saving} onClick={() => { setStep(step - 1); setError(""); }} className={styles.textButton}><UiIcon name="arrow-left" />Back</button>}
            <button type="submit" disabled={saving} className={styles.continue}>{saving ? photos.length > 0 ? "Saving & uploading…" : "Saving…" : <>{step === 3 ? "Finish setup" : step === 2 ? "Continue to availability" : "Continue to service details"}<UiIcon name="arrow-right" /></>}</button>
          </div>
        </form>
      </div>
    </section>
  );
}
