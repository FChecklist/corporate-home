// Live check 30 Dec 2026: the Cloudflare bot-check script must not be blocked by the page policy.
import test from "node:test";
import assert from "node:assert/strict";
import { withBotCheckNonce } from "../functions/_middleware.js";
const page = () => new Response("<p>x</p>", { headers: { "content-type": "text/html", "Content-Security-Policy": "default-src 'self'; script-src 'self'", ETag: "a" } });
test("every page gets a fresh nonce in the policy", () => {
  const a = withBotCheckNonce(new Request("https://example.test/"), page()).headers, b = withBotCheckNonce(new Request("https://example.test/"), page()).headers;
  assert.match(a.get("Content-Security-Policy"), /script-src 'nonce-[0-9a-f]{32}' 'self'/);
  assert.notEqual(a.get("Content-Security-Policy"), b.get("Content-Security-Policy"));
  assert.equal(a.get("ETag"), null);
});
