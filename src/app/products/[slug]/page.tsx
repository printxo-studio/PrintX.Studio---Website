"use client";

import React, { useState, use } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import {
  Star,
  Check,
  ShoppingBag,
  Heart,
  Layers,
  Clock,
  Box,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Share2,
  Sparkles,
  Ruler,
  Package,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useCart, useWishlist, trackWebsiteActivity } from "@/lib/store";
import ModelViewer from "@/components/3d/ModelViewer";
import ProductCard from "@/components/products/ProductCard";
import ProductReviewsSection from "@/components/products/ProductReviewsSection";
import BambuColorPicker, { ColorStockEntry } from "@/components/products/BambuColorPicker";
import {
  BAMBU_FILAMENT_COLORS,
  findBambuColorByName,
  formatBambuColorLabel,
  normalizeProductColorConfig,
} from "@/lib/bambu-colors";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export default function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = use(params);
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedMaterial, setSelectedMaterial] = useState("PLA");
  const [selectedColor, setSelectedColor] = useState(
    formatBambuColorLabel(BAMBU_FILAMENT_COLORS[0])
  );
  const [selectedColorHex, setSelectedColorHex] = useState<string>(
    BAMBU_FILAMENT_COLORS[0].hex
  );
  const [quantity, setQuantity] = useState(1);
  const [personalizationNote, setPersonalizationNote] = useState("");
  const [activeTab, setActiveTab] = useState<"gallery" | "3d">("gallery");
  const [isAdded, setIsAdded] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [colorStock, setColorStock] = useState<Record<string, ColorStockEntry>>({});

  React.useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/products/${slug}`)
      .then((r) => {
        if (r.status === 404) return { notFound: true };
        if (!r.ok) throw new Error("Failed to load product");
        return r.json();
      })
      .then((data) => {
        if (data?.notFound) {
          setProduct(null);
          return;
        }
        if (data.product) {
          setProduct(data.product);
          const firstMat = data.product.materialOptions?.[0]?.code || data.product.material || "PLA";
          setSelectedMaterial(firstMat);
          const cfg = normalizeProductColorConfig(
            data.product.specifications,
            data.product.colorOptions
          );
          if (cfg.mode === "SINGLE") {
            const colorName = cfg.singleColorName || "Standard colour";
            setSelectedColor(colorName);
            setSelectedColorHex(
              cfg.singleColorHex || findBambuColorByName(colorName)?.hex || "#171617"
            );
          } else if (cfg.mode === "MULTICOLOUR") {
            setSelectedColor(cfg.multicolourLabel || "Multicolour");
            setSelectedColorHex(cfg.multicolourHexes?.[0] || "#DC143C");
          } else {
            const defaultSwatch = BAMBU_FILAMENT_COLORS[0];
            setSelectedColor(formatBambuColorLabel(defaultSwatch));
            setSelectedColorHex(defaultSwatch.hex);
          }
          trackWebsiteActivity({
            eventType: "PRODUCT_VIEW",
            productId: data.product.id,
            categorySlug: data.product.category?.slug || null,
            material: firstMat,
          });
        }
      })
      .catch((err) => {
        console.error("Error fetching live product:", err);
        setError("Unable to load product details.");
      })
      .finally(() => setLoading(false));

    fetch(`/api/products`)
      .then((r) => r.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          setRelatedProducts(
            data.products.filter((p: any) => p.slug !== slug).slice(0, 4)
          );
        }
      })
      .catch(() => {});

    fetch(`/api/materials`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.colorStock) setColorStock(d.colorStock);
      })
      .catch(() => {});
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
        <div className="h-10 w-40 rounded-full bg-[var(--bg-surface)]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 aspect-square rounded-[24px] bg-[var(--bg-surface)]" />
          <div className="lg:col-span-6 h-96 rounded-[24px] bg-[var(--bg-surface)]" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="app-card p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--ink)]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[44px] px-5 rounded-full app-pill-accent text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!product) {
    notFound();
  }

  const discountPercent = product.salePrice
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0;

  const activeMatOption = product.materialOptions?.find(
    (m: any) => m.code.toUpperCase() === selectedMaterial.toUpperCase()
  );
  const colorConfig = normalizeProductColorConfig(
    product.specifications,
    product.colorOptions
  );

  const parsedDimParts = String(product.dimensions || "")
    .split(/[x×*]/i)
    .map((n) => parseFloat(n.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  const parsedDimensions =
    parsedDimParts.length >= 3
      ? { x: parsedDimParts[0], y: parsedDimParts[1], z: parsedDimParts[2] }
      : { x: 120, y: 120, z: 140 };

  const effectiveUnitPrice =
    (product.salePrice ?? product.price) + (activeMatOption?.additionalCharge || 0);

  const handleMaterialChange = (matCode: string) => {
    setSelectedMaterial(matCode);
  };

  const handleAddToCart = () => {
    addItem(product, quantity, selectedColor, personalizationNote, selectedMaterial);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleShare = () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator.share({ title: product.name, url: window.location.href }).catch(() => {});
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    }
  };

  const wishlisted = isWishlisted(product.id);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-10">
      {/* Top Bar: Back + Title + Share */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink)] flex items-center gap-1.5 text-xs font-semibold hover:border-[var(--border-strong)]"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back</span>
        </button>

        <span className="text-sm font-semibold text-[var(--ink)] truncate">
          {product.category?.name || "Product details"}
        </span>

        <button
          type="button"
          onClick={handleShare}
          aria-label="Share product"
          className="min-w-[44px] min-h-[44px] px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink)] flex items-center justify-center gap-1.5 text-xs font-semibold hover:border-[var(--border-strong)]"
        >
          <Share2 className="w-4 h-4" />
          {copiedShare && <span className="text-[11px]">Copied</span>}
        </button>
      </div>

      {/* Main 2-Column Showcase on Desktop, Stacked Stage + Bottom Sheet on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Left: Visual Stage on Turntable Ring + Thumbnails */}
        <div className="lg:col-span-6 space-y-5">
          {/* Gallery / 3D Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setActiveTab("gallery")}
                className={`min-h-[38px] px-4 rounded-full text-xs font-semibold transition-colors ${
                  activeTab === "gallery"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                Photos
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("3d")}
                className={`min-h-[38px] px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  activeTab === "3d"
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>3D view</span>
              </button>
            </div>

            {discountPercent > 0 && (
              <span className="px-3 py-1.5 rounded-full bg-[var(--accent)] text-white text-xs font-semibold">
                -{discountPercent}% off
              </span>
            )}
          </div>

          {activeTab === "gallery" ? (
            <div className="space-y-4">
              {/* Turntable Showcase Stage */}
              <div className="relative pt-2 pb-7 flex flex-col items-center">
                <div className="relative w-full max-w-[420px] aspect-square rounded-[24px] overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] z-10 shadow-sm">
                  <Image
                    src={product.images[selectedImageIndex]?.url || "/logo-icon.png"}
                    alt={product.name}
                    fill
                    priority
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>

                {/* Turntable Ellipse Ring + Rotate Cue */}
                <div
                  aria-hidden="true"
                  className="relative -mt-6 w-[86%] max-w-[380px] h-12 turntable-ring flex items-end justify-center"
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab("3d")}
                    className="translate-y-1/2 px-3 py-1 rounded-full bg-[var(--ink)] text-[var(--bg-surface)] text-[11px] font-semibold inline-flex items-center gap-1 shadow-sm"
                  >
                    <span>&lsaquo; &rsaquo;</span>
                    <span>3D</span>
                  </button>
                </div>
              </div>

              {/* Thumbnail Row */}
              {product.images.length > 0 && (
                <div className="flex items-center justify-center gap-3 overflow-x-auto no-scrollbar pb-1">
                  {product.images.map((img: any, idx: number) => (
                    <button
                      key={img.id || idx}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      aria-label={`View image ${idx + 1}`}
                      className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-[16px] overflow-hidden bg-[var(--bg-surface)] border-2 transition-all shrink-0 ${
                        selectedImageIndex === idx
                          ? "border-[var(--accent)] scale-105"
                          : "border-[var(--border-subtle)] opacity-80 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt={`Thumbnail ${idx + 1}`}
                        fill
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <ModelViewer
              fileUrl={product.stlUrl || null}
              title={`${product.name} (3D view)`}
              defaultColor={selectedColorHex}
              selectedColorHex={selectedColorHex}
              colorConfig={colorConfig}
              dimensions={parsedDimensions}
            />
          )}
        </div>

        {/* Right: Bottom Sheet on Mobile / Sticky Card on Desktop */}
        <div className="lg:col-span-6 app-card p-5 sm:p-7 space-y-5 lg:sticky lg:top-24">
          {/* Name + Price */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <h1 className="text-xl sm:text-3xl font-bold text-[var(--ink)] tracking-tight">
                {product.name}
              </h1>
              <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] flex-wrap">
                <span>{product.sku}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 text-[var(--ink)] font-semibold">
                  <Star className="w-3.5 h-3.5 fill-[var(--accent)] text-[var(--accent)]" />
                  {product.rating} ({product.reviewsCount})
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-2xl sm:text-3xl font-bold text-[var(--ink)]">
                {formatCurrency(effectiveUnitPrice)}
              </div>
              {product.salePrice && (
                <div className="text-xs text-[var(--ink-muted)] line-through">
                  {formatCurrency(product.price)}
                </div>
              )}
            </div>
          </div>

          {/* 4 Quick Spec Tiles (matching reference action/meta row) */}
          <div className="grid grid-cols-4 gap-2">
            <div className="p-2.5 rounded-[16px] bg-[var(--accent)] text-white text-center space-y-1">
              <Layers className="w-4 h-4 mx-auto text-white" />
              <span className="text-[11px] font-medium block truncate">{selectedMaterial}</span>
            </div>
            <div className="p-2.5 rounded-[16px] bg-[var(--bg-canvas)] text-[var(--ink)] text-center space-y-1">
              <Ruler className="w-4 h-4 mx-auto text-[var(--ink-muted)]" />
              <span className="text-[11px] font-medium block truncate">
                {product.dimensions || "Custom"}
              </span>
            </div>
            <div className="p-2.5 rounded-[16px] bg-[var(--bg-canvas)] text-[var(--ink)] text-center space-y-1">
              <Clock className="w-4 h-4 mx-auto text-[var(--ink-muted)]" />
              <span className="text-[11px] font-medium block truncate">
                {product.productionTimeDays}d print
              </span>
            </div>
            <div className="p-2.5 rounded-[16px] bg-[var(--bg-canvas)] text-[var(--ink)] text-center space-y-1">
              <Package className="w-4 h-4 mx-auto text-[var(--ink-muted)]" />
              <span className="text-[11px] font-medium block truncate">
                {product.stockVisibility === false
                  ? "Available"
                  : product.stockQuantity > 0
                  ? `${product.stockQuantity} in stock`
                  : "On order"}
              </span>
            </div>
          </div>

          {/* Material Options (when multiple supported) */}
          {product.materialOptions && product.materialOptions.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--ink)]">Material</span>
                <span className="text-[var(--ink-muted)]">{selectedMaterial}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.materialOptions.map((mat: any) => (
                  <button
                    key={mat.code}
                    type="button"
                    onClick={() => handleMaterialChange(mat.code)}
                    className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors ${
                      selectedMaterial.toUpperCase() === mat.code.toUpperCase()
                        ? "bg-[var(--ink)] text-[var(--bg-surface)]"
                        : "bg-[var(--bg-canvas)] text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
                    }`}
                  >
                    {mat.code}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colour Presentation & Selection driven by BOS Product Colour Configuration */}
          {colorConfig.mode === "SINGLE" ? (
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--ink)]">Standard colour</span>
                <span className="text-[var(--ink-muted)]">{colorConfig.singleColorName}</span>
              </div>
              <div className="inline-flex items-center gap-2.5 px-4 min-h-[42px] rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink)]">
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: colorConfig.singleColorHex || "#171617" }}
                />
                <span>{colorConfig.singleColorName}</span>
              </div>
            </div>
          ) : colorConfig.mode === "MULTICOLOUR" ? (
            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--ink)]">Colour finish</span>
                <span className="text-[var(--ink-muted)]">Multi-filament AMS</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-[16px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                <span
                  className="w-6 h-6 rounded-full border border-black/15 shrink-0"
                  style={{
                    background:
                      "conic-gradient(#C12E1F, #FF6A13, #FEC600, #00AE42, #0086D6, #5E43B7, #C12E1F)",
                  }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--ink)]">
                    {colorConfig.multicolourLabel || "Multicolour"}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    Printed using multi-colour filament transition setup
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <BambuColorPicker
              selectedLabel={selectedColor}
              colorStock={colorStock}
              onSelect={(label, swatch) => {
                setSelectedColor(label);
                setSelectedColorHex(swatch.hex);
              }}
            />
          )}

          {/* Optional Engraving Note */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--ink)] flex items-center justify-between">
              <span>Custom note or engraving (optional)</span>
              <span className="text-[11px] text-[var(--ink-muted)] font-normal">Free</span>
            </label>
            <input
              type="text"
              value={personalizationNote}
              onChange={(e) => setPersonalizationNote(e.target.value)}
              placeholder="e.g. Engrave initials on base"
              className="app-input w-full h-11 px-3.5 text-sm"
            />
          </div>

          {/* Collapsible Description */}
          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
            <button
              type="button"
              onClick={() => setShowFullDescription(!showFullDescription)}
              className="w-full min-h-[44px] flex items-center justify-between text-sm font-semibold text-[var(--ink)]"
            >
              <span>Description</span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)]">
                {showFullDescription ? "Show less" : "Show more"}
                {showFullDescription ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>
            <p
              className={`text-sm text-[var(--ink-muted)] leading-relaxed ${
                showFullDescription ? "" : "line-clamp-2"
              }`}
            >
              {product.fullDescription}
            </p>
          </div>

          {/* Custom variant link */}
          <div className="p-3.5 rounded-[16px] bg-[var(--bg-canvas)] flex items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[var(--ink)]">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Need different dimensions or material?</span>
            </span>
            <Link
              href={`/custom-print?ref=${product.slug}`}
              className="font-semibold text-[var(--ink)] underline shrink-0"
            >
              Custom request
            </Link>
          </div>

          {/* Sticky Main CTA Bar */}
          <div className="sticky bottom-[88px] lg:static z-20 pt-2 bg-[var(--bg-surface)]/95 backdrop-blur-xs rounded-[20px]">
            <div className="flex items-center gap-2.5">
              {/* Quantity */}
              <div className="inline-flex items-center bg-[var(--bg-canvas)] rounded-full p-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink)] font-bold hover:bg-[var(--bg-surface)]"
                >
                  -
                </button>
                <span className="px-2.5 text-sm font-bold text-[var(--ink)]">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(quantity + 1)}
                  aria-label="Increase quantity"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink)] font-bold hover:bg-[var(--bg-surface)]"
                >
                  +
                </button>
              </div>

              {/* Sticky Main Button */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isAdded}
                className={`flex-1 min-h-[48px] px-5 rounded-full font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                  isAdded
                    ? "bg-[var(--ink)] text-[var(--bg-surface)]"
                    : "app-pill-accent"
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>
                      Add to cart •{" "}
                      {formatCurrency(effectiveUnitPrice * quantity)}
                    </span>
                  </>
                )}
              </button>

              {/* Wishlist */}
              <button
                type="button"
                onClick={() => toggleWishlist(product.id, selectedMaterial, selectedColor)}
                aria-label={wishlisted ? "Remove from saved" : "Save item"}
                className={`min-w-[48px] min-h-[48px] rounded-full border flex items-center justify-center transition-colors shrink-0 ${
                  wishlisted
                    ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                    : "bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink)] hover:border-[var(--border-strong)]"
                }`}
              >
                <Heart className={`w-5 h-5 ${wishlisted ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <ProductReviewsSection slug={slug} productName={product.name} />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4 pt-6 border-t border-[var(--border-subtle)]">
          <h2 className="text-xl font-bold text-[var(--ink)]">Related 3D prints</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
