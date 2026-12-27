// Project CORP_TAMBOLA (home), CHG-HOME-20261227-001 (27 Dec 2026). Why: a plain health address so a monitor can see the site is up.
// It says only "ok" and the product name; it reads nothing and stores nothing. The build and version stay in /version.json.
export function onRequest() {
  return new Response(JSON.stringify({ ok: true, product: "corporate-games-home" }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
