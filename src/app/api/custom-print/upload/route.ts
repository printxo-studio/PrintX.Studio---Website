import { NextResponse } from "next/server";
import { validateUploadFile, saveLocalFile } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const rawFiles = [
      ...formData.getAll("files"),
      ...formData.getAll("file"),
    ].filter((f): f is File => f instanceof File);

    if (!rawFiles || rawFiles.length === 0) {
      return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
    }

    const uploaded = [];
    for (const file of rawFiles) {
      const check = validateUploadFile(file.name, file.size);
      if (!check.valid) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const saved = await saveLocalFile(buffer, file.name, "uploads/custom-models");
      uploaded.push({
        id: saved.id,
        filename: saved.filename,
        storedFilename: saved.id,
        fileUrl: saved.url,
        fileSize: saved.size,
        fileFormat: saved.mimeType.toLowerCase(),
        fileKind: ["png", "jpg", "jpeg", "webp", "pdf"].includes(saved.mimeType.toLowerCase())
          ? "REFERENCE_IMAGE"
          : "MODEL_3D",
      });
    }

    return NextResponse.json({ success: true, files: uploaded }, { status: 201 });
  } catch (error: any) {
    console.error("Custom print upload error:", error);
    return NextResponse.json({ error: error.message || "Failed to upload files" }, { status: 500 });
  }
}
