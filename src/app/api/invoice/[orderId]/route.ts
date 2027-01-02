import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import {
  getBosDocSettingsAndSignature,
  renderBosInvoiceHtml,
} from "@/lib/bos-documents";

export async function GET(
  request: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params;

    const session = await getServerSession();
    const authHeader = request.headers.get("authorization") || "";
    const internalSecretHeader = request.headers.get("x-bos-internal-secret") || "";
    const expectedSecret =
      process.env.BOS_API_SECRET || "printxo_shared_secure_bridge_key_2026";

    const isInternalAdmin =
      authHeader.includes(expectedSecret) || internalSecretHeader === expectedSecret;

    const invoice = await prisma.invoice.findFirst({
      where: {
        OR: [
          { invoiceNumber: orderId },
          { order: { orderNumber: orderId } },
          { orderId: orderId },
        ],
      },
      include: {
        customer: true,
        order: {
          include: {
            items: true,
            customer: true,
          },
        },
        items: true,
      },
    });

    if (!invoice) {
      return new NextResponse(
        `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
          <h2>Invoice Not Found</h2>
          <p>No official invoice found matching reference "${orderId}".</p>
          <a href="/account">Return to Account</a>
        </body></html>`,
        { status: 404, headers: { "Content-Type": "text/html" } }
      );
    }

    if (!isInternalAdmin) {
      if (!session?.customerId) {
        return new NextResponse(
          `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
            <h2>Authentication Required</h2>
            <p>Please sign in to view and download your invoice.</p>
            <a href="/account">Sign In to Layers 3D Account</a>
          </body></html>`,
          { status: 401, headers: { "Content-Type": "text/html" } }
        );
      }

      const isOwner =
        invoice.customerId === session.customerId ||
        invoice.customer?.email?.toLowerCase() === session.email.toLowerCase() ||
        invoice.order?.customerId === session.customerId;

      if (!isOwner) {
        return new NextResponse(
          `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
            <h2>403 - Access Denied</h2>
            <p>You do not have permission to view this invoice.</p>
            <a href="/account">Back to My Orders</a>
          </body></html>`,
          { status: 403, headers: { "Content-Type": "text/html" } }
        );
      }
    }

    const { settings, sigConfig } = await getBosDocSettingsAndSignature(
      "INVOICE",
      invoice.id
    );
    const html = renderBosInvoiceHtml(invoice, settings, sigConfig);

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    console.error("Invoice rendering error:", error);
    return new NextResponse(
      `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
        <h2>Failed to Load Invoice</h2>
        <p>${error.message || "An unexpected error occurred."}</p>
        <a href="/account">Back to Account</a>
      </body></html>`,
      { status: 500, headers: { "Content-Type": "text/html" } }
    );
  }
}
