// backend/test/refresh_route.test.mjs
// Route refresh sudah terdaftar; tanpa cookie harus menolak dengan 401.

import test from "node:test";
import assert from "node:assert/strict";
import app from "../server.js";

let server;
let base;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (!server) return;
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
});

test("POST /api/auth/refresh rejects a request without a session", async () => {
  const res = await fetch(`${base}/api/auth/refresh`, { method: "POST" });
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { message: "No session" });
});
