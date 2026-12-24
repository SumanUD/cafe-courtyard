import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import express, { Router } from "express";

export const uploadsDirectory = resolve(process.cwd(), "uploads");

const maxUploadBytes = 10 * 1024 * 1024;

// Each accepted type is verified against its file signature, not just the header.
const imageTypes: Record<string, { extension: string; matches: (data: Buffer) => boolean }> = {
  "image/jpeg": {
    extension: "jpg",
    matches: (data) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    matches: (data) => data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  },
  "image/gif": {
    extension: "gif",
    matches: (data) => data.subarray(0, 4).toString("ascii") === "GIF8",
  },
  "image/webp": {
    extension: "webp",
    matches: (data) =>
      data.subarray(0, 4).toString("ascii") === "RIFF" &&
      data.subarray(8, 12).toString("ascii") === "WEBP",
  },
  "image/avif": {
    extension: "avif",
    matches: (data) => data.subarray(4, 12).toString("ascii").startsWith("ftypavi"),
  },
};

export const uploadsAdmin = Router();

uploadsAdmin.post(
  "/uploads",
  express.raw({ type: Object.keys(imageTypes), limit: maxUploadBytes }),
  async (req, res, next) => {
    try {
      const contentType = (req.headers["content-type"] || "").split(";")[0].trim();
      const type = imageTypes[contentType];
      const data = req.body;
      if (!type || !Buffer.isBuffer(data) || data.length === 0) {
        res.status(400).json({ error: "Upload a JPEG, PNG, WebP, GIF, or AVIF image up to 10 MB." });
        return;
      }
      if (!type.matches(data)) {
        res.status(400).json({ error: "The file contents do not match its image type." });
        return;
      }
      await mkdir(uploadsDirectory, { recursive: true });
      const fileName = `${randomUUID()}.${type.extension}`;
      await writeFile(resolve(uploadsDirectory, fileName), data, { flag: "wx" });
      res.status(201).json({ url: `/uploads/${fileName}` });
    } catch (error) {
      next(error);
    }
  },
);
