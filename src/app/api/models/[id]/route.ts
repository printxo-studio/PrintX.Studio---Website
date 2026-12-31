import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const rawId = String(id || "").replace(/\.stl$/i, "");
    if (!/^[a-zA-Z0-9_-]+$/.test(rawId)) {
      return NextResponse.json({ error: "Invalid model identifier" }, { status: 400 });
    }

    const candidates = [
      path.resolve(process.cwd(), "public", "uploads", "models", `${rawId}.stl`),
      path.resolve(process.cwd(), "..", "PrintX - BOS", "public", "uploads", "models", `${rawId}.stl`),
    ];

    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        const buffer = await fs.promises.readFile(filePath);
        return new NextResponse(buffer, {
          headers: {
            "Content-Type": "model/stl",
            "Content-Disposition": `inline; filename="${rawId}.stl"`,
            "Cache-Control": "public, max-age=3600",
          },
        });
      }
    }

    const assetRow = await prisma.setting.findUnique({
      where: { key: `STL_ASSET:${rawId}` },
    });

    if (assetRow?.value) {
      const parsed = JSON.parse(assetRow.value);
      if (parsed.base64) {
        const buffer = Buffer.from(parsed.base64, "base64");
        return new NextResponse(buffer, {
          headers: {
            "Content-Type": "model/stl",
            "Content-Disposition": `inline; filename="${encodeURIComponent(parsed.originalName || `${rawId}.stl`)}"`,
            "Cache-Control": "public, max-age=3600",
          },
        });
      }
    }

    return NextResponse.json({ error: "STL model not found" }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to load STL model" },
      { status: 500 }
    );
  }
}
