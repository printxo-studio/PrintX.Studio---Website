import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.customerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const requests = await prisma.customPrintRequest.findMany({
      where: { customerId: session.customerId },
      orderBy: { createdAt: "desc" },
      include: {
        files: true,
        quote: {
          include: { items: true },
        },
        order: {
          select: { id: true, orderNumber: true, overallStatus: true, totalAmount: true },
        },
      },
    });

    return NextResponse.json({ success: true, requests });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load custom requests" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session?.customerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { quoteId, action } = await request.json();
    if (!quoteId || !["ACCEPT", "REJECT", "CONVERT_TO_ORDER"].includes(action)) {
      return NextResponse.json({ error: "Invalid quote action" }, { status: 400 });
    }

    const quote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: { customPrintRequest: true, items: true, customer: true, orders: true },
    });

    if (!quote || quote.customerId !== session.customerId) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }

    if (action === "REJECT") {
      await prisma.$transaction(async (tx) => {
        await tx.quote.update({ where: { id: quote.id }, data: { status: "REJECTED" } });
        if (quote.customPrintRequest) {
          await tx.customPrintRequest.update({
            where: { id: quote.customPrintRequest.id },
            data: { status: "REJECTED" },
          });
        }
      });
      return NextResponse.json({ success: true, status: "REJECTED" });
    }

    if (action === "ACCEPT") {
      await prisma.$transaction(async (tx) => {
        await tx.quote.update({ where: { id: quote.id }, data: { status: "ACCEPTED" } });
        if (quote.customPrintRequest) {
          await tx.customPrintRequest.update({
            where: { id: quote.customPrintRequest.id },
            data: { status: "APPROVED" },
          });
        }
      });
      return NextResponse.json({ success: true, status: "ACCEPTED" });
    }

    // CONVERT_TO_ORDER
    if (quote.status === "CONVERTED" || quote.orders.length > 0) {
      return NextResponse.json({
        success: true,
        orderNumber: quote.orders[0]?.orderNumber,
        alreadyConverted: true,
      });
    }

    const orderNumber = `ORD-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId: quote.customerId,
          quoteId: quote.id,
          orderDate: new Date(),
          dueDate: new Date(Date.now() + 7 * 86400000),
          subtotal: quote.subtotal,
          discountTotal: quote.discountTotal,
          taxAmount: quote.taxAmount,
          shippingCost: quote.shippingCost,
          totalAmount: quote.grandTotal,
          paymentStatus: "PENDING",
          productionStatus: "PENDING",
          qcStatus: "PENDING",
          shippingStatus: "PENDING",
          overallStatus: "CONFIRMED",
          source: "WEBSITE_QUOTE",
          shippingAddress: quote.customer.address || null,
          notes: `Customer accepted quote ${quote.quoteNumber}`,
          items: {
            create: quote.items.map((qi) => ({
              productId: qi.productId || null,
              name: qi.name,
              description: qi.description,
              selectedMaterial: qi.material || null,
              quantity: qi.quantity,
              unitPrice: qi.unitPrice,
              discount: qi.discount,
              taxRate: qi.taxRate,
              lineTotal: qi.lineTotal,
            })),
          },
        },
      });

      await tx.quote.update({ where: { id: quote.id }, data: { status: "CONVERTED" } });
      if (quote.customPrintRequest) {
        await tx.customPrintRequest.update({
          where: { id: quote.customPrintRequest.id },
          data: { status: "IN_PRODUCTION", orderId: order.id },
        });
      }
      return order;
    });

    return NextResponse.json({ success: true, orderNumber: result.orderNumber, orderId: result.id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update quote" }, { status: 500 });
  }
}
