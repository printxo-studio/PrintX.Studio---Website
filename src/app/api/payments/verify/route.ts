import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import {
  checkPaymentRateLimit,
  recordVerifiedPaymentSuccess,
  recordGatewayPaymentState,
} from "@/lib/payments/reconcile";
import { z } from "zod";

const VerifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!checkPaymentRateLimit(`verify:${ip}`, 30, 60_000)) {
      return NextResponse.json({ error: "Too many verification attempts." }, { status: 429 });
    }

    const body = await request.json();
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      VerifySchema.parse(body);

    const gateway = getPaymentGateway();
    if (!gateway.isConfigured()) {
      return NextResponse.json(
        { error: "Payment gateway is not configured." },
        { status: 503 }
      );
    }

    // 1. Validate that razorpay_order_id actually belongs to the specified server Order
    const order = await withDbRetry(() =>
      prisma.order.findFirst({
        where: { OR: [{ id: orderId }, { orderNumber: orderId }] },
        include: {
          payments: {
            where: { gatewayOrderId: razorpay_order_id },
            take: 1,
          },
        },
      })
    );

    if (!order || order.payments.length === 0) {
      return NextResponse.json(
        { error: "Gateway order reference does not match order record." },
        { status: 400 }
      );
    }

    // 2. Cryptographic HMAC SHA-256 signature verification
    const signatureValid = gateway.verifyCheckoutSignature({
      gatewayOrderId: razorpay_order_id,
      gatewayPaymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!signatureValid) {
      await prisma.paymentEvent
        .create({
          data: {
            paymentId: order.payments[0]?.id || null,
            orderId: order.id,
            gateway: "RAZORPAY",
            eventType: "VERIFY_SIGNATURE_FAILED",
            gatewayOrderId: razorpay_order_id,
            gatewayPaymentId: razorpay_payment_id,
            status: "REJECTED",
            payloadSummary: JSON.stringify({ reason: "Invalid HMAC signature rejected" }),
          },
        })
        .catch(() => {});
      return NextResponse.json(
        { error: "Invalid payment signature. Verification rejected." },
        { status: 400 }
      );
    }

    // 3. Server-to-server authoritative fetch from Razorpay API
    let fetchedPayment = await gateway.fetchPayment(razorpay_payment_id);
    if (fetchedPayment.gatewayOrderId !== razorpay_order_id) {
      return NextResponse.json(
        { error: "Payment order reference mismatch." },
        { status: 400 }
      );
    }

    if (fetchedPayment.status === "authorized") {
      try {
        fetchedPayment = await gateway.captureAuthorizedPayment(
          fetchedPayment.gatewayPaymentId,
          Math.round(order.totalAmount * 100),
          "INR"
        );
      } catch (capErr: any) {
        await recordGatewayPaymentState({
          orderId: order.id,
          gatewayOrderId: razorpay_order_id,
          gatewayPaymentId: fetchedPayment.gatewayPaymentId,
          lifecycleStatus: "AUTHORIZED",
          eventType: "VERIFY_AUTHORIZED_PENDING_CAPTURE",
          reason: capErr?.message || "Authorized awaiting capture",
          method: fetchedPayment.method,
          methodDetail: fetchedPayment.methodDetail,
          amountInr: fetchedPayment.amountPaise / 100,
        });
        return NextResponse.json(
          {
            success: false,
            pending: true,
            status: "AUTHORIZED",
            message: "Payment is authorized and awaiting settlement capture.",
          },
          { status: 202 }
        );
      }
    }

    if (fetchedPayment.status !== "captured") {
      await recordGatewayPaymentState({
        orderId: order.id,
        gatewayOrderId: razorpay_order_id,
        gatewayPaymentId: fetchedPayment.gatewayPaymentId,
        lifecycleStatus: fetchedPayment.status === "failed" ? "FAILED" : "PENDING",
        eventType: `VERIFY_STATUS_${fetchedPayment.status.toUpperCase()}`,
        reason: fetchedPayment.errorDescription || `Status: ${fetchedPayment.status}`,
        method: fetchedPayment.method,
        methodDetail: fetchedPayment.methodDetail,
        amountInr: fetchedPayment.amountPaise / 100,
      });
      return NextResponse.json(
        {
          success: false,
          status: fetchedPayment.status,
          error:
            fetchedPayment.errorDescription ||
            `Payment is ${fetchedPayment.status}. Please retry if not debited.`,
        },
        { status: fetchedPayment.status === "failed" ? 400 : 202 }
      );
    }

    // 4. Transactional BOS synchronization (Payment + Invoice + Order + Notification + PaymentEvent)
    const verified = await recordVerifiedPaymentSuccess({
      orderId: order.id,
      gatewayPayment: fetchedPayment,
      signature: razorpay_signature,
      eventType: "VERIFY_SUCCESS",
    });

    return NextResponse.json({
      success: true,
      verified: true,
      ...verified,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Payment verify error:", error);
    return NextResponse.json(
      { error: error.message || "Payment verification failed" },
      { status: 500 }
    );
  }
}
