"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Printer,
  ArrowRight,
  Clock,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber") || "";
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  const fetchVerifiedStatus = async (forceReconcile = false) => {
    if (!orderNumber) {
      setLoading(false);
      return;
    }
    try {
      if (forceReconcile) setVerifying(true);
      const res = await fetch(
        forceReconcile
          ? "/api/payments/reconcile"
          : `/api/payments/reconcile?orderNumber=${encodeURIComponent(orderNumber)}`,
        forceReconcile
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderNumber }),
            }
          : { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.order) {
          setOrder(data.order);
        }
      }
    } catch (e) {
      console.error("Failed to verify receipt status:", e);
    } finally {
      setLoading(false);
      setVerifying(false);
    }
  };

  useEffect(() => {
    fetchVerifiedStatus(false);
  }, [orderNumber]);

  const latestPay = order?.payments?.[0] || null;
  const isCod = latestPay?.gateway === "COD" || latestPay?.paymentMethod === "COD";
  const isPaid = order?.paymentStatus === "PAID";
  const isFailed = order?.paymentStatus === "FAILED";
  const isConfirmed = Boolean(order) && (isPaid || (isCod && order.overallStatus === "CONFIRMED"));

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="app-card p-7 sm:p-9 text-center space-y-4">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto text-white ${
            isConfirmed
              ? "bg-[var(--accent)]"
              : isFailed
              ? "bg-[#B42318]"
              : "bg-[var(--ink)]"
          }`}
        >
          {isConfirmed ? (
            <CheckCircle2 className="w-8 h-8" />
          ) : isFailed ? (
            <AlertTriangle className="w-8 h-8" />
          ) : (
            <Clock className="w-8 h-8" />
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)] tracking-tight">
          {loading
            ? "Verifying order status..."
            : isPaid
            ? "Payment verified & order confirmed"
            : isConfirmed
            ? "Cash on Delivery order confirmed"
            : isFailed
            ? "Payment incomplete"
            : "Awaiting payment verification"}
        </h1>

        <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
          {loading
            ? "Checking authoritative payment status with our server and gateway..."
            : isPaid
            ? "Thank you for choosing Layers 3D. Your payment has been verified and synced to production."
            : isConfirmed
            ? "Your Cash on Delivery order is booked. Our studio team will confirm before printing starts."
            : isFailed
            ? "We could not confirm your payment yet. If any amount was debited, click Re-verify below or retry from My Orders."
            : "Your order is awaiting gateway confirmation. Click Re-verify Status if you already completed UPI / Card payment."}
        </p>

        {orderNumber && (
          <div className="inline-block px-4 py-1.5 rounded-full bg-[var(--bg-canvas)] text-xs text-[var(--ink)] font-mono font-semibold">
            Order: {orderNumber}
          </div>
        )}

        {!loading && !isConfirmed && orderNumber && (
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={verifying}
              onClick={() => fetchVerifiedStatus(true)}
              className="min-h-[42px] px-5 rounded-full app-pill-accent text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${verifying ? "animate-spin" : ""}`} />
              <span>{verifying ? "Checking Gateway..." : "Re-verify Payment Status"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Studio Status */}
      {order && (
        <div className="app-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-[var(--ink-muted)]">Studio status</h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>
                {isPaid
                  ? "Verified Paid"
                  : isCod
                  ? "COD Pending"
                  : `Payment: ${order.paymentStatus}`}
              </span>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div
              className={`p-2.5 rounded-[14px] font-semibold ${
                isConfirmed
                  ? "bg-[var(--ink)] text-[var(--bg-surface)]"
                  : "bg-[var(--bg-canvas)] text-[var(--ink-muted)]"
              }`}
            >
              Confirmed
            </div>
            <div
              className={`p-2.5 rounded-[14px] font-semibold ${
                isConfirmed
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--bg-canvas)] text-[var(--ink-muted)]"
              }`}
            >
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
      )}

      {order && (
        <div className="app-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="text-sm font-bold text-[var(--ink)]">Verified Receipt</h3>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-3 rounded-full bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--ink)] inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>

          {latestPay && (
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-[14px] bg-[var(--bg-canvas)] text-[11px]">
              <div>
                <span className="text-[var(--ink-muted)] block">Payment method</span>
                <span className="font-semibold text-[var(--ink)]">
                  {latestPay.methodDetail || latestPay.paymentMethod}
                </span>
              </div>
              <div>
                <span className="text-[var(--ink-muted)] block">Transaction ref</span>
                <span className="font-mono font-semibold text-[var(--ink)] break-all">
                  {latestPay.referenceNumber || latestPay.gatewayPaymentId || latestPay.paymentCode}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {order.items?.map((item: any) => (
              <div key={item.id} className="flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-[var(--ink)]">{item.name}</span>
                  <span className="text-[var(--ink-muted)] block">
                    Qty {item.quantity} • {item.selectedColor || item.selectedMaterial || "Standard"}
                  </span>
                </div>
                <span className="font-bold text-[var(--ink)]">
                  {formatCurrency(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-xs text-[var(--ink-muted)] pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="text-[var(--ink)]">{formatCurrency(order.subtotal)}</span>
            </div>
            {order.discountTotal > 0 && (
              <div className="flex justify-between text-[#1E6B45]">
                <span>Discount</span>
                <span>-{formatCurrency(order.discountTotal)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="text-[var(--ink)]">
                {order.shippingCost === 0 ? "Free" : formatCurrency(order.shippingCost)}
              </span>
            </div>
            {order.taxAmount > 0 && (
              <div className="flex justify-between">
                <span>Tax</span>
                <span className="text-[var(--ink)]">{formatCurrency(order.taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-[var(--ink)] pt-2 border-t border-[var(--border-subtle)]">
              <span>{isPaid ? "Total paid" : "Total due"}</span>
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
