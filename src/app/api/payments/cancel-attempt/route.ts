import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import {
  recordGatewayPaymentState,
  reconcileOrderPaymentFromGateway,
} from "@/lib/payments/reconcile";
import { z } from "zod";

const CancelAttemptSchema = z.object({
  orderId: z.string().min(1),
  gatewayOrderId: z.string().optional().nullable(),
  gatewayPaymentId: z.string().optional().nullable(),
  reason: z.string().optional().nullable(),
  kind: z.enum(["CANCELLED", "FAILED", "EXPIRED"]).default("CANCELLED"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, gatewayOrderId, gatewayPaymentId, reason, kind } =
      CancelAttemptSchema.parse(body);

    const order = await withDbRetry(() =>
      prisma.order.findFirst({
        where: { OR: [{ id: orderId }, { orderNumber: orderId }] },
        select: { id: true, orderNumber: true, paymentStatus: true },
      })
    );

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Before marking cancelled/failed, verify with Razorpay in case UPI succeeded right before modal closed!
    const reconciled = await reconcileOrderPaymentFromGateway(order.id).catch(() => null);
    if (reconciled?.status === "PAID") {
      return NextResponse.json({
        success: true,
        actuallyPaid: true,
        orderNumber: order.orderNumber,
      });
    }

    await recordGatewayPaymentState({
      orderId: order.id,
      gatewayOrderId: gatewayOrderId || null,
      gatewayPaymentId: gatewayPaymentId || null,
      lifecycleStatus: kind,
      eventType: `CLIENT_${kind}`,
      reason: reason || (kind === "CANCELLED" ? "Customer closed checkout modal" : "Payment failed"),
    });

    return NextResponse.json({
      success: true,
      actuallyPaid: false,
      status: kind,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to update payment state" },
      { status: 400 }
    );
  }
}
