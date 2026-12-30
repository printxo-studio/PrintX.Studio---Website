import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    const body = await request.json();
    const { eventType, productId, categorySlug, material, color, sessionId, metadata } = body;

    if (!eventType) {
      return NextResponse.json({ error: "eventType required" }, { status: 400 });
    }

    let validProductId: string | null = null;
    if (productId) {
      const p = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
      if (p) validProductId = p.id;
    }

    await prisma.websiteActivity.create({
      data: {
        customerId: session?.customerId || null,
        sessionId: sessionId || null,
        eventType: String(eventType).toUpperCase(),
        productId: validProductId,
        categorySlug: categorySlug || null,
        material: material || null,
        color: color || null,
        metadata: metadata || undefined,
      },
    });

    if (session?.customerId) {
      await prisma.customer.update({
        where: { id: session.customerId },
        data: { lastActivityAt: new Date() },
      }).catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
