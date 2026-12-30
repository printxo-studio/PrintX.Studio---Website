import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { z } from "zod";

const EnquirySchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional().nullable(),
  subject: z.string().optional().nullable(),
  message: z.string().min(5, "Message must be at least 5 characters"),
  source: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    const body = await request.json();
    const data = EnquirySchema.parse(body);

    const enquiry = await prisma.websiteEnquiry.create({
      data: {
        customerId: session?.customerId || null,
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone?.trim() || null,
        subject: data.subject?.trim() || null,
        message: data.message.trim(),
        source: data.source || "WEBSITE_CONTACT",
        status: "NEW",
      },
    });

    return NextResponse.json({ success: true, enquiry }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Failed to submit enquiry" }, { status: 500 });
  }
}
