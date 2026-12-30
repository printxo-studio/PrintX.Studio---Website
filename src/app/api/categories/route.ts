import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [categories, products] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      prisma.product.findMany({
        where: { isPublished: true, status: { in: ["ACTIVE", "PUBLISHED", "STANDARD"] } },
        select: { id: true, categoryId: true, category: true },
      }),
    ]);

    const enriched = categories.map((cat) => {
      const count = products.filter(
        (p) =>
          p.categoryId === cat.id ||
          (p.category || "").toLowerCase() === cat.name.toLowerCase()
      ).length;
      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        image: cat.imageUrl,
        imageUrl: cat.imageUrl,
        displayOrder: cat.displayOrder,
        parentId: cat.parentId,
        isActive: cat.isActive,
        seoTitle: cat.seoTitle,
        seoDescription: cat.seoDescription,
        productCount: count,
      };
    });

    return NextResponse.json({ success: true, categories: enriched });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load categories" }, { status: 500 });
  }
}
