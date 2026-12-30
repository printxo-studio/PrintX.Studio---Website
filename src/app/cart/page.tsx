"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
} from "lucide-react";
import { useCart } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";

export default function CartPage() {
  const {
    items,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    coupon,
    couponError,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (couponInput.trim()) {
      await applyCoupon(couponInput);
    }
  };

  const freeShippingThreshold = 1499;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const progressPercent = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="app-card p-8 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--ink-muted)] mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-[var(--ink)]">Your cart is empty</h1>
            <p className="text-sm text-[var(--ink-muted)] max-w-sm mx-auto">
              Browse precision 3D printed models or upload your own CAD design for manufacturing.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href="/products"
              className="w-full sm:w-auto min-h-[44px] px-6 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] font-semibold text-xs inline-flex items-center justify-center"
            >
              Browse products
            </Link>
            <Link
              href="/custom-print"
              className="w-full sm:w-auto min-h-[44px] px-6 rounded-full app-pill-accent font-semibold text-xs inline-flex items-center justify-center"
            >
              Request custom print
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--ink-muted)]">Review items</p>
          <h1 className="text-2xl sm:text-4xl font-bold text-[var(--ink)] tracking-tight">
            Shopping cart
          </h1>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="min-h-[44px] px-3 text-xs font-semibold text-[var(--ink-muted)] hover:text-[#B42318]"
        >
          Clear cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Free Shipping Progress */}
          <div className="app-card p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[var(--ink)]">
              <Truck className="w-4 h-4 shrink-0" />
              {remainingForFreeShipping > 0 ? (
                <span>
                  Add <strong>{formatCurrency(remainingForFreeShipping)}</strong> more for free express delivery
                </span>
              ) : (
                <span className="font-semibold text-[#1E6B45]">
                  Free express delivery unlocked
                </span>
              )}
            </div>
            <div className="w-full bg-[var(--bg-canvas)] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[var(--accent)] h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Items */}
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="app-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative w-20 h-20 rounded-[16px] overflow-hidden bg-[var(--bg-input)] border border-[var(--border-subtle)] shrink-0">
                    <Image
                      src={item.product.images[0]?.url || "/logo-icon.png"}
                      alt={item.product.name}
                      fill
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="text-sm font-bold text-[var(--ink)] hover:underline line-clamp-1"
                    >
                      {item.product.name}
                    </Link>
                    <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                      {item.product.material}
                      {item.selectedColor ? ` • ${item.selectedColor}` : ""}
                    </p>
                    {item.notes && (
                      <p className="text-[11px] text-[var(--ink-muted)] mt-1 truncate">
                        Note: {item.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--border-subtle)]">
                  <div className="inline-flex items-center bg-[var(--bg-canvas)] rounded-full p-1">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--bg-surface)]"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-xs font-bold text-[var(--ink)]">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink)] hover:bg-[var(--bg-surface)]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <span className="text-sm font-bold text-[var(--ink)]">
                    {formatCurrency(
                      (item.product.salePrice ?? item.product.price) * item.quantity
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove item"
                    className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[#B42318]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="app-card p-5 sm:p-6 space-y-4 lg:sticky lg:top-24">
            <h2 className="text-base font-bold text-[var(--ink)] pb-3 border-b border-[var(--border-subtle)]">
              Order summary
            </h2>

            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <div className="flex gap-2">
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
                  className="min-h-[44px] px-4 rounded-[14px] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--ink)] text-xs font-semibold"
                >
                  Apply
                </button>
              </div>

              {coupon && (
                <div className="flex items-center justify-between px-3 py-2 bg-[#E3F2E9] rounded-[14px] text-xs text-[#1E6B45]">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Sparkles className="w-3.5 h-3.5" />
                    Code &apos;{coupon.code}&apos; (-{formatCurrency(discount)})
                  </span>
                  <button type="button" onClick={removeCoupon} className="underline font-semibold">
                    Remove
                  </button>
                </div>
              )}

              {couponError && <p className="text-xs text-[#B42318]">{couponError}</p>}
            </form>

            <div className="space-y-2 text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-[var(--ink)] font-medium">{formatCurrency(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#1E6B45] font-medium">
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
              <div className="flex justify-between text-base font-bold text-[var(--ink)] pt-3 border-t border-[var(--border-subtle)]">
                <span>Total</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="w-full min-h-[48px] px-5 app-pill-accent font-semibold text-sm flex items-center justify-center gap-2"
            >
              <span>Proceed to checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
