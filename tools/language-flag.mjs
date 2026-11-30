// The ONE switch for the language system (version 2.4.0, phase 1a). OFF by default.
// While it is off, the built site (dist/) is byte for byte the site without the language system: no language row, no i18n.js, i18n.css or lang/ folder in dist/, no extra request, no changed page.
// Switch it on, either:
//   - for a build:        LANG_ON=1 node tools/build.mjs        (Cloudflare Pages: Settings > Variables and secrets > add LANG_ON = 1 for Production, then redeploy)
//   (LANG_DEFAULT below must stay false: the Function reads only the variable LANG_ON, so changing the default would turn on the pages but not the Function.)
// The same variable LANG_ON also lets the Pages Function functions/lang-country.js answer (it runs at the edge and reads the variable there). Without it the Function steps aside.
export const LANG_DEFAULT = false;

/** true when the language system is on for this build. env.LANG_ON of 1, true or on switches it on; 0, false, off or an empty value switches it off; unset means LANG_DEFAULT. */
export function langOn(env = process.env) {
  const v = env.LANG_ON;
  if (v === undefined) return LANG_DEFAULT;
  return ["1", "true", "on"].includes(String(v).trim().toLowerCase());
}

// ---- what the build changes in dist/ ONLY while the switch is on (tools/build.mjs calls these; with the switch off none of them runs) ----
/** the files that belong to the language system: not copied to dist/ while the switch is off */
export const LANG_FILES = ["i18n.js", "i18n.css", "lang"];
const VER = "1";
const must = (ok, what) => { if (!ok) throw new Error("language switch: " + what); };

/** one page: the stylesheet in the head, the empty language row above the header, the script at the end. Throws when a page has no header or body to hang them on. */
export function addLanguageToHtml(html, file) {
  must(html.includes("</head>") && html.includes('<header class="top">') && html.includes("</body>"), file + " has no </head>, header or </body> to attach the language row to");
  must(!html.includes("data-lang-box"), file + " already has a language row");
  let s = html.replace("</head>", '<link rel="stylesheet" href="/i18n.css?v=' + VER + '">\n</head>');
  s = s.replace('<header class="top">', '<div class="ctz-langbar" data-lang-box></div>\n<header class="top">');
  const at = s.lastIndexOf("</body>");
  return s.slice(0, at) + '<script src="/i18n.js?v=' + VER + '" defer></script>\n' + s.slice(at);
}
const PRIVACY_AFTER = "<li><b>Always, when you ask for it:</b> your light or dark choice and your Retro or Modern choice, when you press those buttons.</li>";
const PRIVACY_NEW = "<li><b>When you pick a language:</b> which one, so the next page opens in it. To suggest a language, this website&rsquo;s own server reads which country your visit comes from, once; your address is not read, kept or sent anywhere, and the country is not saved.</li>";
/** the privacy page tells what the language choice keeps */
export function addLanguageToPrivacy(html) {
  must(html.includes(PRIVACY_AFTER), "the privacy page no longer has the line the language note goes after");
  return html.replace(PRIVACY_AFTER, PRIVACY_AFTER + PRIVACY_NEW);
}
/** the offline helper must never keep the country answer (it is asked fresh each time) */
export function patchServiceWorker(js) {
  const from = 'if (u.pathname === "/version.json") return;';
  must(js.includes(from), "sw.js no longer has the version.json line");
  return js.replace(from, 'if (u.pathname === "/version.json" || u.pathname === "/lang-country") return;');
}
/** the new files are never served from an old copy (same rule as site.css); the rule for the whole site above them is untouched */
export function patchHeaders(txt) {
  return txt.replace(/\s*$/, "\n") + "/i18n.js\n  Cache-Control: no-cache\n/i18n.css\n  Cache-Control: no-cache\n/lang/*\n  Cache-Control: no-cache\n";
}
