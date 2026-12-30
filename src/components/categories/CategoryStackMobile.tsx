"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ArrowRight, Layers } from "lucide-react";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  productCount?: number;
}

interface CategoryStackMobileProps {
  categories: CategoryItem[];
}

export default function CategoryStackMobile({ categories }: CategoryStackMobileProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number; locked: boolean } | null>(null);

  if (!categories || categories.length === 0) return null;

  const count = categories.length;
  const safeIdx = ((activeIndex % count) + count) % count;

  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, locked: false };
    setDragOffset(0);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (!touchStartRef.current.locked && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      touchStartRef.current.locked = true;
    }
    if (touchStartRef.current.locked) {
      setDragOffset(Math.max(-90, Math.min(90, dx)));
    }
  };

  const onTouchEnd = () => {
    if (dragOffset < -36) {
      goNext();
    } else if (dragOffset > 36) {
      goPrev();
    }
    touchStartRef.current = null;
    setDragOffset(0);
  };

  // Rotation presets for stacked depth anchored at bottom pivot
  const getCardStyle = (offsetFromActive: number): React.CSSProperties => {
    if (offsetFromActive === 0) {
      return {
        transform: `translateX(${dragOffset}px) rotate(${dragOffset * 0.05}deg) scale(1)`,
        transformOrigin: "bottom center",
        zIndex: 30,
        opacity: 1,
      };
    }

    const abs = Math.abs(offsetFromActive);
    const sign = offsetFromActive > 0 ? 1 : -1;
    const angles = [0, 5.5, 10.5, 14];
    const xShifts = [0, 18, 34, 46];
    const scales = [1, 0.94, 0.88, 0.82];
    const idx = Math.min(abs, 3);

    return {
      transform: `translateX(${sign * xShifts[idx]}px) translateY(${idx * 4}px) rotate(${sign * angles[idx]}deg) scale(${scales[idx]})`,
      transformOrigin: "bottom center",
      zIndex: 30 - idx * 5,
      opacity: idx >= 3 ? 0.5 : 1 - idx * 0.14,
    };
  };

  // Compute signed shortest circular offset in [-floor(n/2), floor(n/2)]
  const getCircularOffset = (index: number) => {
    let diff = index - safeIdx;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  return (
    <div className="lg:hidden space-y-3 overflow-hidden py-1">
      {/* Stacked Deck (~70% of full portrait card footprint: ~132px x 176px) */}
      <div
        className="relative mx-auto w-full max-w-[300px] h-[196px] flex items-end justify-center select-none touch-pan-y"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {categories.map((cat, idx) => {
          const offset = getCircularOffset(idx);
          if (Math.abs(offset) > 2 && count > 4) return null;
          const isFront = offset === 0;

          return (
            <div
              key={cat.id}
              style={getCardStyle(offset)}
              onClick={() => {
                if (!isFront) setActiveIndex(idx);
              }}
              className="absolute bottom-2 w-[132px] h-[176px] rounded-[18px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-lg transition-all duration-300 ease-out cursor-pointer"
            >
              <div className="relative w-full h-full">
                {cat.image ? (
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="140px"
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#2B3036] via-[#171617] to-[#3a1620] flex items-center justify-center">
                    <Layers className="w-8 h-8 text-white/40" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#171617]/90 via-[#171617]/25 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-2.5 space-y-1">
                  <h3 className="text-xs font-bold text-white leading-tight line-clamp-2">
                    {cat.name}
                  </h3>
                  {isFront && (
                    <Link
                      href={`/products?category=${cat.slug}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent)] text-white text-[10px] font-semibold"
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Compact Cycle Controls */}
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous category"
          className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink)]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5">
          {categories.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Select ${cat.name}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === safeIdx ? "w-5 bg-[var(--accent)]" : "w-1.5 bg-[var(--border-strong)]"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next category"
          className="w-8 h-8 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink)]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
