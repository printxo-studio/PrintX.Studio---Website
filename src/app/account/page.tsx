"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Package,
  Layers,
  Heart,
  User,
  ExternalLink,
  ShoppingBag,
  FileText,
  Truck,
  LogOut,
  MapPin,
  Phone,
  Building,
  Mail,
  Edit3,
  Check,
  AlertCircle,
  Trash2,
  CreditCard,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { useWishlist, useCart } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import OrderTrackingPipeline from "@/components/orders/OrderTrackingPipeline";
import SwipeableSavedCard from "@/components/account/SwipeableSavedCard";
import { launchRazorpayCheckout } from "@/lib/payments/client-checkout";

function AccountDashboardContent() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");

  const { customer, isLoading, logout, updateProfile, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<"orders" | "quotes" | "profile" | "wishlist">(
    initialTabParam === "wishlist"
      ? "wishlist"
      : initialTabParam === "quotes"
      ? "quotes"
      : initialTabParam === "profile"
      ? "profile"
      : "orders"
  );
  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [retryingPaymentId, setRetryingPaymentId] = useState<string | null>(null);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [catalogProducts, setCatalogProducts] = useState<any[]>([]);
  const [customRequests, setCustomRequests] = useState<any[]>([]);
  const [loadingCustomRequests, setLoadingCustomRequests] = useState(false);
  const [undoToast, setUndoToast] = useState<{
    message: string;
    product: any;
    type: "cart" | "delete";
  } | null>(null);
  const { wishlistIds, removeFromWishlist, addToWishlist } = useWishlist();
  const { addItem } = useCart();

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    phone: "",
    company: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "wishlist" || t === "quotes" || t === "profile" || t === "orders") {
      setActiveTab(t);
    }
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : { products: [] }))
      .then((data) => {
        if (Array.isArray(data.products)) setCatalogProducts(data.products);
      })
      .catch(() => {});
  }, []);

  const fetchCustomRequests = async () => {
    if (!customer) return;
    setLoadingCustomRequests(true);
    try {
      const res = await fetch("/api/account/custom-requests");
      if (res.ok) {
        const data = await res.json();
        setCustomRequests(Array.isArray(data.requests) ? data.requests : []);
      }
    } catch {} finally {
      setLoadingCustomRequests(false);
    }
  };

  useEffect(() => {
    if (customer) {
      fetchCustomRequests();
    }
  }, [customer]);

  const handleSavedMoveToCart = async (product: any) => {
    addItem(product, 1);
    await removeFromWishlist(product.id);
    setUndoToast({ message: `Moved "${product.name}" to cart`, product, type: "cart" });
    setTimeout(() => setUndoToast(null), 4500);
  };

  const handleSavedDelete = async (product: any) => {
    await removeFromWishlist(product.id);
    setUndoToast({ message: `Removed "${product.name}" from saved`, product, type: "delete" });
    setTimeout(() => setUndoToast(null), 4500);
  };

  const handleUndoSaved = async () => {
    if (!undoToast) return;
    await addToWishlist(undoToast.product.id);
    setUndoToast(null);
  };

  const handleQuoteDecision = async (quoteId: string, action: "ACCEPT" | "REJECT" | "CONVERT_TO_ORDER") => {
    const res = await fetch("/api/account/custom-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quoteId, action }),
    });
    const d = await res.json();
    if (res.ok) {
      fetchCustomRequests();
      if (action === "CONVERT_TO_ORDER") {
        fetchOrders();
        setActiveTab("orders");
      }
    } else {
      alert(d.error || "Failed to update quote");
    }
  };

  useEffect(() => {
    if (customer) {
      setProfileForm({
        name: customer.name || "",
        phone: customer.phone || "",
        company: customer.company || "",
        address: customer.address || "",
        city: customer.city || "Bengaluru",
        state: customer.state || "Karnataka",
        pincode: customer.pincode || "560001",
      });
    }
  }, [customer]);

  const fetchOrders = async () => {
    if (!customer) return;
    setLoadingOrders(true);
    try {
      const res = await fetch("/api/account/orders");
      if (res.ok) {
        const data = await res.json();
        if (data.orders && Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      }
    } catch (e) {
      console.error("Failed to fetch customer orders", e);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (customer) {
      fetchOrders();
    }
  }, [customer]);

  const handleCancelOrder = async (order: any) => {
    if (!order.canCancel) return;
    if (
      !window.confirm(
        `Cancel order ${order.orderNumber}? Note: Cancellations are only permitted before printing starts.`
      )
    ) {
      return;
    }
    setCancellingOrderId(order.id);
    setOrderNotice(null);
    try {
      const res = await fetch(`/api/account/orders/${order.id}/cancel`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderNotice(data.error || "Unable to cancel order.");
      } else {
        setOrderNotice(`Order ${order.orderNumber} cancelled before printing started.`);
        await fetchOrders();
      }
    } catch {
      setOrderNotice("Network error while cancelling order.");
    } finally {
      setCancellingOrderId(null);
    }
  };

  const handleRetryPayment = async (order: any) => {
    setRetryingPaymentId(order.id);
    setOrderNotice(null);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, preferredMethod: "upi" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setOrderNotice(data.error || "Unable to initiate payment retry.");
        return;
      }
      if (data.alreadyPaid) {
        setOrderNotice(`Payment for ${order.orderNumber} is already verified.`);
        await fetchOrders();
        return;
      }
      const outcome = await launchRazorpayCheckout(order.id, order.orderNumber, data.razorpay);
      if (outcome.verified) {
        setOrderNotice(`Payment verified for ${order.orderNumber}!`);
        await fetchOrders();
      } else if (outcome.error) {
        setOrderNotice(outcome.error);
        await fetchOrders();
      }
    } catch {
      setOrderNotice("Network error while initiating payment.");
    } finally {
      setRetryingPaymentId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccess(null);
    setProfileError(null);

    const res = await updateProfile(profileForm);
    setProfileSaving(false);
    if (res.success) {
      setProfileSuccess("Profile and shipping coordinates updated.");
      setIsEditingProfile(false);
      setTimeout(() => setProfileSuccess(null), 4000);
    } else {
      setProfileError(res.error || "Failed to update profile");
    }
  };

  const wishlistedProducts = catalogProducts.filter((p) => wishlistIds.includes(p.id));

  // Unauthenticated state (still allow viewing local Saved items when tab=wishlist)
  if (!isLoading && !customer) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="app-card p-7 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
            <User className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink)]">
              Account &amp; orders
            </h1>
            <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
              Sign in to track live 3D print orders, courier shipments, invoices, and custom quotes.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="w-full sm:w-auto min-h-[48px] px-7 rounded-full app-pill-accent text-sm font-semibold"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("register")}
              className="w-full sm:w-auto min-h-[48px] px-7 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] text-sm font-semibold"
            >
              Create account
            </button>
          </div>
        </div>

        {/* Saved items remain accessible locally */}
        {activeTab === "wishlist" && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[var(--ink)]">
              Saved items ({wishlistedProducts.length})
            </h2>
            {wishlistedProducts.length === 0 ? (
              <div className="app-card p-8 text-center space-y-3">
                <Heart className="w-7 h-7 text-[var(--ink-muted)] mx-auto" />
                <p className="text-sm font-semibold text-[var(--ink)]">No saved items yet</p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Tap the heart icon on any product to save it here.
                </p>
                <Link
                  href="/products"
                  className="inline-flex min-h-[44px] items-center px-5 rounded-full app-pill-accent text-xs font-semibold"
                >
                  Browse shop
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {wishlistedProducts.map((p) => (
                  <SwipeableSavedCard
                    key={p.id}
                    product={p}
                    onMoveToCart={handleSavedMoveToCart}
                    onDelete={handleSavedDelete}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const initials = customer?.name
    ? customer.name
        .split(" ")
        .map((n: string) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "PX";

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header Summary Card */}
      <div className="app-card p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-full bg-[var(--accent)] text-white flex items-center justify-center text-lg font-bold shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold text-[var(--ink)] truncate">
                {customer?.name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--tile-pink)] text-[var(--ink)]">
                {customer?.customerCode || "Verified"}
              </span>
            </div>
            <p className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
              {customer?.email} • {customer?.city || "India"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/custom-print"
            className="min-h-[44px] px-4 rounded-full app-pill-accent text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4" />
            <span>New custom print</span>
          </Link>
          <button
            type="button"
            onClick={() => logout()}
            className="min-h-[44px] px-4 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--bg-subtle)]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: "orders" as const, label: `Orders (${orders.length})`, icon: Package },
          { id: "quotes" as const, label: `Quotes (${customRequests.length})`, icon: Layers },
          { id: "wishlist" as const, label: `Saved (${wishlistedProducts.length})`, icon: Heart },
          { id: "profile" as const, label: "Profile", icon: User },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-4 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-colors ${
                active
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--bg-surface)] text-[var(--ink)] border border-[var(--border-subtle)]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ORDERS (Clean List Rows) */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-[16px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[var(--ink)]">Policy:</strong> Strict <strong className="text-[var(--ink)]">no return or replacement</strong>. Order cancellation is available only <strong className="text-[var(--ink)]">before printing starts</strong>.
            </span>
            <Link href="/terms" className="font-semibold text-[var(--accent)] hover:underline shrink-0">
              View terms &rarr;
            </Link>
          </div>

          {orderNotice && (
            <div className="p-3.5 rounded-[14px] bg-[var(--bg-surface)] border border-[var(--accent)]/40 text-xs font-semibold text-[var(--ink)]">
              {orderNotice}
            </div>
          )}

          {loadingOrders ? (
            <div className="app-card p-10 text-center text-xs text-[var(--ink-muted)]">
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="app-card p-10 text-center space-y-3">
              <Package className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
              <h3 className="text-base font-bold text-[var(--ink)]">No orders placed yet</h3>
              <p className="text-xs text-[var(--ink-muted)] max-w-xs mx-auto">
                Explore ready-made 3D prints or upload your custom CAD design.
              </p>
              <Link
                href="/products"
                className="inline-flex min-h-[44px] items-center px-5 rounded-full app-pill-accent text-xs font-semibold"
              >
                Shop catalog
              </Link>
            </div>
          ) : (
            orders.map((order) => {
              const liveShipment = order.shipments?.[0];
              return (
                <div
                  key={order.id || order.orderNumber}
                  className="app-card p-5 sm:p-6 space-y-4"
                >
                  {/* Top Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-sm text-[var(--ink)]">
                          {order.orderNumber}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent)] text-white">
                          {liveShipment?.status || order.shippingStatus || order.overallStatus}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            order.paymentStatus === "PAID"
                              ? "bg-[#E6F4EA] text-[#1E6B45]"
                              : order.paymentStatus === "REFUNDED"
                              ? "bg-[#EEF2FF] text-[#3730A3]"
                              : order.paymentStatus === "FAILED"
                              ? "bg-[#FDECEC] text-[#B42318]"
                              : "bg-[#FEF3C7] text-[#92400E]"
                          }`}
                        >
                          Pay: {order.paymentStatus}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--ink-muted)]">
                        Ordered {formatDate(order.orderDate || order.createdAt)}
                        {order.payments?.[0]?.methodDetail ? ` • ${order.payments[0].methodDetail}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-bold text-[var(--ink)]">
                        {formatCurrency(order.totalAmount)}
                      </span>
                      {order.paymentStatus !== "PAID" &&
                        order.paymentStatus !== "REFUNDED" &&
                        order.overallStatus !== "CANCELLED" &&
                        order.payments?.[0]?.gateway !== "COD" && (
                          <button
                            type="button"
                            onClick={() => handleRetryPayment(order)}
                            disabled={retryingPaymentId === order.id}
                            className="min-h-[44px] px-3.5 rounded-full app-pill-accent text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {retryingPaymentId === order.id ? "Opening..." : "Complete payment"}
                            </span>
                          </button>
                        )}
                      {order.canCancel && (
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order)}
                          disabled={cancellingOrderId === order.id}
                          className="min-h-[44px] px-3.5 rounded-full border border-[#B42318]/30 bg-[#FDECEC] text-[#B42318] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#fbd7d7] disabled:opacity-50"
                        >
                          {cancellingOrderId === order.id ? "Cancelling..." : "Cancel order"}
                        </button>
                      )}
                      <Link
                        href={`/api/invoice/${order.orderNumber}`}
                        target="_blank"
                        className="min-h-[44px] px-3.5 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--bg-subtle)]"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </Link>
                    </div>
                  </div>

                  {!order.canCancel && order.overallStatus !== "CANCELLED" && (
                    <div className="text-[11px] text-[var(--ink-muted)] flex items-center justify-between gap-2 px-3 py-2 rounded-[12px] bg-[var(--bg-canvas)]">
                      <span>{order.cancelBlockReason || "Printing started — cancellation closed"}</span>
                      <span className="font-semibold text-[var(--ink)]">No return / replacement</span>
                    </div>
                  )}

                  {/* Shipment Row */}
                  {liveShipment && (
                    <div className="p-3.5 rounded-[16px] bg-[var(--tile-blue)]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Truck className="w-4 h-4 text-[var(--ink)] shrink-0" />
                        <span className="font-semibold text-[var(--ink)]">
                          {liveShipment.courierName || "Express courier"}
                        </span>
                        {liveShipment.trackingNumber && (
                          <span className="font-mono px-2 py-0.5 rounded-full bg-[var(--bg-surface)] text-[var(--ink)]">
                            {liveShipment.trackingNumber}
                          </span>
                        )}
                      </div>
                      {liveShipment.trackingUrl && (
                        <a
                          href={liveShipment.trackingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[var(--ink)] underline inline-flex items-center gap-1"
                        >
                          <span>Track</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Order Item Rows */}
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {order.items?.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative w-12 h-12 rounded-[12px] overflow-hidden bg-[var(--bg-input)] shrink-0">
                            <Image
                              src={
                                item.product?.imageUrl ||
                                item.product?.images?.[0]?.url ||
                                "/logo-icon.png"
                              }
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[var(--ink)] truncate">
                              {item.name}
                            </p>
                            <p className="text-[var(--ink-muted)]">
                              Qty {item.quantity} • {item.description || item.sku || "Standard"}
                            </p>
                          </div>
                        </div>
                        <span className="font-semibold text-[var(--ink)] shrink-0">
                          {formatCurrency((item.unitPrice || 0) * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <OrderTrackingPipeline order={order} shipment={liveShipment} />
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: CUSTOM QUOTES (Live from PostgreSQL) */}
      {activeTab === "quotes" && (
        <div className="space-y-3">
          {loadingCustomRequests ? (
            <div className="app-card p-10 text-center text-xs text-[var(--ink-muted)]">
              Loading custom requests &amp; quotes...
            </div>
          ) : customRequests.length === 0 ? (
            <div className="app-card p-10 text-center space-y-3">
              <Layers className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
              <h3 className="text-base font-bold text-[var(--ink)]">No custom print requests yet</h3>
              <Link
                href="/custom-print"
                className="inline-flex min-h-[44px] items-center px-5 rounded-full app-pill-accent text-xs font-semibold"
              >
                Start custom print
              </Link>
            </div>
          ) : (
            customRequests.map((req) => (
              <div key={req.id} className="app-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[var(--ink)]">
                        {req.projectTitle}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--tile-lilac)] text-[var(--ink)]">
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-muted)] font-mono mt-0.5">
                      {req.requestNumber} • {formatDate(req.createdAt)}
                      {req.quote ? ` • Quote ${req.quote.quoteNumber}` : ""}
                    </p>
                  </div>

                  {req.quote && (
                    <div className="sm:text-right">
                      <span className="text-[11px] text-[var(--ink-muted)] block">
                        Quoted total ({req.quote.status})
                      </span>
                      <span className="text-lg font-bold text-[var(--ink)]">
                        {formatCurrency(req.quote.grandTotal)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-[16px] bg-[var(--bg-canvas)] space-y-1">
                    <span className="text-[var(--ink-muted)] block">Material &amp; finish</span>
                    <strong className="text-[var(--ink)] block">
                      {req.preferredMaterial}
                    </strong>
                    <span className="text-[var(--ink-muted)]">
                      {req.preferredColor || "Default"} • Qty {req.quantity}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-[16px] bg-[var(--bg-canvas)] space-y-1">
                    <span className="text-[var(--ink-muted)] block">CAD / reference files</span>
                    {(req.files || []).length === 0 ? (
                      <p className="font-semibold text-[var(--ink)]">Design-assisted request</p>
                    ) : (
                      req.files.map((f: any, i: number) => (
                        <p key={i} className="font-semibold text-[var(--ink)] truncate">
                          {f.filename}
                        </p>
                      ))
                    )}
                  </div>

                  <div className="p-3.5 rounded-[16px] bg-[var(--bg-canvas)] space-y-1">
                    <span className="text-[var(--ink-muted)] block">Delivery estimate</span>
                    <strong className="text-[var(--ink)] block">
                      {req.quote?.deliveryEstimate || "3-5 business days"}
                    </strong>
                    <span className="text-[var(--ink-muted)]">Optical QC included</span>
                  </div>
                </div>

                {req.quote && (
                  <div className="p-4 rounded-[16px] bg-[var(--bg-canvas)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold text-[var(--ink)]">
                        Quote status: {req.quote.status}
                      </p>
                      <p className="text-[var(--ink-muted)]">
                        Valid until {formatDate(req.quote.validUntil)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/api/quote/${req.quote.quoteNumber}`}
                        target="_blank"
                        className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink)] inline-flex items-center gap-1.5 hover:border-[var(--border-strong)]"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Quote</span>
                      </Link>
                      {["DRAFT", "SENT", "VIEWED"].includes(req.quote.status) && req.quote.grandTotal > 0 && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleQuoteDecision(req.quote.id, "ACCEPT")}
                            className="min-h-[44px] px-4 rounded-full app-pill-accent font-semibold"
                          >
                            Approve quote
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuoteDecision(req.quote.id, "REJECT")}
                            className="min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-semibold text-[var(--ink)]"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {req.quote.status === "ACCEPTED" && !req.order && (
                        <button
                          type="button"
                          onClick={() => handleQuoteDecision(req.quote.id, "CONVERT_TO_ORDER")}
                          className="min-h-[44px] px-5 rounded-full app-pill-accent font-semibold"
                        >
                          Convert to order
                        </button>
                      )}
                      {req.order && (
                        <span className="px-3 py-2 rounded-full bg-emerald-500/15 text-emerald-700 font-semibold">
                          Order {req.order.orderNumber} ({req.order.overallStatus})
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: SAVED WISHLIST (Mobile Swipe Right -> Cart, Swipe Left -> Remove) */}
      {activeTab === "wishlist" && (
        <div className="space-y-3">
          {wishlistedProducts.length === 0 ? (
            <div className="app-card p-10 text-center space-y-3">
              <Heart className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
              <h3 className="text-base font-bold text-[var(--ink)]">No saved items yet</h3>
              <p className="text-xs text-[var(--ink-muted)]">
                Save 3D designs you like to inspect or order later.
              </p>
              <Link
                href="/products"
                className="inline-flex min-h-[44px] items-center px-5 rounded-full app-pill-accent text-xs font-semibold"
              >
                Explore products
              </Link>
            </div>
          ) : (
            wishlistedProducts.map((p) => (
              <SwipeableSavedCard
                key={p.id}
                product={p}
                onMoveToCart={handleSavedMoveToCart}
                onDelete={handleSavedDelete}
              />
            ))
          )}
        </div>
      )}

      {undoToast && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-full bg-[#171617] text-white text-xs font-semibold shadow-xl flex items-center gap-3"
        >
          <span>{undoToast.message}</span>
          <button
            type="button"
            onClick={handleUndoSaved}
            className="px-3 py-1 rounded-full bg-[var(--accent)] text-white font-bold"
          >
            Undo
          </button>
        </div>
      )}

      {/* TAB 4: PROFILE & ADDRESSES */}
      {activeTab === "profile" && (
        <div className="space-y-4">
          {profileSuccess && (
            <div className="p-3.5 rounded-[14px] bg-[#E3F2E9] text-[#1E6B45] text-xs font-medium flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div className="p-3.5 rounded-[14px] bg-[#FDECEC] text-[#B42318] text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          <div className="app-card p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)] gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--ink)]">
                  Profile &amp; delivery address
                </h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  Synced directly with your Layers<sup className="text-[0.7em] font-bold ml-0.5">3D</sup> BOS customer record.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingProfile(!isEditingProfile)}
                className="min-h-[44px] px-4 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditingProfile ? "Cancel" : "Edit"}</span>
              </button>
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                      Full name *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="app-input w-full h-11 px-3.5"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                      Phone number
                    </label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="app-input w-full h-11 px-3.5"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                      Company (optional)
                    </label>
                    <input
                      type="text"
                      value={profileForm.company}
                      onChange={(e) => setProfileForm({ ...profileForm, company: e.target.value })}
                      className="app-input w-full h-11 px-3.5"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--ink)] mb-1">
                      Email address
                    </label>
                    <input
                      type="email"
                      disabled
                      value={customer?.email}
                      className="app-input w-full h-11 px-3.5 opacity-60 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-[var(--ink)]">
                    Shipping address
                  </label>
                  <input
                    type="text"
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    placeholder="Street, building, unit"
                    className="app-input w-full h-11 px-3.5"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                      placeholder="City"
                      className="app-input h-11 px-3.5"
                    />
                    <input
                      type="text"
                      value={profileForm.state}
                      onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })}
                      placeholder="State"
                      className="app-input h-11 px-3.5"
                    />
                    <input
                      type="text"
                      value={profileForm.pincode}
                      onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })}
                      placeholder="PIN code"
                      className="app-input h-11 px-3.5"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="min-h-[44px] px-4 rounded-full bg-[var(--bg-canvas)] text-[var(--ink)] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={profileSaving}
                    className="min-h-[44px] px-5 rounded-full app-pill-accent text-xs font-semibold disabled:opacity-50"
                  >
                    {profileSaving ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-[18px] bg-[var(--bg-canvas)] space-y-2.5">
                  <span className="text-[var(--ink-muted)] font-semibold block">Contact</span>
                  <p className="flex items-center gap-2 text-[var(--ink)] font-semibold">
                    <User className="w-4 h-4 shrink-0" />
                    <span>{customer?.name}</span>
                  </p>
                  <p className="flex items-center gap-2 text-[var(--ink-muted)]">
                    <Mail className="w-4 h-4 shrink-0 text-[var(--ink)]" />
                    <span>{customer?.email}</span>
                  </p>
                  <p className="flex items-center gap-2 text-[var(--ink-muted)]">
                    <Phone className="w-4 h-4 shrink-0 text-[var(--ink)]" />
                    <span>{customer?.phone || "No phone saved"}</span>
                  </p>
                  {customer?.company && (
                    <p className="flex items-center gap-2 text-[var(--ink-muted)]">
                      <Building className="w-4 h-4 shrink-0 text-[var(--ink)]" />
                      <span>{customer?.company}</span>
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-[18px] bg-[var(--bg-canvas)] space-y-2.5">
                  <span className="text-[var(--ink-muted)] font-semibold block">
                    Shipping address
                  </span>
                  <p className="flex items-start gap-2 text-[var(--ink)] leading-relaxed">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {customer?.address || "No street address saved yet"}
                      <br />
                      {customer?.city || "Bengaluru"}, {customer?.state || "Karnataka"}{" "}
                      {customer?.pincode ? `- ${customer?.pincode}` : ""}
                      <br />
                      India
                    </span>
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AccountDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 text-sm text-[var(--ink-muted)]">
          Loading account...
        </div>
      }
    >
      <AccountDashboardContent />
    </Suspense>
  );
}
