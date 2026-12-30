import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [materials, colors, links] = await Promise.all([
      prisma.websiteMaterial.findMany({
        where: { isActive: true, isAvailable: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        include: {
          colorLinks: {
            where: { isAvailable: true },
            include: { color: true },
          },
        },
      }),
      prisma.websiteColor.findMany({
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      prisma.websiteColorMaterial.findMany({
        where: { isAvailable: true },
        include: { material: true, color: true },
      }),
    ]);

    const formattedMaterials = materials.map((m) => ({
      id: m.id,
      code: m.code,
      name: m.name,
      description: m.description,
      properties: m.properties,
      imageUrl: m.imageUrl,
      additionalCharge: m.additionalCharge,
      priceMultiplier: m.priceMultiplier,
      supportsMulticolour: m.supportsMulticolour,
      supportedColors: m.colorLinks
        .filter((cl) => cl.color?.isActive)
        .map((cl) => ({
          id: cl.color.id,
          name: cl.color.name,
          code: cl.color.code,
          hexCode: cl.color.hexCode,
          isMulticolour: cl.color.isMulticolour,
          multicolourHexes: cl.color.multicolourHexes,
          additionalCharge: cl.additionalCharge,
        })),
    }));

    return NextResponse.json({
      success: true,
      materials: formattedMaterials,
      colors,
      compatibilityLinks: links.map((l) => ({
        materialCode: l.material.code,
        colorId: l.colorId,
        colorName: l.color.name,
        colorHex: l.color.hexCode,
        isMulticolour: l.color.isMulticolour,
        additionalCharge: l.additionalCharge,
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to load materials" }, { status: 500 });
  }
}
