import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeProductColorConfig } from "@/lib/bambu-colors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const material = searchParams.get("material");
    const search = searchParams.get("search");

    const dbProducts = await prisma.product.findMany({
      where: {
        isPublished: true,
        status: { in: ["ACTIVE", "PUBLISHED", "STANDARD"] },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: {
        versions: true,
        categoryRef: true,
        variants: {
          where: { isAvailable: true },
          include: { color: true },
        },
        reviews: {
          where: { isPublished: true },
          select: { rating: true },
        },
      },
    });

    let products = dbProducts.map((p) => {
      const parsedImages = Array.isArray(p.images)
        ? (p.images as any[]).map((img: any, idx: number) => ({
            id: `img-${p.id}-${idx}`,
            url: typeof img === "string" ? img : img.url || p.imageUrl || "/logo-icon.svg",
            altText: img.altText || p.name,
            sortOrder: idx,
          }))
        : p.imageUrl
        ? [{ id: `img-${p.id}-0`, url: p.imageUrl, altText: p.name, sortOrder: 0 }]
        : [{ id: `img-${p.id}-0`, url: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&q=80&w=800", altText: p.name, sortOrder: 0 }];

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

      const activeVersion = p.versions?.find((v) => v.active) || p.versions?.[0];
      const pubReviews = p.reviews || [];
      const avgRating =
        pubReviews.length > 0
          ? Math.round((pubReviews.reduce((s, r) => s + r.rating, 0) / pubReviews.length) * 10) / 10
          : 5.0;

      const catName = p.categoryRef?.name || p.category || "Functional & Engineering";
      const catSlug = p.categoryRef?.slug || catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      return {
        id: p.id,
        name: p.name,
        slug: generatedSlug,
        sku: p.sku,
        shortDescription: p.shortDescription || p.description || "Precision engineered 3D printed component manufactured by PrintX Studio.",
        fullDescription: p.description || "Manufactured with industrial-grade additive manufacturing technology at PrintX Studio.",
        price: p.sellingPrice || 999,
        salePrice: p.salePrice ?? null,
        stockQuantity: p.stockQuantity ?? 50,
        stockVisibility: p.stockVisibility !== false,
        lowStockThreshold: 5,
        material: p.materialName || "PLA",
        allowedMaterials: Array.isArray(p.allowedMaterials) && (p.allowedMaterials as any[]).length > 0 ? p.allowedMaterials : [p.materialName || "PLA"],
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
        reviewsCount: pubReviews.length,
        stlUrl: activeVersion?.stlFileUrl || null,
      };
    });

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
    });
  } catch (error: any) {
    console.error("Products GET error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch products" }, { status: 500 });
  }
}
