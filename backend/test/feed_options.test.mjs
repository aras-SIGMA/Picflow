// backend/test/feed_options.test.mjs
// Menguji normalisasi dan sorting tanpa database. Jalankan:
//   node --test test/feed_options.test.mjs

import test from "node:test";
import assert from "node:assert/strict";
import {
  buildGearFilter,
  buildSearchFilter,
  normalizeFeedOptions,
  sortFeedRows,
} from "../lib/feedOptions.js";

test("normalizes sort aliases and ignores unsupported values", () => {
  assert.deepEqual(normalizeFeedOptions({ sort: "newest" }), {
    q: "",
    gear: "",
    sort: "latest",
  });
  assert.equal(normalizeFeedOptions({ sort: "most_commented" }).sort, "discussed");
  assert.equal(normalizeFeedOptions({ sort: "drop_table" }).sort, "latest");
  assert.equal(normalizeFeedOptions({ sort: "popular" }).sort, "popular");
});

test("cleans filter syntax characters and skips default gear", () => {
  const options = normalizeFeedOptions({
    q: "  Sony, (A7)  ",
    gear: "all",
    sort: "discussed",
  });
  assert.equal(options.q, "Sony A7");
  assert.equal(options.gear, "");
  assert.equal(normalizeFeedOptions({ gear: "Other" }).gear, "");
  assert.equal(normalizeFeedOptions({ gear: "Canon" }).gear, "Canon");
});

test("builds combined PostgREST filters", () => {
  assert.equal(
    buildSearchFilter("Sony"),
    "title.ilike.%Sony%,description.ilike.%Sony%,camera_make.ilike.%Sony%,camera_model.ilike.%Sony%,lens.ilike.%Sony%"
  );
  assert.equal(
    buildGearFilter("Canon"),
    "camera_make.ilike.%Canon%,camera_model.ilike.%Canon%,lens.ilike.%Canon%"
  );
  assert.equal(buildSearchFilter(""), null);
});

test("sorts feed rows by latest, likes, and comments", () => {
  const rows = [
    {
      id: 1,
      created_at: "2026-01-01T00:00:00Z",
      likes: [{ count: 5 }],
      comments: [{ count: 1 }],
    },
    {
      id: 2,
      created_at: "2026-01-03T00:00:00Z",
      likes: [{ count: 2 }],
      comments: [{ count: 9 }],
    },
    {
      id: 3,
      created_at: "2026-01-02T00:00:00Z",
      likes: [{ count: 8 }],
      comments: [{ count: 3 }],
    },
  ];

  assert.deepEqual(sortFeedRows(rows, "latest").map((row) => row.id), [2, 3, 1]);
  assert.deepEqual(sortFeedRows(rows, "popular").map((row) => row.id), [3, 1, 2]);
  assert.deepEqual(sortFeedRows(rows, "discussed").map((row) => row.id), [2, 3, 1]);
  assert.equal(rows[0].id, 1, "input array must not be mutated");
});
