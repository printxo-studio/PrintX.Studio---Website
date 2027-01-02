import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { getPaymentGateway } from "@/lib/payments/razorpay";
import {
  extractPaymentFromWebhook,
  recordVerifiedPaymentSuccess,
  recordGatewayPaymentState,
  syncRefundRecord,
} from "@/lib/payments/reconcile";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("x-razorpay-signature") || "";
    const eventIdHeader = request.headers.get("x-razorpay-event-id") || null;

    const gateway = getPaymentGateway();
    if (!gateway.verifyWebhookSignature(rawBody, signatureHeader)) {
      console.warn("Rejected Razorpay webhook: invalid or missing signature");
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody);
    const event = String(payload?.event || "");

    // Global idempotency guard on webhook event ID
    if (eventIdHeader) {
      const existingEvent = await withDbRetry(() =>
        prisma.paymentEvent.findUnique({
          where: { gatewayEventId: eventIdHeader },
          select: { id: true },
        })
      );
      if (existingEvent) {
        return NextResponse.json({ success: true, deduplicated: true });
      }
    }

    const paymentEntity = extractPaymentFromWebhook(payload);

    // Resolve authoritative DB Order either from payment entity notes/gatewayOrderId
    let dbOrderId: string | null = null;
    if (paymentEntity?.gatewayOrderId) {
      const payRow = await withDbRetry(() =>
        prisma.payment.findFirst({
          where: {
            OR: [
              ...(paymentEntity.gatewayPaymentId
                ? [{ gatewayPaymentId: paymentEntity.gatewayPaymentId }]
                : []),
              { gatewayOrderId: paymentEntity.gatewayOrderId },
            ],
          },
          select: { orderId: true },
        })
      );
      dbOrderId = payRow?.orderId || null;
    }

    if (!dbOrderId && payload?.payload?.payment?.entity?.notes?.orderId) {
      dbOrderId = String(payload.payload.payment.entity.notes.orderId);
    }

    if (event === "payment.captured" || event === "order.paid") {
      if (paymentEntity && dbOrderId) {
        await recordVerifiedPaymentSuccess({
          orderId: dbOrderId,
          gatewayPayment: paymentEntity,
          eventType: `WEBHOOK_${event.toUpperCase().replace(".", "_")}`,
          gatewayEventId: eventIdHeader,
        });
      }
      return NextResponse.json({ success: true, event, processed: Boolean(dbOrderId) });
    }

    if (event === "payment.authorized") {
      if (paymentEntity && dbOrderId) {
        await recordGatewayPaymentState({
          orderId: dbOrderId,
          gatewayOrderId: paymentEntity.gatewayOrderId,
          gatewayPaymentId: paymentEntity.gatewayPaymentId,
          lifecycleStatus: "AUTHORIZED",
          eventType: "WEBHOOK_PAYMENT_AUTHORIZED",
          method: paymentEntity.method,
          methodDetail: paymentEntity.methodDetail,
          amountInr: paymentEntity.amountPaise / 100,
          gatewayEventId: eventIdHeader,
        });
      }
      return NextResponse.json({ success: true, event });
    }

    if (event === "payment.failed") {
      if (paymentEntity && dbOrderId) {
        await recordGatewayPaymentState({
          orderId: dbOrderId,
          gatewayOrderId: paymentEntity.gatewayOrderId,
          gatewayPaymentId: paymentEntity.gatewayPaymentId,
          lifecycleStatus: "FAILED",
          eventType: "WEBHOOK_PAYMENT_FAILED",
          reason: paymentEntity.errorDescription || paymentEntity.errorCode || "Payment failed",
          method: paymentEntity.method,
          methodDetail: paymentEntity.methodDetail,
          amountInr: paymentEntity.amountPaise / 100,
          gatewayEventId: eventIdHeader,
        });
      }
      return NextResponse.json({ success: true, event });
    }

    if (
      event === "refund.created" ||
      event === "refund.processed" ||
      event === "refund.failed"
    ) {
      const refEntity = payload?.payload?.refund?.entity;
      if (refEntity?.id && refEntity?.payment_id) {
        const mappedStatus =
          event === "refund.processed"
            ? "PROCESSED"
            : event === "refund.failed"
            ? "FAILED"
            : "PENDING";
        await syncRefundRecord({
          gatewayPaymentId: String(refEntity.payment_id),
          gatewayRefundId: String(refEntity.id),
          amountPaise: Number(refEntity.amount || 0),
          status: mappedStatus,
          reason: refEntity?.notes?.reason || null,
          initiatedBy: "RAZORPAY_WEBHOOK",
          gatewayEventId: eventIdHeader,
        });
      }
      return NextResponse.json({ success: true, event });
    }

    if (event === "settlement.processed") {
      const settId = payload?.payload?.settlement?.entity?.id;
      if (settId) {
        // Record audit event cleanly when settlement finishes
        await prisma.paymentEvent
          .create({
            data: {
              gateway: "RAZORPAY",
              eventType: "WEBHOOK_SETTLEMENT_PROCESSED",
              gatewayEventId: eventIdHeader,
              status: "SETTLED",
              amount: Number(payload?.payload?.settlement?.entity?.amount || 0) / 100,
              payloadSummary: JSON.stringify({ settlementId: settId }),
            },
          })
          .catch(() => {});
      }
      return NextResponse.json({ success: true, event });
    }

    return NextResponse.json({ success: true, ignoredEvent: event });
  } catch (error: any) {
    console.error("Razorpay webhook error:", error);
    return NextResponse.json({ error: error.message || "Webhook failure" }, { status: 500 });
  }
}
