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
      companyName: "PrintX Studio",
      whatsappUrl: process.env.NEXT_PUBLIC_WHATSAPP_URL || "",
      instagramUrl: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
      facebookUrl: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
      amazonUrl: process.env.NEXT_PUBLIC_AMAZON_URL || "",
      freeShippingThreshold: 1499,
      standardShippingFee: 149,
      priorityShippingExtra: 200,
    };

    if (sysRow?.value) {
      try {
        config = { ...config, ...JSON.parse(sysRow.value) };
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
