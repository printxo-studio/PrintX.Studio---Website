import { NextResponse } from "next/server";
import { prisma, withDbRetry, cachedServerRead } from "@/lib/prisma";
import { normalizeProductColorConfig } from "@/lib/bambu-colors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const material = searchParams.get("material");
    const search = searchParams.get("search");

    const { allProducts, latestReviews } = await cachedServerRead(
      "site:products:v1",
      15_000,
      async () => {
        const [dbProducts, pubReviews] = await withDbRetry(() =>
          Promise.all([
            prisma.product.findMany({
              where: {
                isPublished: true,
                status: { in: ["ACTIVE", "PUBLISHED", "STANDARD"] },
              },
              orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
              include: {
                versions: {
                  where: { active: true },
                  select: { stlFileUrl: true, active: true },
                  take: 1,
                },
                categoryRef: {
                  select: { id: true, name: true, slug: true },
                },
                variants: {
                  where: { isAvailable: true },
                  include: { color: true },
                },
                reviews: {
                  where: { isPublished: true },
                  select: { rating: true },
                },
              },
            }),
            prisma.review.findMany({
              where: { isPublished: true, status: "APPROVED" },
              orderBy: { createdAt: "desc" },
              take: 24,
              select: {
                id: true,
                rating: true,
                reviewerName: true,
                comment: true,
                feedbackType: true,
                createdAt: true,
                product: {
                  select: { name: true, slug: true, id: true },
                },
              },
            }),
          ])
        );

        const mappedProducts = dbProducts.map((p) => {
          const parsedImages = Array.isArray(p.images)
            ? (p.images as any[]).map((img: any, idx: number) => ({
                id: `img-${p.id}-${idx}`,
                url: typeof img === "string" ? img : img.url || p.imageUrl || "/logo-icon.svg",
                altText: img.altText || p.name,
                sortOrder: idx,
              }))
            : p.imageUrl
            ? [{ id: `img-${p.id}-0`, url: p.imageUrl, altText: p.name, sortOrder: 0 }]
            : [
                {
                  id: `img-${p.id}-0`,
                  url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=800",
                  altText: p.name,
                  sortOrder: 0,
                },
              ];

          const colorConfig = normalizeProductColorConfig(p.specifications, p.colorOptions);
          const parsedColors =
            colorConfig.mode === "SINGLE" && colorConfig.singleColorName
              ? [colorConfig.singleColorName]
              : colorConfig.mode === "MULTICOLOUR"
              ? [colorConfig.multicolourLabel || "Multicolour"]
              : [];

          const generatedSlug =
            p.slug ||
            p.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "");

          const activeVersion = p.versions?.[0];
          const prodReviews = p.reviews || [];
          const avgRating =
            prodReviews.length > 0
              ? Math.round(
                  (prodReviews.reduce((s, r) => s + r.rating, 0) / prodReviews.length) * 10
                ) / 10
              : 5.0;

          const catName = p.categoryRef?.name || p.category || "Functional & Engineering";
          const catSlug = p.categoryRef?.slug || catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

          return {
            id: p.id,
            name: p.name,
            slug: generatedSlug,
            sku: p.sku,
            shortDescription:
              p.shortDescription ||
              p.description ||
              "Precision engineered 3D printed component manufactured by Layers 3D.",
            fullDescription:
              p.description ||
              "Manufactured with industrial-grade additive manufacturing technology at Layers 3D.",
            price: p.sellingPrice || 999,
            salePrice: p.salePrice ?? null,
            stockQuantity: p.stockQuantity ?? 50,
            stockVisibility: p.stockVisibility !== false,
            lowStockThreshold: 5,
            material: p.materialName || "PLA",
            allowedMaterials:
              Array.isArray(p.allowedMaterials) && (p.allowedMaterials as any[]).length > 0
                ? p.allowedMaterials
                : [p.materialName || "PLA"],
            colorOptions: parsedColors,
            colorConfig,
            variants: p.variants || [],
            dimensions: p.dimensions || "120 x 85 x 65 mm",
            specifications: p.specifications || null,
            productionTimeDays: Math.ceil(Number(p.standardPrintTimeHours || 4) / 8) || 2,
            isFeatured: Boolean(p.isFeatured),
            isActive: p.isPublished,
            categoryId: p.categoryId || catSlug,
            category: {
              id: p.categoryId || catSlug,
              name: catName,
              slug: catSlug,
              isActive: true,
            },
            images: parsedImages,
            rating: avgRating,
            reviewsCount: prodReviews.length,
            stlUrl: activeVersion?.stlFileUrl || null,
          };
        });

        const formattedReviews = pubReviews.map((r) => ({
          id: r.id,
          rating: r.rating,
          reviewerName: r.reviewerName,
          comment: r.comment,
          feedbackType: r.feedbackType,
          createdAt: r.createdAt,
          productName: r.product?.name || "3D Printed Part",
          productSlug: r.product?.slug || r.product?.id || "",
        }));

        return { allProducts: mappedProducts, latestReviews: formattedReviews };
      }
    );

    let products = allProducts;

    if (search) {
      const q = search.toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    if (category && category !== "all") {
      products = products.filter(
        (p) =>
          p.category?.slug === category ||
          p.categoryId === category ||
          p.category?.name.toLowerCase().includes(category.toLowerCase())
      );
    }

    if (material && material !== "all") {
      products = products.filter(
        (p) =>
          p.material.toLowerCase().includes(material.toLowerCase()) ||
          (p.allowedMaterials as string[]).some((m) => m.toLowerCase().includes(material.toLowerCase()))
      );
    }

    return NextResponse.json({
      success: true,
      total: products.length,
      products,
      latestReviews,
    });
  } catch (error: any) {
    console.error("Products GET error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch products" }, { status: 500 });
  }
}
