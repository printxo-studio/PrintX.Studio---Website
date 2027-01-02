import { NextResponse } from "next/server";
import { prisma, withDbRetry, cachedServerRead } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface StoreNotification {
  id: string;
  type: "SALE" | "COUPON" | "OFFER" | "ALERT" | "ORDER" | "QUOTE";
  title: string;
  message: string;
  href?: string;
  couponCode?: string;
  badge?: string;
  createdAt: string;
}

export async function GET() {
  try {
    const session = await getServerSession();
    const now = new Date();

    const [coupons, saleProducts, banners, storefrontRow, liveAlertsRow] = await cachedServerRead(
      "site:public-notifications:v1",
      15_000,
      () =>
        withDbRetry(() =>
          Promise.all([
            prisma.coupon.findMany({
              where: { isActive: true },
              orderBy: { value: "desc" },
              take: 6,
            }),
            prisma.product.findMany({
              where: {
                isPublished: true,
                salePrice: { not: null },
              },
              select: {
                id: true,
                name: true,
                slug: true,
                sellingPrice: true,
                salePrice: true,
                updatedAt: true,
              },
              orderBy: { updatedAt: "desc" },
              take: 6,
            }),
            prisma.websiteBanner.findMany({
              where: { isActive: true },
              orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
              take: 3,
            }),
            prisma.setting.findUnique({ where: { key: "WEBSITE_STOREFRONT_CONFIG" } }),
            prisma.setting.findUnique({ where: { key: "WEBSITE_LIVE_ALERTS" } }),
          ])
        )
    );

    const notifications: StoreNotification[] = [];

    // 1. BOS-managed Real-Time Alerts & Offers (highest priority)
    if (liveAlertsRow?.value) {
      try {
        const parsedAlerts = JSON.parse(liveAlertsRow.value);
        if (Array.isArray(parsedAlerts)) {
          for (const al of parsedAlerts) {
            if (!al?.isActive) continue;
            const stamp = al.updatedAt || al.createdAt || now.toISOString();
            notifications.push({
              id: `bos-alert-${al.id}-${stamp}`,
              type:
                al.type === "ALERT"
                  ? "ALERT"
                  : al.type === "FLASH_SALE"
                  ? "SALE"
                  : al.type === "COUPON"
                  ? "COUPON"
                  : "OFFER",
              title: al.title,
              message: al.message || "Limited-time studio update",
              href: al.ctaHref || "/products",
              couponCode: al.couponCode || undefined,
              badge: al.badgeText || (al.type === "ALERT" ? "Alert" : "Offer"),
              createdAt: stamp,
            });
          }
        }
      } catch {}
    }

    // 2. Live announcement text from BOS Storefront settings
    if (storefrontRow?.value) {
      try {
        const cfg = JSON.parse(storefrontRow.value);
        if (cfg.announcementText && String(cfg.announcementText).trim()) {
          notifications.push({
            id: `storefront-announcement-${storefrontRow.updatedAt.toISOString()}`,
            type: "OFFER",
            title: "Studio announcement",
            message: String(cfg.announcementText).trim(),
            href: "/products",
            badge: "Offer",
            createdAt: storefrontRow.updatedAt.toISOString(),
          });
        }
      } catch {}
    }

    // 3. Active coupons / discount codes
    for (const c of coupons) {
      if (c.validFrom && now < c.validFrom) continue;
      if (c.validTo && now > c.validTo) continue;
      if (c.usageLimit !== null && c.timesUsed >= c.usageLimit) continue;

      const discountText =
        c.type === "PERCENTAGE" ? `${c.value}% OFF` : `₹${c.value} OFF`;
      notifications.push({
        id: `coupon-${c.id}`,
        type: "COUPON",
        title: `${discountText} with code ${c.code}`,
        message:
          c.minOrderValue && c.minOrderValue > 0
            ? `Apply code ${c.code} at checkout on orders ₹${c.minOrderValue}+`
            : `Apply promo code ${c.code} on your next order`,
        couponCode: c.code,
        href: "/cart",
        badge: "Coupon",
        createdAt: c.validFrom.toISOString(),
      });
    }

    // 4. Live sale price drops
    for (const p of saleProducts) {
      if (!p.salePrice || p.salePrice >= p.sellingPrice) continue;
      const pct = Math.round(((p.sellingPrice - p.salePrice) / p.sellingPrice) * 100);
      if (pct <= 0) continue;
      notifications.push({
        id: `sale-${p.id}-${p.salePrice}`,
        type: "SALE",
        title: `${pct}% OFF — ${p.name}`,
        message: `Now ₹${p.salePrice.toLocaleString("en-IN")} (was ₹${p.sellingPrice.toLocaleString("en-IN")})`,
        href: `/products/${p.slug || p.id}`,
        badge: "Sale",
        createdAt: p.updatedAt.toISOString(),
      });
    }

    // 5. Active promotional banners
    for (const b of banners) {
      notifications.push({
        id: `banner-${b.id}`,
        type: "OFFER",
        title: b.title,
        message: b.subtitle || b.badgeText || "Limited-time studio offer",
        href: b.ctaHref || "/products",
        badge: b.badgeText || "Offer",
        createdAt: b.updatedAt.toISOString(),
      });
    }

    // 6. Personalized order / quote notifications if logged in
    if (session?.customerId) {
      const [recentOrders, activeQuotes] = await withDbRetry(() =>
        Promise.all([
          prisma.order.findMany({
            where: { customerId: session.customerId },
            orderBy: { updatedAt: "desc" },
            take: 3,
            select: {
              id: true,
              orderNumber: true,
              overallStatus: true,
              shippingStatus: true,
              updatedAt: true,
            },
          }),
          prisma.customPrintRequest.findMany({
            where: {
              customerId: session.customerId,
              status: { in: ["QUOTE_SENT", "UNDER_REVIEW", "IN_PRODUCTION"] },
            },
            orderBy: { updatedAt: "desc" },
            take: 3,
            select: {
              id: true,
              requestNumber: true,
            projectTitle: true,
            status: true,
            updatedAt: true,
          },
        }),
      ])
      );

      for (const q of activeQuotes) {
        notifications.push({
          id: `quote-${q.id}-${q.status}`,
          type: "QUOTE",
          title:
            q.status === "QUOTE_SENT"
              ? `Quote ready for "${q.projectTitle}"`
              : `Custom print ${q.requestNumber} (${q.status.replace(/_/g, " ")})`,
          message:
            q.status === "QUOTE_SENT"
              ? "Review and approve your studio quote in My Account to start printing."
              : "Track live custom request status in your account.",
          href: "/account?tab=quotes",
          badge: "Quote",
          createdAt: q.updatedAt.toISOString(),
        });
      }

      for (const o of recentOrders) {
        notifications.push({
          id: `order-${o.id}-${o.overallStatus}-${o.shippingStatus}`,
          type: "ORDER",
          title: `Order ${o.orderNumber}: ${(o.shippingStatus && o.shippingStatus !== "NOT_SHIPPED" ? o.shippingStatus : o.overallStatus).replace(/_/g, " ")}`,
          message: "View order progress, invoice & cancellation status in My Account.",
          href: "/account?tab=orders",
          badge: "Order",
          createdAt: o.updatedAt.toISOString(),
        });
      }
    }

    return NextResponse.json(
      {
        success: true,
        notifications,
        serverTime: now.toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, notifications: [], error: error.message },
      { status: 200 }
    );
  }
}
