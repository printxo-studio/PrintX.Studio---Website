import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [sysRow, storefrontRow, banners] = await Promise.all([
      prisma.setting.findUnique({ where: { key: "PRINTXO_SYSTEM_CONFIG" } }),
      prisma.setting.findUnique({ where: { key: "WEBSITE_STOREFRONT_CONFIG" } }),
      prisma.websiteBanner.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      }),
    ]);

    let config: any = {
      gstEnabled: false,
      gstin: "",
      companyName: "Layers 3D",
      whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL || "",
      instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
      facebookUrl: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
      amazonUrl: process.env.NEXT_PUBLIC_AMAZON_URL || "",
      freeShippingThreshold: 1499,
      standardShippingFee: 149,
      priorityShippingExtra: 200,
      footerTagline:
        "Bespoke 3D printed products, functional engineering components, and rapid on-demand additive manufacturing.",
      footerAddress: "Coimbatore North, Coimbatore, Tamilnadu - 641027",
      footerEmail: "printxo.studio@gmail.com",
      footerPhone: "+91 87784 41324",
      footerLegalNote: "Stripe, UPI & Cards accepted • Made in India",
      footerCopyrightName: "Layers 3D",
    };

    if (sysRow?.value) {
      try {
        const sysParsed = JSON.parse(sysRow.value);
        config = {
          ...config,
          ...sysParsed,
          footerAddress:
            sysParsed.address && sysParsed.city
              ? `${sysParsed.address}, ${sysParsed.city}${sysParsed.pincode ? ` - ${sysParsed.pincode}` : ""}`
              : config.footerAddress,
          footerEmail: sysParsed.email || config.footerEmail,
          footerPhone: sysParsed.phone || config.footerPhone,
        };
      } catch {}
    }
    if (storefrontRow?.value) {
      try {
        const parsed = JSON.parse(storefrontRow.value);
        config = {
          ...config,
          ...parsed,
          whatsappUrl: parsed.whatsappUrl || config.whatsappUrl,
          instagramUrl: parsed.instagramUrl || config.instagramUrl,
          facebookUrl: parsed.facebookUrl || config.facebookUrl,
          amazonUrl: parsed.amazonUrl || config.amazonUrl,
          footerTagline: parsed.footerTagline?.trim() || config.footerTagline,
          footerAddress: parsed.footerAddress?.trim() || config.footerAddress,
          footerEmail: parsed.footerEmail?.trim() || config.footerEmail,
          footerPhone: parsed.footerPhone?.trim() || config.footerPhone,
          footerLegalNote: parsed.footerLegalNote?.trim() || config.footerLegalNote,
          footerCopyrightName: parsed.footerCopyrightName?.trim() || config.footerCopyrightName,
        };
      } catch {}
    }

    return NextResponse.json({ success: true, settings: config, banners });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message, settings: { gstEnabled: false } },
      { status: 200 }
    );
  }
}
