"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  ArrowRight,
  ArrowUpRight,
  UploadCloud,
  Box,
  Layers,
  Sparkles,
  Star,
  Home as HomeIcon,
  Gamepad2,
  Briefcase,
  Wrench,
} from "lucide-react";
import { INITIAL_CATEGORIES } from "@/lib/mock-data";
import { useAuth } from "@/lib/auth-context";
import ProductCard from "@/components/products/ProductCard";
import HowItWorksInfographic from "@/components/home/HowItWorksInfographic";

const CATEGORY_ICONS: Record<
  string,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  "desk-and-office": Briefcase,
  "home-and-decor": HomeIcon,
  "gaming-and-cosplay": Gamepad2,
  "miniatures-and-art": Sparkles,
  "engineering-and-parts": Wrench,
};

export default function HomePage() {
  const router = useRouter();
  const { customer } = useAuth();
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>("all");
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [brokenCatImages, setBrokenCatImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch("/api/products")
      .then((r) => {
        if (!r.ok) throw new Error("Unable to load catalog");
        return r.json();
      })
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          setProducts(data.products);
        } else {
          setProducts([]);
        }
      })
      .catch((err) => {
        console.error("Error loading products:", err);
        setError("Could not load products right now.");
      })
      .finally(() => setLoading(false));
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

      {/* 2. Single Promo Banner with Product Cutout (Crimson / Obsidian / White Palette) */}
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

      {/* 3. Categories Section — Rectangular Portrait (3:4) Cards with Hover Animations */}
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

        <div className="flex gap-3 sm:gap-4 overflow-x-auto no-scrollbar pb-2 lg:grid lg:grid-cols-5">
          {INITIAL_CATEGORIES.map((cat) => {
            const FallbackIcon = CATEGORY_ICONS[cat.slug] || Layers;
            const showFallback = !cat.image || brokenCatImages[cat.id];

            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group relative aspect-[3/4] min-w-[168px] sm:min-w-[190px] lg:min-w-0 rounded-[24px] overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl flex flex-col justify-end shrink-0"
              >
                <div className="absolute inset-0 bg-[var(--bg-subtle)]">
                  {showFallback ? (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#232226] via-[#171617] to-[#2c151b]">
                      <FallbackIcon
                        className="w-12 h-12 text-white/30 transition-transform duration-500 group-hover:scale-110 group-hover:text-[var(--accent)]"
                        strokeWidth={1.5}
                      />
                    </div>
                  ) : (
                    <Image
                      src={cat.image!}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 1024px) 190px, 20vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                      onError={() =>
                        setBrokenCatImages((prev) => ({ ...prev, [cat.id]: true }))
                      }
                    />
                  )}
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-[#171617]/95 via-[#171617]/35 to-transparent transition-opacity duration-300 group-hover:via-[#171617]/55" />

                <span className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 text-[#171617] flex items-center justify-center transition-all duration-300 group-hover:bg-[var(--accent)] group-hover:text-white">
                  <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>

                <div className="relative z-10 p-4 space-y-1">
                  <h3 className="text-sm sm:text-base font-bold text-white leading-snug group-hover:text-[#ffd6de] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-[11px] text-white/75 line-clamp-2 max-h-0 opacity-0 group-hover:max-h-10 group-hover:opacity-100 transition-all duration-300 overflow-hidden">
                    {cat.description}
                  </p>
                </div>
              </Link>
            );
          })}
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
            {INITIAL_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategoryFilter(cat.id)}
                className={`min-h-[44px] px-4 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeCategoryFilter === cat.id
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

      {/* 5. HOW IT WORKS — Continuous Animated Digital Engineering Infographic */}
      <HowItWorksInfographic />

      {/* 6. Materials Guide */}
      <section id="materials" className="space-y-4 scroll-mt-24">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">Materials</h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Humidity-controlled filaments and 8K photopolymers
          </p>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 md:grid md:grid-cols-3 md:gap-4">
          {[
            {
              name: "PLA+ High Precision",
              badge: "Popular",
              badgeBg: "bg-[var(--accent)] text-white",
              desc: "Crisp overhangs and stiff finish for display models and desk gear.",
              specs: [
                { label: "Heat deflection", val: "55°C" },
                { label: "Layer detail", val: "0.08 – 0.20 mm" },
                { label: "Finish", val: "Matte / Satin" },
              ],
            },
            {
              name: "PETG Industrial Pro",
              badge: "Durable",
              badgeBg: "bg-[var(--ink)] text-[var(--bg-surface)]",
              desc: "Impact-resistant and weather-proof for drone frames and brackets.",
              specs: [
                { label: "Heat deflection", val: "75°C" },
                { label: "Layer detail", val: "0.12 – 0.24 mm" },
                { label: "Finish", val: "Semi-gloss" },
              ],
            },
            {
              name: "8K Monochrome Resin",
              badge: "Micro-detail",
              badgeBg: "bg-[var(--tile-pink)] text-[var(--ink)]",
              desc: "Ultra-smooth UV-cured detail for miniatures and precision masters.",
              specs: [
                { label: "Heat deflection", val: "60°C" },
                { label: "Layer detail", val: "0.025 – 0.05 mm" },
                { label: "Finish", val: "Smooth mold-like" },
              ],
            },
          ].map((mat) => (
            <div
              key={mat.name}
              className="app-card p-5 min-w-[275px] md:min-w-0 snap-start space-y-3 shrink-0"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[var(--ink)]">{mat.name}</h3>
                <span
                  className={`px-2.5 py-1 rounded-full ${mat.badgeBg} text-[11px] font-semibold shrink-0`}
                >
                  {mat.badge}
                </span>
              </div>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{mat.desc}</p>
              <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-1.5 text-xs">
                {mat.specs.map((s) => (
                  <div key={s.label} className="flex justify-between">
                    <span className="text-[var(--ink-muted)]">{s.label}</span>
                    <strong className="text-[var(--ink)]">{s.val}</strong>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Customer Reviews */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--ink)]">
            Creator stories
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Feedback from designers and engineers
          </p>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1 md:grid md:grid-cols-3 md:gap-4">
          {[
            {
              quote:
                "The Voronoi lamp is a work of art on my desk. Clean layer lines and zero stringing.",
              author: "Vikram S.",
              role: "Lead UX Designer, Bangalore",
            },
            {
              quote:
                "Uploaded a split keyboard housing in Carbon-Fiber PLA. Tolerances were dead-on for the PCB.",
              author: "Arjun M.",
              role: "Robotics Engineer, Pune",
            },
            {
              quote:
                "The 8K resin miniature detail is staggering. Sharper than pieces I paid double for.",
              author: "Rohan K.",
              role: "Tabletop Game Master, Mumbai",
            },
          ].map((rev) => (
            <div
              key={rev.author}
              className="app-card p-5 min-w-[270px] md:min-w-0 snap-start space-y-3 shrink-0 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-1 text-[var(--accent)]">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-[var(--accent)]" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>
              <div className="pt-2 border-t border-[var(--border-subtle)]">
                <div className="text-xs font-bold text-[var(--ink)]">{rev.author}</div>
                <div className="text-[11px] text-[var(--ink-muted)]">{rev.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
