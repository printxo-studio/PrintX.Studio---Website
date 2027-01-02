"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  Layers,
  ArrowUpDown,
} from "lucide-react";
import { INITIAL_CATEGORIES } from "@/lib/mock-data";
import ProductCard from "@/components/products/ProductCard";

function ProductCatalogContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const initialSearch = searchParams.get("search") || "";

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedMaterial, setSelectedMaterial] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "rating">(
    "featured"
  );
  const [priceMax, setPriceMax] = useState<number>(10000);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [categories, setCategories] = useState<any[]>(INITIAL_CATEGORIES);
  const [publishedProducts, setPublishedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSearchQuery(searchParams.get("search") || "");
    const catParam = searchParams.get("category");
    if (catParam) setSelectedCategory(catParam);
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.categories && Array.isArray(d.categories) && d.categories.length > 0) {
          setCategories(d.categories);
        }
      })
      .catch(() => {});

    setLoading(true);
    setError(null);
    fetch("/api/products")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to fetch catalog");
        return r.json();
      })
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          setPublishedProducts(data.products);
        } else {
          setPublishedProducts([]);
        }
      })
      .catch((err) => {
        console.error("Error loading products:", err);
        setError("Unable to load products right now.");
        setPublishedProducts([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const allMaterials = useMemo(() => {
    const set = new Set<string>();
    publishedProducts.forEach((p) => {
      const simplified = (p.material || "PLA").split(" ")[0];
      set.add(simplified);
    });
    return Array.from(set);
  }, [publishedProducts]);

  const maxCatalogPrice = useMemo(() => {
    const highest = publishedProducts.reduce(
      (max, p) => Math.max(max, Number(p.salePrice ?? p.price ?? 0)),
      3500
    );
    return Math.max(3500, Math.ceil(highest / 500) * 500);
  }, [publishedProducts]);

  const filteredProducts = useMemo(() => {
    return publishedProducts
      .filter((product) => {
        if (searchQuery.trim()) {
          const query = searchQuery.toLowerCase();
          const matchesName = product.name.toLowerCase().includes(query);
          const matchesDesc = (product.shortDescription || "").toLowerCase().includes(query);
          const matchesMaterial = (product.material || "").toLowerCase().includes(query);
          if (!matchesName && !matchesDesc && !matchesMaterial) return false;
        }

        if (selectedCategory !== "all") {
          const cat = INITIAL_CATEGORIES.find((c) => c.slug === selectedCategory);
          const matchesCat =
            (cat && product.categoryId === cat.id) ||
            product.categoryId === selectedCategory ||
            product.category?.slug === selectedCategory;
          if (!matchesCat) return false;
        }

        if (selectedMaterial !== "all") {
          if (!(product.material || "").toLowerCase().includes(selectedMaterial.toLowerCase())) {
            return false;
          }
        }

        if (inStockOnly && product.stockQuantity <= 0) {
          return false;
        }

        const effectivePrice = product.salePrice ?? product.price;
        if (effectivePrice > priceMax) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        const priceA = a.salePrice ?? a.price;
        const priceB = b.salePrice ?? b.price;

        if (sortBy === "price-asc") return priceA - priceB;
        if (sortBy === "price-desc") return priceB - priceA;
        if (sortBy === "rating") return (b.rating ?? 0) - (a.rating ?? 0);
        return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
      });
  }, [
    publishedProducts,
    searchQuery,
    selectedCategory,
    selectedMaterial,
    inStockOnly,
    sortBy,
    priceMax,
  ]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedMaterial("all");
    setInStockOnly(false);
    setSortBy("featured");
    setPriceMax(maxCatalogPrice);
  };

  const hasActiveFilters =
    selectedCategory !== "all" ||
    selectedMaterial !== "all" ||
    inStockOnly ||
    Boolean(searchQuery) ||
    priceMax < maxCatalogPrice;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup> Store
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[var(--ink)] tracking-tight">
            Shop 3D prints
          </h1>
        </div>
        <Link
          href="/categories"
          className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink)] inline-flex items-center self-start sm:self-auto hover:border-[var(--border-strong)]"
        >
          Browse categories
        </Link>
      </div>

      {/* Unified Filter Card */}
      <div className="app-card p-3.5 sm:p-5 space-y-3">
        {/* Search + Sort + Advanced Filter Trigger */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative w-full sm:flex-1">
            <Search
              className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, filament, or keywords..."
              aria-label="Search catalog"
              className="app-input w-full h-11 pl-10 pr-10 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 justify-between sm:justify-end">
            <div className="relative flex-1 sm:flex-initial">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort products"
                className="app-input w-full sm:w-auto h-11 pl-3.5 pr-8 text-xs font-semibold appearance-none cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to high</option>
                <option value="price-desc">Price: High to low</option>
                <option value="rating">Top rated</option>
              </select>
              <ArrowUpDown className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={() => setIsFiltersOpen(!isFiltersOpen)}
              className={`min-h-[44px] px-4 rounded-[14px] border text-xs font-semibold flex items-center gap-2 transition-colors ${
                isFiltersOpen
                  ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                  : "bg-[var(--bg-canvas)] text-[var(--ink)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === "all"
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--bg-canvas)] text-[var(--ink)] border border-[var(--border-subtle)]"
            }`}
          >
            All ({publishedProducts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === cat.slug
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--bg-canvas)] text-[var(--ink)] border border-[var(--border-subtle)]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Material Chips */}
        {allMaterials.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedMaterial("all")}
              className={`min-h-[34px] px-3.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                selectedMaterial === "all"
                  ? "bg-[var(--ink)] text-[var(--bg-surface)]"
                  : "bg-[var(--bg-subtle)] text-[var(--ink)]"
              }`}
            >
              All materials
            </button>
            {allMaterials.map((mat) => (
              <button
                key={mat}
                type="button"
                onClick={() => setSelectedMaterial(mat)}
                className={`min-h-[34px] px-3.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedMaterial === mat
                    ? "bg-[var(--ink)] text-[var(--bg-surface)]"
                    : "bg-[var(--bg-subtle)] text-[var(--ink)]"
                }`}
              >
                {mat}
              </button>
            ))}
          </div>
        )}

        {/* Expandable Price & Stock Controls inside same card */}
        {isFiltersOpen && (
          <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 max-w-sm space-y-2">
              <div className="flex justify-between text-xs font-semibold text-[var(--ink)]">
                <span>Maximum price</span>
                <span>₹{priceMax.toLocaleString("en-IN")}</span>
              </div>
              <input
                type="range"
                min={400}
                max={maxCatalogPrice}
                step={50}
                value={Math.min(priceMax, maxCatalogPrice)}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-[var(--ink)] min-h-[40px]">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="w-4 h-4 rounded accent-[var(--accent)]"
              />
              <span>In-stock ready to ship only</span>
            </label>

            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[40px] px-4 rounded-full bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--ink)] inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        )}

        {/* Results Count & Clear inside same card */}
        <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>
            Showing <strong className="text-[var(--ink)]">{filteredProducts.length}</strong>{" "}
            {filteredProducts.length === 1 ? "product" : "products"}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-[var(--ink)] underline inline-flex items-center"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Product Grid: 2 cols mobile, 4-5 cols desktop */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
            <div key={idx} className="app-card p-3 space-y-3 animate-pulse">
              <div className="aspect-square rounded-[18px] bg-[var(--bg-canvas)]" />
              <div className="h-4 bg-[var(--bg-canvas)] rounded-full w-3/4" />
              <div className="h-3 bg-[var(--bg-canvas)] rounded-full w-1/2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="app-card p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--ink)]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-5 rounded-full app-pill-accent text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="app-card p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--ink-muted)] mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[var(--ink)]">
            {publishedProducts.length === 0
              ? "No published products yet"
              : "No products match your filters"}
          </h3>
          <p className="text-xs text-[var(--ink-muted)] max-w-sm mx-auto">
            {publishedProducts.length === 0
              ? "Products are published directly from our BOS. You can upload custom 3D files anytime."
              : "Try clearing filters or searching for another material or item."}
          </p>
          {publishedProducts.length === 0 ? (
            <Link
              href="/custom-print"
              className="inline-flex min-h-[44px] items-center px-5 rounded-full app-pill-accent text-xs font-semibold"
            >
              Upload custom 3D file
            </Link>
          ) : (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-5 rounded-full bg-[var(--ink)] text-[var(--bg-surface)] text-xs font-semibold"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 text-sm text-[var(--ink-muted)]">
          Loading catalog...
        </div>
      }
    >
      <ProductCatalogContent />
    </Suspense>
  );
}
