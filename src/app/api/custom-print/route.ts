import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    const body = await request.json();
    const {
      requestNumber,
      projectTitle,
      description,
      intendedUse,
      hasModel,
      referenceNotes,
      dimensions,
      quantity,
      preferredMaterial,
      preferredColor,
      multicolourRequired,
      multicolourColors,
      finish,
      targetBudget,
      deadline,
      files,
      guestName,
      guestEmail,
      guestPhone,
      shippingAddress,
    } = body;

    if (!projectTitle || !description) {
      return NextResponse.json(
        { error: "Project title and description are required." },
        { status: 400 }
      );
    }

    const qty = Math.max(1, parseInt(String(quantity || 1), 10));
    const budgetNum = targetBudget ? parseFloat(String(targetBudget)) : 0;
    const unitBudget = budgetNum > 0 ? Math.round((budgetNum / qty) * 100) / 100 : 0;
    const uniqueSuffix = `${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 89)}`;
    const reqNum = requestNumber || `CPR-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;

    const fileList = Array.isArray(files) ? files : [];
    const fileSummary = fileList
      .map((f: any) => f.filename || f.name)
      .filter(Boolean)
      .join(", ");

    const specsNotes = [
      `[Web Custom Print #${reqNum}] ${projectTitle}`,
      `Mode: ${hasModel === false ? "Design / Model-Free Request" : "3D Model Uploaded"}`,
      `Specs: ${preferredMaterial || "PLA"} | ${preferredColor || "Matte Black"}${multicolourRequired ? " (Multicolour)" : ""} | ${finish || "Standard"}`,
      dimensions ? `Dimensions: ${dimensions}` : null,
      `Intended Use: ${intendedUse || "Display / Aesthetics"}`,
      `Qty: ${qty} units`,
      budgetNum > 0 ? `Target Budget: ₹${budgetNum.toLocaleString("en-IN")}` : null,
      deadline ? `Delivery Target: ${deadline}` : null,
      fileSummary ? `Files: ${fileSummary}` : null,
      shippingAddress ? `Ship To: ${shippingAddress}` : null,
      description ? `Notes: ${description}` : null,
    ]
      .filter(Boolean)
      .join(" • ");

    const emailNormalized = (guestEmail || session?.email || "").trim().toLowerCase();

    // Perform counts and customer lookup BEFORE transaction so serverless pooled DB never hits 5s timeout
    const [custCount, quoteCount, leadCount, existingSessionCust, existingEmailCust] =
      await Promise.all([
        prisma.customer.count(),
        prisma.quote.count(),
        prisma.lead.count(),
        session?.customerId
          ? prisma.customer.findUnique({ where: { id: session.customerId } })
          : Promise.resolve(null),
        emailNormalized
          ? prisma.customer.findFirst({
              where: { email: { equals: emailNormalized, mode: "insensitive" } },
            })
          : Promise.resolve(null),
      ]);

    const resolvedExistingCustomer = existingSessionCust || existingEmailCust;
    const year = new Date().getFullYear();
    const quoteNumber = `QTE-${year}-${String(quoteCount + 1).padStart(4, "0")}-${uniqueSuffix.slice(-2)}`;
    const leadCode = `LEAD-${year}-${String(leadCount + 1).padStart(4, "0")}-${uniqueSuffix.slice(-2)}`;

    const result = await prisma.$transaction(
      async (tx) => {
        // 1. Resolve or Create Customer
        let customer = resolvedExistingCustomer;
        if (!customer) {
          customer = await tx.customer.create({
            data: {
              customerCode: `CUST-${String(custCount + 1).padStart(3, "0")}-${uniqueSuffix.slice(-3)}`,
              name: guestName || "Storefront Custom 3D Client",
              email: emailNormalized || null,
              phone: guestPhone || null,
              address: shippingAddress || null,
              customerType: "B2C",
              source: "Website Storefront (Custom 3D Print)",
              status: "ACTIVE",
              lastActivityAt: new Date(),
            },
          });
        } else {
          await tx.customer.update({
            where: { id: customer.id },
            data: { lastActivityAt: new Date() },
          });
        }

        // 2. Create Quote in BOS Database
        const newQuote = await tx.quote.create({
          data: {
            quoteNumber,
            customerId: customer.id,
            date: new Date(),
            validUntil: new Date(Date.now() + 14 * 86400000),
            preparedBy: "Storefront Web Instant Quoter",
            paymentTerms: "50% Advance, 50% Before Dispatch",
            deliveryEstimate: deadline || "3-5 Working Days",
            status: "DRAFT",
            notes: specsNotes,
            subtotal: budgetNum,
            taxRate: 0,
            taxAmount: 0,
            grandTotal: budgetNum,
            items: {
              create: [
                {
                  name: projectTitle,
                  description: `${preferredMaterial || "PLA"} (${preferredColor || "Default"}, ${finish || "Standard"}). ${fileSummary ? `Files: ${fileSummary}` : "Model-free custom design request"}`,
                  quantity: qty,
                  unitPrice: unitBudget,
                  lineTotal: budgetNum,
                  material: preferredMaterial || "PLA",
                },
              ],
            },
          },
          include: { items: true },
        });

        // 3. Create CustomPrintRequest + CustomPrintFile records
        const customReq = await tx.customPrintRequest.create({
          data: {
            requestNumber: reqNum,
            customerId: customer.id,
            guestName: guestName || customer.name,
            guestEmail: emailNormalized || customer.email,
            guestPhone: guestPhone || customer.phone,
            shippingAddress: shippingAddress || customer.address,
            projectTitle,
            description,
            intendedUse: intendedUse || null,
            hasModel: hasModel !== false,
            referenceNotes: referenceNotes || null,
            dimensions: dimensions || null,
            preferredMaterial: preferredMaterial || "PLA",
            preferredColor: preferredColor || null,
            multicolourRequired: Boolean(multicolourRequired),
            multicolourColors: Array.isArray(multicolourColors) ? multicolourColors : undefined,
            finish: finish || null,
            quantity: qty,
            targetBudget: budgetNum > 0 ? budgetNum : null,
            deadline: deadline || null,
            estimatedPrice: budgetNum > 0 ? budgetNum : null,
            status: "SUBMITTED",
            quoteId: newQuote.id,
            files: {
              create: fileList.map((f: any) => ({
                filename: f.filename || f.name,
                storedFilename: f.storedFilename || null,
                fileUrl: f.fileUrl || `/uploads/${f.filename || f.name}`,
                fileFormat: (f.fileFormat || f.fileType || "stl").toLowerCase(),
                fileSize: Number(f.fileSize || f.size || 0),
                estimatedVolumeCm3: f.estimatedVolumeCm3 ? Number(f.estimatedVolumeCm3) : null,
                boundingBox: f.boundingBox || undefined,
                fileKind: f.fileKind || "MODEL_3D",
              })),
            },
          },
          include: { files: true, quote: true },
        });

        // 4. Create Lead in BOS CRM
        const newLead = await tx.lead.create({
          data: {
            leadCode,
            name: guestName || customer.name,
            email: emailNormalized || customer.email,
            phone: guestPhone || customer.phone,
            source: "WEBSITE",
            requirement: `[${reqNum} / ${quoteNumber}] ${projectTitle}. ${specsNotes}`,
            budget: budgetNum > 0 ? budgetNum : null,
            productInterest: `Custom 3D Print: ${preferredMaterial || "PLA"}`,
            status: "NEW",
            priority: "HIGH",
            customerId: customer.id,
          },
        });

        return { customer, newQuote, customReq, newLead };
      },
      { maxWait: 10000, timeout: 25000 }
    );

    return NextResponse.json(
      {
        success: true,
        requestNumber: result.customReq.requestNumber,
        requestId: result.customReq.id,
        quoteNumber: result.newQuote.quoteNumber,
        leadCode: result.newLead.leadCode,
        customerCode: result.customer.customerCode,
        customRequest: result.customReq,
        message: `Custom print request #${result.customReq.requestNumber} saved and synced to BOS.`,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Custom print route error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process custom print request" },
      { status: 500 }
    );
  }
}
