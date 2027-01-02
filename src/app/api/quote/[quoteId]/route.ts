import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import {
  getBosDocSettingsAndSignature,
  renderBosQuoteHtml,
} from "@/lib/bos-documents";

export async function GET(
  request: Request,
  context: { params: Promise<{ quoteId: string }> }
) {
  try {
    const { quoteId } = await context.params;

    const session = await getServerSession();
    const authHeader = request.headers.get("authorization") || "";
    const internalSecretHeader = request.headers.get("x-bos-internal-secret") || "";
    const expectedSecret =
      process.env.BOS_API_SECRET || "printxo_shared_secure_bridge_key_2026";

    const isInternalAdmin =
      authHeader.includes(expectedSecret) || internalSecretHeader === expectedSecret;

    const quote = await prisma.quote.findFirst({
      where: {
        OR: [{ id: quoteId }, { quoteNumber: quoteId }],
      },
      include: {
        customer: true,
        items: true,
      },
    });

    if (!quote) {
      return new NextResponse(
        `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
          <h2>Quotation Not Found</h2>
          <p>No official quote found matching reference "${quoteId}".</p>
          <a href="/account?tab=quotes">Return to My Quotes</a>
        </body></html>`,
        { status: 404, headers: { "Content-Type": "text/html" } }
      );
    }

    if (!isInternalAdmin) {
      if (!session?.customerId) {
        return new NextResponse(
          `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
            <h2>Authentication Required</h2>
            <p>Please sign in to view and print your quotation.</p>
            <a href="/account?tab=quotes">Sign In to Layers 3D Account</a>
          </body></html>`,
          { status: 401, headers: { "Content-Type": "text/html" } }
        );
      }

      const isOwner =
        quote.customerId === session.customerId ||
        quote.customer?.email?.toLowerCase() === session.email.toLowerCase();

      if (!isOwner) {
        return new NextResponse(
          `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
            <h2>403 - Access Denied</h2>
            <p>You do not have permission to view this quotation.</p>
            <a href="/account?tab=quotes">Back to My Quotes</a>
          </body></html>`,
          { status: 403, headers: { "Content-Type": "text/html" } }
        );
      }
    }

    const { settings, sigConfig } = await getBosDocSettingsAndSignature(
      "QUOTE",
      quote.id
    );
    const html = renderBosQuoteHtml(quote, settings, sigConfig);

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    console.error("Quote rendering error:", error);
    return new NextResponse(
      `<html><body style="font-family: sans-serif; text-align: center; padding: 40px;">
        <h2>Failed to Load Quotation</h2>
        <p>${error.message || "An unexpected error occurred."}</p>
        <a href="/account?tab=quotes">Back to My Quotes</a>
      </body></html>`,
      { status: 500, headers: { "Content-Type": "text/html" } }
    );
  }
}
