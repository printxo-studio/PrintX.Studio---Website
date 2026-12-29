"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { INITIAL_CATEGORIES } from "@/lib/mock-data";
import CategoryZebraCard from "./CategoryZebraCard";

export default function CategoriesClient() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
        {INITIAL_CATEGORIES.map((cat) => {
          const liveCount = products.filter(
            (p) =>
              p.categoryId === cat.id ||
              p.category?.slug === cat.slug ||
              p.category?.name?.toLowerCase() === cat.name.toLowerCase()
          ).length;

          return (
            <CategoryZebraCard
              key={cat.id}
              id={cat.id}
              name={cat.name}
              slug={cat.slug}
              image={cat.image}
              itemCount={liveCount}
              loadingCount={loading}
            />
          );
        })}
      </div>
    </div>
  );
}
