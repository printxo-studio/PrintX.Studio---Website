import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    const body = await request.json();
    const { items, total, sessionId } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ success: true, message: "Cart empty" });
    }

    const first = items[0];
    let validProductId: string | null = null;
    if (first?.productId) {
      const p = await prisma.product.findUnique({ where: { id: first.productId }, select: { id: true } });
      if (p) validProductId = p.id;
    }

    await prisma.websiteActivity.create({
      data: {
        customerId: session?.customerId || null,
        sessionId: sessionId || null,
        eventType: "CART_UPDATE",
        productId: validProductId,
        material: first?.selectedMaterial || first?.product?.material || null,
        color: first?.selectedColor || null,
        metadata: {
          itemCount: items.length,
          cartTotal: Number(total || 0),
        },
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
    console.error("Cart sync error:", error);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
