import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await params;
    const cleanId = String(fileId || "").trim();

    if (!/^[a-zA-Z0-9_-]+$/.test(cleanId)) {
      return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
    }

    // Check shared Setting store (CUSTOM_FILE:<id>)
    const row = await prisma.setting.findUnique({
      where: { key: `CUSTOM_FILE:${cleanId}` },
    });

    if (row?.value) {
      const parsed = JSON.parse(row.value);
      if (parsed.base64) {
        const buffer = Buffer.from(parsed.base64, "base64");
        return new NextResponse(buffer, {
          headers: {
            "Content-Type": parsed.mimeType || "application/octet-stream",
            "Content-Disposition": `inline; filename="${encodeURIComponent(parsed.originalName || cleanId)}"`,
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
    }

    // Also allow lookup by CustomPrintFile.id directly
    const dbFile = await prisma.customPrintFile.findUnique({
      where: { id: cleanId },
    });
    if (dbFile?.storedFilename) {
      const storedRow = await prisma.setting.findUnique({
        where: { key: `CUSTOM_FILE:${dbFile.storedFilename}` },
      });
      if (storedRow?.value) {
        const parsed = JSON.parse(storedRow.value);
        if (parsed.base64) {
          const buffer = Buffer.from(parsed.base64, "base64");
          return new NextResponse(buffer, {
            headers: {
              "Content-Type": parsed.mimeType || "application/octet-stream",
              "Content-Disposition": `inline; filename="${encodeURIComponent(dbFile.filename)}"`,
              "Cache-Control": "public, max-age=86400",
            },
          });
        }
      }
    }

    return NextResponse.json({ error: "File not found" }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to read file" }, { status: 500 });
  }
}
