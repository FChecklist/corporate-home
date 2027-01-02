// Cloudflare Pages Functions middleware for home.corporatetambola.com (added in 2.2.1, PM request 27 Nov 2026).
// corporatetambola.com and www.corporatetambola.com used to serve the same pages as home.corporatetambola.com (duplicate content for search engines).
// They now answer a permanent redirect (308: method, path and query kept) to https://home.corporatetambola.com. EVERY other host is passed through untouched:
// home.corporatetambola.com itself, the *.pages.dev preview addresses and localhost never redirect, so there is no loop.
export const HOME = "https://home.corporatetambola.com";
export const REDIRECT_HOSTS = ["corporatetambola.com", "www.corporatetambola.com"];

/** the address to send a visitor to, or null when the request should be served normally */
export function redirectTarget(requestUrl) {
  let u;
  try { u = new URL(requestUrl); } catch { return null; }
  const host = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!REDIRECT_HOSTS.includes(host)) return null;
  return HOME + u.pathname + u.search;
}

// Live check 30 Dec 2026: Cloudflare adds its own bot-check script to each page and the security policy blocked it. It puts the policy's one-time code (nonce)
// on that script, so every page gets a fresh one. Nothing else in the policy changes. The page is not stored, so an old code is never reused.
export function withBotCheckNonce(req, res) {
  const csp = res.headers.get("Content-Security-Policy");
  if (req.method !== "GET" || res.status !== 200 || !csp || csp.includes("'nonce-") || !/text\/html/i.test(res.headers.get("content-type") || "")) return res;
  const nonce = crypto.randomUUID().replace(/-/g, "");
  const out = new Response(res.body, res);
  const tok = `'nonce-${nonce}'`;
  out.headers.set("Content-Security-Policy", /(^|;)\s*script-src\s/.test(csp) ? csp.replace(/((?:^|;)\s*script-src\s+)/, `$1${tok} `) : csp.replace(/;?\s*$/, `; script-src 'self' ${tok}`));
  out.headers.set("Cache-Control", "private, no-store");
  out.headers.delete("ETag");
  out.headers.delete("Last-Modified");
  return out;
}

export async function onRequest(context) {
  const to = redirectTarget(context.request.url);
  if (to) return new Response(null, { status: 308, headers: { Location: to, "Cache-Control": "public, max-age=3600" } });
  return withBotCheckNonce(context.request, await context.next());
}
