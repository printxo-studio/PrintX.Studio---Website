import fs from "fs";
import path from "path";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export interface UploadResult {
  id: string;
  url: string;
  filename: string;
  size: number;
  mimeType: string;
}

const ALLOWED_3D_EXTENSIONS = [".stl", ".obj", ".3mf", ".step", ".stp"];
const ALLOWED_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".pdf"];
const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25MB

const CONTENT_TYPES: Record<string, string> = {
  stl: "model/stl",
  obj: "text/plain; charset=utf-8",
  "3mf": "model/3mf",
  step: "application/step",
  stp: "application/step",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
};

export function getMimeTypeForExt(extNoDot: string): string {
  return CONTENT_TYPES[extNoDot.toLowerCase()] || "application/octet-stream";
}

export function validateUploadFile(filename: string, size: number): { valid: boolean; error?: string } {
  const ext = path.extname(filename).toLowerCase();
  const isAllowed = [...ALLOWED_3D_EXTENSIONS, ...ALLOWED_IMAGE_EXTENSIONS].includes(ext);

  if (!isAllowed) {
    return {
      valid: false,
      error: `Unsupported file type "${ext}". Allowed types: STL, OBJ, 3MF, STEP, STP, PNG, JPG, WEBP, PDF.`,
    };
  }

  if (size <= 0) {
    return { valid: false, error: `"${filename}" is empty.` };
  }

  if (size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size exceeds the 25MB limit (${(size / (1024 * 1024)).toFixed(1)}MB).`,
    };
  }

  return { valid: true };
}

export async function saveLocalFile(
  buffer: Buffer,
  originalFilename: string,
  folder = "uploads"
): Promise<UploadResult> {
  const ext = path.extname(originalFilename);
  const extNoDot = ext.replace(".", "").toLowerCase();
  const cleanName = path.basename(originalFilename, ext).replace(/[^\w-]/g, "_");
  const fileId = `cfile_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
  const uniqueFilename = `${cleanName}_${fileId}${ext}`;

  // Store reliably in shared PostgreSQL so Vercel read-only /var/task never fails
  await prisma.setting.upsert({
    where: { key: `CUSTOM_FILE:${fileId}` },
    update: {
      category: "CUSTOM_PRINT_FILE",
      value: JSON.stringify({
        id: fileId,
        originalName: originalFilename,
        storedFilename: uniqueFilename,
        size: buffer.length,
        mimeType: getMimeTypeForExt(extNoDot),
        ext: extNoDot,
        base64: buffer.toString("base64"),
      }),
    },
    create: {
      key: `CUSTOM_FILE:${fileId}`,
      category: "CUSTOM_PRINT_FILE",
      description: `Custom print attachment ${originalFilename}`,
      value: JSON.stringify({
        id: fileId,
        originalName: originalFilename,
        storedFilename: uniqueFilename,
        size: buffer.length,
        mimeType: getMimeTypeForExt(extNoDot),
        ext: extNoDot,
        base64: buffer.toString("base64"),
      }),
    },
  });

  // Best-effort local disk copy for local dev/caching; safely ignored on read-only serverless FS
  try {
    const uploadDir = path.join(process.cwd(), "public", folder);
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const filePath = path.join(uploadDir, uniqueFilename);
    await fs.promises.writeFile(filePath, buffer);
  } catch {
    // Expected on read-only serverless environments (e.g. Vercel /var/task)
  }

  return {
    id: fileId,
    url: `/api/custom-print/files/${fileId}`,
    filename: originalFilename,
    size: buffer.length,
    mimeType: extNoDot,
  };
}
