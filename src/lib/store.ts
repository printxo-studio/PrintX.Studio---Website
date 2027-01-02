"use client";

import { useState, useEffect } from "react";
import { Product, CartItem, Coupon } from "./types";
import { getCachedSettings } from "./client-cache";

const CART_STORAGE_KEY = "printxo_cart_v1";
const WISHLIST_STORAGE_KEY = "printxo_wishlist_v1";
const COUPON_STORAGE_KEY = "printxo_coupon_v1";
const SESSION_KEY = "printxo_session_id";

function getClientSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let sid = localStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    try {
      localStorage.setItem(SESSION_KEY, sid);
    } catch {}
  }
  return sid;
}

export function trackWebsiteActivity(payload: {
  eventType: string;
  productId?: string | null;
  categorySlug?: string | null;
  material?: string | null;
  color?: string | null;
  metadata?: Record<string, any>;
}) {
  if (typeof window === "undefined") return;
  try {
    fetch("/api/activity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        sessionId: getClientSessionId(),
      }),
    }).catch(() => {});
  } catch {}
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [gstEnabled, setGstEnabled] = useState(false);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(1499);
  const [standardShippingFee, setStandardShippingFee] = useState(149);

  const readCart = () => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        const normalized = Array.isArray(parsed)
          ? parsed.map((it: any) => ({ ...it, addedAt: it.addedAt || Date.now() }))
          : [];
        setItems(normalized);
      } else {
        setItems([]);
      }
      const savedCoupon = localStorage.getItem(COUPON_STORAGE_KEY);
      setCoupon(savedCoupon ? JSON.parse(savedCoupon) : null);
    } catch (e) {
      console.error("Failed to parse cart storage", e);
    }
  };

  useEffect(() => {
    readCart();
    setIsLoaded(true);

    getCachedSettings()
      .then((data) => {
        const s = data?.settings || {};
        setGstEnabled(s.gstEnabled === true);
        if (typeof s.freeShippingThreshold === "number") {
          setFreeShippingThreshold(s.freeShippingThreshold);
        }
        if (typeof s.standardShippingFee === "number") {
          setStandardShippingFee(s.standardShippingFee);
        }
      })
      .catch(() => setGstEnabled(false));

    const handleUpdate = () => readCart();
    window.addEventListener("printxo-cart-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("printxo-cart-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  const syncCartToBos = (cartItems: CartItem[]) => {
    if (typeof window === "undefined" || cartItems.length === 0) return;
    try {
      const totalAmount = cartItems.reduce(
        (sum, item) => sum + (item.product.salePrice ?? item.product.price) * item.quantity,
        0
      );
      fetch("/api/sync/cart-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems,
          total: totalAmount,
          sessionId: getClientSessionId(),
        }),
      }).catch(() => {});
    } catch {}
  };

  const saveItems = (newItems: CartItem[]) => {
    setItems(newItems);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(newItems));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("printxo-cart-updated"));
      }
    } catch (e) {
      console.error("Failed to save cart storage", e);
    }
    syncCartToBos(newItems);
  };

  const addItem = (
    product: Product,
    quantity = 1,
    color?: string,
    notes?: string,
    material?: string
  ) => {
    const selectedColor =
      color || (product.colorOptions.length > 0 ? product.colorOptions[0] : undefined);
    const selectedMaterial = material || product.material || "PLA";

    let currentItems = items;
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) currentItems = JSON.parse(saved);
    } catch {}

    const existingIndex = currentItems.findIndex(
      (item) =>
        item.productId === product.id &&
        item.selectedColor === selectedColor &&
        (item.selectedMaterial || item.product.material) === selectedMaterial
    );

    let updated: CartItem[];
    if (existingIndex > -1) {
      updated = [...currentItems];
      updated[existingIndex].quantity += quantity;
    } else {
      const newItem: CartItem = {
        id: `cart-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        productId: product.id,
        product,
        quantity,
        selectedMaterial,
        selectedColor,
        notes,
        addedAt: Date.now(),
      };
      updated = [...currentItems, newItem];
    }
    saveItems(updated);

    trackWebsiteActivity({
      eventType: "CART_ADD",
      productId: product.id,
      material: selectedMaterial,
      color: selectedColor || null,
      metadata: { quantity },
    });

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("printxo-cart-open"));
    }
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    let currentItems = items;
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) currentItems = JSON.parse(saved);
    } catch {}

    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    const updated = currentItems.map((item) =>
      item.id === itemId ? { ...item, quantity } : item
    );
    saveItems(updated);
  };

  const removeItem = (itemId: string) => {
    let currentItems = items;
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) currentItems = JSON.parse(saved);
    } catch {}

    const updated = currentItems.filter((item) => item.id !== itemId);
    saveItems(updated);
  };

  const clearCart = () => {
    saveItems([]);
    removeCoupon();
  };

  const applyCoupon = async (code: string): Promise<boolean> => {
    setCouponError(null);
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return false;

    const currentSubtotal = items.reduce(
      (sum, item) => sum + (item.product.salePrice ?? item.product.price) * item.quantity,
      0
    );

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleanCode, cartTotal: currentSubtotal }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setCouponError(data.message || "Invalid or expired coupon code.");
        return false;
      }

      const validatedCoupon: Coupon = {
        id: data.coupon.id || cleanCode,
        code: data.coupon.code,
        type: data.coupon.type,
        value: data.coupon.value,
        minOrderValue: data.coupon.minOrderValue || 0,
        maxDiscount: data.coupon.maxDiscount ?? null,
        usageLimit: null,
        timesUsed: 0,
        isActive: true,
      };
      setCoupon(validatedCoupon);
      try {
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(validatedCoupon));
        window.dispatchEvent(new CustomEvent("printxo-cart-updated"));
      } catch {}
      return true;
    } catch {
      setCouponError("Unable to validate coupon right now.");
      return false;
    }
  };

  const removeCoupon = () => {
    setCoupon(null);
    setCouponError(null);
    try {
      localStorage.removeItem(COUPON_STORAGE_KEY);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("printxo-cart-updated"));
      }
    } catch {}
  };

  const subtotal = items.reduce(
    (sum, item) => sum + (item.product.salePrice ?? item.product.price) * item.quantity,
    0
  );

  let discount = 0;
  if (coupon) {
    if (coupon.type === "PERCENTAGE") {
      discount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = Math.min(coupon.value, subtotal);
    }
  }

  const shipping = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : standardShippingFee;
  const tax = gstEnabled ? Math.round((subtotal - discount) * 0.18) : 0;
  const total = Math.max(0, subtotal - discount + shipping + tax);
  const totalItemsCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    totalItemsCount,
    isLoaded,
    subtotal,
    discount,
    shipping,
    tax,
    gstEnabled,
    freeShippingThreshold,
    total,
    coupon,
    couponError,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
  };
}

export function useWishlist() {
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  const readLocal = () => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  };

  const writeLocal = (ids: string[]) => {
    setWishlistIds(ids);
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(ids));
      window.dispatchEvent(new CustomEvent("printxo-wishlist-updated"));
    } catch {}
  };

  const syncFromServer = async () => {
    try {
      const sid = getClientSessionId();
      const res = await fetch(`/api/wishlist?sessionId=${encodeURIComponent(sid)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.wishlistIds) && data.wishlistIds.length > 0) {
          const merged = Array.from(new Set([...data.wishlistIds, ...readLocal()]));
          writeLocal(merged);
        }
      }
    } catch {}
  };

  useEffect(() => {
    setWishlistIds(readLocal());
    syncFromServer();

    const onCustom = () => setWishlistIds(readLocal());
    const onAuth = () => syncFromServer();
    window.addEventListener("printxo-wishlist-updated", onCustom);
    window.addEventListener("printxo-auth-changed", onAuth);
    window.addEventListener("storage", onCustom);
    return () => {
      window.removeEventListener("printxo-wishlist-updated", onCustom);
      window.removeEventListener("printxo-auth-changed", onAuth);
      window.removeEventListener("storage", onCustom);
    };
  }, []);

  const persistWishlistAction = async (
    productId: string,
    action: "ADD" | "REMOVE" | "TOGGLE",
    preferredMaterial?: string,
    preferredColor?: string
  ): Promise<boolean> => {
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          action,
          sessionId: getClientSessionId(),
          preferredMaterial,
          preferredColor,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const toggleWishlist = (
    productId: string,
    preferredMaterial?: string,
    preferredColor?: string
  ) => {
    const current = readLocal();
    const exists = current.includes(productId);
    const updated = exists ? current.filter((id) => id !== productId) : [...current, productId];
    writeLocal(updated);
    persistWishlistAction(productId, exists ? "REMOVE" : "ADD", preferredMaterial, preferredColor);
  };

  const removeFromWishlist = async (productId: string): Promise<boolean> => {
    const current = readLocal();
    writeLocal(current.filter((id) => id !== productId));
    return persistWishlistAction(productId, "REMOVE");
  };

  const addToWishlist = async (
    productId: string,
    preferredMaterial?: string,
    preferredColor?: string
  ): Promise<boolean> => {
    const current = readLocal();
    if (!current.includes(productId)) {
      writeLocal([productId, ...current]);
    }
    return persistWishlistAction(productId, "ADD", preferredMaterial, preferredColor);
  };

  const isWishlisted = (productId: string) => wishlistIds.includes(productId);

  return {
    wishlistIds,
    toggleWishlist,
    removeFromWishlist,
    addToWishlist,
    isWishlisted,
  };
}
