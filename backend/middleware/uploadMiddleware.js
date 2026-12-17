// middleware/uploadMiddleware.js
// Konfigurasi Multer untuk menerima file foto dari local storage kita.
// Hasil upload disimpan di folder uploads/ dan nama file dibuat unik
// agar tidak tabrakan.

import multer from "multer";
import path from "path";
import fs from "fs";
import os from "os";

// File ditampung sementara di OS temp dir lalu langsung diunggah ke Cloudinary
// dan dihapus. Dipakai os.tmpdir() karena filesystem deploy (Vercel) read-only
// kecuali /tmp; lokal hasilnya sama saja.
const uploadDir = path.join(os.tmpdir(), "picflow-uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Atur tempat simpan + nama file
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Ambil ekstensi asli (.jpg, .png, dst) lalu bikin nama unik
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

// Hanya izinkan file gambar (tolak file lain seperti .exe, .pdf)
function fileFilter(req, file, cb) {
  const allowed = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".tif", ".tiff"];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowed.includes(ext) || file.mimetype === "image/tiff") {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed (jpg, jpeg, png, webp, gif, tiff)"));
  }
}

// Batas ukuran 25MB sesuai spesifikasi PRD
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 25 * 1024 * 1024 },
});

// ====== VIDEO ======
const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm"];
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;

/// Predikat murni supaya bisa diuji tanpa memulai Multer.
export function isVideoFile(file) {
  const ext = path.extname(file?.originalname ?? "").toLowerCase();
  const mime = (file?.mimetype ?? "").toLowerCase();
  return (
    VIDEO_EXTENSIONS.includes(ext) &&
    (mime.startsWith("video/") || mime === "application/octet-stream")
  );
}

function videoFileFilter(req, file, cb) {
  if (isVideoFile(file)) return cb(null, true);
  cb(new Error("Only video files are allowed (mp4, mov, webm)"));
}

export const uploadVideo = multer({
  storage,
  fileFilter: videoFileFilter,
  limits: { fileSize: VIDEO_MAX_BYTES },
});

// Export agar bisa dipakai di api/photo.js sebagai upload.single("image")
export default upload;
