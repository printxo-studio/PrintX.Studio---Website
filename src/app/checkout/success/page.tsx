"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Printer, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber") || "PXO-2026-9481";
  const [order, setOrder] = useState<any>(null);

  useEffect(() => {
    try {
      const orders = JSON.parse(localStorage.getItem("printxo_customer_orders") || "[]");
      const found = orders.find((o: any) => o.orderNumber === orderNumber);
      if (found) {
        setOrder(found);
      }
    } catch (e) {
      console.error(e);
    }
  }, [orderNumber]);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="app-card p-7 sm:p-9 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-[var(--accent)] text-white flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)] tracking-tight">
          Order confirmed
        </h1>
        <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
          Thank you for choosing Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup>. Your models are queued for slicing and additive manufacturing.
        </p>
        <div className="inline-block px-4 py-1.5 rounded-full bg-[var(--bg-canvas)] text-xs text-[var(--ink)] font-mono font-semibold">
          Order: {orderNumber}
        </div>
      </div>

      {/* Status */}
      <div className="app-card p-5 space-y-3">
        <h2 className="text-xs font-semibold text-[var(--ink-muted)]">Studio status</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          <div className="p-2.5 rounded-[14px] bg-[var(--ink)] text-[var(--bg-surface)] font-semibold">
            Confirmed
          </div>
          <div className="p-2.5 rounded-[14px] bg-[var(--accent)] text-white font-semibold">
            In production
          </div>
          <div className="p-2.5 rounded-[14px] bg-[var(--bg-canvas)] text-[var(--ink-muted)]">
            Quality check
          </div>
          <div className="p-2.5 rounded-[14px] bg-[var(--bg-canvas)] text-[var(--ink-muted)]">
            Shipped
          </div>
        </div>
      </div>

      {order && (
        <div className="app-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="text-sm font-bold text-[var(--ink)]">Receipt</h3>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-3 rounded-full bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--ink)] inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {order.items.map((item: any) => (
              <div key={item.id} className="flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-[var(--ink)]">{item.product.name}</span>
                  <span className="text-[var(--ink-muted)] block">
                    Qty {item.quantity} • {item.selectedColor || item.product.material}
                  </span>
                </div>
                <span className="font-bold text-[var(--ink)]">
                  {formatCurrency((item.product.salePrice ?? item.product.price) * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-xs text-[var(--ink-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-[var(--ink)]">{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#1E6B45]">
                <span>Discount</span>
                <span>-{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="text-[var(--ink)]">
                {order.shippingAmount === 0 ? "Free" : formatCurrency(order.shippingAmount)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-[var(--ink)] pt-2 border-t border-[var(--border-subtle)]">
              <span>Total paid</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href="/account/orders"
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink)] font-semibold text-xs inline-flex items-center justify-center"
        >
          Track in account
        </Link>
        <Link
          href="/products"
          className="w-full sm:w-auto min-h-[48px] px-6 rounded-full app-pill-accent font-semibold text-xs inline-flex items-center justify-center gap-2"
        >
          <span>Continue shopping</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto p-12 text-center text-sm text-[var(--ink-muted)]">
          Loading receipt...
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
