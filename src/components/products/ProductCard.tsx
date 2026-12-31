"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingCart, Check } from "lucide-react";
import { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { useCart, useWishlist } from "@/lib/store";
import {
  BAMBU_FILAMENT_COLORS,
  formatBambuColorLabel,
  normalizeProductColorConfig,
} from "@/lib/bambu-colors";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [isAdded, setIsAdded] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);

  const discountPercent = product.salePrice
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0;

  const colorConfig = normalizeProductColorConfig(
    product.specifications,
    product.colorOptions
  );

  const defaultCartColor =
    colorConfig.mode === "SINGLE" && colorConfig.singleColorName
      ? colorConfig.singleColorName
      : colorConfig.mode === "MULTICOLOUR"
      ? colorConfig.multicolourLabel || "Multicolour"
      : formatBambuColorLabel(BAMBU_FILAMENT_COLORS[0]);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1, defaultCartColor);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  const wishlisted = isWishlisted(product.id);

  return (
    <article className="app-card p-3 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-square w-full rounded-[18px] overflow-hidden bg-[var(--bg-input)]">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          <Image
            src={!imgBroken && product.images[0]?.url ? product.images[0].url : "/logo-icon.png"}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 20vw"
            referrerPolicy="no-referrer"
            onError={() => setImgBroken(true)}
            className="object-cover transition-transform duration-300 hover:scale-105"
          />
        </Link>

        {discountPercent > 0 && (
          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--accent)] text-white">
            -{discountPercent}%
          </span>
        )}

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? "Remove from saved items" : "Save item"}
          className={`absolute top-1.5 right-1.5 z-10 w-11 h-11 rounded-full flex items-center justify-center transition-colors ${
            wishlisted
              ? "bg-[var(--accent)] text-white"
              : "bg-[var(--bg-surface)]/90 text-[var(--ink)] hover:bg-[var(--bg-surface)]"
          }`}
        >
          <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} strokeWidth={1.75} />
        </button>
      </div>

      <div className="pt-3 px-1 flex-1 flex flex-col justify-between gap-3">
        <div>
          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="text-sm font-semibold text-[var(--ink)] line-clamp-1 hover:underline">
              {product.name}
            </h3>
          </Link>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5 line-clamp-1">
            {product.material}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
            {colorConfig.mode === "SINGLE" ? (
              <>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: colorConfig.singleColorHex || "#171617" }}
                />
                <span className="truncate">{colorConfig.singleColorName || "Standard colour"}</span>
              </>
            ) : colorConfig.mode === "MULTICOLOUR" ? (
              <>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                  style={{
                    background:
                      "conic-gradient(#C12E1F, #FF6A13, #FEC600, #00AE42, #0086D6, #5E43B7, #C12E1F)",
                  }}
                />
                <span className="truncate font-medium text-[var(--ink)]">
                  {colorConfig.multicolourLabel || "Multicolour"}
                </span>
              </>
            ) : (
              <>
                <span
                  className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                  style={{
                    background:
                      "conic-gradient(#C12E1F, #FEC600, #00AE42, #0086D6, #FFFFFF, #000000)",
                  }}
                />
                <span className="truncate">Custom Bambu Lab colour</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-sm sm:text-base font-bold text-[var(--ink)]">
                {formatCurrency(product.salePrice ?? product.price)}
              </span>
              {product.salePrice && (
                <span className="text-xs text-[var(--ink-muted)] line-through">
                  {formatCurrency(product.price)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
              {product.stockQuantity > 0
                ? product.stockQuantity <= product.lowStockThreshold
                  ? `Only ${product.stockQuantity} left`
                  : "Ready to ship"
                : "Made to order"}
            </p>
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={isAdded}
            aria-label={isAdded ? "Added to cart" : `Add ${product.name} to cart`}
            className={`min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors shrink-0 ${
              isAdded
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--bg-canvas)] hover:bg-[var(--accent)] text-[var(--ink)] hover:text-white"
            }`}
          >
            {isAdded ? (
              <Check className="w-4 h-4" strokeWidth={2.25} />
            ) : (
              <ShoppingCart className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
