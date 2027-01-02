import { prisma, invalidateServerCache, withDbRetry } from "@/lib/prisma";
import { getPaymentGateway, mapRazorpayEntity } from "./razorpay";
import type { GatewayPaymentEntity, PaymentLifecycleStatus } from "./types";

const globalRateLimiter = globalThis as unknown as {
  paymentRateMap?: Map<string, number[]>;
};
const rateMap = globalRateLimiter.paymentRateMap ?? new Map<string, number[]>();
globalRateLimiter.paymentRateMap = rateMap;

/**
 * Simple sliding-window rate limiter to protect payment endpoints against brute-force or floods.
 */
export function checkPaymentRateLimit(
  bucketKey: string,
  maxRequests = 25,
  windowMs = 60_000
): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateMap.get(bucketKey) || []).filter((ts) => ts > cutoff);
  if (timestamps.length >= maxRequests) {
    rateMap.set(bucketKey, timestamps);
    return false;
  }
  timestamps.push(now);
  rateMap.set(bucketKey, timestamps);
  return true;
}

async function nextCode(prefix: string, findMaxFn: () => Promise<string[]>, pad = 4): Promise<string> {
  const year = new Date().getFullYear();
  const existing = await findMaxFn();
  const pat = new RegExp(`^${prefix}-${year}-(\\d+)`);
  let maxSeq = 0;
  for (const c of existing) {
    const m = c.match(pat);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxSeq) maxSeq = n;
    }
  }
  const suffix = Math.floor(10 + Math.random() * 89);
  return `${prefix}-${year}-${String(maxSeq + 1).padStart(pad, "0")}-${suffix}`;
}

/**
 * Verifies & records a successful captured payment idempotently across Payment, Invoice, Order,
 * PaymentEvent, and BOS Notification tables inside a single database transaction.
 */
export async function recordVerifiedPaymentSuccess(input: {
  orderId: string;
  gatewayPayment: GatewayPaymentEntity;
  signature?: string | null;
  eventType: string;
  gatewayEventId?: string | null;
}) {
  const { orderId, gatewayPayment, signature, eventType, gatewayEventId } = input;

  const result = await withDbRetry(() =>
    prisma.$transaction(
      async (tx) => {
        // 1. Idempotency check on webhook event ID
        if (gatewayEventId) {
          const dupEvent = await tx.paymentEvent.findUnique({
            where: { gatewayEventId },
          });
          if (dupEvent) {
            return { deduplicated: true, paymentId: dupEvent.paymentId, orderId };
          }
        }

        const order = await tx.order.findUnique({
          where: { id: orderId },
          include: {
            customer: true,
            invoices: { orderBy: { createdAt: "desc" } },
            items: true,
          },
        });

        if (!order) {
          throw new Error(`Order ${orderId} not found during payment verification.`);
        }

        // 2. Strict server-side currency & amount verification (never trust frontend amounts!)
        if (gatewayPayment.currency !== "INR") {
          throw new Error(`Currency mismatch: expected INR, received ${gatewayPayment.currency}.`);
        }
        const expectedPaise = Math.round(Number(order.totalAmount || 0) * 100);
        if (Math.abs(gatewayPayment.amountPaise - expectedPaise) > 100) {
          await tx.paymentEvent.create({
            data: {
              orderId: order.id,
              gateway: "RAZORPAY",
              eventType: "AMOUNT_MISMATCH_BLOCKED",
              gatewayEventId: gatewayEventId || null,
              gatewayOrderId: gatewayPayment.gatewayOrderId,
              gatewayPaymentId: gatewayPayment.gatewayPaymentId,
              status: "FAILED",
              amount: gatewayPayment.amountPaise / 100,
              payloadSummary: JSON.stringify({
                expectedPaise,
                receivedPaise: gatewayPayment.amountPaise,
              }),
            },
          });
          throw new Error(
            `Payment amount mismatch (expected ₹${expectedPaise / 100}, received ₹${
              gatewayPayment.amountPaise / 100
            }).`
          );
        }

        const primaryInvoice = order.invoices[0] || null;
        const paidInr = Math.round((gatewayPayment.amountPaise / 100) * 100) / 100;

        // 3. Locate existing Payment row (by gatewayPaymentId first, then gatewayOrderId + pending)
        let existingPayment = await tx.payment.findUnique({
          where: { gatewayPaymentId: gatewayPayment.gatewayPaymentId },
        });
        if (!existingPayment && gatewayPayment.gatewayOrderId) {
          existingPayment = await tx.payment.findFirst({
            where: {
              orderId: order.id,
              gatewayOrderId: gatewayPayment.gatewayOrderId,
            },
            orderBy: { createdAt: "desc" },
          });
        }

        const wasAlreadyConfirmed = existingPayment?.status === "CONFIRMED";
        let paymentRecord;

        if (existingPayment) {
          paymentRecord = await tx.payment.update({
            where: { id: existingPayment.id },
            data: {
              invoiceId: existingPayment.invoiceId || primaryInvoice?.id || null,
              orderId: order.id,
              amount: paidInr,
              currency: "INR",
              paymentDate: new Date(gatewayPayment.createdAtUnix * 1000),
              paymentMethod: gatewayPayment.method || existingPayment.paymentMethod,
              methodDetail: gatewayPayment.methodDetail,
              referenceNumber:
                gatewayPayment.referenceNumber || existingPayment.referenceNumber || gatewayPayment.gatewayPaymentId,
              gateway: "RAZORPAY",
              gatewayOrderId: gatewayPayment.gatewayOrderId || existingPayment.gatewayOrderId,
              gatewayPaymentId: gatewayPayment.gatewayPaymentId,
              gatewaySignature: signature || existingPayment.gatewaySignature,
              gatewayFee: gatewayPayment.feeInr,
              gatewayTax: gatewayPayment.taxInr,
              settlementStatus:
                existingPayment.settlementStatus === "SETTLED" ? "SETTLED" : "PENDING",
              lifecycleStatus:
                existingPayment.refundStatus === "REFUNDED"
                  ? "REFUNDED"
                  : existingPayment.refundStatus === "PARTIAL"
                  ? "PARTIALLY_REFUNDED"
                  : "SUCCESSFUL",
              status: existingPayment.status === "REFUNDED" ? "REFUNDED" : "CONFIRMED",
              verifiedAt: existingPayment.verifiedAt || new Date(),
              notes: `Verified via Razorpay (${gatewayPayment.methodDetail}) • Pay ID: ${gatewayPayment.gatewayPaymentId}`,
            },
          });
        } else {
          const paymentCode = await nextCode("PAY", async () => {
            const rows = await tx.payment.findMany({ select: { paymentCode: true } });
            return rows.map((r) => r.paymentCode);
          });
          paymentRecord = await tx.payment.create({
            data: {
              paymentCode,
              invoiceId: primaryInvoice?.id || null,
              orderId: order.id,
              customerId: order.customerId,
              amount: paidInr,
              currency: "INR",
              paymentDate: new Date(gatewayPayment.createdAtUnix * 1000),
              paymentMethod: gatewayPayment.method || "RAZORPAY",
              methodDetail: gatewayPayment.methodDetail,
              referenceNumber: gatewayPayment.referenceNumber || gatewayPayment.gatewayPaymentId,
              gateway: "RAZORPAY",
              gatewayOrderId: gatewayPayment.gatewayOrderId,
              gatewayPaymentId: gatewayPayment.gatewayPaymentId,
              gatewaySignature: signature || null,
              gatewayFee: gatewayPayment.feeInr,
              gatewayTax: gatewayPayment.taxInr,
              settlementStatus: "PENDING",
              refundStatus: "NONE",
              refundedAmount: 0,
              lifecycleStatus: "SUCCESSFUL",
              verifiedAt: new Date(),
              status: "CONFIRMED",
              notes: `Verified via Razorpay (${gatewayPayment.methodDetail}) • Pay ID: ${gatewayPayment.gatewayPaymentId}`,
            },
          });
        }

        // 4. Update Invoice & Order status cleanly (preserve if already REFUNDED or beyond DRAFT)
        if (primaryInvoice && primaryInvoice.status !== "CANCELLED") {
          const confirmedPayments = await tx.payment.findMany({
            where: { invoiceId: primaryInvoice.id, status: "CONFIRMED" },
            select: { amount: true },
          });
          const totalPaid = confirmedPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
          const balanceDue = Math.max(0, Math.round((primaryInvoice.grandTotal - totalPaid) * 100) / 100);
          await tx.invoice.update({
            where: { id: primaryInvoice.id },
            data: {
              amountPaid: totalPaid,
              balanceDue,
              status: balanceDue <= 0 ? "PAID" : totalPaid > 0 ? "PARTIALLY_PAID" : primaryInvoice.status,
            },
          });
        }

        // Decrement stock only if order hadn't deducted stock yet
        const hasStockMarker = (order.notes || "").includes("[STOCK_DEDUCTED]");
        if (!hasStockMarker) {
          for (const it of order.items) {
            if (it.productId) {
              await tx.product.update({
                where: { id: it.productId },
                data: { stockQuantity: { decrement: it.quantity } },
              });
            }
          }
        }

        const nextOrderStatus =
          order.overallStatus === "DRAFT" || order.overallStatus === "CANCELLED"
            ? "CONFIRMED"
            : order.overallStatus;

        await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: order.paymentStatus === "REFUNDED" ? "REFUNDED" : "PAID",
            overallStatus: nextOrderStatus,
            notes: hasStockMarker
              ? order.notes
              : [order.notes, "[STOCK_DEDUCTED]"].filter(Boolean).join(" "),
          },
        });

        // 5. Append immutable PaymentEvent audit trail
        await tx.paymentEvent.create({
          data: {
            paymentId: paymentRecord.id,
            orderId: order.id,
            gateway: "RAZORPAY",
            eventType,
            gatewayEventId: gatewayEventId || null,
            gatewayOrderId: gatewayPayment.gatewayOrderId,
            gatewayPaymentId: gatewayPayment.gatewayPaymentId,
            status: "SUCCESSFUL",
            amount: paidInr,
            payloadSummary: JSON.stringify({
              method: gatewayPayment.method,
              methodDetail: gatewayPayment.methodDetail,
              referenceNumber: gatewayPayment.referenceNumber,
              feeInr: gatewayPayment.feeInr,
            }),
          },
        });

        // 6. Push live notification into BOS only once on initial confirmation
        if (!wasAlreadyConfirmed) {
          const notifId = `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
          await tx
            .$executeRawUnsafe(
              `INSERT INTO "Notification" ("id","type","entityType","entityId","title","message","isRead","createdAt") VALUES ($1,$2,$3,$4,$5,$6,false,NOW())`,
              notifId,
              "PAYMENT_RECEIVED",
              "Payment",
              paymentRecord.id,
              `Verified Payment: ₹${Math.round(paidInr).toLocaleString("en-IN")}`,
              `${order.customer?.name || "Customer"} • ${order.orderNumber} via ${
                gatewayPayment.methodDetail
              } (${gatewayPayment.gatewayPaymentId})`
            )
            .catch(() => {});
        }

        return {
          deduplicated: false,
          paymentId: paymentRecord.id,
          paymentCode: paymentRecord.paymentCode,
          orderId: order.id,
          orderNumber: order.orderNumber,
          invoiceNumber: primaryInvoice?.invoiceNumber || null,
          amount: paidInr,
          method: paymentRecord.paymentMethod,
          methodDetail: paymentRecord.methodDetail,
        };
      },
      { maxWait: 10_000, timeout: 25_000 }
    )
  );

  invalidateServerCache("site:");
  return result;
}

/**
 * Records non-captured intermediate/failed states (AUTHORIZED, PENDING, FAILED, CANCELLED, EXPIRED)
 * without ever downgrading a payment or order that is already verified PAID / CONFIRMED.
 */
export async function recordGatewayPaymentState(input: {
  orderId: string;
  gatewayOrderId?: string | null;
  gatewayPaymentId?: string | null;
  lifecycleStatus: PaymentLifecycleStatus;
  eventType: string;
  reason?: string | null;
  method?: string | null;
  methodDetail?: string | null;
  amountInr?: number | null;
  gatewayEventId?: string | null;
}) {
  const {
    orderId,
    gatewayOrderId,
    gatewayPaymentId,
    lifecycleStatus,
    eventType,
    reason,
    method,
    methodDetail,
    amountInr,
    gatewayEventId,
  } = input;

  return withDbRetry(() =>
    prisma.$transaction(async (tx) => {
      if (gatewayEventId) {
        const dup = await tx.paymentEvent.findUnique({ where: { gatewayEventId } });
        if (dup) return { deduplicated: true, paymentId: dup.paymentId };
      }

      const existing = await tx.payment.findFirst({
        where: {
          OR: [
            ...(gatewayPaymentId ? [{ gatewayPaymentId }] : []),
            ...(gatewayOrderId ? [{ orderId, gatewayOrderId }] : [{ orderId }]),
          ],
        },
        orderBy: { createdAt: "desc" },
      });

      const dbStatus =
        lifecycleStatus === "FAILED" || lifecycleStatus === "CANCELLED" || lifecycleStatus === "EXPIRED"
          ? "FAILED"
          : "PENDING";

      let paymentId = existing?.id || null;
      if (existing) {
        // NEVER overwrite an already confirmed or refunded payment!
        if (existing.status !== "CONFIRMED" && existing.status !== "REFUNDED") {
          const updated = await tx.payment.update({
            where: { id: existing.id },
            data: {
              lifecycleStatus,
              status: dbStatus,
              ...(gatewayPaymentId ? { gatewayPaymentId } : {}),
              ...(method ? { paymentMethod: method } : {}),
              ...(methodDetail ? { methodDetail } : {}),
              notes: reason ? `${lifecycleStatus}: ${reason}` : existing.notes,
            },
          });
          paymentId = updated.id;
        }
      }

      if (lifecycleStatus === "FAILED") {
        const order = await tx.order.findUnique({ where: { id: orderId }, select: { paymentStatus: true } });
        if (order && order.paymentStatus !== "PAID" && order.paymentStatus !== "REFUNDED") {
          await tx.order.update({
            where: { id: orderId },
            data: { paymentStatus: "FAILED" },
          });
        }
      }

      await tx.paymentEvent.create({
        data: {
          paymentId,
          orderId,
          gateway: "RAZORPAY",
          eventType,
          gatewayEventId: gatewayEventId || null,
          gatewayOrderId: gatewayOrderId || null,
          gatewayPaymentId: gatewayPaymentId || null,
          status: lifecycleStatus,
          amount: amountInr ?? null,
          payloadSummary: reason ? JSON.stringify({ reason }) : null,
        },
      });

      return { deduplicated: false, paymentId, lifecycleStatus };
    })
  );
}

/**
 * Synchronizes refund updates cleanly (either from Razorpay webhook or BOS API), keeping
 * the original Payment transaction intact and updating linked PaymentRefund, Invoice, and Order.
 */
export async function syncRefundRecord(input: {
  gatewayPaymentId?: string;
  paymentId?: string;
  gatewayRefundId: string;
  amountPaise: number;
  status: "PENDING" | "PROCESSED" | "FAILED";
  reason?: string | null;
  initiatedBy?: string | null;
  gatewayEventId?: string | null;
}) {
  return withDbRetry(() =>
    prisma.$transaction(async (tx) => {
      if (input.gatewayEventId) {
        const dup = await tx.paymentEvent.findUnique({
          where: { gatewayEventId: input.gatewayEventId },
        });
        if (dup) return { deduplicated: true };
      }

      const payment = await tx.payment.findFirst({
        where: input.paymentId
          ? { id: input.paymentId }
          : { gatewayPaymentId: input.gatewayPaymentId },
        include: { refunds: true, invoice: true, order: true },
      });

      if (!payment) return { notFound: true };

      const refundInr = Math.round((input.amountPaise / 100) * 100) / 100;
      let refundRow = await tx.paymentRefund.findUnique({
        where: { gatewayRefundId: input.gatewayRefundId },
      });

      if (refundRow) {
        refundRow = await tx.paymentRefund.update({
          where: { id: refundRow.id },
          data: {
            status: input.status,
            processedAt: input.status === "PROCESSED" ? new Date() : refundRow.processedAt,
            reason: input.reason || refundRow.reason,
          },
        });
      } else {
        const refundCode = await nextCode("REF", async () => {
          const rows = await tx.paymentRefund.findMany({ select: { refundCode: true } });
          return rows.map((r) => r.refundCode);
        });
        refundRow = await tx.paymentRefund.create({
          data: {
            refundCode,
            paymentId: payment.id,
            orderId: payment.orderId || payment.invoice?.orderId || null,
            gateway: payment.gateway || "RAZORPAY",
            gatewayRefundId: input.gatewayRefundId,
            amount: refundInr,
            currency: payment.currency || "INR",
            reason: input.reason || "Customer / Admin Refund",
            status: input.status,
            initiatedBy: input.initiatedBy || "GATEWAY_WEBHOOK",
            processedAt: input.status === "PROCESSED" ? new Date() : null,
          },
        });
      }

      // Compute cumulative processed refunds without touching original Payment.amount
      const allRefunds = await tx.paymentRefund.findMany({
        where: { paymentId: payment.id, status: "PROCESSED" },
      });
      const pendingRefunds = await tx.paymentRefund.findMany({
        where: { paymentId: payment.id, status: "PENDING" },
      });
      const refundedTotal = allRefunds.reduce((s, r) => s + Number(r.amount || 0), 0);

      let nextRefundStatus = payment.refundStatus;
      let nextLifecycle = payment.lifecycleStatus;
      let nextPaymentStatus = payment.status;

      if (refundedTotal >= payment.amount - 0.01) {
        nextRefundStatus = "REFUNDED";
        nextLifecycle = "REFUNDED";
        nextPaymentStatus = "REFUNDED";
      } else if (refundedTotal > 0) {
        nextRefundStatus = "PARTIAL";
        nextLifecycle = "PARTIALLY_REFUNDED";
        nextPaymentStatus = "CONFIRMED";
      } else if (pendingRefunds.length > 0) {
        nextRefundStatus = "PENDING";
      } else if (input.status === "FAILED") {
        nextRefundStatus = "FAILED";
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          refundedAmount: Math.round(refundedTotal * 100) / 100,
          refundStatus: nextRefundStatus,
          lifecycleStatus: nextLifecycle,
          status: nextPaymentStatus,
        },
      });

      const orderId = payment.orderId || payment.invoice?.orderId;
      if (orderId && nextPaymentStatus === "REFUNDED") {
        await tx.order.update({
          where: { id: orderId },
          data: { paymentStatus: "REFUNDED" },
        });
      }

      await tx.paymentEvent.create({
        data: {
          paymentId: payment.id,
          orderId: orderId || null,
          gateway: payment.gateway || "RAZORPAY",
          eventType:
            input.status === "PROCESSED"
              ? "REFUND_PROCESSED"
              : input.status === "FAILED"
              ? "REFUND_FAILED"
              : "REFUND_INITIATED",
          gatewayEventId: input.gatewayEventId || null,
          gatewayOrderId: payment.gatewayOrderId,
          gatewayPaymentId: payment.gatewayPaymentId,
          status: input.status,
          amount: refundInr,
          payloadSummary: JSON.stringify({
            gatewayRefundId: input.gatewayRefundId,
            refundedTotal,
            reason: input.reason || null,
          }),
        },
      });

      if (input.status === "PROCESSED") {
        const notifId = `ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
        await tx
          .$executeRawUnsafe(
            `INSERT INTO "Notification" ("id","type","entityType","entityId","title","message","isRead","createdAt") VALUES ($1,$2,$3,$4,$5,$6,false,NOW())`,
            notifId,
            "PAYMENT_REFUNDED",
            "Payment",
            payment.id,
            `Refund Processed: ₹${Math.round(refundInr).toLocaleString("en-IN")}`,
            `${payment.paymentCode} (${refundRow.refundCode}) • Refund ID ${input.gatewayRefundId}`
          )
          .catch(() => {});
      }

      return { deduplicated: false, refundRow, refundedTotal, nextRefundStatus };
    })
  );
}

/**
 * Active recovery & reconciliation: queries Razorpay for the real status of any Order's payments
 * so dropped browser tabs, late callbacks, or delayed webhooks self-heal accurately.
 */
export async function reconcileOrderPaymentFromGateway(orderNumberOrId: string) {
  const gateway = getPaymentGateway();
  if (!gateway.isConfigured()) {
    return { reconciled: false, reason: "Gateway not configured" };
  }

  const order = await withDbRetry(() =>
    prisma.order.findFirst({
      where: {
        OR: [{ orderNumber: orderNumberOrId }, { id: orderNumberOrId }],
      },
      include: {
        payments: { orderBy: { createdAt: "desc" } },
      },
    })
  );

  if (!order) return { reconciled: false, reason: "Order not found" };

  const gatewayOrderId = order.payments.find((p) => p.gatewayOrderId)?.gatewayOrderId;
  if (!gatewayOrderId) {
    return { reconciled: false, paymentStatus: order.paymentStatus, order };
  }

  const gatewayPayments = await gateway.fetchOrderPayments(gatewayOrderId);
  const captured = gatewayPayments.find((p) => p.status === "captured");
  if (captured) {
    const res = await recordVerifiedPaymentSuccess({
      orderId: order.id,
      gatewayPayment: captured,
      eventType: "RECONCILE_CAPTURED",
    });
    return { reconciled: true, status: "PAID", result: res };
  }

  const authorized = gatewayPayments.find((p) => p.status === "authorized");
  if (authorized) {
    try {
      const cap = await gateway.captureAuthorizedPayment(
        authorized.gatewayPaymentId,
        Math.round(order.totalAmount * 100),
        "INR"
      );
      const res = await recordVerifiedPaymentSuccess({
        orderId: order.id,
        gatewayPayment: cap,
        eventType: "RECONCILE_AUTO_CAPTURED",
      });
      return { reconciled: true, status: "PAID", result: res };
    } catch {
      await recordGatewayPaymentState({
        orderId: order.id,
        gatewayOrderId,
        gatewayPaymentId: authorized.gatewayPaymentId,
        lifecycleStatus: "AUTHORIZED",
        eventType: "RECONCILE_AUTHORIZED",
        method: authorized.method,
        methodDetail: authorized.methodDetail,
        amountInr: authorized.amountPaise / 100,
      });
      return { reconciled: true, status: "AUTHORIZED" };
    }
  }

  const latestFailed = gatewayPayments.find((p) => p.status === "failed");
  if (latestFailed) {
    await recordGatewayPaymentState({
      orderId: order.id,
      gatewayOrderId,
      gatewayPaymentId: latestFailed.gatewayPaymentId,
      lifecycleStatus: "FAILED",
      eventType: "RECONCILE_FAILED",
      reason: latestFailed.errorDescription || latestFailed.errorCode || "Payment failed at gateway",
      method: latestFailed.method,
      methodDetail: latestFailed.methodDetail,
      amountInr: latestFailed.amountPaise / 100,
    });
    return { reconciled: true, status: "FAILED" };
  }

  return { reconciled: false, status: order.paymentStatus };
}

export function extractPaymentFromWebhook(payload: any): GatewayPaymentEntity | null {
  const entity = payload?.payload?.payment?.entity;
  if (!entity?.id) return null;
  return mapRazorpayEntity(entity);
}
