import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import {
  checkPaymentRateLimit,
  reconcileOrderPaymentFromGateway,
} from "@/lib/payments/reconcile";
import { z } from "zod";

const CreateOrderSchema = z.object({
  orderId: z.string().min(1),
  preferredMethod: z.enum(["card", "upi"]).optional().default("card"),
});

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!checkPaymentRateLimit(`create-order:${ip}`, 20, 60_000)) {
      return NextResponse.json({ error: "Too many retry attempts." }, { status: 429 });
    }

    const body = await request.json();
    const { orderId, preferredMethod } = CreateOrderSchema.parse(body);

    const session = await getServerSession();
    const gateway = getPaymentGateway();
    if (!gateway.isConfigured()) {
      return NextResponse.json(
        { error: "Online payment gateway is not configured." },
        { status: 503 }
      );
    }

    const order = await withDbRetry(() =>
      prisma.order.findFirst({
        where: { OR: [{ id: orderId }, { orderNumber: orderId }] },
        include: {
          customer: { select: { id: true, name: true, email: true, phone: true } },
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      })
    );

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (session?.customerId && order.customerId !== session.customerId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Reconcile first in case an earlier attempt already succeeded at Razorpay!
    const reconciled = await reconcileOrderPaymentFromGateway(order.id).catch(() => null);
    if (reconciled?.status === "PAID" || order.paymentStatus === "PAID") {
      return NextResponse.json({
        success: true,
        alreadyPaid: true,
        orderNumber: order.orderNumber,
      });
    }

    if (order.overallStatus === "CANCELLED" && order.paymentStatus === "REFUNDED") {
      return NextResponse.json(
        { error: "Cannot pay for a refunded order." },
        { status: 400 }
      );
    }

    const amountPaise = Math.round(Number(order.totalAmount || 0) * 100);
    const rzpOrder = await gateway.createOrder({
      amountPaise,
      currency: "INR",
      receipt: order.orderNumber,
      notes: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        retry: "true",
      },
    });

    const latestPayment = order.payments[0];
    if (latestPayment && latestPayment.status !== "CONFIRMED") {
      await withDbRetry(() =>
        prisma.$transaction([
          prisma.payment.update({
            where: { id: latestPayment.id },
            data: {
              gateway: "RAZORPAY",
              gatewayOrderId: rzpOrder.gatewayOrderId,
              status: "PENDING",
              lifecycleStatus: "INITIATED",
            },
          }),
          prisma.paymentEvent.create({
            data: {
              paymentId: latestPayment.id,
              orderId: order.id,
              gateway: "RAZORPAY",
              eventType: "CHECKOUT_RETRY_INITIATED",
              gatewayOrderId: rzpOrder.gatewayOrderId,
              status: "INITIATED",
              amount: order.totalAmount,
            },
          }),
        ])
      );
    }

    return NextResponse.json({
      success: true,
      alreadyPaid: false,
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpay: {
        keyId: gateway.getPublicKeyId(),
        orderId: rzpOrder.gatewayOrderId,
        amount: rzpOrder.amountPaise,
        currency: "INR",
        name: "Layers 3D",
        description: `Order #${order.orderNumber}`,
        preferredMethod,
        environment: gateway.getEnvironment(),
        prefill: {
          name: order.customer?.name || "",
          email: order.customer?.email || "",
          contact: order.customer?.phone || "",
        },
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to initialize payment" }, { status: 500 });
  }
}
