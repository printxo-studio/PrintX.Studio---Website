import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (!session?.customerId && !sessionId) {
      return NextResponse.json({ success: true, wishlistIds: [], items: [] });
    }

    const items = await prisma.wishlistItem.findMany({
      where: session?.customerId
        ? { customerId: session.customerId }
        : { sessionId: sessionId! },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            sku: true,
            sellingPrice: true,
            salePrice: true,
            materialName: true,
            imageUrl: true,
            images: true,
            stockQuantity: true,
            isPublished: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      wishlistIds: items.map((i) => i.productId),
      items,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load wishlist" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    const body = await request.json();
    const { productId, sessionId, preferredMaterial, preferredColor, action } = body;

    if (!productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }

    // Merge local guest wishlistIds on login if provided
    if (action === "SYNC" && session?.customerId && Array.isArray(body.productIds)) {
      for (const pid of body.productIds) {
        if (!pid) continue;
        const prodExists = await prisma.product.findUnique({ where: { id: pid }, select: { id: true } });
        if (!prodExists) continue;
        await prisma.wishlistItem.upsert({
          where: { customerId_productId: { customerId: session.customerId, productId: pid } },
          update: {},
          create: { customerId: session.customerId, productId: pid },
        });
      }
      const all = await prisma.wishlistItem.findMany({
        where: { customerId: session.customerId },
        select: { productId: true },
      });
      return NextResponse.json({ success: true, wishlistIds: all.map((x) => x.productId) });
    }

    const prod = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, materialName: true },
    });
    if (!prod) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (session?.customerId) {
      const existing = await prisma.wishlistItem.findUnique({
        where: { customerId_productId: { customerId: session.customerId, productId } },
      });

      if (existing && action !== "ADD") {
        await prisma.wishlistItem.delete({ where: { id: existing.id } });
        return NextResponse.json({ success: true, wishlisted: false });
      }

      if (!existing && action !== "REMOVE") {
        await prisma.wishlistItem.create({
          data: {
            customerId: session.customerId,
            productId,
            preferredMaterial: preferredMaterial || prod.materialName || null,
            preferredColor: preferredColor || null,
          },
        });
        await prisma.websiteActivity.create({
          data: {
            customerId: session.customerId,
            sessionId: sessionId || null,
            eventType: "WISHLIST_ADD",
            productId,
            material: preferredMaterial || prod.materialName || null,
            color: preferredColor || null,
          },
        });
        await prisma.customer.update({
          where: { id: session.customerId },
          data: { lastActivityAt: new Date() },
        });
        return NextResponse.json({ success: true, wishlisted: true });
      }
      return NextResponse.json({ success: true, wishlisted: Boolean(existing) });
    }

    // Guest session persistence
    if (sessionId) {
      const existing = await prisma.wishlistItem.findFirst({
        where: { sessionId, productId },
      });
      if (existing && action !== "ADD") {
        await prisma.wishlistItem.delete({ where: { id: existing.id } });
        return NextResponse.json({ success: true, wishlisted: false });
      }
      if (!existing && action !== "REMOVE") {
        await prisma.wishlistItem.create({
          data: {
            sessionId,
            productId,
            preferredMaterial: preferredMaterial || prod.materialName || null,
            preferredColor: preferredColor || null,
          },
        });
        await prisma.websiteActivity.create({
          data: {
            sessionId,
            eventType: "WISHLIST_ADD",
            productId,
            material: preferredMaterial || prod.materialName || null,
            color: preferredColor || null,
          },
        });
        return NextResponse.json({ success: true, wishlisted: true });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update wishlist" }, { status: 500 });
  }
}
