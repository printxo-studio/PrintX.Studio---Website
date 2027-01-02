import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma, withDbRetry } from "@/lib/prisma";

const BLOCKED_ORDER_STATUSES = new Set([
  "IN_PRODUCTION",
  "PRINTING",
  "QUALITY_CHECK",
  "READY_TO_SHIP",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
]);

const STARTED_JOB_STATUSES = new Set([
  "PRINTING",
  "IN_PROGRESS",
  "PAUSED",
  "COMPLETED",
  "QC_PENDING",
  "PASSED",
  "FAILED",
]);

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.customerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const orders = await withDbRetry(() =>
      prisma.order.findMany({
        where: { customerId: session.customerId },
        orderBy: { orderDate: "desc" },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  sku: true,
                  name: true,
                  materialName: true,
                  imageUrl: true,
                  images: true,
                },
              },
            },
          },
          shipments: {
            orderBy: { createdAt: "desc" },
          },
          invoices: {
            select: {
              id: true,
              invoiceNumber: true,
              grandTotal: true,
              status: true,
              invoiceDate: true,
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
              referenceNumber: true,
              status: true,
              lifecycleStatus: true,
              refundStatus: true,
              refundedAmount: true,
              verifiedAt: true,
            },
          },
        },
      })
    );

    const orderIds = orders.map((o) => o.id);
    let jobs: Array<{ id: string; orderId: string | null; status: string; startedAt: Date | null }> = [];
    if (orderIds.length > 0) {
      try {
        jobs = await prisma.$queryRawUnsafe<
          Array<{ id: string; orderId: string | null; status: string; startedAt: Date | null }>
        >(
          `SELECT "id", "orderId", "status", "startedAt" FROM "PrintJob" WHERE "orderId" = ANY($1::text[])`,
          orderIds
        );
      } catch {
        jobs = [];
      }
    }

    const jobsByOrder = new Map<string, typeof jobs>();
    for (const j of jobs) {
      if (!j.orderId) continue;
      const list = jobsByOrder.get(j.orderId) || [];
      list.push(j);
      jobsByOrder.set(j.orderId, list);
    }

    const enrichedOrders = orders.map((order) => {
      const orderJobs = jobsByOrder.get(order.id) || [];
      const hasStartedJob = orderJobs.some(
        (pj) =>
          pj.startedAt !== null ||
          STARTED_JOB_STATUSES.has((pj.status || "").toUpperCase())
      );
      const isCancelled = order.overallStatus === "CANCELLED";
      const isBlockedStatus =
        BLOCKED_ORDER_STATUSES.has((order.overallStatus || "").toUpperCase()) ||
        ["SHIPPED", "IN_TRANSIT", "DELIVERED", "DISPATCHED"].includes(
          (order.shippingStatus || "").toUpperCase()
        );

      const canCancel = !isCancelled && !isBlockedStatus && !hasStartedJob;
      const cancelBlockReason = isCancelled
        ? "Order cancelled"
        : !canCancel
        ? "Printing already started — cancellation closed"
        : null;

      return {
        ...order,
        canCancel,
        cancelBlockReason,
      };
    });

    return NextResponse.json({
      success: true,
      orders: enrichedOrders,
    });
  } catch (error: any) {
    console.error("Fetch customer orders error:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
