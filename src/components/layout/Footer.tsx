"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, Phone, MapPin } from "lucide-react";
import BrandLogo from "./BrandLogo";
import SocialMediaDock from "./SocialMediaDock";
import { getCachedSettings } from "@/lib/client-cache";

interface FooterSettings {
  footerTagline: string;
  footerAddress: string;
  footerEmail: string;
  footerPhone: string;
  footerLegalNote: string;
  footerCopyrightName: string;
}

const DEFAULT_FOOTER: FooterSettings = {
  footerTagline:
    "Bespoke 3D printed products, functional engineering components, and rapid on-demand additive manufacturing.",
  footerAddress: "Coimbatore North, Coimbatore, Tamilnadu - 641027",
  footerEmail: "printxo.studio@gmail.com",
  footerPhone: "+91 87784 41324",
  footerLegalNote: "Stripe, UPI & Cards accepted • Made in India",
  footerCopyrightName: "Layers 3D",
};

export default function Footer() {
  const [footer, setFooter] = useState<FooterSettings>(DEFAULT_FOOTER);

  useEffect(() => {
    getCachedSettings()
      .then((d) => {
        const s = d?.settings;
        if (!s) return;
        setFooter({
          footerTagline: s.footerTagline?.trim() || DEFAULT_FOOTER.footerTagline,
          footerAddress: s.footerAddress?.trim() || DEFAULT_FOOTER.footerAddress,
          footerEmail: s.footerEmail?.trim() || DEFAULT_FOOTER.footerEmail,
          footerPhone: s.footerPhone?.trim() || DEFAULT_FOOTER.footerPhone,
          footerLegalNote: s.footerLegalNote?.trim() || DEFAULT_FOOTER.footerLegalNote,
          footerCopyrightName:
            s.footerCopyrightName?.trim() || DEFAULT_FOOTER.footerCopyrightName,
        });
      })
      .catch(() => {});
  }, []);

  const copyrightLabel =
    footer.footerCopyrightName.toLowerCase().includes("printx")
      ? "Layers 3D"
      : footer.footerCopyrightName;

  return (
    <footer className="lg:pl-[96px] pb-28 lg:pb-12 pt-5 sm:pt-8 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-muted)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
        <div className="app-card p-5 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
          <div className="col-span-2 lg:col-span-1 space-y-2.5 sm:space-y-3">
            <Link href="/" className="inline-flex items-center min-h-[40px]">
              <BrandLogo />
            </Link>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)] max-w-xs">
              {footer.footerTagline}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 text-xs pt-0.5">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>{footer.footerAddress}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>{footer.footerEmail}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>{footer.footerPhone}</span>
              </div>
            </div>
          </div>

          <div className="col-span-1">
            <h4 className="text-xs sm:text-sm font-semibold text-[var(--ink)] mb-1.5 sm:mb-3">
              Shop
            </h4>
            <ul className="space-y-0.5 sm:space-y-1 text-xs">
              <li>
                <Link href="/products" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  All products
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/products?category=desk-and-office" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Desk &amp; office
                </Link>
              </li>
              <li>
                <Link href="/products?category=engineering-and-parts" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Engineering parts
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-1">
            <h4 className="text-xs sm:text-sm font-semibold text-[var(--ink)] mb-1.5 sm:mb-3">
              Custom print
            </h4>
            <ul className="space-y-0.5 sm:space-y-1 text-xs">
              <li>
                <Link href="/custom-print" className="text-[var(--accent)] font-semibold hover:underline inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Upload 3D file
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/#reviews" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Customer reviews
                </Link>
              </li>
              <li>
                <Link href="/account?tab=quotes" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Track custom quotes
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-1 pt-2 border-t border-[var(--border-subtle)] lg:pt-0 lg:border-t-0">
            <h4 className="text-xs sm:text-sm font-semibold text-[var(--ink)] mb-1.5 sm:mb-3">
              Account &amp; legal
            </h4>
            <ul className="grid grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-0.5 sm:gap-y-1 text-xs">
              <li>
                <Link href="/account" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  My orders &amp; account
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Shopping cart
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Terms &amp; conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[36px] sm:min-h-[44px]">
                  Privacy policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Mobile Horizontal Social Media Component */}
        <div className="lg:hidden flex items-center justify-center py-1">
          <SocialMediaDock orientation="horizontal" />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-1.5 text-xs px-1 text-center sm:text-left">
          <p>
            &copy; {new Date().getFullYear()}{" "}
            {copyrightLabel === "Layers 3D" ? (
              <span>
                Layers<sup className="text-[0.72em] font-bold ml-0.5">3D</sup>
              </span>
            ) : (
              copyrightLabel
            )}
            . All rights reserved.
          </p>
          <p className="text-[var(--ink-muted)]">{footer.footerLegalNote}</p>
        </div>
      </div>
    </footer>
  );
}
