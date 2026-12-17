// lib/feedOptions.js
// Normalisasi parameter pencarian feed supaya controller, model, dan test
// memakai aturan yang sama. Tidak bergantung pada Supabase atau env.

const SORT_ALIASES = {
  newest: "latest",
  most_commented: "discussed",
};
const ALLOWED_SORTS = new Set(["latest", "popular", "discussed"]);

// Karakter yang punya arti khusus pada sintaks filter PostgREST.
function clean(value) {
  return typeof value === "string"
    ? value.replace(/[,()\\]/g, " ").replace(/\s+/g, " ").trim()
    : "";
}

export function normalizeFeedOptions(query = {}) {
  const q = clean(query.q);
  const rawGear = clean(query.gear);
  const gear = rawGear === "all" || rawGear === "Other" ? "" : rawGear;

  const rawSort = clean(query.sort).toLowerCase();
  const canonical = SORT_ALIASES[rawSort] ?? rawSort;
  const sort = ALLOWED_SORTS.has(canonical) ? canonical : "latest";

  return { q, gear, sort };
}

export function buildSearchFilter(q) {
  if (!q) return null;
  const pattern = `%${q}%`;
  return ["title", "description", "camera_make", "camera_model", "lens"]
    .map((column) => `${column}.ilike.${pattern}`)
    .join(",");
}

export function buildGearFilter(gear) {
  if (!gear) return null;
  const pattern = `%${gear}%`;
  return ["camera_make", "camera_model", "lens"]
    .map((column) => `${column}.ilike.${pattern}`)
    .join(",");
}

function countOf(row, relation) {
  const value = row?.[relation]?.[0]?.count;
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

export function sortFeedRows(rows, sort) {
  const data = Array.isArray(rows) ? [...rows] : [];
  if (sort === "popular") {
    return data.sort((a, b) => countOf(b, "likes") - countOf(a, "likes"));
  }
  if (sort === "discussed") {
    return data.sort(
      (a, b) => countOf(b, "comments") - countOf(a, "comments")
    );
  }
  return data.sort(
    (a, b) => new Date(b.created_at ?? 0) - new Date(a.created_at ?? 0)
  );
}
