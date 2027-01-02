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

/**
 * Project CORP_TAMBOLA. Change CHG-CORP_TAMBOLA-20270102-001, 2 January 2027. Gap G22 (marketing-ledger PR 86).
 * Counts visits that arrive on a tagged link (utm_source), so daily marketing can be traced to a source.
 * OFF unless a Workers Analytics Engine binding named VISITS is added to the Pages project.
 * What is written: the day, the three utm tags and the page path. No cookie, no visitor id, no address, no browser details.
 * Before switching it on, the privacy page ("no visit counting") needs new wording approved by the owner.
 */
const TAG = /^[A-Za-z0-9_.-]{1,60}$/;

/** the row to record for this request, or null when there is nothing to count */
export function taggedVisit(req, now = new Date()) {
  if (req.method !== "GET") return null;
  let u;
  try { u = new URL(req.url); } catch { return null; }
  const pick = (k) => { const v = u.searchParams.get(k) || ""; return TAG.test(v) ? v : ""; };
  const source = pick("utm_source");
  if (!source || !/^\/[a-z0-9-]*(\.html)?$/.test(u.pathname)) return null; // pages only, not pictures or scripts
  return { blobs: [now.toISOString().slice(0, 10), source, pick("utm_medium"), pick("utm_campaign"), u.pathname], doubles: [1], indexes: [source] };
}

/** never lets a counting problem touch the page */
export function countVisit(env, req) {
  try {
    const row = env && env.VISITS && taggedVisit(req);
    if (row) env.VISITS.writeDataPoint(row);
  } catch { /* counting is optional */ }
}

export async function onRequest(context) {
  const to = redirectTarget(context.request.url);
  if (to) return new Response(null, { status: 308, headers: { Location: to, "Cache-Control": "public, max-age=3600" } });
  countVisit(context.env, context.request); // does nothing until the VISITS binding exists
  return withBotCheckNonce(context.request, await context.next());
}
