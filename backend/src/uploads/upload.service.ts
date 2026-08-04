import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { cloudinary } from "../config/cloudinary";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "uploads", "detections");

function isCloudinaryConfigured() {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME?.trim() &&
      env.CLOUDINARY_API_KEY?.trim() &&
      env.CLOUDINARY_API_SECRET?.trim()
  );
}

async function ensureLocalDir() {
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
}

export const uploadService = {
  isCloudinaryConfigured,

  async uploadImage(
    filePath: string,
    folder = "agrovision/detections"
  ): Promise<{ url: string; publicId: string; provider: "cloudinary" | "local" }> {
    if (isCloudinaryConfigured()) {
      try {
        const result = await cloudinary.uploader.upload(filePath, {
          folder,
          resource_type: "image",
          overwrite: false,
        });
        return {
          url: result.secure_url,
          publicId: result.public_id,
          provider: "cloudinary",
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Cloudinary upload failed";
        throw new AppError(502, `Cloudinary upload error: ${message}`);
      }
    }

    if (env.NODE_ENV === "production") {
      throw new AppError(
        503,
        "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
      );
    }

    // Local fallback when Cloudinary env vars are unset (development only).
    await ensureLocalDir();
    const ext = path.extname(filePath) || ".jpg";
    const publicId = `local/${randomUUID()}${ext}`;
    const dest = path.join(LOCAL_UPLOAD_DIR, path.basename(publicId));
    await fs.copyFile(filePath, dest);
    const base =
      env.PUBLIC_API_URL?.replace(/\/$/, "") || `http://127.0.0.1:${env.PORT}`;
    const url = `${base}/uploads/detections/${path.basename(dest)}`;
    return { url, publicId, provider: "local" };
  },

  async destroy(publicId: string) {
    if (!publicId) return;
    if (publicId.startsWith("local/")) {
      const dest = path.join(LOCAL_UPLOAD_DIR, path.basename(publicId));
      try {
        await fs.unlink(dest);
      } catch {
        // ignore
      }
      return;
    }
    if (!isCloudinaryConfigured()) return;
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch {
      // best-effort cleanup
    }
  },

  async readAsBase64(filePath: string) {
    const buffer = await fs.readFile(filePath);
    return buffer.toString("base64");
  },

  async cleanupTemp(filePath?: string) {
    if (!filePath) return;
    try {
      await fs.unlink(filePath);
    } catch {
      // ignore missing temp files
    }
  },

  mimeFromPath(filePath: string, fallback = "image/jpeg") {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === ".png") return "image/png";
    if (ext === ".webp") return "image/webp";
    if (ext === ".gif") return "image/gif";
    if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
    return fallback;
  },
};
