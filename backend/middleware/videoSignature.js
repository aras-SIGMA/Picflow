// middleware/videoSignature.js
// Verifikasi isi video, bukan hanya ekstensi. Dipasang SETELAH multer karena
// multer baru menulis file ke disk. Mendukung MP4/MOV (ftyp) dan WebM.

import fs from "fs/promises";

export function isVideoBuffer(buffer) {
  if (!buffer || buffer.length < 12) return false;

  const b = buffer;
  const ascii = (start, text) =>
    b.subarray(start, start + text.length).toString("latin1") === text;

  // ISO BMFF: MP4 dan MOV punya "ftyp" pada offset 4
  if (ascii(4, "ftyp")) return true;
  // Matroska/WebM: 1A 45 DF A3
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
    return true;
  }

  return false;
}

export default async function verifyVideoSignature(req, res, next) {
  if (!req.file?.path) return next();

  let handle;
  try {
    handle = await fs.open(req.file.path, "r");
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);

    if (!isVideoBuffer(buffer)) {
      await handle.close();
      handle = null;
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({
        message: "File content is not a supported video",
      });
    }
  } catch {
    // Gagal membaca file: biarkan controller yang menangani
  } finally {
    if (handle) await handle.close().catch(() => {});
  }

  next();
}
