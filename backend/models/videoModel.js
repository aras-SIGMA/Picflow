// models/videoModel.js
// Helper khusus media video. Fungsi di sini murni/menyesuaikan kontrak Supabase
// dan Cloudinary agar photoModel dan photoController memakai aturan yang sama.

import cloudinary from "../config/cloudinary.js";

export const MEDIA_TYPES = {
  image: "image",
  video: "video",
};

/// Default ke image bila baris lama belum punya kolom video. Klien lama tetap
/// menerima image_url (poster) sehingga tidak perlu perubahan kontrak lain.
export function normalizeMediaFields(row = {}) {
  const hasVideoUrl =
    typeof row.video_url === "string" && row.video_url.trim().length > 0;
  const isVideo = row.media_type === MEDIA_TYPES.video || hasVideoUrl;

  return {
    media_type: isVideo ? MEDIA_TYPES.video : MEDIA_TYPES.image,
    video_url: isVideo && hasVideoUrl ? row.video_url : null,
    duration:
      isVideo && row.duration != null && Number.isFinite(Number(row.duration))
        ? Number(row.duration)
        : null,
  };
}

/// Poster frame diambil dari detik ke-0 aset video Cloudinary.
export function buildPosterUrl(publicId) {
  if (!publicId || typeof publicId !== "string") return null;
  return cloudinary.url(publicId, {
    resource_type: MEDIA_TYPES.video,
    format: "jpg",
    secure: true,
    transformation: [{ width: 1080, crop: "limit", start_offset: "0" }],
  });
}

/// Payload insert untuk photos dengan media_type video.
export function buildVideoInsertPayload(uploaded = {}, posterUrl) {
  const aspectRatio = Number(uploaded.aspect_ratio);
  const duration = Number(uploaded.duration);

  return {
    media_type: MEDIA_TYPES.video,
    image_url: posterUrl,
    video_url: uploaded.secure_url,
    cloudinary_public_id: uploaded.public_id,
    width: uploaded.width ?? null,
    height: uploaded.height ?? null,
    aspect_ratio: Number.isFinite(aspectRatio)
      ? Number(aspectRatio.toFixed(2))
      : null,
    duration: Number.isFinite(duration) ? Number(duration.toFixed(2)) : null,
  };
}
