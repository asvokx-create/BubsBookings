"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";
import NotificationBell from "@/components/notification-bell";
import ProfileAvatar from "@/components/profile-avatar";
import UiIcon from "@/components/ui-icon";

function AccountDropdown({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener("pointerdown", closeOutside, true);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside, true);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const linkClass = "flex min-h-12 items-center gap-3 rounded-xl px-3 hover:bg-[var(--site-hover)] focus-visible:bg-[var(--site-hover)]";
  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label="My account"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(value => !value)}
        className="account-nav-trigger flex items-center gap-2 rounded-full border border-[#183126]/8 bg-white/70 px-2.5 py-1.5 text-sm font-semibold shadow-sm backdrop-blur transition hover:border-[#183126]/15 hover:bg-white hover:shadow-md sm:px-3"
      >
        <ProfileAvatar name={name} imageUrl={imageUrl} className="h-8 w-8 text-xs" />
        <span className="hidden sm:inline">My account</span>
        <UiIcon name="chevron-down" className={`hidden h-4 w-4 sm:block ${open ? "rotate-180" : ""}`} />
      </button>
      <nav
        id={panelId}
        aria-label="Account options"
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-[var(--site-line)] bg-[var(--site-paper)] p-2 text-sm font-semibold text-[var(--site-ink)] shadow-xl max-[380px]:-right-10"
      >
        <Link href="/account" prefetch={false} onClick={() => setOpen(false)} className={linkClass}>
          <UiIcon name="profile" className="h-5 w-5" />Customer account
        </Link>
        <Link href="/provider/dashboard" prefetch={false} onClick={() => setOpen(false)} className={linkClass}>
          <UiIcon name="services" className="h-5 w-5" />Provider account
        </Link>
      </nav>
    </div>
  );
}

export default function AccountNav({ projectsActive = false }: { projectsActive?: boolean } = {}) {
  const { data: session, isPending } = authClient.useSession();
  const mounted = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const [affiliateAccess,setAffiliateAccess]=useState<{userId:string;isAffiliate:boolean}|null>(null);

  useEffect(()=>{
    if(!session?.user.id)return;
    let active=true;
    const userId=session.user.id;
    void fetch("/api/account/navigation",{cache:"no-store"})
      .then(async response=>response.ok?response.json() as Promise<{authenticated:boolean;isAffiliate:boolean}>:null)
      .then(result=>{if(active)setAffiliateAccess({userId,isAffiliate:Boolean(result?.authenticated&&result.isAffiliate)});})
      .catch(()=>{if(active)setAffiliateAccess({userId,isAffiliate:false});});
    return()=>{active=false;};
  },[session?.user.id]);

  if (!mounted || isPending) {
    return <div aria-label="Loading account" className="h-10 w-10 animate-pulse rounded-full bg-[#183126]/8 min-[380px]:w-28" />;
  }

  if (session) {
    const name = session.user.name?.trim() || "My account";
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        {affiliateAccess?.userId===session.user.id&&affiliateAccess.isAffiliate?<Link href="/affiliate" className="hidden min-h-10 items-center rounded-full bg-[#eee25a] px-4 py-2 text-sm font-bold shadow-sm transition hover:bg-[#f5e96c] md:inline-flex">Partner dashboard</Link>:null}
        <AccountDropdown key={session.user.id} name={name} imageUrl={session.user.image} />
        <Link href="/account/projects" aria-current={projectsActive ? "page" : undefined} className={`hidden rounded-full px-3 py-2 text-sm font-bold md:inline-flex ${projectsActive ? "underline decoration-2 underline-offset-8" : ""}`}>Projects</Link><NotificationBell />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link href="/login" className="hidden whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold hover:bg-white min-[380px]:inline-flex sm:px-4">Log in</Link>
      <Link href="/signup" className="whitespace-nowrap rounded-full bg-[#173d2e] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(23,61,46,.18)] hover:bg-[#265842] sm:px-5">Sign up</Link>
    </div>
  );
}
