"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ShieldCheck,
  CreditCard,
  Truck,
  Lock,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";
import { useCart, trackWebsiteActivity } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { formatCurrency } from "@/lib/utils";
import { launchRazorpayCheckout } from "@/lib/payments/client-checkout";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, discount, shipping, tax, total, coupon, clearCart } = useCart();
  const { customer } = useAuth();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [state, setState] = useState("Karnataka");
  const [postalCode, setPostalCode] = useState("560001");
  const [deliveryMethod, setDeliveryMethod] = useState<"standard" | "priority">("standard");
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "card" | "cod">("upi");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    orderNumber: string;
  } | null>(null);

  useEffect(() => {
    if (customer) {
      if (customer.name && !fullName) setFullName(customer.name);
      if (customer.email && !email) setEmail(customer.email);
      if (customer.phone && !phone) setPhone(customer.phone);
      if (customer.address && !street) setStreet(customer.address);
      if (customer.city) setCity(customer.city);
      if (customer.state) setState(customer.state);
      if (customer.pincode) setPostalCode(customer.pincode);
    }
  }, [customer]);

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="app-card p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-[var(--ink)]">No items in checkout</h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Add items to your cart before proceeding to checkout.
          </p>
          <Link
            href="/products"
            className="inline-flex min-h-[44px] items-center px-6 rounded-full app-pill-accent text-xs font-semibold"
          >
            Browse products
          </Link>
        </div>
      </div>
    );
  }

  const effectiveShipping = deliveryMethod === "priority" ? shipping + 200 : shipping;
  const grandTotal = total + (deliveryMethod === "priority" ? 200 : 0);

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName || !email || !phone || !street || !city || !state || !postalCode) {
      setErrorMessage("Please complete all required shipping address fields.");
      return;
    }

    setIsProcessing(true);
    trackWebsiteActivity({ eventType: "CHECKOUT_START", metadata: { itemCount: items.length, total: grandTotal } });

    try {
      let targetOrderId = pendingOrder?.orderId;
      let targetOrderNumber = pendingOrder?.orderNumber;
      let rzpConfig: any = null;

      if (pendingOrder && paymentMethod !== "cod") {
        // Retry payment against existing pending server order cleanly instead of creating duplicate order
        const retryRes = await fetch("/api/payments/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: pendingOrder.orderId,
            preferredMethod: paymentMethod === "upi" ? "upi" : "card",
          }),
        });
        const retryData = await retryRes.json();
        if (!retryRes.ok || !retryData.success) {
          throw new Error(retryData.error || "Could not re-initialize payment.");
        }
        if (retryData.alreadyPaid) {
          clearCart();
          router.push(`/checkout/success?orderNumber=${pendingOrder.orderNumber}`);
          return;
        }
        rzpConfig = retryData.razorpay;
      } else {
        const idempotencyKey = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: items.map((it) => ({
              productId: it.productId || it.product?.id || null,
              name: it.product?.name || "Custom 3D Print Part",
              sku: it.product?.sku || null,
              quantity: Number(it.quantity || 1),
              selectedMaterial: it.selectedMaterial || it.product?.material || null,
              selectedColor: it.selectedColor || null,
              notes: it.notes || null,
            })),
            shippingAddress: {
              fullName,
              email,
              phone,
              street,
              city,
              state,
              postalCode,
              country: "India",
            },
            deliveryMethod,
            paymentMethod,
            couponCode: coupon?.code || null,
            idempotencyKey,
          }),
        });

        const checkoutResult = await res.json();
        if (!res.ok || !checkoutResult.success) {
          throw new Error(checkoutResult.error || "Failed to process order");
        }

        targetOrderId = checkoutResult.orderId;
        targetOrderNumber = checkoutResult.orderNumber;

        if (!checkoutResult.requiresPayment || paymentMethod === "cod") {
          clearCart();
          router.push(`/checkout/success?orderNumber=${targetOrderNumber}`);
          return;
        }

        setPendingOrder({ orderId: targetOrderId!, orderNumber: targetOrderNumber! });
        rzpConfig = checkoutResult.razorpay;
      }

      const paymentOutcome = await launchRazorpayCheckout(
        targetOrderId!,
        targetOrderNumber!,
        rzpConfig
      );

      if (paymentOutcome.verified) {
        clearCart();
        router.push(`/checkout/success?orderNumber=${targetOrderNumber}`);
        return;
      }

      if (paymentOutcome.pending) {
        router.push(`/checkout/success?orderNumber=${targetOrderNumber}`);
        return;
      }

      setErrorMessage(
        paymentOutcome.error ||
          "Payment was not completed. Your order draft is saved — click Pay to retry."
      );
      setIsProcessing(false);
    } catch (err: any) {
      console.error("Order processing error:", err);
      setErrorMessage(
        err.message || "Failed to process order. Please verify your details and try again."
      );
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div>
        <p className="text-xs font-medium text-[var(--ink-muted)]">Order confirmation</p>
        <h1 className="text-2xl sm:text-4xl font-bold text-[var(--ink)] tracking-tight">
          Checkout
        </h1>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-[16px] bg-[#FDECEC] flex items-center gap-3 text-[#B42318] text-xs font-medium">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmitOrder}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Form */}
          <div className="lg:col-span-7 space-y-5">
            <div className="app-card p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-bold text-[var(--ink)]">1. Contact information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <div>
                  <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                    Email address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="app-input w-full h-11 px-3.5"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                    Phone number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="app-input w-full h-11 px-3.5"
                  />
                </div>
              </div>
            </div>

            <div className="app-card p-5 sm:p-6 space-y-4 text-sm">
              <h2 className="text-sm font-bold text-[var(--ink)]">2. Shipping address</h2>
              <div className="space-y-3.5">
                <div>
                  <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                    Recipient full name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Vikram Sharma"
                    className="app-input w-full h-11 px-3.5"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                    Street &amp; apartment / suite *
                  </label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Flat 402, Maker Enclave, 12th Main Road"
                    className="app-input w-full h-11 px-3.5"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="app-input w-full h-11 px-3.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      className="app-input w-full h-11 px-3.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[var(--ink)] block mb-1">
                      Postal code *
                    </label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      className="app-input w-full h-11 px-3.5"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="app-card p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-bold text-[var(--ink)]">3. Delivery method</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeliveryMethod("standard")}
                  className={`p-4 rounded-[18px] border-2 text-left flex items-start justify-between gap-2 transition-colors ${
                    deliveryMethod === "standard"
                      ? "border-[var(--accent)] bg-[var(--bg-canvas)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                      <Truck className="w-4 h-4" />
                      <span>Standard express</span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      2–3 business days
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--ink)]">
                    {shipping === 0 ? "Free" : formatCurrency(shipping)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryMethod("priority")}
                  className={`p-4 rounded-[18px] border-2 text-left flex items-start justify-between gap-2 transition-colors ${
                    deliveryMethod === "priority"
                      ? "border-[var(--accent)] bg-[var(--bg-canvas)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      <span>Priority rush</span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      Next-day dispatch &amp; air
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--ink)]">
                    {formatCurrency(shipping + 200)}
                  </span>
                </button>
              </div>
            </div>

            <div className="app-card p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-bold text-[var(--ink)]">4. Payment method</h2>
              <div className="space-y-2.5">
                {[
                  {
                    id: "upi" as const,
                    title: "UPI Apps & Dynamic UPI QR",
                    desc: "Google Pay, PhonePe, Paytm, BHIM & instant QR scan (Razorpay)",
                    icon: Sparkles,
                  },
                  {
                    id: "card" as const,
                    title: "Debit & Credit Cards (3-D Secure / OTP)",
                    desc: "Visa, Mastercard, RuPay & Amex secured via Razorpay",
                    icon: CreditCard,
                  },
                  {
                    id: "cod" as const,
                    title: "Cash on Delivery",
                    desc: "Verified by phone prior to printing",
                    icon: Truck,
                  },
                ].map((pm) => {
                  const Icon = pm.icon;
                  const active = paymentMethod === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`w-full p-4 rounded-[18px] border-2 text-left flex items-center justify-between gap-3 transition-colors ${
                        active
                          ? "border-[var(--accent)] bg-[var(--bg-canvas)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-5 h-5 text-[var(--ink)] shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-[var(--ink)]">{pm.title}</div>
                          <div className="text-[11px] text-[var(--ink-muted)]">{pm.desc}</div>
                        </div>
                      </div>
                      <ShieldCheck className="w-4 h-4 text-[var(--ink-muted)] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Summary */}
          <div className="lg:col-span-5">
            <div className="app-card p-5 sm:p-6 space-y-5 lg:sticky lg:top-24">
              <h2 className="text-base font-bold text-[var(--ink)] pb-3 border-b border-[var(--border-subtle)]">
                Order review ({items.length})
              </h2>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 text-xs">
                    <div className="relative w-12 h-12 rounded-[12px] overflow-hidden bg-[var(--bg-input)] border border-[var(--border-subtle)] shrink-0">
                      <Image
                        src={item.product.images[0]?.url || "/logo-icon.png"}
                        alt={item.product.name}
                        fill
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[var(--ink)] truncate">
                        {item.product.name}
                      </p>
                      <p className="text-[var(--ink-muted)]">
                        Qty {item.quantity} • {item.selectedColor || item.product.material}
                      </p>
                    </div>
                    <span className="font-bold text-[var(--ink)]">
                      {formatCurrency(
                        (item.product.salePrice ?? item.product.price) * item.quantity
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-xs text-[var(--ink-muted)] pt-3 border-t border-[var(--border-subtle)]">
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
                    {effectiveShipping === 0 ? "Free" : formatCurrency(effectiveShipping)}
                  </span>
                </div>
                {tax > 0 && (
                  <div className="flex justify-between">
                    <span>Estimated GST (18%)</span>
                    <span className="text-[var(--ink)]">{formatCurrency(tax)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[var(--ink)] pt-3 border-t border-[var(--border-subtle)]">
                  <span>Total due</span>
                  <span>{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isProcessing}
                className="w-full min-h-[48px] px-5 app-pill-accent disabled:opacity-50 font-semibold text-sm flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <span>Processing order...</span>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Pay &amp; queue order • {formatCurrency(grandTotal)}</span>
                  </>
                )}
              </button>

              <div className="p-3 rounded-[14px] bg-[var(--bg-canvas)] text-[11px] text-[var(--ink-muted)] leading-relaxed">
                <strong className="text-[var(--ink)]">No return / replacement policy:</strong> All prints are made to order. Cancellation is available in My Account strictly <strong className="text-[var(--ink)]">before printing starts</strong>.
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--ink-muted)]">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--ink)]" />
                <span>256-bit encrypted checkout</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
