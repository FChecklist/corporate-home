// Tagged-visit counter (gap G22): off without the binding, tags and page only. Run: node tests/visit-count.test.mjs
import assert from "node:assert/strict";
import { taggedVisit, countVisit, onRequest } from "../functions/_middleware.js";

const req = (url, method = "GET") => ({ url, method });
const at = new Date("2027-01-02T10:00:00Z");
const H = "https://home.corporatetambola.com";
assert.deepEqual(taggedVisit(req(H + "/pricing?utm_source=linkedin&utm_medium=post&utm_campaign=CORP_TAMBOLA_ny&x=a@b.c"), at).blobs,
  ["2027-01-02", "linkedin", "post", "CORP_TAMBOLA_ny", "/pricing"]);
for (const u of ["/", "/?utm_source=", "/?utm_source=a%40b.c", "/site.js?utm_source=x"]) assert.equal(taggedVisit(req(H + u)), null, u);
assert.equal(taggedVisit(req(H + "/?utm_source=x", "POST")), null);
const rows = [];
countVisit({}, req(H + "/?utm_source=x"));
countVisit({ VISITS: { writeDataPoint: (r) => rows.push(r) } }, req(H + "/?utm_source=x"));
countVisit({ VISITS: { writeDataPoint: () => { throw new Error("down"); } } }, req(H + "/?utm_source=x"));
assert.equal(rows.length, 1);
const res = await onRequest({ request: req(H + "/?utm_source=x"), env: undefined, next: async () => new Response("page") });
assert.equal(await res.text(), "page");
console.log("PASS tagged visits are counted only with the binding, tags and page path only, and never break the page");
