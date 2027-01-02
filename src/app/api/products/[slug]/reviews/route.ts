import { NextResponse } from "next/server";
import { prisma, withDbRetry } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

const ReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  reviewerName: z.string().min(2, "Name must be at least 2 characters").max(50),
  comment: z.string().min(4, "Feedback must be at least 4 characters").max(500),
  feedbackType: z.enum(["GENERAL", "DIMENSIONAL_ACCURACY", "SURFACE_FINISH", "MECHANICAL_STRENGTH"]).default("GENERAL"),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const product = await withDbRetry(() =>
      prisma.product.findFirst({
        where: {
          OR: [{ slug }, { id: slug }],
        },
        select: { id: true, name: true },
      })
    );

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const reviews = await withDbRetry(() =>
      prisma.review.findMany({
        where: {
          productId: product.id,
          isPublished: true,
          status: "APPROVED",
        },
        orderBy: { createdAt: "desc" },
      })
    );

    const averageRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length) * 10) / 10
        : 5.0;

    return NextResponse.json({
      success: true,
      productId: product.id,
      count: reviews.length,
      averageRating,
      reviews,
    });
  } catch (error: any) {
    console.error("Reviews GET error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch reviews" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const session = await getServerSession();
    const body = await request.json();
    const validated = ReviewSchema.parse(body);

    const product = await prisma.product.findFirst({
      where: {
        OR: [{ slug }, { id: slug }],
      },
      select: { id: true, name: true },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Check if logged-in customer actually purchased this product
    let isVerified = false;
    if (session?.customerId) {
      const boughtCount = await prisma.orderItem.count({
        where: {
          productId: product.id,
          order: {
            customerId: session.customerId,
            overallStatus: { not: "CANCELLED" },
          },
        },
      });
      isVerified = boughtCount > 0;
    }

    const newReview = await prisma.review.create({
      data: {
        productId: product.id,
        customerId: session?.customerId || null,
        rating: validated.rating,
        reviewerName: validated.reviewerName.trim(),
        comment: validated.comment.trim(),
        source: "WEBSITE",
        feedbackType: validated.feedbackType,
        status: "PENDING",
        isVerified,
        isPublished: false,
      },
    });

    return NextResponse.json(
      {
        success: true,
        pendingModeration: true,
        message: "Thank you! Your review has been submitted and will appear once approved in Layers 3D BOS.",
        review: newReview,
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Review POST error:", error);
    return NextResponse.json({ error: error.message || "Failed to post review" }, { status: 500 });
  }
}
