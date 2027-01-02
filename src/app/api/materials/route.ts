import { NextResponse } from "next/server";
import { prisma, withDbRetry, cachedServerRead } from "@/lib/prisma";
import { BAMBU_FILAMENT_COLORS } from "@/lib/bambu-colors";

export const dynamic = "force-dynamic";

interface SpoolRow {
  material: string;
  color: string;
  colorHex: string | null;
  currentWeightG: number;
  status: string;
}

export async function GET() {
  try {
    const payload = await cachedServerRead("site:materials:v1", 20_000, async () => {
      const [materials, colors, links, stockRow] = await withDbRetry(() =>
        Promise.all([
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
          prisma.setting.findUnique({ where: { key: "CUSTOM_COLOR_STOCK_MAP" } }),
        ])
      );

      let spools: SpoolRow[] = [];
      try {
        spools = await withDbRetry(() =>
          prisma.$queryRawUnsafe<SpoolRow[]>(
            `SELECT "material", "color", "colorHex", "currentWeightG", "status" FROM "FilamentSpool"`
          )
        );
      } catch {
        spools = [];
      }

      let overrideMap: Record<string, "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"> = {};
      if (stockRow?.value) {
        try {
          overrideMap = JSON.parse(stockRow.value);
        } catch {}
      }

      const colorStock: Record<
        string,
        { status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK"; remainingGrams: number }
      > = {};

      for (const sw of BAMBU_FILAMENT_COLORS) {
        const matchingSpools = spools.filter(
          (sp) =>
            sp.color?.toLowerCase().includes(sw.name.toLowerCase()) &&
            sp.status !== "EMPTY"
        );
        const totalGrams = matchingSpools.reduce(
          (sum, sp) => sum + Number(sp.currentWeightG || 0),
          0
        );

        const override = overrideMap[sw.code];
        let status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" = "IN_STOCK";
        if (override) {
          status = override;
        } else if (matchingSpools.length > 0) {
          status = totalGrams <= 0 ? "OUT_OF_STOCK" : totalGrams < 200 ? "LOW_STOCK" : "IN_STOCK";
        }

        colorStock[sw.code] = { status, remainingGrams: Math.round(totalGrams) };
      }

      const formattedMaterials = materials.map((m) => {
        const codeUpper = m.code.toUpperCase();
        const supportsMulti = codeUpper.startsWith("PLA") || codeUpper.startsWith("PETG");
        return {
          id: m.id,
          code: m.code,
          name: m.name,
          description: m.description,
          properties: m.properties,
          imageUrl: m.imageUrl,
          additionalCharge: m.additionalCharge,
          priceMultiplier: m.priceMultiplier,
          supportsMulticolour: supportsMulti,
          supportedColors: m.colorLinks
            .filter((cl) => cl.color?.isActive && (supportsMulti || !cl.color.isMulticolour))
            .map((cl) => ({
              id: cl.color.id,
              name: cl.color.name,
              code: cl.color.code,
              hexCode: cl.color.hexCode,
              isMulticolour: cl.color.isMulticolour,
              multicolourHexes: cl.color.multicolourHexes,
              additionalCharge: cl.additionalCharge,
            })),
        };
      });

      return {
        success: true,
        materials: formattedMaterials,
        colors,
        colorStock,
        compatibilityLinks: links.map((l) => ({
          materialCode: l.material.code,
          colorId: l.colorId,
          colorName: l.color.name,
          colorHex: l.color.hexCode,
          isMulticolour: l.color.isMulticolour,
          additionalCharge: l.additionalCharge,
        })),
      };
    });

    return NextResponse.json(payload);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load materials" },
      { status: 500 }
    );
  }
}
