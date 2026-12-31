import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session?.customerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ id }, { orderNumber: id }],
        customerId: session.customerId,
      },
      include: {
        items: true,
        shipments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.overallStatus === "CANCELLED") {
      return NextResponse.json(
        { error: "This order has already been cancelled." },
        { status: 400 }
      );
    }

    let printJobs: Array<{ id: string; status: string; startedAt: Date | null }> = [];
    try {
      printJobs = await prisma.$queryRawUnsafe<
        Array<{ id: string; status: string; startedAt: Date | null }>
      >(
        `SELECT "id", "status", "startedAt" FROM "PrintJob" WHERE "orderId" = $1`,
        order.id
      );
    } catch {
      printJobs = [];
    }

    const printingStarted =
      BLOCKED_ORDER_STATUSES.has((order.overallStatus || "").toUpperCase()) ||
      ["SHIPPED", "IN_TRANSIT", "DELIVERED", "DISPATCHED"].includes(
        (order.shippingStatus || "").toUpperCase()
      ) ||
      printJobs.some(
        (pj) =>
          pj.startedAt !== null ||
          STARTED_JOB_STATUSES.has((pj.status || "").toUpperCase())
      );

    if (printingStarted) {
      return NextResponse.json(
        {
          error:
            "Order cannot be cancelled once printing or production has started. Note: All 3D prints carry a strict no return / replacement policy.",
        },
        { status: 400 }
      );
    }

    const updatedOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          overallStatus: "CANCELLED",
          notes: [
            order.notes,
            `[CANCELLED BY CUSTOMER ON ${new Date().toISOString()}]`,
          ]
            .filter(Boolean)
            .join(" | "),
        },
      });

      // Restore catalog stock for associated products
      for (const item of order.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQuantity: { increment: item.quantity } },
          });
        }
      }

      // Record website activity log
      await tx.websiteActivity.create({
        data: {
          customerId: session.customerId,
          eventType: "ORDER_CANCELLED",
          metadata: { orderId: order.id, orderNumber: order.orderNumber },
        },
      });

      return updated;
    });

    // Best-effort sync to BOS print jobs & notification table in shared DB
    try {
      if (printJobs.length > 0) {
        await prisma.$executeRawUnsafe(
          `UPDATE "PrintJob" SET "status" = 'CANCELLED', "updatedAt" = NOW() WHERE "orderId" = $1 AND "startedAt" IS NULL`,
          order.id
        );
      }
      const notifId = `notif_cancel_${Date.now()}`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO "Notification" ("id","type","title","message","entityType","entityId","isRead","createdAt") VALUES ($1,'ORDER',$2,$3,'ORDER',$4,false,NOW())`,
        notifId,
        `Order ${order.orderNumber} cancelled by customer`,
        `Pre-print cancellation for order ${order.orderNumber}. Stock restored.`,
        order.id
      );
    } catch {
      // Non-fatal if PrintJob/Notification table unavailable
    }

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      message: "Order cancelled successfully before printing started.",
    });
  } catch (error: any) {
    console.error("Cancel order error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to cancel order" },
      { status: 500 }
    );
  }
}
