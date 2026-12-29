"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Home,
  ShoppingBag,
  Box,
  Heart,
  User as UserIcon,
  Search,
  ShoppingCart,
  Sun,
  Moon,
} from "lucide-react";
import { useCart, useWishlist } from "@/lib/store";
import { useAuth } from "@/lib/auth-context";
import { useTheme } from "@/lib/theme-context";
import BrandLogo from "./BrandLogo";
import CartDrawer from "../cart/CartDrawer";

function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { totalItemsCount } = useCart();
  const { wishlistIds } = useWishlist();
  const { customer, openAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const handleOpenCart = () => setIsCartOpen(true);
    window.addEventListener("printxo-cart-open", handleOpenCart);
    return () => window.removeEventListener("printxo-cart-open", handleOpenCart);
  }, []);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) setSearchTerm(q);
  }, [searchParams]);

  const handleDesktopSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    router.push(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : "/products");
  };

  const handleThemeClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  const accountTab = searchParams.get("tab");
  const isSavedActive = pathname === "/account" && accountTab === "wishlist";
  const isAccountActive = pathname.startsWith("/account") && !isSavedActive;
  const isShopActive =
    pathname.startsWith("/products") || pathname.startsWith("/categories");
  const isCustomActive = pathname.startsWith("/custom-print");
  const isHomeActive = pathname === "/";

  const navItems = [
    {
      key: "home",
      label: "Home",
      shortLabel: "Home",
      href: "/",
      icon: Home,
      active: isHomeActive,
    },
    {
      key: "shop",
      label: "Shop",
      shortLabel: "Shop",
      href: "/products",
      icon: ShoppingBag,
      active: isShopActive,
    },
    {
      key: "custom",
      label: "Custom Print",
      shortLabel: "Custom",
      href: "/custom-print",
      icon: Box,
      active: isCustomActive,
    },
    {
      key: "saved",
      label: "Saved",
      shortLabel: "Saved",
      href: "/account?tab=wishlist",
      icon: Heart,
      active: isSavedActive,
      badgeCount: wishlistIds.length,
    },
    {
      key: "account",
      label: "Account",
      shortLabel: "Account",
      href: "/account",
      icon: UserIcon,
      active: isAccountActive,
    },
  ];

  const initials = customer?.name
    ? customer.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "";

  return (
    <>
      {/* Top Row Header */}
      <header className="sticky top-0 z-30 w-full bg-[var(--bg-canvas)]/90 backdrop-blur-md border-b border-[var(--border-subtle)] lg:pl-[96px] transition-colors duration-300">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-2.5 sm:gap-3">
          {/* Brand Logo */}
          <Link href="/" className="min-h-[44px] flex items-center shrink-0">
            <BrandLogo showTagline />
          </Link>

          {/* Desktop Search Bar */}
          <form
            onSubmit={handleDesktopSearch}
            className="hidden lg:flex flex-1 max-w-md xl:max-w-lg relative"
          >
            <Search
              className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search 3D prints, materials, parts..."
              aria-label="Search products"
              className="app-input w-full h-12 pl-10 pr-24 text-sm"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 px-4 rounded-[10px] bg-[var(--ink)] text-[var(--bg-surface)] text-xs font-semibold hover:opacity-90 transition-opacity"
            >
              Search
            </button>
          </form>

          {/* Right Actions: Theme Toggle, Cart & Sign In / Profile */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Animated Light/Dark Toggle */}
            <button
              type="button"
              onClick={handleThemeClick}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="relative min-w-[44px] min-h-[44px] rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink)] hover:border-[var(--border-strong)] flex items-center justify-center overflow-hidden transition-colors"
            >
              <Sun
                className={`w-[18px] h-[18px] absolute transition-all duration-300 ${
                  theme === "dark"
                    ? "rotate-0 scale-100 opacity-100"
                    : "-rotate-90 scale-0 opacity-0"
                }`}
                strokeWidth={1.75}
              />
              <Moon
                className={`w-[18px] h-[18px] absolute transition-all duration-300 ${
                  theme === "light"
                    ? "rotate-0 scale-100 opacity-100"
                    : "rotate-90 scale-0 opacity-0"
                }`}
                strokeWidth={1.75}
              />
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Open shopping cart"
              className="relative min-w-[44px] min-h-[44px] px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors flex items-center justify-center gap-2"
            >
              <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={1.75} />
              <span className="hidden sm:inline text-xs font-semibold">Cart</span>
              {totalItemsCount > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--accent)] text-white text-[11px] font-bold flex items-center justify-center">
                  {totalItemsCount}
                </span>
              )}
            </button>

            {customer ? (
              <Link
                href="/account"
                className="min-h-[44px] pl-1.5 pr-3.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors flex items-center gap-2"
                title={`${customer.name} — Account`}
              >
                <span className="w-8 h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {initials || "PX"}
                </span>
                <span className="text-xs font-semibold text-[var(--ink)] max-w-[96px] truncate hidden sm:inline">
                  {customer.name.split(" ")[0]}
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="min-h-[44px] px-4 rounded-full bg-[var(--ink)] text-[var(--bg-surface)] text-xs font-semibold hover:opacity-90 transition-opacity flex items-center gap-1.5"
              >
                <UserIcon className="w-4 h-4 text-[var(--accent)]" strokeWidth={1.75} />
                <span>Sign in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Desktop: Slim Floating Side Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex fixed left-4 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-2 p-2 rounded-[32px] app-float-bar"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              title={item.label}
              className={`relative min-w-[56px] min-h-[56px] px-2 py-2 rounded-[22px] flex flex-col items-center justify-center gap-1 transition-all ${
                item.active
                  ? "bg-[var(--accent)] text-white font-semibold shadow-sm"
                  : "text-white/75 hover:text-white hover:bg-white/10"
              }`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.85} />
              <span className="text-[10px] leading-none whitespace-nowrap">
                {item.shortLabel}
              </span>
              {!item.active && item.badgeCount && item.badgeCount > 0 ? (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--accent)]" />
              ) : null}
            </Link>
          );
        })}
      </aside>

      {/* Mobile: Floating Black Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed left-1/2 -translate-x-1/2 safe-bottom-dock z-40 w-[calc(100%-24px)] max-w-[430px]"
      >
        <div className="app-float-bar rounded-full px-2 py-1.5 flex items-center justify-between gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                aria-label={item.label}
                className={`relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-all ${
                  item.active
                    ? "bg-[var(--accent)] text-white px-3.5 gap-1.5 font-semibold shrink-0"
                    : "text-white/80 hover:text-white px-2.5 flex-1 max-w-[54px]"
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
                {item.active && (
                  <span className="text-xs leading-none whitespace-nowrap">
                    {item.shortLabel}
                  </span>
                )}
                {!item.active && item.badgeCount && item.badgeCount > 0 ? (
                  <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-[var(--accent)]" />
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Floating Rounded Cart Window */}
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </>
  );
}

export default function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="sticky top-0 z-30 w-full bg-[var(--bg-canvas)] border-b border-[var(--border-subtle)] h-16 lg:pl-[96px]" />
      }
    >
      <NavbarContent />
    </Suspense>
  );
}
