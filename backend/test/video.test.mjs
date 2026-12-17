// backend/test/video.test.mjs
// Menguji helper video tanpa Supabase dan tanpa request HTTP.
//   node --test --test-force-exit test/video.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import {
  MEDIA_TYPES,
  buildPosterUrl,
  buildVideoInsertPayload,
  normalizeMediaFields,
} from "../models/videoModel.js";
import { serializePhoto } from "../models/photoModel.js";
import { isVideoBuffer } from "../middleware/videoSignature.js";
import { isVideoFile } from "../middleware/uploadMiddleware.js";

test("legacy rows default to image media fields", () => {
  assert.deepEqual(normalizeMediaFields({}), {
    media_type: MEDIA_TYPES.image,
    video_url: null,
    duration: null,
  });
  assert.deepEqual(
    normalizeMediaFields({ media_type: "image", video_url: null, duration: 12 }),
    { media_type: "image", video_url: null, duration: null }
  );
});

test("video rows expose url and numeric duration", () => {
  assert.deepEqual(
    normalizeMediaFields({
      media_type: "video",
      video_url: "https://res.cloudinary.com/demo/video/upload/v.mp4",
      duration: "12.34",
    }),
    {
      media_type: "video",
      video_url: "https://res.cloudinary.com/demo/video/upload/v.mp4",
      duration: 12.34,
    }
  );
});

test("serializer includes media fields without changing photos", () => {
  const video = serializePhoto(
    {
      id: "p1",
      title: "City walk",
      image_url: "poster.jpg",
      media_type: "video",
      video_url: "v.mp4",
      duration: 5,
    },
    "Street",
    false
  );
  assert.equal(video.media_type, "video");
  assert.equal(video.video_url, "v.mp4");
  assert.equal(video.duration, 5);
  assert.equal(video.thumbnail_url, "poster.jpg", "non-Cloudinary URL unchanged");

  const legacy = serializePhoto(
    { id: "p2", title: "Portrait", image_url: "photo.jpg" },
    null,
    false
  );
  assert.equal(legacy.media_type, "image");
  assert.equal(legacy.video_url, null);
});

test("video insert payload uses poster frame and rounded duration", () => {
  const payload = buildVideoInsertPayload(
    {
      secure_url: "v.mp4",
      public_id: "picflow/videos/abc",
      width: 1920,
      height: 1080,
      duration: 12.345,
      aspect_ratio: 1.777,
    },
    "poster.jpg"
  );

  assert.equal(payload.media_type, "video");
  assert.equal(payload.image_url, "poster.jpg");
  assert.equal(payload.video_url, "v.mp4");
  assert.equal(payload.cloudinary_public_id, "picflow/videos/abc");
  assert.equal(payload.duration, 12.35);
  assert.equal(payload.aspect_ratio, 1.78);
});

test("poster URL targets the Cloudinary video resource", () => {
  const url = buildPosterUrl("picflow/videos/abc");
  assert.match(url, /res\.cloudinary\.com/);
  assert.match(url, /\/video\/upload\//);
  assert.equal(buildPosterUrl(null), null);
});

test("video signatures accept MP4/MOV and WebM only", () => {
  const mp4 = Buffer.alloc(16);
  mp4.write("ftypisom", 4, "latin1");
  assert.equal(isVideoBuffer(mp4), true);

  const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x43, 0xb6, 0x75, 0x01, 0x42, 0xf7, 0x81]);
  assert.equal(isVideoBuffer(webm), true);

  assert.equal(isVideoBuffer(Buffer.alloc(16)), false);
  assert.equal(isVideoBuffer(Buffer.from("not a video at all")), false);
  assert.equal(isVideoBuffer(null), false);
});

test("video file filter checks extension and mime together", () => {
  assert.equal(
    isVideoFile({ originalname: "clip.mp4", mimetype: "video/mp4" }),
    true
  );
  assert.equal(
    isVideoFile({ originalname: "clip.mov", mimetype: "video/quicktime" }),
    true
  );
  assert.equal(
    isVideoFile({ originalname: "clip.webm", mimetype: "video/webm" }),
    true
  );
  assert.equal(
    isVideoFile({ originalname: "photo.jpg", mimetype: "image/jpeg" }),
    false
  );
  assert.equal(
    isVideoFile({ originalname: "clip.mp4", mimetype: "text/plain" }),
    false
  );
});
