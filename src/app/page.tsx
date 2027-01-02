"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  ArrowRight,
  ArrowDown,
  UploadCloud,
  Box,
  Layers,
  Cpu,
  CheckCircle2,
  Star,
  ShieldCheck,
  MessageSquare,
} from "lucide-react";
import { INITIAL_CATEGORIES } from "@/lib/mock-data";
import { useAuth } from "@/lib/auth-context";
import ProductCard from "@/components/products/ProductCard";
import CategoryZebraCard from "@/components/categories/CategoryZebraCard";
import CategoryStackMobile from "@/components/categories/CategoryStackMobile";

interface HomeReview {
  id: string;
  rating: number;
  reviewerName: string;
  comment: string;
  feedbackType?: string;
  createdAt: string;
  productName: string;
  productSlug: string;
}

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Upload CAD",
    desc: "Drop STL, OBJ, 3MF, or STEP files for live mesh check.",
    icon: UploadCloud,
  },
  {
    step: "02",
    title: "Slice & quote",
    desc: "Choose filament or 8K resin, finish, and quantity.",
    icon: Layers,
  },
  {
    step: "03",
    title: "3D print",
    desc: "Calibrated FDM and resin printers build your part.",
    icon: Cpu,
  },
  {
    step: "04",
    title: "QC & ship",
    desc: "Optical tolerance check and express delivery.",
    icon: CheckCircle2,
  },
];

export default function HomePage() {
  const router = useRouter();
  const { customer } = useAuth();
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");
  const [categories, setCategories] = useState<any[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [reviews, setReviews] = useState<HomeReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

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
        if (!r.ok) throw new Error("Unable to load catalog");
        return r.json();
      })
      .then(async (data) => {
        const list = Array.isArray(data.products) ? data.products : [];
        setProducts(list);

        // Load real customer reviews from existing /api/products/[slug]/reviews endpoint
        if (list.length > 0) {
          try {
            const reviewResponses = await Promise.all(
              list.slice(0, 8).map(async (prod: any) => {
                const res = await fetch(`/api/products/${prod.slug}/reviews`);
                if (!res.ok) return [];
                const revData = await res.json();
                return (revData.reviews || []).map((rev: any) => ({
                  ...rev,
                  productName: prod.name,
                  productSlug: prod.slug,
                }));
              })
            );
            const flattened = reviewResponses
              .flat()
              .sort(
                (a, b) =>
                  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
            setReviews(flattened);
          } catch {
            setReviews([]);
          }
        }
      })
      .catch((err) => {
        console.error("Error loading products:", err);
        setError("Could not load products right now.");
      })
      .finally(() => {
        setLoading(false);
        setLoadingReviews(false);
      });
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
  };

  const featuredProducts = products.filter((p) => p.isFeatured !== false);
  const filteredProducts =
    activeCategoryFilter === "all"
      ? featuredProducts.length > 0
        ? featuredProducts
        : products
      : products.filter(
          (p) =>
            p.categoryId === activeCategoryFilter ||
            p.category?.slug === activeCategoryFilter
        );

  const firstName = customer?.name ? customer.name.split(" ")[0] : null;

  const useInfiniteCarousel = reviews.length >= 4;
  const displayedReviews = useInfiniteCarousel ? [...reviews, ...reviews] : reviews;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-8 sm:space-y-12">
      {/* 1. Compact Greeting & Mobile Search */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs sm:text-sm text-[var(--ink-muted)] font-medium">
              {firstName ? `Welcome back, ${firstName}` : "Precision 3D printing"}
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--ink)]">
              Discover custom &amp; ready prints
            </h1>
          </div>
          <Link
            href="/products"
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors"
          >
            <span>Browse all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 lg:hidden">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prints or materials..."
              aria-label="Search prints or materials"
              className="app-input w-full h-11 pl-10 pr-3 text-sm"
            />
          </div>
          <Link
            href="/products"
            aria-label="Filter products"
            className="min-w-[44px] min-h-[44px] rounded-[14px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink)]"
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        </form>
      </section>

      {/* 2. Single Promo Banner */}
      <section aria-label="Custom 3D print promo">
        <div className="relative overflow-hidden rounded-[24px] bg-[var(--accent)] p-6 sm:p-8 lg:p-10 text-white shadow-lg">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-3 sm:space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-white text-xs font-semibold">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>STL • OBJ • 3MF • STEP</span>
              </span>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-tight leading-tight">
                Upload your file, get an instant quote
              </h2>
              <p className="text-sm text-white/85 max-w-lg">
                Preview your CAD mesh in 3D, select industrial polymers or 8K resin, and send straight to our print studio.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  href="/custom-print"
                  className="min-h-[44px] px-6 py-2.5 rounded-full bg-white text-[#171617] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#171617] hover:text-white transition-colors shadow-xs"
                >
                  <span>Start custom print</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/#how-it-works"
                  className="min-h-[44px] px-4 py-2.5 rounded-full text-sm font-semibold text-white hover:bg-white/15 inline-flex items-center transition-colors"
                >
                  How it works
                </Link>
              </div>
            </div>

            <div className="md:col-span-5 flex items-center justify-center">
              <div className="relative w-48 h-40 sm:w-64 sm:h-48 rounded-[24px] bg-[#171617]/20 border border-white/25 flex items-center justify-center p-4">
                <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-white flex items-center justify-center shadow-md">
                  <Box className="w-16 h-16 sm:w-20 sm:h-20 text-[#171617]" strokeWidth={1.35} />
                </div>
                <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#171617] text-white text-[11px] font-medium whitespace-nowrap">
                  Live 3D mesh check
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Categories — Stacked Mobile Cards (~70% size) & Desktop Portrait Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">Categories</h2>
          <Link
            href="/categories"
            className="min-h-[44px] inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors"
          >
            <span>See all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <CategoryStackMobile categories={categories} />

        <div className="hidden lg:grid lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <CategoryZebraCard
              key={cat.id}
              id={cat.id}
              name={cat.name}
              slug={cat.slug}
              image={cat.image || cat.imageUrl}
            />
          ))}
        </div>
      </section>

      {/* 4. Featured Products Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">
            Featured prints
          </h2>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setActiveCategoryFilter("all")}
              className={`min-h-[44px] px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                activeCategoryFilter === "all"
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--bg-surface)] text-[var(--ink)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
              }`}
            >
              All featured
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryFilter(cat.slug)}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeCategoryFilter === cat.slug
                    ? "bg-[var(--accent)] text-white"
                    : "bg-[var(--bg-surface)] text-[var(--ink)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="app-card p-3 space-y-3 animate-pulse">
                <div className="aspect-square rounded-[18px] bg-[var(--bg-canvas)]" />
                <div className="h-4 bg-[var(--bg-canvas)] rounded-full w-3/4" />
                <div className="h-3 bg-[var(--bg-canvas)] rounded-full w-1/2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="app-card p-8 text-center space-y-3">
            <p className="text-sm font-medium text-[var(--ink)]">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 rounded-full app-pill-accent text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="app-card p-8 sm:p-10 text-center space-y-3">
            <p className="text-sm text-[var(--ink-muted)]">
              No products matched this filter right now. Need a custom 3D print?
            </p>
            <Link
              href="/custom-print"
              className="min-h-[44px] px-5 rounded-full app-pill-accent text-xs font-semibold inline-flex items-center gap-2"
            >
              <span>Upload your 3D file</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
            {filteredProducts.slice(0, 10).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 5. How It Works — Small Cards with Icon + Animated Arrow Process Flow */}
      <section id="how-it-works" className="space-y-4 scroll-mt-24">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">
              How it works
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Simple 4-step process from CAD file to doorstep
            </p>
          </div>
          <Link
            href="/custom-print"
            className="min-h-[44px] inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[var(--accent)] hover:underline"
          >
            <span>Start upload</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-stretch gap-2.5 lg:gap-2">
          {PROCESS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            const isLast = idx === PROCESS_STEPS.length - 1;
            return (
              <React.Fragment key={item.step}>
                <div className="app-card p-4 sm:p-5 flex-1 flex items-start gap-3.5">
                  <span className="w-11 h-11 rounded-[14px] bg-[var(--tile-pink)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.85} />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <span className="text-[11px] font-bold text-[var(--accent)] block">
                      Step {item.step}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--ink)]">{item.title}</h3>
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>

                {!isLast && (
                  <div
                    aria-hidden="true"
                    className="flex items-center justify-center py-0.5 lg:py-0 lg:px-1 shrink-0"
                  >
                    <span className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)]">
                      <ArrowRight className="w-4 h-4 hidden lg:block anim-arrow-x" />
                      <ArrowDown className="w-4 h-4 lg:hidden anim-arrow-y" />
                    </span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* 6. Real Customer Feedback — Infinite Carousel */}
      <section id="reviews" className="space-y-4 scroll-mt-24">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">
              Customer reviews
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Verified feedback submitted on Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup> products
            </p>
          </div>
          <Link
            href="/products"
            className="min-h-[44px] inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <span>Shop &amp; review</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loadingReviews ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="app-card p-5 h-36 animate-pulse" />
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="app-card p-8 text-center space-y-2.5">
            <MessageSquare className="w-7 h-7 text-[var(--ink-muted)] mx-auto" />
            <h3 className="text-sm font-bold text-[var(--ink)]">
              No verified customer reviews yet
            </h3>
            <p className="text-xs text-[var(--ink-muted)] max-w-sm mx-auto">
              Real customer feedback submitted on product pages will appear here automatically.
            </p>
            <Link
              href="/products"
              className="inline-flex min-h-[44px] items-center px-5 rounded-full app-pill-accent text-xs font-semibold mt-1"
            >
              Explore products
            </Link>
          </div>
        ) : useInfiniteCarousel ? (
          <div className="review-marquee-wrap overflow-hidden">
            <div className="review-marquee-track gap-4 py-1">
              {displayedReviews.map((rev, idx) => (
                <article
                  key={`${rev.id}-${idx}`}
                  className="app-card p-5 w-[280px] sm:w-[320px] shrink-0 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5 text-[var(--accent)]">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating
                                ? "fill-[var(--accent)] text-[var(--accent)]"
                                : "text-[var(--border-strong)]"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-700">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed line-clamp-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--ink)] truncate">
                        {rev.reviewerName}
                      </div>
                      <Link
                        href={`/products/${rev.productSlug}`}
                        className="text-[11px] text-[var(--ink-muted)] hover:underline truncate block"
                      >
                        {rev.productName}
                      </Link>
                    </div>
                    <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                      {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="app-card p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-[var(--accent)]">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < rev.rating
                              ? "fill-[var(--accent)] text-[var(--accent)]"
                              : "text-[var(--border-strong)]"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/15 text-emerald-700">
                      <ShieldCheck className="w-3 h-3" /> Verified
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed line-clamp-3">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--ink)] truncate">
                      {rev.reviewerName}
                    </div>
                    <Link
                      href={`/products/${rev.productSlug}`}
                      className="text-[11px] text-[var(--ink-muted)] hover:underline truncate block"
                    >
                      {rev.productName}
                    </Link>
                  </div>
                  <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                    {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
