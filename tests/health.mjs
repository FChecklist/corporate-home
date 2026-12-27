// The health address answers 200 with ok, and nothing else (CHG-HOME-20261227-001).
import assert from "node:assert/strict";
import { onRequest } from "../functions/health.js";

const r = onRequest();
assert.equal(r.status, 200);
assert.equal(r.headers.get("cache-control"), "no-store");
assert.deepEqual(await r.json(), { ok: true, product: "corporate-games-home" });
console.log("health: ok");
