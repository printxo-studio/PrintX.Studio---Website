import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { normalizeProductColorConfig } from "@/lib/bambu-colors";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const p = await withDbRetry(() =>
      prisma.product.findFirst({
        where: {
          OR: [{ slug }, { id: slug }],
          isPublished: true,
        },
        include: {
          versions: {
            where: { active: true },
            select: { stlFileUrl: true, active: true },
            take: 1,
          },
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
      })
    );

    if (!p) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Increment product viewCount non-blocking
    prisma.product
      .update({
        where: { id: p.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch(() => {});

    // Fetch compatible active materials with retry protection
    const materials = await withDbRetry(() =>
      prisma.websiteMaterial.findMany({
        where: { isActive: true, isAvailable: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      })
    );

    const allowedMaterialCodes =
      Array.isArray(p.allowedMaterials) && (p.allowedMaterials as any[]).length > 0
        ? (p.allowedMaterials as string[])
        : [p.materialName || "PLA"];

    const colorConfig = normalizeProductColorConfig(p.specifications, p.colorOptions);
    const parsedColors =
      colorConfig.mode === "SINGLE" && colorConfig.singleColorName
        ? [colorConfig.singleColorName]
        : colorConfig.mode === "MULTICOLOUR"
        ? [colorConfig.multicolourLabel || "Multicolour"]
        : [];

    // Build material -> valid colors mapping strictly adhering to BOS color configuration
    const materialOptions = materials
      .filter((m) =>
        allowedMaterialCodes.some(
          (am) => am.toUpperCase() === m.code.toUpperCase() || am.toUpperCase().startsWith(m.code.toUpperCase())
        )
      )
      .map((m) => {
        const compatibleColors =
          colorConfig.mode === "SINGLE" && colorConfig.singleColorName
            ? [
                {
                  id: `single-${p.id}`,
                  name: colorConfig.singleColorName,
                  hexCode: colorConfig.singleColorHex || "#171617",
                  isMulticolour: false,
                  multicolourHexes: [],
                  additionalCharge: m.additionalCharge,
                },
              ]
            : colorConfig.mode === "MULTICOLOUR"
            ? []
            : [];
        return {
          code: m.code,
          name: m.name,
          additionalCharge: m.additionalCharge,
          supportsMulticolour: m.supportsMulticolour,
          colors: compatibleColors,
        };
      });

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

    const activeVersion = p.versions?.find((v) => v.active) || p.versions?.[0];
    const pubReviews = p.reviews || [];
    const avgRating =
      pubReviews.length > 0
        ? Math.round((pubReviews.reduce((s, r) => s + r.rating, 0) / pubReviews.length) * 10) / 10
        : 5.0;

    const catName = p.categoryRef?.name || p.category || "Functional & Engineering";
    const catSlug = p.categoryRef?.slug || catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    const formatted = {
      id: p.id,
      name: p.name,
      slug: p.slug || slug,
      sku: p.sku,
      shortDescription: p.shortDescription || p.description || "Precision engineered 3D printed component manufactured by Layers 3D.",
      fullDescription: p.description || "Manufactured with industrial-grade additive manufacturing technology at Layers 3D.",
      price: p.sellingPrice || 999,
      salePrice: p.salePrice ?? null,
      stockQuantity: p.stockQuantity ?? 50,
      stockVisibility: p.stockVisibility !== false,
      lowStockThreshold: 5,
      material: p.materialName || "PLA",
      allowedMaterials: allowedMaterialCodes,
      materialOptions,
      colorOptions: parsedColors,
      colorConfig,
      variants: p.variants || [],
      dimensions: p.dimensions || "120 x 85 x 65 mm",
      specifications: p.specifications || null,
      relatedProductIds: Array.isArray(p.relatedProductIds) ? p.relatedProductIds : [],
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

    return NextResponse.json({ success: true, product: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
