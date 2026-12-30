"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface SwipeableSavedCardProps {
  product: any;
  onMoveToCart: (product: any) => void;
  onDelete: (product: any) => void;
}

export default function SwipeableSavedCard({
  product,
  onMoveToCart,
  onDelete,
}: SwipeableSavedCardProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchRef = useRef<{ startX: number; startY: number; mode: "none" | "h" | "v" }>({
    startX: 0,
    startY: 0,
    mode: "none",
  });

  const THRESHOLD = 78;

  const triggerHaptic = () => {
    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate(18);
      }
    } catch {}
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { startX: t.clientX, startY: t.clientY, mode: "none" };
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const dx = t.clientX - touchRef.current.startX;
    const dy = t.clientY - touchRef.current.startY;

    if (touchRef.current.mode === "none") {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.35) {
        touchRef.current.mode = "h";
      } else {
        touchRef.current.mode = "v";
        setIsDragging(false);
        return;
      }
    }

    if (touchRef.current.mode === "h") {
      const clamped = Math.max(-135, Math.min(135, dx));
      setOffsetX(clamped);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    if (touchRef.current.mode === "h") {
      if (offsetX >= THRESHOLD) {
        triggerHaptic();
        onMoveToCart(product);
      } else if (offsetX <= -THRESHOLD) {
        triggerHaptic();
        onDelete(product);
      }
    }
    setOffsetX(0);
    touchRef.current.mode = "none";
  };

  const isRightIntent = offsetX > 12;
  const isLeftIntent = offsetX < -12;

  return (
    <div className="relative rounded-[24px] overflow-hidden">
      {/* Background Action Layer (visible during mobile swipe) */}
      <div
        aria-hidden="true"
        className={`sm:hidden absolute inset-0 flex items-center justify-between px-5 transition-colors ${
          isRightIntent
            ? "bg-emerald-600 text-white"
            : isLeftIntent
            ? "bg-[#DC143C] text-white"
            : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
        }`}
      >
        <div
          className={`flex items-center gap-2 text-xs font-bold transition-opacity ${
            isRightIntent ? "opacity-100" : "opacity-0"
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Move to cart</span>
        </div>
        <div
          className={`flex items-center gap-2 text-xs font-bold transition-opacity ${
            isLeftIntent ? "opacity-100" : "opacity-0"
          }`}
        >
          <span>Remove</span>
          <Trash2 className="w-4 h-4" />
        </div>
      </div>

      {/* Foreground Card: taller on mobile for clean presentation, buttons hidden visually on mobile */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: isDragging ? "none" : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative app-card p-4 min-h-[98px] sm:min-h-0 flex items-center justify-between gap-3 touch-pan-y select-none"
      >
        <Link
          href={`/products/${product.slug}`}
          className="flex items-center gap-3.5 min-w-0 flex-1"
        >
          <div className="relative w-16 h-16 sm:w-16 sm:h-16 rounded-[16px] overflow-hidden bg-[var(--bg-input)] shrink-0">
            <Image
              src={product.images?.[0]?.url || product.imageUrl || "/logo-icon.png"}
              alt={product.name}
              fill
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          </div>
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-semibold text-[var(--ink)] truncate">{product.name}</p>
            <p className="text-xs text-[var(--ink-muted)]">
              {product.material} •{" "}
              <strong className="text-[var(--ink)]">
                {formatCurrency(product.salePrice ?? product.price)}
              </strong>
            </p>
            <p className="text-[10px] text-[var(--ink-muted)] sm:hidden">
              Swipe right to cart &bull; Swipe left to remove
            </p>
          </div>
        </Link>

        {/* Desktop visible buttons; screen-reader/keyboard accessible on mobile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onMoveToCart(product)}
            className="sr-only focus:not-sr-only sm:not-sr-only min-h-[44px] px-4 rounded-full app-pill-accent text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Move to cart</span>
          </button>
          <button
            type="button"
            onClick={() => onDelete(product)}
            aria-label={`Remove ${product.name} from saved`}
            className="sr-only focus:not-sr-only sm:not-sr-only min-w-[44px] min-h-[44px] rounded-full bg-[var(--bg-canvas)] text-[var(--ink-muted)] hover:text-[#B42318] flex items-center justify-center"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
