"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  Tag,
  Sparkles,
  ShoppingBag,
  Copy,
  Check,
  Package,
  X,
} from "lucide-react";
import { useCart } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";

interface ServerNotification {
  id: string;
  type: "SALE" | "COUPON" | "OFFER" | "ALERT" | "ORDER" | "QUOTE" | "CART";
  title: string;
  message: string;
  href?: string;
  couponCode?: string;
  badge?: string;
  createdAt: string;
}

const READ_STORAGE_KEY = "printxo_read_notifications_v1";
const SEEN_LIVE_KEY = "printxo_seen_live_notifications_v1";
// Alert when product remains in cart for 5+ minutes
const CART_IDLE_THRESHOLD_MS = 5 * 60 * 1000;
const REALTIME_POLL_MS = 15000;

export default function NotificationsBell() {
  const { items, subtotal } = useCart();
  const [open, setOpen] = useState(false);
  const [serverNotifications, setServerNotifications] = useState<ServerNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [liveToast, setLiveToast] = useState<ServerNotification | null>(null);
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | "unsupported">("default");
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasHydratedInitialRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const fireBrowserNotification = useCallback((notif: ServerNotification) => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const payload = {
      body: notif.message,
      icon: "/logo-icon.png",
      badge: "/logo-icon.png",
      tag: notif.id,
      data: { href: notif.href || "/" },
    };

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(notif.title, payload))
        .catch(() => {
          try {
            new Notification(notif.title, payload);
          } catch {}
        });
    } else {
      try {
        new Notification(notif.title, payload);
      } catch {}
    }
  }, []);

  const announceNewAlerts = useCallback(
    (incomingList: ServerNotification[]) => {
      if (incomingList.length === 0) return;

      if (!hasHydratedInitialRef.current) {
        incomingList.forEach((n) => seenIdsRef.current.add(n.id));
        try {
          const prevSeen = localStorage.getItem(SEEN_LIVE_KEY);
          if (prevSeen) {
            const parsed = JSON.parse(prevSeen);
            if (Array.isArray(parsed)) parsed.forEach((id) => seenIdsRef.current.add(id));
          }
          localStorage.setItem(
            SEEN_LIVE_KEY,
            JSON.stringify(Array.from(seenIdsRef.current).slice(-100))
          );
        } catch {}
        hasHydratedInitialRef.current = true;

        // Still show unread BOS live alert banner once if never pushed in this browser before
        const freshBosAlert = incomingList.find(
          (n) =>
            (n.id.startsWith("bos-alert-") || n.type === "ALERT") &&
            !readIds.includes(n.id)
        );
        if (freshBosAlert && typeof window !== "undefined") {
          const shownKey = `printxo_shown_${freshBosAlert.id}`;
          if (!sessionStorage.getItem(shownKey)) {
            sessionStorage.setItem(shownKey, "1");
            setLiveToast(freshBosAlert);
          }
        }
        return;
      }

      const newlyArrived = incomingList.filter((n) => !seenIdsRef.current.has(n.id));
      if (newlyArrived.length > 0) {
        newlyArrived.forEach((n) => seenIdsRef.current.add(n.id));
        try {
          localStorage.setItem(
            SEEN_LIVE_KEY,
            JSON.stringify(Array.from(seenIdsRef.current).slice(-100))
          );
        } catch {}

        const top = newlyArrived[0];
        setLiveToast(top);
        fireBrowserNotification(top);
      }
    },
    [fireBrowserNotification, readIds]
  );

  const fetchLatest = useCallback(() => {
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.notifications)) {
          setServerNotifications(d.notifications);
          announceNewAlerts(d.notifications);
        }
      })
      .catch(() => {});
  }, [announceNewAlerts]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if ("Notification" in window) {
        setBrowserPermission(Notification.permission);
      } else {
        setBrowserPermission("unsupported");
      }
      try {
        const saved = localStorage.getItem(READ_STORAGE_KEY);
        if (saved) setReadIds(JSON.parse(saved));
      } catch {}
    }

    fetchLatest();

    const pollInterval = setInterval(() => {
      setNowMs(Date.now());
      fetchLatest();
    }, REALTIME_POLL_MS);

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        setNowMs(Date.now());
        fetchLatest();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      clearInterval(pollInterval);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [fetchLatest]);

  useEffect(() => {
    if (!liveToast) return;
    const timer = setTimeout(() => setLiveToast(null), 9000);
    return () => clearTimeout(timer);
  }, [liveToast]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const requestBrowserAlerts = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    try {
      const result = await Notification.requestPermission();
      setBrowserPermission(result);
      if (result === "granted") {
        const sample = notifications[0] || {
          id: "welcome-live-alerts",
          type: "OFFER" as const,
          title: "Layers 3D live alerts enabled",
          message: "You will receive instant offers, cart reminders, and order updates here.",
          href: "/products",
          createdAt: new Date().toISOString(),
        };
        fireBrowserNotification(sample);
      }
    } catch {}
  };

  const notifications = useMemo(() => {
    const list: ServerNotification[] = [];

    if (items.length > 0) {
      const oldestTimestamp = Math.min(
        ...items.map((it) => Number(it.addedAt || nowMs))
      );
      const idleMs = nowMs - oldestTimestamp;
      const idleMinutes = Math.floor(idleMs / 60000);

      if (idleMs >= CART_IDLE_THRESHOLD_MS) {
        const names = items.slice(0, 2).map((i) => i.product.name).join(", ");
        const extraCount = items.length > 2 ? ` +${items.length - 2} more` : "";
        list.push({
          id: `cart-idle-${items.length}-${Math.floor(oldestTimestamp / 60000)}`,
          type: "CART",
          title: `Waiting in your cart (${idleMinutes >= 60 ? `${Math.floor(idleMinutes / 60)}h` : `${idleMinutes}m`})`,
          message: `${names}${extraCount} (${formatCurrency(subtotal)}) ready for checkout before print slots fill.`,
          href: "/checkout",
          badge: "Cart",
          createdAt: new Date(oldestTimestamp).toISOString(),
        });
      }
    }

    return [...list, ...serverNotifications];
  }, [items, subtotal, serverNotifications, nowMs]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    try {
      localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(allIds));
    } catch {}
  };

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setNowMs(Date.now());
          fetchLatest();
          setOpen((v) => !v);
        }}
        aria-label="Notifications & offers"
        className="relative min-w-[44px] min-h-[44px] px-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors flex items-center justify-center"
      >
        <Bell className="w-[18px] h-[18px]" strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Real-time floating toast notification (like live storefront push) */}
      {liveToast && !open && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-3 sm:right-5 bottom-[92px] lg:bottom-6 z-50 w-[min(350px,calc(100vw-24px))] rounded-[20px] bg-[var(--ink)] text-[var(--bg-surface)] p-4 shadow-2xl border border-white/10 flex items-start gap-3 animate-in fade-in slide-in-from-bottom-3"
        >
          <div className="w-9 h-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
            <BellRing className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-wider font-bold text-[var(--accent)]">
                {liveToast.badge || "Live update"}
              </span>
              <button
                type="button"
                onClick={() => setLiveToast(null)}
                aria-label="Dismiss notification"
                className="text-white/60 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs font-bold text-white leading-snug">{liveToast.title}</p>
            <p className="text-[11px] text-white/75 leading-snug">{liveToast.message}</p>
            <div className="flex items-center gap-2 pt-1">
              {liveToast.href && (
                <Link
                  href={liveToast.href}
                  onClick={() => setLiveToast(null)}
                  className="text-[11px] font-semibold text-white underline"
                >
                  Open &rarr;
                </Link>
              )}
              {liveToast.couponCode && (
                <button
                  type="button"
                  onClick={() => handleCopyCoupon(liveToast.couponCode!)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10.5px] font-mono font-semibold text-white"
                >
                  {copiedCode === liveToast.couponCode ? "Copied" : liveToast.couponCode}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-[72px] sm:top-[52px] w-[min(365px,calc(100vw-24px))] rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--ink)]">Offers &amp; alerts</h3>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Real-time alerts, discounts, cart &amp; order updates
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[11px] font-semibold text-[var(--accent)] hover:underline px-2 py-1"
                  >
                    Mark read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:bg-[var(--bg-canvas)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {browserPermission === "default" && (
              <button
                type="button"
                onClick={requestBrowserAlerts}
                className="w-full min-h-[34px] px-3 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/25 text-[var(--accent)] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[var(--accent)]/15 transition-colors"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Enable real-time browser notifications</span>
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--ink-muted)]">
                No active alerts or offers right now.
              </div>
            ) : (
              notifications.map((n) => {
                const isUnread = !readIds.includes(n.id);
                const Icon =
                  n.type === "CART"
                    ? ShoppingBag
                    : n.type === "COUPON" || n.type === "SALE"
                    ? Tag
                    : n.type === "ORDER"
                    ? Package
                    : n.type === "ALERT"
                    ? BellRing
                    : Sparkles;

                return (
                  <div
                    key={n.id}
                    className={`p-3.5 flex items-start gap-3 transition-colors ${
                      isUnread ? "bg-[var(--bg-canvas)]/70" : "bg-[var(--bg-surface)]"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        n.type === "CART" || n.type === "SALE" || n.type === "ALERT"
                          ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                          : "bg-[var(--bg-canvas)] text-[var(--ink)]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--ink)] truncate">
                          {n.title}
                        </span>
                        {n.badge && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--bg-canvas)] text-[var(--ink-muted)] shrink-0">
                            {n.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-[var(--ink-muted)] leading-snug">
                        {n.message}
                      </p>
                      <div className="flex items-center gap-2 pt-0.5">
                        {n.href && (
                          <Link
                            href={n.href}
                            onClick={() => setOpen(false)}
                            className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
                          >
                            View &rarr;
                          </Link>
                        )}
                        {n.couponCode && (
                          <button
                            type="button"
                            onClick={() => handleCopyCoupon(n.couponCode!)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[10.5px] font-mono font-semibold text-[var(--ink)]"
                          >
                            {copiedCode === n.couponCode ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>{n.couponCode}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
