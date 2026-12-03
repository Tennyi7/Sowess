import React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { ProductWithDetails } from "@/lib/db/catalogue";

interface ShopCatalogueViewProps {
  locale: Locale;
  heading: string;
  basePath: string;
  isAvailabilityCollection?: boolean;
  products: ProductWithDetails[];
  activeSearch: string;
  activeCategory: string;
  activeAvailability: string;
  activeSort: string;
}

const CATEGORIES = ["all", "tops", "outerwear", "bottoms", "accessories"] as const;

export function ShopCatalogueView({
  locale,
  heading,
  basePath,
  isAvailabilityCollection = false,
  products,
  activeSearch,
  activeCategory,
  activeAvailability,
  activeSort,
}: ShopCatalogueViewProps) {
  const dict = getDictionary(locale);

  function buildHref(overrides: Partial<Record<"q" | "category" | "availability" | "sort", string>>) {
    const sp = new URLSearchParams();
    const q = overrides.q ?? activeSearch;
    const cat = overrides.category ?? activeCategory;
    const avail = overrides.availability ?? activeAvailability;
    const sort = overrides.sort ?? activeSort;
    let targetPath = basePath;
    if (isAvailabilityCollection && overrides.availability !== undefined) {
      if (overrides.availability === "all") targetPath = `/${locale}/shop`;
      else if (overrides.availability === "ready_to_ship")
        targetPath = `/${locale}/collections/ready-to-ship`;
      else if (overrides.availability === "pre_order")
        targetPath = `/${locale}/collections/pre-order`;
    }
    if (q) sp.set("q", q);
    if (cat && cat !== "all") sp.set("category", cat);
    if (
      avail &&
      avail !== "all" &&
      !targetPath.endsWith("/ready-to-ship") &&
      !targetPath.endsWith("/pre-order")
    ) {
      sp.set("availability", avail);
    }
    if (sort && sort !== "newest") sp.set("sort", sort);
    const qs = sp.toString();
    return qs ? `${targetPath}?${qs}` : targetPath;
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-8 sm:py-14 lg:px-12">
      {/* Header Row */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E2E1DD] pb-5">
        <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-[0.02em] uppercase text-[#111111]">
          {heading}
        </h1>
        <span className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
          {dict.shop.itemsCount(products.length)}
        </span>
      </div>

      {/* Availability & Category Filter Strip */}
      <div className="mt-5 flex flex-col gap-4 border-b border-[#E2E1DD] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Availability Tabs */}
          {(
            [
              { id: "all", label: dict.shop.all },
              { id: "ready_to_ship", label: dict.availability.readyToShip },
              { id: "pre_order", label: dict.availability.preOrder },
            ] as const
          ).map((tab) => {
            const selected = activeAvailability === tab.id;
            return (
              <Link
                key={tab.id}
                href={buildHref({ availability: tab.id })}
                className={`px-3 py-2 font-mono-archival text-[11px] tracking-[0.1em] uppercase border transition-colors ${
                  selected
                    ? "border-[#111111] bg-[#0A0A0A] text-[#FAFAFA]"
                    : "border-[#E2E1DD] bg-white text-[#111111] hover:border-[#111111]"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}

          <span className="mx-1 hidden sm:inline text-[#E2E1DD]">|</span>

          {/* Category Pills */}
          {CATEGORIES.filter((c) => c !== "all").map((cat) => {
            const selected = activeCategory === cat;
            return (
              <Link
                key={cat}
                href={buildHref({ category: selected ? "all" : cat })}
                className={`px-3 py-2 font-mono-archival text-[11px] tracking-[0.1em] uppercase border transition-colors ${
                  selected
                    ? "border-[#111111] bg-[#F7F6F3] font-semibold text-[#111111]"
                    : "border-transparent text-[#595959] hover:text-[#111111]"
                }`}
              >
                {dict.shop.categories[cat]}
              </Link>
            );
          })}
        </div>

        {/* Search & Sort Form */}
        <form
          action={basePath}
          method="GET"
          className="flex w-full flex-wrap items-center gap-2 lg:w-auto"
        >
          {activeCategory !== "all" && (
            <input type="hidden" name="category" value={activeCategory} />
          )}
          {activeAvailability !== "all" && (
            <input type="hidden" name="availability" value={activeAvailability} />
          )}
          <div className="relative w-full sm:w-64 lg:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8C8C]" />
            <input
              type="search"
              name="q"
              defaultValue={activeSearch}
              placeholder={dict.shop.searchPlaceholder}
              className="h-10 w-full border border-[#E2E1DD] bg-white pl-9 pr-3 text-xs text-[#111111] placeholder:text-[#8C8C8C] focus:border-[#111111] focus:outline-none"
            />
          </div>
          <select
            name="sort"
            defaultValue={activeSort}
            aria-label={dict.shop.sortLabel}
            className="h-10 flex-1 sm:flex-none border border-[#E2E1DD] bg-white px-3 font-mono-archival text-[11px] tracking-[0.06em] uppercase text-[#111111]"
          >
            <option value="newest">{dict.shop.sortNewest}</option>
            <option value="price_asc">{dict.shop.sortPriceAsc}</option>
            <option value="price_desc">{dict.shop.sortPriceDesc}</option>
          </select>
          <button
            type="submit"
            className="h-10 bg-[#0A0A0A] px-4 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA] hover:bg-[#222222]"
          >
            {dict.nav.search}
          </button>
        </form>
      </div>

      {/* Product Grid */}
      {products.length === 0 ? (
        <div className="py-24 text-center border border-[#E2E1DD] mt-8 bg-[#F7F6F3] px-4">
          <p className="font-display text-lg font-medium uppercase tracking-[0.04em] text-[#111111]">
            {dict.shop.emptyTitle}
          </p>
          <p className="mt-2 text-sm text-[#595959]">{dict.shop.emptySubtitle}</p>
          <Link
            href={basePath}
            className="mt-6 inline-flex h-11 items-center bg-[#0A0A0A] px-6 font-mono-archival text-[11px] tracking-[0.12em] uppercase text-[#FAFAFA]"
          >
            {dict.shop.clearFilters}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4 lg:gap-y-12">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}
