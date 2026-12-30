import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { code, cartTotal } = await request.json();

    if (!code) {
      return NextResponse.json({ valid: false, message: "Coupon code is required" }, { status: 400 });
    }

    const cleanCode = String(code).trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });

    if (!coupon || !coupon.isActive) {
      return NextResponse.json({ valid: false, message: "Invalid or expired coupon code." }, { status: 404 });
    }

    const now = new Date();
    if (coupon.validFrom && now < coupon.validFrom) {
      return NextResponse.json({ valid: false, message: "This coupon is not active yet." }, { status: 400 });
    }
    if (coupon.validTo && now > coupon.validTo) {
      return NextResponse.json({ valid: false, message: "This coupon has expired." }, { status: 400 });
    }
    if (coupon.usageLimit !== null && coupon.timesUsed >= coupon.usageLimit) {
      return NextResponse.json({ valid: false, message: "This coupon has reached its usage limit." }, { status: 400 });
    }

    const currentTotal = Number(cartTotal || 0);
    if (coupon.minOrderValue && currentTotal < coupon.minOrderValue) {
      return NextResponse.json(
        {
          valid: false,
          message: `Requires a minimum cart value of ₹${coupon.minOrderValue}.`,
        },
        { status: 400 }
      );
    }

    let calculatedDiscount = 0;
    if (coupon.type === "PERCENTAGE") {
      calculatedDiscount = Math.round((currentTotal * coupon.value) / 100);
      if (coupon.maxDiscount && calculatedDiscount > coupon.maxDiscount) {
        calculatedDiscount = coupon.maxDiscount;
      }
    } else {
      calculatedDiscount = Math.min(coupon.value, currentTotal);
    }

    return NextResponse.json({
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minOrderValue: coupon.minOrderValue || 0,
        maxDiscount: coupon.maxDiscount,
        discountAmount: calculatedDiscount,
      },
      message: `Coupon ${coupon.code} applied successfully!`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to validate coupon" }, { status: 500 });
  }
}
