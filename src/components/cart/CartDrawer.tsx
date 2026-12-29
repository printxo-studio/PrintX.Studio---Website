"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Sparkles,
  Tag,
  Truck,
} from "lucide-react";
import { useCart } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const {
    items,
    totalItemsCount,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    coupon,
    couponError,
    updateQuantity,
    removeItem,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");

  if (!isOpen) return null;

  const freeShippingThreshold = 1499;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim()) {
      applyCoupon(couponInput);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Floating Rounded Cart Window */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="fixed top-3 bottom-3 right-3 sm:top-5 sm:bottom-5 sm:right-5 w-[calc(100vw-24px)] max-w-[420px] rounded-[28px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] shadow-2xl flex flex-col justify-between overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[var(--ink)]" strokeWidth={1.75} />
            <h2 className="text-base font-bold text-[var(--ink)]">Your cart</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--accent)] text-white">
              {totalItemsCount}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] hover:bg-[var(--bg-subtle)] transition-colors flex items-center justify-center"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="px-5 py-3 bg-[var(--bg-surface)]/80 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2 text-xs text-[var(--ink)] mb-2">
            <Truck className="w-4 h-4 text-[var(--accent)] shrink-0" strokeWidth={1.75} />
            {remainingForFreeShipping > 0 ? (
              <span>
                Add <strong>{formatCurrency(remainingForFreeShipping)}</strong> more for free shipping
              </span>
            ) : (
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Free express delivery unlocked
              </span>
            )}
          </div>
          <div className="w-full bg-[var(--bg-subtle)] rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-[var(--accent)] h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4">
              <div className="w-16 h-16 rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-muted)] mb-4">
                <ShoppingBag className="w-7 h-7" strokeWidth={1.75} />
              </div>
              <h3 className="text-base font-bold text-[var(--ink)] mb-1">
                Your cart is empty
              </h3>
              <p className="text-xs text-[var(--ink-muted)] max-w-xs mb-6">
                Browse ready-made 3D prints or upload a custom CAD model for an instant quote.
              </p>
              <div className="flex flex-col gap-2.5 w-full max-w-xs">
                <Link
                  href="/products"
                  onClick={onClose}
                  className="min-h-[44px] py-2.5 px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--ink)] text-xs font-semibold flex items-center justify-center transition-colors"
                >
                  Explore 3D products
                </Link>
                <Link
                  href="/custom-print"
                  onClick={onClose}
                  className="min-h-[44px] py-2.5 px-4 rounded-full app-pill-accent text-xs font-semibold flex items-center justify-center transition-colors"
                >
                  Upload custom 3D file
                </Link>
              </div>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="app-card p-3.5 flex gap-3.5">
                <div className="relative w-20 h-20 rounded-[16px] overflow-hidden bg-[var(--bg-input)] shrink-0 border border-[var(--border-subtle)]">
                  <Image
                    src={item.product.images[0]?.url || "/logo-icon.png"}
                    alt={item.product.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-semibold text-[var(--ink)] truncate">
                        {item.product.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="min-w-[32px] min-h-[32px] rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent)] hover:bg-[var(--bg-canvas)] transition-colors"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      {item.selectedColor && (
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] font-medium">
                          {item.selectedColor}
                        </span>
                      )}
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {item.product.material}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center gap-1 bg-[var(--bg-canvas)] rounded-full p-1 border border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--bg-surface)] transition-colors"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 text-xs font-bold text-[var(--ink)]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--bg-surface)] transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-[var(--ink)]">
                      {formatCurrency(
                        (item.product.salePrice ?? item.product.price) * item.quantity
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer & Checkout CTA */}
        {items.length > 0 && (
          <div className="p-5 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] space-y-3.5">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ink-muted)]" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Enter discount code"
                  className="app-input w-full h-11 pl-10 pr-3 text-xs"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-4 bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] text-xs font-semibold rounded-[14px] transition-colors"
              >
                Apply
              </button>
            </form>

            {coupon && (
              <div className="flex items-center justify-between px-3.5 py-2 bg-emerald-500/15 rounded-[14px] text-xs text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="w-3.5 h-3.5" />
                  Code &apos;{coupon.code}&apos; (-{formatCurrency(discount)})
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-xs font-semibold underline"
                >
                  Remove
                </button>
              </div>
            )}

            {couponError && (
              <p className="text-xs text-[var(--accent)] font-medium px-1">{couponError}</p>
            )}

            <div className="space-y-1.5 text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-[var(--ink)] font-medium">{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                  <span>Discount</span>
                  <span>-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-[var(--ink)]">
                  {shipping === 0 ? "Free" : formatCurrency(shipping)}
                </span>
              </div>
              {tax > 0 && (
                <div className="flex justify-between">
                  <span>Estimated GST (18%)</span>
                  <span className="text-[var(--ink)]">{formatCurrency(tax)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[var(--ink)] pt-2 border-t border-[var(--border-subtle)]">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={onClose}
              className="w-full min-h-[48px] py-3 px-5 app-pill-accent font-semibold text-sm flex items-center justify-center gap-2"
            >
              <span>Proceed to checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
