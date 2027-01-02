import { NextResponse } from "next/server";
import { prisma, withDbRetry, cachedServerRead } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await cachedServerRead("site:categories:v1", 20_000, async () => {
      const [catList, products] = await withDbRetry(() =>
        Promise.all([
          prisma.category.findMany({
            where: { isActive: true },
            orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          }),
          prisma.product.findMany({
            where: { isPublished: true, status: { in: ["ACTIVE", "PUBLISHED", "STANDARD"] } },
            select: { id: true, categoryId: true, category: true },
          }),
        ])
      );

      return catList.map((cat) => {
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
    });

    return NextResponse.json({ success: true, categories });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load categories" }, { status: 500 });
  }
}
