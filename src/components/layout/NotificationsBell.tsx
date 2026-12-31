"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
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
  type: "SALE" | "COUPON" | "OFFER" | "ORDER" | "QUOTE" | "CART";
  title: string;
  message: string;
  href?: string;
  couponCode?: string;
  badge?: string;
  createdAt: string;
}

const READ_STORAGE_KEY = "printxo_read_notifications_v1";
// Alert when product remains in cart for 5+ minutes
const CART_IDLE_THRESHOLD_MS = 5 * 60 * 1000;

export default function NotificationsBell() {
  const { items, subtotal } = useCart();
  const [open, setOpen] = useState(false);
  const [serverNotifications, setServerNotifications] = useState<ServerNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(READ_STORAGE_KEY);
      if (saved) setReadIds(JSON.parse(saved));
    } catch {}

    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.notifications)) {
          setServerNotifications(d.notifications);
        }
      })
      .catch(() => {});

    const interval = setInterval(() => setNowMs(Date.now()), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const notifications = useMemo(() => {
    const list: ServerNotification[] = [];

    // Dynamic long-sitting cart reminder + applicable promo hint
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

      {open && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-[72px] sm:top-[52px] w-[min(360px,calc(100vw-24px))] rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[var(--ink)]">Offers &amp; alerts</h3>
              <p className="text-[11px] text-[var(--ink-muted)]">
                Cart reminders, live discounts &amp; studio updates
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
                        n.type === "CART" || n.type === "SALE"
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
