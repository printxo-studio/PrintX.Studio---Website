import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { reconcileOrderPaymentFromGateway } from "@/lib/payments/reconcile";

export const dynamic = "force-dynamic";

async function loadReconciledOrder(orderRef: string) {
  const order = await withDbRetry(() =>
    prisma.order.findFirst({
      where: { OR: [{ orderNumber: orderRef }, { id: orderRef }] },
      select: {
        id: true,
        orderNumber: true,
        overallStatus: true,
        paymentStatus: true,
        totalAmount: true,
        subtotal: true,
        discountTotal: true,
        shippingCost: true,
        taxAmount: true,
        shippingMethod: true,
        items: {
          select: {
            id: true,
            name: true,
            quantity: true,
            unitPrice: true,
            lineTotal: true,
            selectedColor: true,
            selectedMaterial: true,
          },
        },
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            id: true,
            paymentCode: true,
            paymentMethod: true,
            methodDetail: true,
            gateway: true,
            gatewayPaymentId: true,
            gatewayOrderId: true,
            referenceNumber: true,
            status: true,
            lifecycleStatus: true,
            refundStatus: true,
            refundedAmount: true,
            verifiedAt: true,
          },
        },
        invoices: {
          take: 1,
          select: {
            invoiceNumber: true,
            status: true,
            grandTotal: true,
            amountPaid: true,
            balanceDue: true,
          },
        },
      },
    })
  );
  return order;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderNumber = searchParams.get("orderNumber");
    if (!orderNumber) {
      return NextResponse.json({ error: "orderNumber query param is required" }, { status: 400 });
    }

    let order = await loadReconciledOrder(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const latestPay = order.payments[0];
    if (
      latestPay?.gateway === "RAZORPAY" &&
      order.paymentStatus !== "PAID" &&
      order.paymentStatus !== "REFUNDED"
    ) {
      await reconcileOrderPaymentFromGateway(order.id).catch(() => null);
      order = await loadReconciledOrder(order.id);
    }

    return NextResponse.json({
      success: true,
      order,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Reconcile failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderRef = body.orderId || body.orderNumber;
    if (!orderRef) {
      return NextResponse.json({ error: "orderNumber or orderId required" }, { status: 400 });
    }

    const result = await reconcileOrderPaymentFromGateway(String(orderRef));
    const order = await loadReconciledOrder(String(orderRef));
    return NextResponse.json({ success: true, ...result, order });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Reconcile failed" }, { status: 500 });
  }
}
