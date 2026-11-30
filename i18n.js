/*! Corporate Games language layer v1.0 (phase 1a). ONE small file, meant to be copied UNCHANGED to any Corporate Games site.
   It needs: this file, i18n.css, lang/en.json, functions/lang-country.js, and on each page three plain tags (the build of each site adds them, only while its language switch is on):
     <link rel="stylesheet" href="/i18n.css">   <div class="ctz-langbar" data-lang-box></div> (top of the page, above the header)   <script src="/i18n.js" defer></script>
   Optional settings are plain attributes on the script tag (no inline script): data-base="/lang/"  data-country-url="/lang-country".
   What it does, in this order of kindness:
     1. A language the visitor picked earlier on this device (localStorage "ctz-lang") wins.
     2. Otherwise the visitor's country (one plain question to this site's own /lang-country, which reads the country Cloudflare already knows; no address is kept) picks the language of that country's main office language (COUNTRY below).
     3. Otherwise English.
   Only the languages in READY are real. Today that is English only: every other language falls back to English, and nothing here ever says a language is available when its file does not exist.
   To add a language: write and review lang/<code>.json, then add the code to READY and its own name to NAMES. Nothing else changes.
   No cookie, no outside request, no inline script, nothing is stored until the visitor picks a language, nothing is sent anywhere. Search-engine and AI crawlers always get English (the page itself is English; this file never redirects). */
(function () {
  "use strict";
  /** @type {any} */
  var root = typeof window !== "undefined" ? window : globalThis;
  var VERSION = "1.0";
  var KEY = "ctz-lang";
  /** languages that have a real, reviewed lang/<code>.json */
  var READY = ["en"];
  /** each ready language written in its own words */
  /** @type {Object<string, string>} */
  var NAMES = { en: "English" };
  /** the main office language of each country (the owner's list of 200; where it was unclear: English). Language code -> country codes. */
  /** @type {Object<string, string>} */
  var BY_LANG = {
    "en": "IN US CA GB IE AU NZ ZA SG PK PH MY HK AE LK BD NP BT MV BN NG GH KE UG TZ ZM ZW MW BW NA LS SZ SS SL LR GM MU SC RW ET ER MT CY IL JM TT BB BS BZ GY LC VC GD AG DM KN FJ PG WS TO VU SB KI TV NR PW MH FM MO KP MN TJ UZ TM CH GQ PR AD BE LU CM KM TN DZ MA TL SR QA KW BH OM LB SO AF MD ME BA XK MM",
    "zh-CN": "CN",
    "zh-TW": "TW",
    "ja": "JP",
    "ko": "KR",
    "ru": "RU BY KZ KG",
    "de": "DE AT LI",
    "es": "ES MX AR CO PE VE CL EC GT CU BO DO HN PY SV NI CR PA UY",
    "fr": "FR MC CD CG GA CI SN ML BF NE TG BJ GN MG DJ HT CF TD BI",
    "pt": "PT BR AO MZ CV GW ST",
    "it": "IT SM VA",
    "nl": "NL",
    "ar": "SA JO IQ SY YE LY SD EG PS MR",
    "fa": "IR",
    "tr": "TR",
    "el": "GR",
    "hy": "AM",
    "az": "AZ",
    "ka": "GE",
    "ro": "RO",
    "uk": "UA",
    "pl": "PL",
    "cs": "CZ",
    "sk": "SK",
    "hu": "HU",
    "bg": "BG",
    "sr": "RS",
    "hr": "HR",
    "sl": "SI",
    "mk": "MK",
    "sq": "AL",
    "lt": "LT",
    "lv": "LV",
    "et": "EE",
    "fi": "FI",
    "sv": "SE",
    "no": "NO",
    "da": "DK",
    "is": "IS",
    "id": "ID",
    "th": "TH",
    "vi": "VN",
    "km": "KH",
    "lo": "LA"
  };
  /** @type {Object<string, string>} country code -> language code */
  var COUNTRY = {};
  /** the built English texts, used when lang/en.json cannot be read (so the picker never shows an empty label) */
  /** @type {Object<string, string>} */
  var FALLBACK_TEXT = { "lang.label": "Language" };
  var BOT = /bot|crawl|spider|slurp|archiver|facebookexternalhit|bingpreview|lighthouse|python-requests|curl\/|wget\/|gpt|claude|perplexity|anthropic|ccbot|bytespider|petalbot/i;

  /* the table is filled from BY_LANG once, below */
  /** @param {string} s */
  function words(s) { return s.split(/\s+/).filter(Boolean); }
  Object.keys(BY_LANG).forEach(function (lang) { words(BY_LANG[lang]).forEach(function (cc) { COUNTRY[cc] = lang; }); });

  /** a country code as Cloudflare gives it, or "" when it is not one (XX = unknown, T1 = Tor) @param {any} x */
  function cleanCountry(x) {
    if (typeof x !== "string") return "";
    var c = x.trim().toUpperCase();
    return /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "ZZ" && c !== "T1" ? c : "";
  }
  /** the language code of a country, or "" @param {any} country */
  function languageOf(country) {
    var c = cleanCountry(country);
    return c && Object.prototype.hasOwnProperty.call(COUNTRY, c) ? COUNTRY[c] : "";
  }
  /** is this a language code this system knows (a country can point to it, or it is English)? @param {any} code */
  function known(code) {
    if (typeof code !== "string") return false;
    if (code === "en") return true;
    return Object.keys(COUNTRY).some(function (k) { return COUNTRY[k] === code; });
  }
  /**
   * Which language to show. saved choice > country > English; then only a ready language is used, otherwise English.
   * @param {{ saved?: any, country?: any, ready?: string[], bot?: boolean }} o
   * @returns {{ lang: string, wanted: string, source: "saved" | "country" | "default", fellBack: boolean }}
   */
  function resolve(o) {
    o = o || {};
    var ready = o.ready || READY;
    var wanted = "en", source = /** @type {"saved" | "country" | "default"} */ ("default");
    if (!o.bot) {
      if (known(o.saved)) { wanted = o.saved; source = "saved"; }
      else { var l = languageOf(o.country); if (l) { wanted = l; source = "country"; } }
    }
    var lang = ready.indexOf(wanted) >= 0 ? wanted : "en";
    return { lang: lang, wanted: wanted, source: source, fellBack: lang !== wanted };
  }
  /** the saved choice, or "" (a blocked or broken storage counts as nothing saved) */
  function readSaved() {
    try { var v = root.localStorage.getItem(KEY); return known(v) ? v : ""; } catch (e) { return ""; }
  }
  /** remember a choice; false when the browser will not (the choice then lasts until the page is closed) @param {string} code */
  function saveChoice(code) {
    try { root.localStorage.setItem(KEY, code); return true; } catch (e) { return false; }
  }
  /** @param {any} ua */
  function isBot(ua) { return typeof ua === "string" && BOT.test(ua); }

  var api = { version: VERSION, key: KEY, ready: READY, names: NAMES, country: COUNTRY, byLang: BY_LANG, cleanCountry: cleanCountry, languageOf: languageOf, known: known, resolve: resolve, readSaved: readSaved, saveChoice: saveChoice, isBot: isBot };
  root.CTLang = api;

  /* ---- the page part: runs only where a page asks for it (an element with data-lang-box) ---- */
  var doc = root.document;
  if (!doc || !doc.querySelector) return;
  var box = doc.querySelector("[data-lang-box]");
  if (!box) return;
  var me = /** @type {any} */ (doc.currentScript);
  var base = (me && me.getAttribute && me.getAttribute("data-base")) || "/lang/";
  var countryUrl = (me && me.getAttribute && me.getAttribute("data-country-url")) || "/lang-country";
  /** @type {Object<string, string>} */
  var text = FALLBACK_TEXT;
  /** @type {HTMLSelectElement | null} */
  var select = null;

  /** @param {string} k */
  function t(k) { return Object.prototype.hasOwnProperty.call(text, k) ? text[k] : (FALLBACK_TEXT[k] || ""); }
  function build() {
    if (!box || select) return;
    var sel = doc.createElement("select");
    sel.className = "ctz-lang";
    sel.id = "ctz-lang";
    READY.forEach(function (code) { var o = doc.createElement("option"); o.value = code; o.textContent = NAMES[code] || code; sel.appendChild(o); });
    sel.addEventListener("change", function () { choose(sel.value); });
    box.appendChild(sel);
    select = sel;
  }
  function label() { if (select) select.setAttribute("aria-label", t("lang.label")); }
  /** put the words of a language on the page: elements marked data-i18n="key" get that text (nothing is marked yet in phase 1a) @param {string} lang */
  function apply(lang) {
    if (select) select.value = lang;
    if (box) box.setAttribute("data-lang", lang); // what is shown now (also how a test sees that the picker has settled)
    doc.documentElement.setAttribute("lang", lang);
    doc.querySelectorAll("[data-i18n]").forEach(function (/** @type {Element} */ el) { var k = el.getAttribute("data-i18n") || ""; if (Object.prototype.hasOwnProperty.call(text, k)) el.textContent = text[k]; });
    label();
  }
  /** read lang/<code>.json (this site's own file); any failure keeps the built English words @param {string} lang @returns {Promise<void>} */
  function load(lang) {
    if (typeof root.fetch !== "function") return Promise.resolve();
    return root.fetch(base + lang + ".json", { credentials: "omit" }).then(function (/** @type {any} */ r) { return r.ok ? r.json() : null; }).then(function (/** @type {any} */ j) {
      if (j && typeof j === "object") { var m = Object.assign({}, FALLBACK_TEXT); Object.keys(j).forEach(function (k) { if (typeof j[k] === "string") m[k] = j[k]; }); text = m; }
    }).catch(function () { /* the built English words stay */ });
  }
  /** the visitor picked a language: remember it, and show it if it is real, else stay in English @param {string} code */
  function choose(code) {
    if (!known(code)) return;
    saveChoice(code);
    var r = resolve({ saved: code });
    load(r.lang).then(function () { apply(r.lang); });
  }
  /** one plain question to this site's own address; any failure means "no country" @returns {Promise<string>} */
  function askCountry() {
    if (typeof root.fetch !== "function") return Promise.resolve("");
    return root.fetch(countryUrl, { credentials: "omit", cache: "no-store" }).then(function (/** @type {any} */ r) { return r.ok ? r.json() : null; }).then(function (/** @type {any} */ j) { return j ? cleanCountry(j.country) : ""; }).catch(function () { return ""; });
  }

  build();
  label();
  var saved = readSaved();
  var bot = isBot(root.navigator && root.navigator.userAgent);
  var first = resolve({ saved: saved, bot: bot });
  var start = saved || bot ? Promise.resolve("") : askCountry(); // a saved choice or a crawler never asks which country
  start.then(function (country) {
    var r = resolve({ saved: saved, country: country, bot: bot });
    return load(r.lang).then(function () { apply(r.lang); });
  });
  apply(first.lang);
})();
