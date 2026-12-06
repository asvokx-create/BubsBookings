"use client";

import { useRouter, useSearchParams } from "next/navigation";
import CustomSelect from "@/components/custom-select";

export default function SortSelect({ value, remote = false, pathname = "/services", anchor = "service-listings" }: { value: string; remote?: boolean; pathname?: string; anchor?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function changeSort(nextSort: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextSort === "newest") params.delete("sort");
    else params.set("sort", nextSort);
    router.push(`${pathname}?${params.toString()}#${anchor}`);
  }

  return (
    <label className="sort-control inline-flex min-h-11 max-w-full items-center rounded-full border border-[#183126]/12 bg-white text-sm">
      <span className="font-semibold text-[#58675e]">Sort</span>
      <CustomSelect ariaLabel="Sort services" value={value} onChange={changeSort} className="w-[7.25rem] shrink-0" buttonClassName="sort-control-select min-w-0 min-h-8 border-0 bg-transparent px-1 py-0 font-bold outline-none">
        {!remote && <option value="nearest">Nearest</option>}
        <option value="newest">Newest</option>
        <option value="price-low">Lowest displayed price/rate</option>
        <option value="price-high">Highest displayed price/rate</option>
      </CustomSelect>
    </label>
  );
}
