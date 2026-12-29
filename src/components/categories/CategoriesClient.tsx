"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Layers,
  ArrowUpRight,
  Briefcase,
  Home as HomeIcon,
  Gamepad2,
  Sparkles,
  Wrench,
} from "lucide-react";
import { INITIAL_CATEGORIES } from "@/lib/mock-data";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "desk-and-office": Briefcase,
  "home-and-decor": HomeIcon,
  "gaming-and-cosplay": Gamepad2,
  "miniatures-and-art": Sparkles,
  "engineering-and-parts": Wrench,
};

export default function CategoriesClient() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((data) => {
        if (Array.isArray(data.products)) setProducts(data.products);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[var(--ink-muted)]">PrintX Store</p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[var(--ink)] tracking-tight">
            Categories
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-1 max-w-xl">
            Explore curated collections engineered for desks, living spaces, gaming, and functional prototypes.
          </p>
        </div>
        <Link
          href="/products"
          className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink)] inline-flex items-center gap-1.5 self-start sm:self-auto hover:border-[var(--border-strong)]"
        >
          <span>All products</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Rectangular Portrait (3:4) Cards with Hover Animations */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
        {INITIAL_CATEGORIES.map((cat) => {
          const liveCount = products.filter(
            (p) =>
              p.categoryId === cat.id ||
              p.category?.slug === cat.slug ||
              p.category?.name?.toLowerCase() === cat.name.toLowerCase()
          ).length;

          const FallbackIcon = CATEGORY_ICONS[cat.slug] || Layers;
          const showFallback = !cat.image || brokenImages[cat.id];

          return (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group relative aspect-[3/4] rounded-[24px] overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl flex flex-col justify-end"
            >
              {/* Background Visual */}
              <div className="absolute inset-0 bg-[var(--bg-subtle)]">
                {showFallback ? (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#232226] via-[#171617] to-[#2c151b]">
                    <FallbackIcon className="w-14 h-14 text-white/30 transition-transform duration-500 group-hover:scale-110 group-hover:text-[var(--accent)]" />
                  </div>
                ) : (
                  <Image
                    src={cat.image!}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [cat.id]: true }))
                    }
                  />
                )}
              </div>

              {/* Scrim for crisp text contrast in both themes */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#171617]/95 via-[#171617]/40 to-transparent transition-opacity duration-300 group-hover:via-[#171617]/55" />

              {/* Top-right animated arrow badge */}
              <span className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-white/90 text-[#171617] flex items-center justify-center transition-all duration-300 group-hover:bg-[var(--accent)] group-hover:text-white group-hover:scale-105">
                <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>

              {/* Bottom Portrait Info */}
              <div className="relative z-10 p-4 sm:p-5 space-y-1.5 text-white">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-medium text-white">
                  <Layers className="w-3 h-3 text-[var(--accent)]" />
                  {loading ? "Loading..." : `${liveCount} ${liveCount === 1 ? "item" : "items"}`}
                </span>
                <h2 className="text-base sm:text-lg font-bold leading-snug text-white group-hover:text-[#ffd6de] transition-colors">
                  {cat.name}
                </h2>
                <p className="text-xs text-white/75 line-clamp-2 max-h-0 opacity-0 group-hover:max-h-12 group-hover:opacity-100 transition-all duration-300 overflow-hidden">
                  {cat.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
