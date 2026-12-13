"use client";

import { useEffect, useRef, type ReactNode } from "react";
import UiIcon from "@/components/ui-icon";

export default function ServiceFiltersMenu({
  initiallyOpen,
  trigger,
  children,
}: {
  initiallyOpen: boolean;
  trigger: ReactNode;
  children: ReactNode;
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  function closeFilters() {
    const details = detailsRef.current;
    if (!details) return;
    details.open = false;
    details.querySelector("summary")?.focus({ preventScroll: true });
  }

  useEffect(() => {
    function closeWhenClickingOutside(event: PointerEvent) {
      const details = detailsRef.current;
      const target = event.target;
      if (!details?.open || !(target instanceof Node) || details.contains(target)) return;
      // CustomSelect menus live in a portal. A choice in one of our lists is not an outside tap.
      const owningList = Array.from(details.querySelectorAll<HTMLElement>('[role="combobox"][aria-expanded="true"][aria-controls]'))
        .some((trigger) => document.getElementById(trigger.getAttribute("aria-controls") ?? "")?.contains(target));
      if (!owningList) details.open = false;
    }

    function closeWithEscape(event: KeyboardEvent) {
      if (event.defaultPrevented || event.key !== "Escape" || !detailsRef.current?.open) return;
      closeFilters();
    }

    document.addEventListener("pointerdown", closeWhenClickingOutside);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeWhenClickingOutside);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, []);

  return (
    <details ref={detailsRef} data-marketplace-filters open={initiallyOpen} className="group shrink-0">
      {trigger}
      <div className="marketplace-filters-panel">
        <div className="hidden shrink-0 items-center justify-between border-b px-5 py-2.5 group-open:flex sm:group-open:hidden">
          <p className="text-base font-bold">More filters</p>
          <button type="button" aria-label="Close filters" onClick={closeFilters} className="grid h-11 w-11 place-items-center rounded-full border">
            <UiIcon name="close" className="h-5 w-5" />
          </button>
        </div>
        <div className="marketplace-filters-scroll min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {children}
        </div>
      </div>
    </details>
  );
}
