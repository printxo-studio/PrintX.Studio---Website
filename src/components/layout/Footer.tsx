import React from "react";
import Link from "next/link";
import { Mail, Phone, MapPin } from "lucide-react";
import BrandLogo from "./BrandLogo";

export default function Footer() {
  return (
    <footer className="lg:pl-[96px] pb-28 lg:pb-12 pt-8 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-muted)] transition-colors duration-300">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="app-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center min-h-[44px]">
              <BrandLogo />
            </Link>
            <p className="text-xs leading-relaxed text-[var(--ink-muted)] max-w-xs">
              Bespoke 3D printed products, functional engineering components, and rapid on-demand additive manufacturing.
            </p>
            <div className="space-y-1.5 text-xs pt-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>PrintX Studio Labs, Bengaluru, India</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>support@printx.studio</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span>+91 98765 43210</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--ink)] mb-3">Shop</h4>
            <ul className="space-y-1 text-xs">
              <li>
                <Link href="/products" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  All products
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/products?category=desk-and-office" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Desk &amp; office
                </Link>
              </li>
              <li>
                <Link href="/products?category=engineering-and-parts" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Engineering parts
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--ink)] mb-3">Custom print</h4>
            <ul className="space-y-1 text-xs">
              <li>
                <Link href="/custom-print" className="text-[var(--accent)] font-semibold hover:underline inline-flex items-center min-h-[44px]">
                  Upload 3D file
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/#materials" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Materials guide
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Track custom quotes
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[var(--ink)] mb-3">Account &amp; legal</h4>
            <ul className="space-y-1 text-xs">
              <li>
                <Link href="/account" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  My orders &amp; account
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Shopping cart
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Terms &amp; conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[var(--ink)] transition-colors inline-flex items-center min-h-[44px]">
                  Privacy policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs px-1">
          <p>© {new Date().getFullYear()} PrintX Studio. All rights reserved.</p>
          <p className="text-[var(--ink-muted)]">Stripe, UPI &amp; Cards accepted • Made in India</p>
        </div>
      </div>
    </footer>
  );
}
