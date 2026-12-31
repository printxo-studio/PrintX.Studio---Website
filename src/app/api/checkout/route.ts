import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { z } from "zod";

const CheckoutSchema = z.object({
  items: z.array(
    z.object({
      productId: z.string().optional().nullable(),
      name: z.string(),
      sku: z.string().optional().nullable(),
      quantity: z.number().int().min(1).max(500),
      selectedMaterial: z.string().optional().nullable(),
      selectedColor: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
    })
  ).min(1, "Cart cannot be empty"),
  shippingAddress: z.object({
    fullName: z.string().min(2, "Full name required"),
    email: z.string().email("Valid email required"),
    phone: z.string().min(8, "Phone number required"),
    street: z.string().min(3, "Street address required"),
    city: z.string().min(2, "City required"),
    state: z.string().min(2, "State required"),
    postalCode: z.string().min(3, "Postal code required"),
    country: z.string().default("India"),
  }),
  deliveryMethod: z.enum(["standard", "priority"]).default("standard"),
  paymentMethod: z.enum(["stripe", "upi", "cod"]).default("stripe"),
  couponCode: z.string().optional().nullable(),
  quoteId: z.string().optional().nullable(),
  customerNotes: z.string().optional().nullable(),
  idempotencyKey: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validated = CheckoutSchema.parse(body);

    const session = await getServerSession();
    const emailNormalized = validated.shippingAddress.email.trim().toLowerCase();

    // Prevent duplicate order submission if idempotencyKey matches recent order notes
    if (validated.idempotencyKey) {
      const dup = await prisma.order.findFirst({
        where: { notes: { contains: `[REF:${validated.idempotencyKey}]` } },
        include: { invoices: true },
      });
      if (dup) {
        return NextResponse.json({
          success: true,
          deduplicated: true,
          orderNumber: dup.orderNumber,
          orderId: dup.id,
          invoiceNumber: dup.invoices?.[0]?.invoiceNumber,
          invoiceUrl: `/api/invoice/${dup.orderNumber}`,
          totalAmount: dup.totalAmount,
        });
      }
    }

    // 1. Fetch system & storefront config securely from DB
    const [sysConfig, storefrontRow] = await Promise.all([
      prisma.setting.findUnique({ where: { key: "PRINTXO_SYSTEM_CONFIG" } }),
      prisma.setting.findUnique({ where: { key: "WEBSITE_STOREFRONT_CONFIG" } }),
    ]);

    let isGstEnabled = false;
    if (sysConfig?.value) {
      try {
        isGstEnabled = JSON.parse(sysConfig.value).gstEnabled === true;
      } catch {}
    }

    let freeShippingThreshold = 1499;
    let standardShippingFee = 149;
    let priorityShippingExtra = 200;
    if (storefrontRow?.value) {
      try {
        const sc = JSON.parse(storefrontRow.value);
        if (typeof sc.freeShippingThreshold === "number") freeShippingThreshold = sc.freeShippingThreshold;
        if (typeof sc.standardShippingFee === "number") standardShippingFee = sc.standardShippingFee;
        if (typeof sc.priorityShippingExtra === "number") priorityShippingExtra = sc.priorityShippingExtra;
      } catch {}
    }

    // 2. Server-side authoritative pricing lookup (NEVER trust client prices or discounts!)
    const candidateProductIds = validated.items
      .map((it) => it.productId)
      .filter((id): id is string => Boolean(id));

    const dbProducts = candidateProductIds.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: candidateProductIds }, isPublished: true },
          include: { variants: true },
        })
      : [];
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let quoteRecord: any = null;
    if (validated.quoteId) {
      quoteRecord = await prisma.quote.findUnique({
        where: { id: validated.quoteId },
        include: { customPrintRequest: true, orders: true },
      });
      if (quoteRecord && (quoteRecord.status === "CONVERTED" || quoteRecord.orders.length > 0)) {
        return NextResponse.json(
          { error: "This quotation has already been converted into an order." },
          { status: 400 }
        );
      }
    }

    const verifiedItems: Array<{
      productId: string | null;
      name: string;
      sku: string | null;
      selectedMaterial: string | null;
      selectedColor: string | null;
      description: string | null;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }> = [];

    if (quoteRecord) {
      const qTotal = Number(quoteRecord.grandTotal || 0);
      verifiedItems.push({
        productId: null,
        name: quoteRecord.customPrintRequest?.projectTitle || `Accepted Quote ${quoteRecord.quoteNumber}`,
        sku: quoteRecord.quoteNumber,
        selectedMaterial: quoteRecord.customPrintRequest?.preferredMaterial || null,
        selectedColor: quoteRecord.customPrintRequest?.preferredColor || null,
        description: `Quote ${quoteRecord.quoteNumber}`,
        quantity: 1,
        unitPrice: qTotal,
        lineTotal: qTotal,
      });
    } else {
      for (const item of validated.items) {
        const dbProd = item.productId ? productMap.get(item.productId) : null;
        if (!dbProd) {
          return NextResponse.json(
            { error: `Product "${item.name}" is unavailable or no longer published.` },
            { status: 400 }
          );
        }
        if (dbProd.stockQuantity < item.quantity) {
          return NextResponse.json(
            { error: `Insufficient stock for "${dbProd.name}" (${dbProd.stockQuantity} available).` },
            { status: 400 }
          );
        }

        const basePrice = Number(dbProd.salePrice ?? dbProd.sellingPrice ?? 0);
        const matchedVariant = dbProd.variants.find(
          (v) =>
            v.isAvailable &&
            (!item.selectedMaterial || v.materialCode.toUpperCase() === item.selectedMaterial.toUpperCase()) &&
            (!item.selectedColor || v.colorName.toLowerCase() === item.selectedColor.toLowerCase())
        );
        const unitPrice = Math.max(0, basePrice + (matchedVariant?.priceDelta || 0));

        verifiedItems.push({
          productId: dbProd.id,
          name: dbProd.name,
          sku: dbProd.sku,
          selectedMaterial: item.selectedMaterial || dbProd.materialName || "PLA",
          selectedColor: item.selectedColor || null,
          description: [
            item.selectedMaterial || dbProd.materialName,
            item.selectedColor ? `Color: ${item.selectedColor}` : null,
            item.notes ? `Note: ${item.notes}` : null,
          ]
            .filter(Boolean)
            .join(" | "),
          quantity: item.quantity,
          unitPrice,
          lineTotal: unitPrice * item.quantity,
        });
      }
    }

    const subtotal = verifiedItems.reduce((sum, it) => sum + it.lineTotal, 0);

    // 3. Server-side Coupon Validation
    let discountTotal = 0;
    let appliedCouponId: string | null = null;
    let appliedCouponCode: string | null = null;
    if (validated.couponCode && !quoteRecord) {
      const code = validated.couponCode.trim().toUpperCase();
      const coupon = await prisma.coupon.findUnique({ where: { code } });
      const now = new Date();
      if (
        coupon &&
        coupon.isActive &&
        (!coupon.validFrom || now >= coupon.validFrom) &&
        (!coupon.validTo || now <= coupon.validTo) &&
        (coupon.usageLimit === null || coupon.timesUsed < coupon.usageLimit) &&
        (!coupon.minOrderValue || subtotal >= coupon.minOrderValue)
      ) {
        if (coupon.type === "PERCENTAGE") {
          discountTotal = Math.round((subtotal * coupon.value) / 100);
          if (coupon.maxDiscount && discountTotal > coupon.maxDiscount) {
            discountTotal = coupon.maxDiscount;
          }
        } else {
          discountTotal = Math.min(coupon.value, subtotal);
        }
        appliedCouponId = coupon.id;
        appliedCouponCode = coupon.code;
      }
    }

    const taxableSubtotal = Math.max(0, subtotal - discountTotal);
    let shippingCost = subtotal >= freeShippingThreshold ? 0 : standardShippingFee;
    if (validated.deliveryMethod === "priority") {
      shippingCost += priorityShippingExtra;
    }

    const taxAmount = isGstEnabled ? Math.round((taxableSubtotal + shippingCost) * 0.18) : 0;
    const grandTotal = taxableSubtotal + shippingCost + taxAmount;

    const formattedAddress = `${validated.shippingAddress.fullName}, ${validated.shippingAddress.street}, ${validated.shippingAddress.city}, ${validated.shippingAddress.state} - ${validated.shippingAddress.postalCode} (Ph: ${validated.shippingAddress.phone})`;
    const shippingMethodName =
      validated.deliveryMethod === "priority"
        ? "Priority Express Air"
        : "Standard Surface Logistics";

    const uniqueSuffix = `${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 89)}`;
    const year = new Date().getFullYear();

    // 4. Transactional Creation (Customer, Order, Stock Decrement, Invoice, Payment, Activity)
    const txResult = await prisma.$transaction(async (tx) => {
      let customerId = session?.customerId;
      if (!customerId) {
        const existingCustomer = await tx.customer.findFirst({
          where: { email: { equals: emailNormalized, mode: "insensitive" } },
        });
        if (existingCustomer) {
          customerId = existingCustomer.id;
        } else {
          const count = await tx.customer.count();
          const newCustomer = await tx.customer.create({
            data: {
              customerCode: `CUST-${String(count + 1).padStart(3, "0")}-${uniqueSuffix.slice(-3)}`,
              name: validated.shippingAddress.fullName.trim(),
              email: emailNormalized,
              phone: validated.shippingAddress.phone.trim(),
              address: validated.shippingAddress.street.trim(),
              city: validated.shippingAddress.city.trim(),
              state: validated.shippingAddress.state.trim(),
              pincode: validated.shippingAddress.postalCode.trim(),
              country: validated.shippingAddress.country || "India",
              customerType: "B2C",
              source: "Website Storefront",
              status: "ACTIVE",
              lastActivityAt: new Date(),
            },
          });
          customerId = newCustomer.id;
        }
      } else {
        await tx.customer.update({
          where: { id: customerId },
          data: { lastActivityAt: new Date() },
        });
      }

      const orderCount = await tx.order.count();
      const orderNumber = `ORD-${year}-${String(orderCount + 1).padStart(4, "0")}-${uniqueSuffix.slice(-3)}`;

      const isPaidNow = validated.paymentMethod !== "cod";

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          quoteId: quoteRecord?.id || null,
          orderDate: new Date(),
          dueDate: new Date(Date.now() + 7 * 86400000),
          priority: validated.deliveryMethod === "priority" ? "HIGH" : "NORMAL",
          subtotal,
          discountTotal,
          taxAmount,
          shippingCost,
          totalAmount: grandTotal,
          paymentStatus: isPaidNow ? "PAID" : "PENDING",
          productionStatus: "PENDING",
          qcStatus: "PENDING",
          shippingStatus: "PENDING",
          overallStatus: "CONFIRMED",
          source: "WEBSITE",
          couponCode: appliedCouponCode,
          customerNotes: validated.customerNotes || null,
          shippingAddress: formattedAddress,
          shippingMethod: shippingMethodName,
          notes: `Placed via Storefront. Payment: ${validated.paymentMethod.toUpperCase()}. Delivery: ${shippingMethodName}.${validated.idempotencyKey ? ` [REF:${validated.idempotencyKey}]` : ""}`,
          items: {
            create: verifiedItems.map((it) => ({
              productId: it.productId,
              name: it.name,
              sku: it.sku,
              description: it.description,
              selectedMaterial: it.selectedMaterial,
              selectedColor: it.selectedColor,
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              discount: 0,
              taxRate: isGstEnabled ? 18.0 : 0.0,
              lineTotal: it.lineTotal,
            })),
          },
        },
        include: { items: true, customer: true },
      });

      for (const it of verifiedItems) {
        if (it.productId) {
          await tx.product.update({
            where: { id: it.productId },
            data: { stockQuantity: { decrement: it.quantity } },
          });
        }
      }

      if (appliedCouponId) {
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { timesUsed: { increment: 1 } },
        });
      }

      if (quoteRecord) {
        await tx.quote.update({ where: { id: quoteRecord.id }, data: { status: "CONVERTED" } });
        if (quoteRecord.customPrintRequest) {
          await tx.customPrintRequest.update({
            where: { id: quoteRecord.customPrintRequest.id },
            data: { status: "IN_PRODUCTION", orderId: newOrder.id },
          });
        }
      }

      const invCount = await tx.invoice.count();
      const invoiceNumber = `INV-${year}-${String(invCount + 1).padStart(4, "0")}-${uniqueSuffix.slice(-3)}`;

      const isIntraState =
        !validated.shippingAddress.state ||
        validated.shippingAddress.state.toLowerCase().includes("karnataka");
      const cgstAmount = isGstEnabled && isIntraState ? Math.round(taxAmount / 2) : 0;
      const sgstAmount = isGstEnabled && isIntraState ? taxAmount - cgstAmount : 0;
      const igstAmount = isGstEnabled && !isIntraState ? taxAmount : 0;

      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          orderId: newOrder.id,
          customerId,
          billingAddress: formattedAddress,
          shippingAddress: formattedAddress,
          invoiceDate: new Date(),
          dueDate: new Date(Date.now() + 15 * 86400000),
          subtotal,
          discountTotal,
          taxableAmount: taxableSubtotal,
          cgstAmount,
          sgstAmount,
          igstAmount,
          shippingAmount: shippingCost,
          grandTotal,
          amountPaid: isPaidNow ? grandTotal : 0,
          balanceDue: isPaidNow ? 0 : grandTotal,
          status: isPaidNow ? "PAID" : "ISSUED",
          notes: `Official commercial invoice for Order ${orderNumber}.`,
          items: {
            create: verifiedItems.map((it) => ({
              description: `${it.name}${it.selectedColor ? ` (${it.selectedColor})` : ""}`,
              hsnSacCode: "8477",
              quantity: it.quantity,
              rate: it.unitPrice,
              discount: 0,
              taxRate: isGstEnabled ? 18.0 : 0.0,
              amount: it.lineTotal,
            })),
          },
        },
      });

      if (isPaidNow) {
        const payCount = await tx.payment.count();
        await tx.payment.create({
          data: {
            paymentCode: `PAY-${year}-${String(payCount + 1).padStart(4, "0")}-${uniqueSuffix.slice(-3)}`,
            invoiceId: newInvoice.id,
            customerId,
            amount: grandTotal,
            paymentDate: new Date(),
            paymentMethod: validated.paymentMethod.toUpperCase(),
            referenceNumber: `TXN-${Date.now().toString(36).toUpperCase()}`,
            status: "CONFIRMED",
            notes: `Storefront payment via ${validated.paymentMethod.toUpperCase()}`,
          },
        });
      }

      return { newOrder, newInvoice };
    }, { maxWait: 10000, timeout: 25000 });

    return NextResponse.json({
      success: true,
      message: "Order placed and confirmed successfully!",
      orderNumber: txResult.newOrder.orderNumber,
      orderId: txResult.newOrder.id,
      invoiceNumber: txResult.newInvoice.invoiceNumber,
      invoiceUrl: `/api/invoice/${txResult.newOrder.orderNumber}`,
      totalAmount: grandTotal,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    console.error("Checkout order error:", error);
    return NextResponse.json({ error: error.message || "Failed to process checkout" }, { status: 500 });
  }
}
