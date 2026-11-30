// Cloudflare Pages Function: GET /lang-country  ->  {"country":"IN"}   (copy unchanged to any Corporate Games site, with i18n.js)
// What it does: tells the page which country the visit comes from, as Cloudflare already knows it, so the page can pick the language of that country.
// What it never does: it reads NO address (not the visitor's IP, no forwarded-for header), stores nothing, logs nothing, sets no cookie, and never redirects (a crawler asking for any page always gets the English page).
// It answers only while the language switch is on (the Pages variable LANG_ON is 1). While it is off the address does not exist: the request goes on to the static site and gets the normal "not found" page, exactly as before.
const BOT = /bot|crawl|spider|slurp|archiver|facebookexternalhit|bingpreview|lighthouse|python-requests|curl\/|wget\/|gpt|claude|perplexity|anthropic|ccbot|bytespider|petalbot/i;

/** the two-letter country of a request, or "" when it is unknown (XX), Tor (T1), a crawler, or not a country code */
export function countryOf(request) {
  const ua = (request.headers && request.headers.get && request.headers.get("user-agent")) || "";
  if (BOT.test(ua)) return "";
  const raw = (request.cf && request.cf.country) || (request.headers && request.headers.get && request.headers.get("cf-ipcountry")) || "";
  const c = String(raw).trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : "";
}

export function languageSwitchOn(env) {
  const v = env && env.LANG_ON;
  return v === "1" || v === "true" || v === "on";
}

export async function onRequestGet(context) {
  if (!languageSwitchOn(context.env)) return context.next();
  return new Response(JSON.stringify({ country: countryOf(context.request) }), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
