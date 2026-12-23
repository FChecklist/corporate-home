// @ts-nocheck (older file: browser probes and loose test helpers; the new cases in cases-v2.mjs are type-checked)
// The test cases for the home site. Every case is run against the real pages in real Chrome, and tests/falsify.mjs
// proves each one goes RED when the site is broken in the way the case is meant to catch.
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { WIDTHS, PAGES, pageUrl, openPage, checker, contrastRatio, COLOR_PROBE, LAYOUT_PROBE, listFiles, read, heightFor, ME_URL } from "./lib.mjs";

import { HIDDEN_GAMES } from "../tools/visible-games.mjs";
import { renderBar } from "./bar-render.mjs";
// the games the build hides (tools/visible-games.mjs, 27 Nov 2026): a hidden game must be ABSENT from every page; with the switch empty all six must be present again
const HID = new Set(HIDDEN_GAMES), ID_OF = { "Tic Tac Toe": "ttt", "Snakes and Ladders": "snakes", "Luck by Chance": "luck" };
const gameShown = (name) => !HID.has(ID_OF[name]);
const OWNER_LINE = "Built with HR teams to organize online events and games."; // was "We work closely..." until 2.6.0 (BOSS ruling X1 of 2 Dec 2026: no we/our/us in customer text)
// 2 Dec 2026 (owner rule): Tambola, Bingo and Lucky Draw are reached ONLY through the console; the other three (hidden for now) keep their own sites
const CONSOLE_GAME = (g) => `https://console.corporatetambola.com/?from=home&amp;visit=first&amp;demo=${g}`;
const GAME_URLS = { Tambola: CONSOLE_GAME("tambola"), Bingo: CONSOLE_GAME("bingo"), "Tic Tac Toe": "https://tictactoe.corporatetambola.com/", "Snakes and Ladders": "https://snakes.corporatetambola.com/", "Luck by Chance": "https://luck.corporatetambola.com/", "Lucky Draw": CONSOLE_GAME("luckydraw") };
const ALLOWED_EXTERNAL = [
  // the apex and the housie. address may be linked only for legal pages, never at the root: a game's own site is not a way in (owner rule, 2 Dec 2026)
  /^https:\/\/corporatetambola\.com\/(terms|privacy|subprocessors|dpa|refund-policy|demo)?$/,
  /^https:\/\/housie\.corporatetambola\.com\/(terms|privacy|subprocessors|dpa|refund-policy|demo)$/,
  /^https:\/\/(bingo|luckydraw)\.corporatetambola\.com\/(privacy|demo)$/,
  /^https:\/\/(tictactoe|snakes|luck)\.corporatetambola\.com\/(privacy|demo)?$/,
  // the one sign-in: the console. Only these three query words are allowed, and no word that could carry a secret.
  /^https:\/\/console\.corporatetambola\.com\/\?from=home&amp;visit=first(&amp;demo=(tambola|bingo|luckydraw))?$/,
  /^mailto:hello@corporatetambola\.com(\?subject=Grievance)?$/,
  /^tel:\+919650397480$/,
];
const text = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&middot;/g, "·").replace(/&rarr;/g, "→").replace(/&amp;/g, "&").replace(/&rsquo;/g, "\u2019").replace(/&ldquo;|&rdquo;/g, "\"").replace(/&#8377;/g, "\u20B9").replace(/&nbsp;/g, " ").replace(/&copy;/g, "©").replace(/\s+/g, " ").trim();
const hrefs = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1]);

import { CASES_V2 } from "./cases-v2.mjs";

export const CASES_OLD = [
  { id: "T01", name: "Every link on every page works (pages, #anchors, icons, files)", async run({ base, root, c }) {
    for (const f of listFiles(root)) {
      const html = read(root, f);
      const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
      for (const m of html.matchAll(/<use\b[^>]*href="#([^"]+)"/g)) c.check(`${f}: icon #${m[1]} exists`, ids.has(m[1]), "missing symbol");
      for (const m of html.matchAll(/\b(?:href|src)="(\/[^"#?]*)(#[^"]*)?"/g)) {
        const r = await fetch(base + m[1], { redirect: "manual" });
        c.check(`${f}: ${m[1]} answers 200`, r.status === 200, "status " + r.status);
      }
      for (const h of hrefs(html)) {
        if (h.startsWith("#")) c.check(`${f}: anchor ${h} exists`, ids.has(h.slice(1)), "no such id");
        else if (h.startsWith("/") && h.includes("#")) {
          const [p, a] = h.split("#"); const tf = p === "/" ? "index.html" : p.slice(1) + ".html"; const th = existsSync(join(root, tf)) ? read(root, tf) : "";
          c.check(`${f}: ${h} anchor exists`, new RegExp(`\\bid="${a}"`).test(th), "no such id");
        }
      }
    }
    const r = await fetch(base + "/no-such-page"); c.check("unknown page gives the 404 page with status 404", r.status === 404 && (await r.text()).includes("That page has wandered off"), "status " + r.status);
  } },

  { id: "T02", name: "Outside links go only where they should; every game picture links to its game, Lucky Draw included", async run({ root, c }) {
    for (const f of listFiles(root)) {
      const html = read(root, f);
      for (const h of hrefs(html)) if (/^(https?:|mailto:|tel:)/.test(h)) c.check(`${f}: ${h} is on the allowed list`, ALLOWED_EXTERNAL.some((re) => re.test(h)), "not allowed");
      const LDP = "https://luckydraw.corporatetambola.com/privacy"; // the one legal page of Lucky Draw that may be linked (the privacy notice list, 2.6.3); every way IN stays the console
      const drawLinks = [...html.matchAll(/<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<\/a>/g)].map((m) => m[0]).filter((a) => /Lucky Draw|#i-draw/.test(a) && !a.includes(`href="${LDP}"`));
      const LD = CONSOLE_GAME("luckydraw");
      c.check(`${f}: every Lucky Draw link goes to ${LD}, and no other Lucky Draw address appears`, drawLinks.every((a) => a.includes(`href="${LD}"`)) && [...html.matchAll(/https?:\/\/[^"\s<]*lucky[^"\s<]*/gi)].every((m) => m[0] === LD || m[0] === LDP), drawLinks.find((a) => !a.includes(`href="${LD}"`)) || "other lucky draw address");
      c.check(`${f}: no "Coming soon" anywhere (Lucky Draw is live)`, !/coming soon/i.test(html), "coming soon text");
      // owner rule, 2 Dec 2026: Bingo, Housie (Tambola) and Lucky Draw are reached ONLY through the console; no link to their own sites except the legal pages
      const OWN = /^https:\/\/(housie|bingo|luckydraw)\.corporatetambola\.com\/?$/;
      c.check(`${f}: no link to the own site root of Tambola, Bingo or Lucky Draw (every way in is the console)`, hrefs(html).every((h) => !OWN.test(h)), hrefs(html).find((h) => OWN.test(h)) || "");
    }
    for (const f of ["index.html", "games.html"]) {
      const html = read(root, f);
      for (const [n, u] of Object.entries(GAME_URLS)) c.check(`${f}: ${n} ${gameShown(n) ? "links to" : "is hidden: no link to"} ${u}`, html.includes(`href="${u}"`) === gameShown(n), gameShown(n) ? "missing" : "hidden game still linked");
      const LD2 = CONSOLE_GAME("luckydraw");
      const draw = html.match(/<article class="(?:card|row) g-draw">[\s\S]*?<\/article>/);
      c.check(`${f}: the Lucky Draw card is a plain game card, linking only to the live Lucky Draw address (no "Coming soon", no "Ask us")`, !!draw && !/soon|Ask us|class="tag/i.test(draw[0]) && [...draw[0].matchAll(/href="([^"#][^"]*)"/g)].length >= 2 && [...draw[0].matchAll(/href="([^"#][^"]*)"/g)].every((m) => m[1] === LD2), draw ? draw[0].slice(0, 120) : "no card");
      c.check(`${f}: the Lucky Draw card carries no date`, !!draw && !/\d/.test(text(draw[0]).replace("Lucky Draw", "").replace(/Free up to 10 people/g, "")), "digits in card"); // the free offer is the one allowed number (R1)
      // every game picture is inside a link to that game's own address
      const pics = [...html.matchAll(/<a\b([^>]*)>(?:(?!<\/a>)[\s\S])*?<use href="#i-(\w+)"/g)];
      const want = { tambola: CONSOLE_GAME("tambola"), bingo: CONSOLE_GAME("bingo"), ttt: "https://tictactoe.corporatetambola.com/", snakes: "https://snakes.corporatetambola.com/", luck: "https://luck.corporatetambola.com/", draw: CONSOLE_GAME("luckydraw") };
      const used = (html.match(/<use href="#i-\w+"/g) || []).length;
      const drawPics = 0; // Lucky Draw is live: its picture is a link like every other game picture
      c.check(`${f}: every game picture is a link (${pics.length} of ${used - drawPics})`, used > 0 && pics.length === used - drawPics, `${pics.length} of ${used - drawPics}`);
      for (const m of pics) c.check(`${f}: the ${m[2]} picture links to ${want[m[2]]}`, (m[1].match(/href="([^"]*)"/) || [])[1] === want[m[2]], m[1]);
    }
    // one sign-in, in one place (owner rule, 20 Nov 2026): every Sign in / Start / demo link goes to console.corporatetambola.com; see T17 for the full gate checks
    c.check("every Sign in goes to the console https://console.corporatetambola.com/", (read(root, "index.html").match(/href="https:\/\/console\.corporatetambola\.com\/\?from=home&amp;visit=first"/g) || []).length >= 3, "too few");
    for (const f of listFiles(root)) c.check(`${f}: no link to a game's own sign-in page (/zc)`, !/corporatetambola\.com\/zc/.test(read(root, f)), "game sign-in link");
    // the shared bar (canonical v6 since HOME 2.6.7, CHG-HOME-20261223-001): its own addresses are only the home site, the console and the
    // own sites of the three listed games (used only as "you are here" on those sites, never on home). Run as the home page runs it
    // (tests/bar-render.mjs), it lists only Tambola, Bingo and Lucky Draw, and each goes to the console with from=home.
    const bar = readFileSync(join(root, "gamesbar.js"), "utf8");
    const barUrls = [...bar.matchAll(/"(https:\/\/[^"]+)"/g)].map((m) => m[1]);
    const BAR_OK = (u) => /^https:\/\/(home|console|housie|bingo|luckydraw)\.corporatetambola\.com\/$/.test(u);
    c.check("gamesbar.js: its addresses are all on the allowed list (home, console, the three listed games)", barUrls.length >= 5 && barUrls.every(BAR_OK), barUrls.filter((u) => !BAR_OK(u)).join(" "));
    const drawn = renderBar(bar, { game: "home" });
    const WANT_BAR = { tambola: "tambola", bingo: "bingo", draw: "luckydraw" };
    c.check("gamesbar.js on home: only Tambola, Bingo and Lucky Draw are listed (the other three stay hidden)", JSON.stringify(drawn.rowGames) === JSON.stringify(["tambola", "bingo", "draw"]), drawn.rowGames.join(","));
    c.check("gamesbar.js on home: Tambola, Bingo and Lucky Draw go to the console only (owner rule, 2 Dec 2026), never to their own sites", drawn.links.filter((l) => l.game).every((l) => l.href === "https://console.corporatetambola.com/?from=home&visit=first&demo=" + WANT_BAR[l.game]) && !drawn.links.some((l) => /\/\/(housie|bingo|luckydraw|tictactoe|snakes|luck)\.corporatetambola\.com/.test(l.href)), drawn.links.map((l) => l.game + " " + l.href).join(" | "));
    c.check("gamesbar.js: first item is the home site, never the old hub", bar.includes('var HOME = "https://home.corporatetambola.com/"') && !/games\.corporatetambola\.com/.test(bar), "wrong home");
  } },

  { id: "T03", name: "No errors in the console, no failed or missing files (all pages, light and dark, phone and laptop)", async run({ base, browser, c }) {
    for (const p of PAGES) for (const scheme of ["light", "dark"]) for (const w of [390, 1280]) {
      const o = await openPage(browser, pageUrl(base, p), { w, scheme, record: { allow404: p === "404" } });
      await o.page.waitForTimeout(150);
      const e = o.events;
      c.check(`${p} ${scheme} ${w}: console clean`, e.console.length === 0, e.console.join(" | "));
      c.check(`${p} ${scheme} ${w}: no failed requests`, e.failed.length === 0, e.failed.join(" | "));
      c.check(`${p} ${scheme} ${w}: no 4xx/5xx answers`, e.bad.length === 0, e.bad.join(" | "));
      await o.close();
    }
  } },

  { id: "T04", name: "Light and dark: right colours, readable text (contrast computed from the real page)", async run({ base, browser, c }) {
    const SELS = [["body", 4.5], [".lead", 4.5], [".kicker", 4.5], [".btn.main", 4.5], [".btn:not(.main)", 4.5], [".card p", 4.5], [".hero-contact", 4.5], [".moments p", 4.5], [".six a", 4.5], [".foot li a", 4.5], [".band h2", 4.5], [".band .lead", 4.5], [".keep li", 4.5], [".cta h2", 4.5], [".cta .btn.main", 4.5], [".cta .btn:not(.main)", 4.5], [".ticks li", 4.5], [".note-line", 4.5], [".legalline p", 4.5], ["nav.main a", 4.5], [".facts li", 4.5]];
    const lum = {};
    for (const scheme of ["light", "dark"]) {
      const o = await openPage(browser, pageUrl(base, "index"), { w: 1280, scheme });
      const res = await o.page.evaluate(COLOR_PROBE, SELS.map((s) => s[0]));
      res.forEach((r, i) => { if (r.missing) return c.check(`${scheme}: ${r.sel} found`, false, "not on page"); const ratio = contrastRatio(r.fg, r.bg); c.check(`${scheme}: ${r.sel} contrast ${ratio.toFixed(1)} >= ${SELS[i][1]}`, ratio >= SELS[i][1], ratio.toFixed(2)); });
      const bg = res[0].bg; lum[scheme] = bg[0] + bg[1] + bg[2];
      c.check(`${scheme}: the page follows the device`, scheme === "dark" ? lum.dark < 200 : lum.light > 600, "page bg " + bg);
      // the button on the page beats the device
      await o.page.evaluate((s) => document.documentElement.setAttribute("data-theme", s), scheme === "dark" ? "light" : "dark");
      const bg2 = (await o.page.evaluate(COLOR_PROBE, ["body"]))[0].bg; const l2 = bg2[0] + bg2[1] + bg2[2];
      c.check(`${scheme}: data-theme overrides the device`, scheme === "dark" ? l2 > 600 : l2 < 200, "bg " + bg2);
      await o.close();
    }
    // the same checks on the inner pages (phone width, both schemes)
    for (const p of ["games", "privacy", "contact"]) for (const scheme of ["light", "dark"]) {
      const o = await openPage(browser, pageUrl(base, p), { w: 390, scheme });
      const res = await o.page.evaluate(COLOR_PROBE, ["body", ".lead", ".kicker", ".note-line", ".tag", ".tw td", ".row p"]);
      res.forEach((r) => { if (r.missing) return; const ratio = contrastRatio(r.fg, r.bg); c.check(`${p} ${scheme}: ${r.sel} contrast ${ratio.toFixed(1)}`, ratio >= 4.5, ratio.toFixed(2)); });
      await o.close();
    }
  } },

  { id: "T05", name: "Keyboard: skip link, visible focus on everything, no trap, menu opens and closes by key", async run({ base, browser, c }) {
    for (const w of [1280, 390]) {
      const o = await openPage(browser, pageUrl(base, "index"), { w });
      const p = o.page;
      await p.keyboard.press("Tab");
      const first = await p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { cls: document.activeElement.className, top: r.top, visible: !!hit && !!hit.closest(".skip") }; });
      c.check(`${w}: first Tab lands on the skip link, on screen`, first.cls.includes("skip") && first.top >= 0, JSON.stringify(first));
      c.check(`${w}: the focused skip link is in front (nothing covers it)`, first.visible, JSON.stringify(first));
      await p.keyboard.press("Enter");
      const afterSkip = await p.evaluate(() => document.activeElement.id);
      c.check(`${w}: skip link moves focus to the main content`, afterSkip === "main", afterSkip);
      await p.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); });
      if (w < 900) {
        await p.focus("#menu"); await p.keyboard.press("Enter");
        c.check(`${w}: Enter opens the menu`, (await p.getAttribute("#menu", "aria-expanded")) === "true" && await p.isVisible("#nav"), "closed");
        await p.keyboard.press("Tab");
        c.check(`${w}: Tab goes into the opened menu`, await p.evaluate(() => !!document.activeElement.closest("#nav")), "outside");
        await p.keyboard.press("Escape");
        c.check(`${w}: Escape closes the menu and returns to the button`, (await p.getAttribute("#menu", "aria-expanded")) === "false" && (await p.evaluate(() => document.activeElement.id)) === "menu", "still open");
        await p.focus("#menu"); await p.keyboard.press("Enter");
      }
      // walk every stop
      await p.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); document.documentElement.style.scrollBehavior = "auto"; });
      if (w < 900) { // go back to the very first stop (the skip link): as many Shift+Tab as there are stops in front of the Menu button (skip link, the games bar, the name)
        const inFront = await p.evaluate(() => [...document.querySelectorAll("a[href], button")].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").indexOf(document.getElementById("menu")));
        await p.focus("#menu"); for (let i = 0; i < inFront; i++) await p.keyboard.press("Shift+Tab");
        const atTop = await p.evaluate(() => document.activeElement.className);
        c.check(`${w}: Shift+Tab from the Menu button goes back to the skip link first`, atTop.includes("skip"), atTop);
      }
      else { await p.goto(pageUrl(base, "index")); await p.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; }); }
      const total = await p.evaluate(() => [...document.querySelectorAll("a[href], button")].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").length);
      const expected = await p.evaluate(() => new Set([...document.querySelectorAll("a[href], button")].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !e.classList.contains("skip")).map((e) => e.tagName + (e.id || "") + (e.getAttribute("href") || e.textContent.trim().slice(0, 18)))).size);
      const wantKeys = await p.evaluate(() => [...new Set([...document.querySelectorAll("a[href], button")].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !e.classList.contains("skip")).map((e) => e.tagName + (e.id || "") + (e.getAttribute("href") || e.textContent.trim().slice(0, 18))))]);
      const seen = new Set(); let noRing = [], escaped = false;
      for (let i = 0; i < total + 3; i++) {
        await p.keyboard.press("Tab");
        await p.waitForTimeout(30);
        const s = await p.evaluate(() => {
          const e = document.activeElement; if (!e || e === document.body) return null;
          const t = (x) => { const cs = getComputedStyle(x); return (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none"; };
          const r = e.getBoundingClientRect();
          return { key: e.tagName + (e.id || "") + (e.getAttribute("href") || e.textContent.trim().slice(0, 18)), ring: t(e) || (e.closest(".card") && t(e.closest(".card"))), onscreen: r.bottom > 0 && r.top < innerHeight };
        });
        if (!s) { escaped = true; break; }
        seen.add(s.key); if (!s.ring) noRing.push(s.key); if (!s.onscreen) noRing.push("offscreen " + s.key);
      }
      c.check(`${w}: Tab reaches all ${expected} different stops (no trap); saw ${seen.size}`, seen.size >= expected, `saw ${seen.size} of ${expected}, never reached: ${wantKeys.filter((k) => !seen.has(k)).join(" , ")}; left the page: ${escaped}`);
      c.check(`${w}: every stop shows a visible focus ring`, noRing.length === 0, noRing.slice(0, 5).join(", "));
      await o.close();
    }
  } },

  { id: "T06", name: "Fits every width 320 to 1920, every page: no sideways scroll, nothing cut or overlapping, tap targets, last line not hidden", async run({ base, browser, c }) {
    for (const w of WIDTHS) for (const p of PAGES) {
      const o = await openPage(browser, pageUrl(base, p), { w, record: { allow404: p === "404" } });
      const bad = await o.page.evaluate(LAYOUT_PROBE, w);
      c.check(`${p} @${w}: layout clean`, bad.length === 0, bad.slice(0, 4).join(" ; "));
      if (w < 900) {
        const covered = await o.page.evaluate(() => { window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }); const t = document.querySelector(".tabbar"); if (!t || getComputedStyle(t).display === "none") return null; const last = [...document.querySelectorAll(".legalline p")].pop().getBoundingClientRect(); return last.bottom - t.getBoundingClientRect().top; });
        c.check(`${p} @${w}: the bottom bar does not hide the last line`, covered === null || covered <= 0, "overlap " + covered);
        await o.page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        await o.page.click("#menu"); await o.page.waitForTimeout(60);
        const open = await o.page.evaluate((W) => { const n = document.getElementById("nav"); const r = n.getBoundingClientRect(); return { right: r.right, iw: W, bottom: r.bottom, ih: innerHeight, links: [...n.querySelectorAll("a, button")].every((e) => e.getBoundingClientRect().height >= 43.5), sx: document.documentElement.scrollWidth }; }, w);
        c.check(`${p} @${w}: the opened menu fits the width and its items are tappable`, open.right <= open.iw + 1 && open.links && open.sx <= open.iw + 1, JSON.stringify(open));
        c.check(`${p} @${w}: the opened menu stays on the screen or scrolls`, open.bottom <= open.ih + 1, JSON.stringify(open));
      }
      await o.close();
    }
  } },

  { id: "T07", name: "Phones on their side, tablets, small laptops, wide screens: same rules", async run({ base, browser, c }) {
    const SIZES = [[568, 320], [667, 375], [740, 360], [812, 375], [844, 390], [896, 414], [932, 430], [768, 1024], [1024, 768], [1366, 768], [1536, 864], [1920, 1080], [2560, 1080]];
    for (const [w, h] of SIZES) for (const p of ["index", "games", "privacy", "contact"]) {
      const o = await openPage(browser, pageUrl(base, p), { w, h });
      const bad = await o.page.evaluate(LAYOUT_PROBE, w);
      c.check(`${p} @${w}x${h}: layout clean`, bad.length === 0, bad.slice(0, 4).join(" ; "));
      if (h <= 480) {
        const s = await o.page.evaluate(() => ({ tab: getComputedStyle(document.querySelector(".tabbar")).display, head: document.querySelector(".top").getBoundingClientRect().height, pos: getComputedStyle(document.querySelector(".top")).position, ih: innerHeight }));
        c.check(`${p} @${w}x${h}: sideways phone has no bottom bar and a top bar that scrolls away`, s.tab === "none" && s.pos === "relative" && s.head <= s.ih * 0.3, JSON.stringify(s));
        const btn = await o.page.evaluate(() => { const r = [...document.querySelectorAll(".btn.main")].map((x) => x.getBoundingClientRect()).find((q) => q.width > 0 && q.height > 0); return { ok: !!r }; });
        c.check(`${p} @${w}x${h}: a main button exists on the page`, btn.ok, "none");
      }
      await o.close();
    }
  } },

  { id: "T08", name: "Two designs switch exactly at 900 px (899 is the phone design, 900 is the laptop design)", async run({ base, browser, c }) {
    for (const p of PAGES.slice(0, 6)) {
      const o899 = await openPage(browser, pageUrl(base, p), { w: 899, h: 900 });
      const a = await o899.page.evaluate(() => ({ tab: getComputedStyle(document.querySelector(".tabbar")).display, menu: getComputedStyle(document.getElementById("menu")).display, nav: getComputedStyle(document.getElementById("nav")).display, six: document.querySelector(".six") ? getComputedStyle(document.querySelector(".six")).display : "n/a", top: getComputedStyle(document.querySelector(".top")).position }));
      c.check(`${p} @899: phone design (bottom bar, Menu button, closed list)`, a.tab === "flex" && a.menu !== "none" && a.nav === "none" && (a.six === "n/a" || a.six !== "none"), JSON.stringify(a));
      await o899.close();
      const o900 = await openPage(browser, pageUrl(base, p), { w: 900, h: 900 });
      const b = await o900.page.evaluate(() => ({ tab: getComputedStyle(document.querySelector(".tabbar")).display, menu: getComputedStyle(document.getElementById("menu")).display, nav: getComputedStyle(document.getElementById("nav")).display, six: document.querySelector(".six") ? getComputedStyle(document.querySelector(".six")).display : "n/a", dir: getComputedStyle(document.getElementById("nav")).flexDirection }));
      c.check(`${p} @900: laptop design (no bottom bar, no Menu button, links in a row)`, b.tab === "none" && b.menu === "none" && b.nav === "flex" && b.dir === "row" && (b.six === "n/a" || b.six !== "none"), JSON.stringify(b));
      await o900.close();
    }
    // between 900 and about 1200 the top bar is the tightest: links must stay on one line and not touch the name
    for (const w of [900, 960, 1024, 1100, 1180]) {
      const o = await openPage(browser, base + "/", { w, h: 900 });
      const t = await o.page.evaluate(() => { const links = [...document.querySelectorAll("nav.main a, nav.main .tbtn")].filter((e) => e.getClientRects().length); const br = document.querySelector(".brand").getBoundingClientRect(); const first = Math.min(...links.map((e) => e.getBoundingClientRect().left)); return { tall: Math.max(...links.map((e) => e.getBoundingClientRect().height)), head: document.querySelector(".top").getBoundingClientRect().height, gap: first - br.right, wrapW: document.querySelector(".top .wrap").scrollWidth - document.querySelector(".top .wrap").clientWidth, brandCut: document.querySelector(".brand").scrollWidth - document.querySelector(".brand").clientWidth }; });
      c.check(`top bar @${w}: one line, links clear of the name, nothing spills`, t.tall <= 56 && t.head <= 80 && t.gap >= 4 && t.wrapW <= 1 && t.brandCut <= 1, JSON.stringify(t));
      await o.close();
    }
  } },

  { id: "T09", name: "The words: required lines are there; no price, no big claim, no emoji, no customer names; short", async run({ root, c }) {
    const home = text(read(root, "index.html"));
    c.check("the owner's HR sentence is on the home page", home.includes(OWNER_LINE), "missing");
    c.check("the headline says what we do", home.includes("Which game will you use with your teams this week?"), "missing");
    c.check("data deletion: 'within 24 hours after the game ends'", home.includes("auto-deleted within 24 hours after the game ends"), "missing");
    c.check("the fairness line, word for word", home.includes("No one knows the next number: not the organizer, not the host, not even the software."), "missing");
    c.check("the tagline, word for word", home.includes("Every ticket on the participant\u2019s own phone, nothing to install. Each ticket is unique."), "missing");
    c.check("compliance: 'Designed to follow US privacy laws, EU GDPR and India\u2019s DPDP'", /Designed to follow US privacy laws, EU GDPR and India\u2019s DPDP/.test(home), "missing");
    c.check("close group: 'Your game is for the people you invite.'", home.includes("Your game is for the people you invite.") && home.includes("You decide who joins"), "missing");
    for (const n of ["Tambola", "Bingo", "Tic Tac Toe", "Snakes and Ladders", "Luck by Chance", "Lucky Draw"]) c.check(`home ${gameShown(n) ? "names" : "does not name (hidden)"} ${n}`, home.includes(n) === gameShown(n), "wrong");
    // the first screen carries the game picker twice (.choose on laptops, .six on phones; only one shows): count the page with the phone one, the longer, once
    const words = text(read(root, "index.html").replace(/<div class="choose">[\s\S]*?<\/ul><\/div>/, "")).split(/\s+/).length;
    c.check("home page is short (limit 950 words)", words <= 950, words + " words");
    const FORBID = [[/100\s?%/, "100%"], [/\bcompliant\b/i, "compliant"], [/\bcertified\b/i, "certified"], [/\bguarantee/i, "guarantee"], [/\bISO\b/, "ISO"], [/SOC ?2/i, "SOC 2"], [/bank-grade|military/i, "bank-grade"], [/\bsecure[ds]?\b|\bsecurely\b/i, "secure"], [/AI-powered|revolution|cutting-edge|seamless|world-class|best-in-class/i, "hype"], [/testimonial|trusted by|our customers include|case stud/i, "customers"], [/\bprivate\b/i, "the word private"], [/Live now/i, "status tag"], [/100% secure|most secure|played by (major|leading)|forever|tick two boxes|never hold or pay prize money|PDF of all details/i, "claim the owner forbids (suite rules 1.1)"], [/₹|\bRs\.? ?\d|US\$|\$ ?\d|\bUSD\b|\bINR\b/, "price outside the pricing page"], [/(?![©®™])\p{Extended_Pictographic}/u, "emoji"], [/\bsoon in\b|\bby (Q[1-4]|\w+ 20\d\d)\b|\blaunching\b/i, "date promise"], [/we are (fully )?(GDPR|DPDP|CCPA)[- ]compliant/i, "compliance claim"]];
    for (const f of listFiles(root)) { const t = text(read(root, f)); for (const [re, label] of FORBID) { if (f === "pricing.html" && label.startsWith("price")) continue; c.check(`${f}: no ${label}`, !re.test(t), (t.match(re) || [""])[0]); } c.check(`${f}: no test or old addresses in the source`, !/pages\.dev|corporate-home/.test(read(root, f)), "old address"); }
    // HOME 2.6.8 (owner answer A on D-16, 23 Dec 2026): the owner's mobile is shown only on the contact page, so the first screen gives the e-mail only
    c.check("the first screen shows the e-mail and no phone number", /<p class="hero-contact">[^<]*<!--email_off--><a href="mailto:hello@corporatetambola\.com">/.test(read(root, "index.html")) && !/<p class="hero-contact">(?:(?!<\/p>)[^])*tel:/.test(read(root, "index.html")), "phone on the first screen, or e-mail missing");
    const hr = text(read(root, "for-hr.html")), how = text(read(root, "how-it-works.html")), ct = text(read(root, "contact.html")), gm = text(read(root, "games.html"));
    c.check("for-hr page carries the owner's sentence", hr.includes(OWNER_LINE), "missing");
    c.check("how-it-works says player details are auto-deleted within 24 hours", how.includes("auto-deleted within 24 hours after the game ends"), "missing");
    c.check("contact page has the e-mail and the phone number", ct.includes("hello@corporatetambola.com") && ct.includes("(+91) 96503 97480"), "missing");
    c.check("games page names exactly the shown games (all six when nothing is hidden)", ["Tambola", "Bingo", "Tic Tac Toe", "Snakes and Ladders", "Luck by Chance", "Lucky Draw"].every((n) => gm.includes(n) === gameShown(n)), "wrong");
    c.check("the privacy page names the Grievance Officer and 7 days", /Grievance Officer/.test(text(read(root, "privacy.html"))) && /within 7 days/.test(text(read(root, "privacy.html"))), "missing");
    c.check("the privacy page has the billing sentence, word for word (suite rules v1.2)", text(read(root, "privacy.html")).includes("Billing records are kept as the law requires."), "missing");
  } },

  { id: "T10", name: "Page structure for assistive tools: one h1, heading order, lang, titles, landmarks, labels, no duplicate ids", async run({ base, browser, root, c }) {
    const titles = new Set();
    for (const p of PAGES) {
      const o = await openPage(browser, pageUrl(base, p), { w: 1280, record: { allow404: p === "404" } });
      const r = await o.page.evaluate(() => {
        const hs = [...document.querySelectorAll("h1,h2,h3,h4")].map((h) => +h.tagName[1]);
        let jump = false; for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i - 1] > 1) jump = true;
        const ids = [...document.querySelectorAll("[id]")].map((e) => e.id); const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
        const unnamed = [...document.querySelectorAll("a[href], button")].filter((e) => !(e.getAttribute("aria-label") || e.textContent.trim())).length;
        const imgs = [...document.querySelectorAll("svg[role=img]")].filter((s) => !s.getAttribute("aria-label")).length;
        const decor = [...document.querySelectorAll("svg:not([role=img])")].filter((s) => s.getAttribute("aria-hidden") !== "true").length;
        const ctl = document.getElementById("menu"); const target = ctl && document.getElementById(ctl.getAttribute("aria-controls"));
        return { h1: hs.filter((x) => x === 1).length, jump, dup, unnamed, imgs, decor, lang: document.documentElement.lang, title: document.title, desc: !!document.querySelector("meta[name=description][content]"), main: document.querySelectorAll("main").length, nav: document.querySelectorAll("nav[aria-label]").length, footer: document.querySelectorAll("footer").length, header: document.querySelectorAll("header").length, current: document.querySelectorAll("[aria-current=page]").length, barHome: !!document.querySelector(".cgb-home"), ctl: !!target, expanded: ctl && ctl.getAttribute("aria-expanded") };
      });
      c.check(`${p}: exactly one h1`, r.h1 === 1, r.h1);
      c.check(`${p}: headings do not skip a level`, !r.jump, "skip");
      c.check(`${p}: no duplicate ids`, r.dup.length === 0, r.dup.join());
      c.check(`${p}: every link and button has a name`, r.unnamed === 0, r.unnamed);
      c.check(`${p}: every picture has a text alternative, decoration is hidden`, r.imgs === 0 && r.decor === 0, `${r.imgs} unlabelled, ${r.decor} undeclared decoration`);
      c.check(`${p}: language, description, one main, a header, a nav and a footer`, r.lang === "en" && r.desc && r.main === 1 && r.header === 1 && r.nav >= 1 && r.footer === 1, JSON.stringify(r));
      c.check(`${p}: the Menu button points at the list`, r.ctl && r.expanded === "false", JSON.stringify(r));
      c.check(`${p}: the title is unique`, !titles.has(r.title) && /Corporate Games/.test(r.title), r.title); titles.add(r.title);
      // one mark for the one page you are on: the bar's Corporate Games mark on the front page, the site menu on the other pages (the bar says aria-current="true" there)
      // the shared bar marks BOTH of its own "Corporate Games" links on the front page (its top item and the first tile): a known quirk of the canonical bar copy, so the front page may have exactly 2, every other page in the menu exactly 1
      if (p === "index") c.check(`${p}: aria-current="page" only on the bar's two Corporate Games links`, r.current === 2, r.current + " marks");
      else if (!["404", "offline", "pricing", "changes", "terms"].includes(p)) c.check(`${p}: exactly one aria-current="page" on the page`, r.current === 1, r.current + " marks");
      else c.check(`${p}: at most one aria-current="page" on the page (it is not in the top menu)`, r.current <= 1, r.current + " marks");
      c.check(`${p}: the Corporate Games bar is on the page`, r.barHome, "no bar");
      await o.close();
    }
  } },

  { id: "T11", name: "Automatic accessibility scan (axe-core): no serious or critical problem, light and dark, phone and laptop", async run({ base, browser, c }) {
    const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
    for (const p of PAGES) for (const scheme of ["light", "dark"]) for (const w of [390, 1280]) {
      const o = await openPage(browser, pageUrl(base, p), { w, scheme, record: { allow404: p === "404" } });
      await o.page.evaluate(axeSrc);
      const res = await o.page.evaluate(async () => (await window.axe.run({ exclude: [[".mark139"]] }, { resultTypes: ["violations"] })).violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id + " x" + v.nodes.length + " " + (v.nodes[0] && v.nodes[0].target.join(" "))));
      c.check(`${p} ${scheme} ${w}: axe serious/critical = 0`, res.length === 0, res.join(" | "));
      if (scheme === "light" && w === 1280) {
        // "label in name" (WCAG 2.5.3): a link or button whose spoken name does not contain its visible words breaks voice control. axe only runs this rule when asked.
        const bad = await o.page.evaluate(() => [...document.querySelectorAll("a[aria-label], button[aria-label]")].filter((e) => !e.closest(".cgb")).filter((e) => { const strip = (t) => t.replace(/\s+/g, "").toLowerCase(); const v = strip((e.textContent || "").replace(/\u2192$/, "")); return v && !strip(e.getAttribute("aria-label") || "").includes(v); }).map((e) => e.getAttribute("aria-label") + " vs " + e.textContent.trim().slice(0, 30)));
        c.check(`${p}: every spoken name contains the visible words`, bad.length === 0, bad.join(" | "));
      }
      await o.close();
    }
  } },

  { id: "T12", name: "Works offline: pages open again without internet; unknown page shows the offline page", async run({ base, browser, root, c }) {
    // a "No" (or no answer yet) keeps no offline copy: no service worker, no saved files
    const n = await openPage(browser, base + "/", { w: 1280 });
    await n.page.waitForTimeout(1500);
    c.check("no offline copy before a Yes: no service worker and no saved files", await n.page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length === 0 && (await caches.keys()).length === 0), "offline copy stored without a Yes");
    await n.close();
    const o = await openPage(browser, base + "/", { w: 1280, extraInit: () => { try { localStorage.setItem("ctz-consent", JSON.stringify({ v: 1, comfort: true, on: "2026-11-20" })); } catch (e) { /* blocked */ } } });
    const p = o.page;
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const cacheName = (read(root, "sw.js").match(/const V = "([^"]+)"/) || [])[1];
    for (let i = 0; i < 75; i++) { const k = await p.evaluate(async (name) => ((await caches.keys()).includes(name) ? (await (await caches.open(name)).keys()).length : 0), cacheName); if (k >= 12) break; await p.waitForTimeout(200); } // poll: an async function given to waitForFunction counts as done at once
    await p.goto(base + "/games"); await p.waitForTimeout(300);
    await o.ctx.setOffline(true);
    await p.goto(base + "/games", { waitUntil: "load" });
    c.check("offline: the saved-copy helper (service worker) is in charge of the page", await p.evaluate(() => !!navigator.serviceWorker.controller), "no controller");
    c.check("offline: a visited page opens", (await p.textContent("h1")).includes(HID.size ? "Three games for your people" : "Six games for your people"), await p.title());
    await p.goto(base + "/privacy", { waitUntil: "load" });
    c.check("offline: a page that was saved at install opens", (await p.textContent("h1")).includes("What is kept"), await p.title());
    await p.goto(base + "/never-opened-page", { waitUntil: "load" }).catch(() => {});
    c.check("offline: an unknown page shows the offline page", (await p.textContent("h1")).includes("You are offline"), await p.title());
    await o.ctx.setOffline(false);
    await o.close();
  } },

  { id: "T13", name: "No tracking: every request stays on this site (but the console question), no cookies, a strict content policy", async run({ base, browser, root, headers, c }) {
    for (const f of listFiles(root)) {
      const html = read(root, f);
      const ext = [...html.matchAll(/<(?:script|img|iframe|link|source|video|audio)\b[^>]*(?:src|href)="(https?:)?\/\/[^"]*"/g)].filter((m) => !/rel="canonical"/.test(m[0]) && !/<link[^>]*rel="(?:canonical)"/.test(m[0]));
      const bad = ext.filter((m) => !/^<link[^>]*rel="canonical"/.test(m[0]));
      c.check(`${f}: no outside script, image, frame or style`, bad.length === 0, bad.map((m) => m[0].slice(0, 80)).join(" | "));
      c.check(`${f}: no inline script or style attribute (the policy forbids them; JSON-LD data blocks are not code)`, !/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>[^<]/.test(html) && !/\sstyle="/.test(html) && !/<style/.test(html), "inline code");
    }
    for (const p of PAGES) {
      const o = await openPage(browser, pageUrl(base, p), { w: 1280, record: { allow404: p === "404" }, consent: "ask" });
      await o.page.waitForTimeout(150);
      // 2.2.0: the one outside request is the console's plain "am I signed in?" question (T24 checks it in detail); nothing else leaves this site
      const off = o.events.requests.filter((u) => !u.startsWith(base) && !u.startsWith("data:") && u !== ME_URL);
      c.check(`${p}: every request is to this site (the one console question aside)`, off.length === 0, off.join(" | "));
      c.check(`${p}: at most one console question per page load`, o.events.requests.filter((u) => u === ME_URL).length <= 1, "more than one");
      c.check(`${p}: no cookie`, (await o.ctx.cookies()).length === 0 && (await o.page.evaluate(() => document.cookie)) === "", "cookie set");
      c.check(`${p}: nothing stored before you choose`, (await o.page.evaluate(() => localStorage.length + sessionStorage.length)) === 0, "storage used");
      await o.close();
    }
    const csp = headers["Content-Security-Policy"] || "";
    c.check("the content policy is strict (self only, no unsafe, no wildcard, no frames)", /default-src 'self'/.test(csp) && /script-src 'self'(;|$)/.test(csp) && !/unsafe-/.test(csp) && !/\*/.test(csp) && /frame-ancestors 'none'/.test(csp), csp);
    c.check("the content policy lets the page ask the console and no other site (connect-src: self + the console only)", /connect-src 'self' https:\/\/console\.corporatetambola\.com(;|$)/.test(csp), csp);
  } },

  { id: "T14", name: "Light/dark button works, is remembered on this device, and the page still works when storage is blocked", async run({ base, browser, c }) {
    const o = await openPage(browser, base + "/", { w: 1280, scheme: "light" });
    const p = o.page;
    const bg = async () => (await p.evaluate(COLOR_PROBE, ["body"]))[0].bg.reduce((a, b) => a + b, 0);
    const before = await bg();
    await p.click("nav [data-theme-toggle]");
    c.check("button: page turns dark", (await p.getAttribute("html", "data-theme")) === "dark" && (await bg()) < before - 300, "no change");
    await p.goto(base + "/games");
    c.check("choice is remembered on the next page", (await p.getAttribute("html", "data-theme")) === "dark", "forgot");
    await p.reload();
    c.check("choice survives a reload", (await p.getAttribute("html", "data-theme")) === "dark", "forgot");
    await p.click("nav [data-theme-toggle]");
    c.check("button: back to light", (await p.getAttribute("html", "data-theme")) === "light", "no change");
    await o.close();
    const b = await openPage(browser, base + "/", { w: 390, scheme: "dark", extraInit: () => { Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } }); } });
    c.check("storage blocked: the page still draws", (await b.page.textContent("h1")).includes("Which game"), "no h1");
    await b.page.click("#menu"); await b.page.click("[data-theme-toggle]");
    c.check("storage blocked: the button still works for this visit", (await b.page.getAttribute("html", "data-theme")) === "light", "no change");
    c.check("storage blocked: no error on the page", b.events.console.length === 0, b.events.console.join(" | "));
    await b.close();
  } },

  { id: "T15", name: "Nothing hides behind the sticky top bar: a heading you jump to sits below it (phone and laptop)", async run({ base, browser, c }) {
    for (const w of [390, 1280]) for (const id of ["games", "game-day", "data-deletion", "compliance"]) {
      const o = await openPage(browser, pageUrl(base, "index"), { w });
      await o.page.evaluate((x) => { document.documentElement.style.scrollBehavior = "auto"; location.hash = x; }, id);
      await o.page.waitForTimeout(150);
      const r = await o.page.evaluate((x) => { const bar = document.querySelector(".top").getBoundingClientRect(); const t = document.getElementById(x).getBoundingClientRect(); return { bar: Math.round(bar.bottom), h2: Math.round(t.top), y: Math.round(scrollY) }; }, id);
      c.check(`${w}: #${id} starts below the top bar`, r.y > 0 && r.h2 >= r.bar, JSON.stringify(r));
      await o.close();
    }
  } },
];

export const CASES = [...CASES_OLD, ...CASES_V2];
