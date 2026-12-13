"use client";

import { MouseEvent, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const favoriteCache = new Map<string, Promise<Set<string>>>();

function getFavoriteIds(userId: string) {
  if (!favoriteCache.has(userId)) {
    favoriteCache.set(userId, fetch("/api/favorites")
      .then(async (response) => response.ok ? response.json() as Promise<{ serviceIds: string[] }> : { serviceIds: [] })
      .then((result) => new Set(result.serviceIds)));
  }
  return favoriteCache.get(userId)!;
}

export default function FavoriteButton({ serviceId, serviceTitle, className = "", onChange, showLabel = false }: { serviceId: string; serviceTitle: string; className?: string; onChange?: (saved: boolean) => void; showLabel?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    if (session?.user.id) {
      getFavoriteIds(session.user.id).then((ids) => { if (active) setSaved(ids.has(serviceId)); });
    }
    return () => { active = false; };
  }, [serviceId, session?.user.id]);

  async function toggle(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!session) {
      const query = searchParams.toString();
      const returnPath = `${pathname}${query ? `?${query}` : ""}`;
      router.push(`/login?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    if (saving) return;

    setSaving(true);
    const nextSaved = !saved;
    const response = await fetch(`/api/favorites/${serviceId}`, { method: nextSaved ? "POST" : "DELETE" });
    setSaving(false);
    if (!response.ok) return;

    setSaved(nextSaved);
    const ids = await getFavoriteIds(session.user.id);
    if (nextSaved) ids.add(serviceId); else ids.delete(serviceId);
    onChange?.(nextSaved);
  }

  return (
    <button type="button" onClick={toggle} disabled={saving || sessionPending} aria-label={`${saved ? "Remove" : "Save"} ${serviceTitle}`} aria-pressed={saved} className={`listing-favorite-button grid place-items-center transition disabled:cursor-wait disabled:opacity-60 ${className}`}>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
      </svg>
      {showLabel && <span aria-hidden="true">{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
