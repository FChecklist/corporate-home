// HOME 2.6.5 (CHG-HOME-20261223-001, 23 Dec 2026): runs the shared Corporate Games bar (gamesbar.js) in a tiny pretend page, with no browser,
// and returns what a visitor would really get: every link the bar draws (game id, address, words, aria-label) and every word it shows.
// Why: the canonical bar v6 builds its console addresses while the page runs (consoleUrl), so reading the file's text alone cannot tell
// where a link goes. This runs the very same file the site ships and reads the result. Plain Node (node:vm), no packages.
import vm from "node:vm";

/** one pretend element: just enough of the page's element API for gamesbar.js */
class El {
  /** @param {string} tag */
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = {}; this.children = []; this.parentNode = null; this.className = ""; this.text = ""; this.hidden = false; this.id = ""; this.type = ""; this.rel = ""; this.href = ""; this.nodeType = 1;
    const self = this; this.classList = { add: (c) => { self.className = (self.className + " " + c).trim(); }, remove: (c) => { self.className = self.className.split(" ").filter((x) => x !== c).join(" "); }, toggle: (c, on) => { if (on) self.classList.add(c); else self.classList.remove(c); } }; }
  set textContent(t) { this.text = t == null ? "" : String(t); this.children = []; }
  get textContent() { return [this.text, ...this.children.map((k) => k.textContent)].join(" "); } // a space between parts, so words never run together (the checks look for whole words)
  set innerHTML(h) { const k = new El("svg"); k.attrs.html = String(h); this.children = [k]; k.parentNode = this; }
  get firstElementChild() { return this.children[0] || null; }
  get firstChild() { return this.children[0] || null; }
  appendChild(k) { k.parentNode = this; this.children.push(k); return k; }
  insertBefore(k, ref) { k.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(k); else this.children.splice(i, 0, k); return k; }
  insertAdjacentElement(where, k) { const p = this.parentNode; if (p) { const i = p.children.indexOf(this); k.parentNode = p; p.children.splice(i + 1, 0, k); } return k; }
  setAttribute(n, v) { this.attrs[n] = String(v); if (n === "href") this.href = String(v); }
  getAttribute(n) { return n === "href" ? this.href || null : n in this.attrs ? this.attrs[n] : null; }
  addEventListener() { /* nothing is clicked here */ }
  contains(k) { for (let e = k; e; e = e.parentNode) if (e === this) return true; return false; }
  focus() { /* no focus in a pretend page */ }
  querySelector() { return null; }
  /** @returns {El[]} this element and everything inside it */
  all() { return [this, ...this.children.flatMap((k) => (k.nodeType === 1 ? k.all() : []))]; }
}
class TextNode { constructor(t) { this.nodeType = 3; this.text = String(t); this.parentNode = null; } get textContent() { return this.text; } }

/**
 * Run the bar as it runs on a page.
 * @param {string} src the text of gamesbar.js
 * @param {{ game?: string, host?: string, path?: string }} [o] data-game of the script tag (home on this site), the page address
 * @returns {{ bar: El | null, links: { game: string | null, href: string, words: string, aria: string | null, cls: string }[], rowGames: string[], words: string }}
 */
export function renderBar(src, o = {}) {
  const game = o.game === undefined ? "home" : o.game;
  const head = new El("head"), body = new El("body");
  const skip = new El("a"); skip.className = "skip"; skip.setAttribute("href", "#main"); skip.textContent = "Skip to the content"; body.appendChild(skip);
  const document = {
    head, body, readyState: "complete",
    currentScript: { getAttribute: (n) => (n === "data-game" ? game : null) },
    createElement: (t) => new El(t), createElementNS: (_ns, t) => new El(t), createTextNode: (t) => new TextNode(t),
    // the page already loads /gamesbar.css (the build adds the tag), so the bar adds no second one; ".cgb" is looked up only in the body
    querySelector: (q) => (/gamesbar\.css/.test(q) ? {} : body.all().find((e) => q === ".cgb" && /(^|\s)cgb(\s|$)/.test(e.className)) || null),
    addEventListener: () => {},
  };
  const location = { hostname: o.host || "home.corporatetambola.com", pathname: o.path || "/" };
  vm.runInNewContext(src, { document, location, URL, String, window: {} }, { timeout: 2000 });
  const bar = body.all().find((e) => /(^|\s)cgb(\s|$)/.test(e.className)) || null;
  const els = bar ? bar.all() : [];
  const links = els.filter((e) => e.tagName === "A").map((a) => ({ game: a.getAttribute("data-game"), href: a.href, words: a.textContent.replace(/\s+/g, " ").trim(), aria: a.getAttribute("aria-label"), cls: a.className }));
  const rowGames = els.filter((e) => e.tagName === "A" && /(^|\s)cgb-game(\s|$)/.test(e.className)).map((a) => String(a.getAttribute("data-game")));
  // the words in page order, then every aria-label (what a screen reader says)
  const words = ((bar ? bar.textContent : "") + " . " + els.map((e) => e.attrs["aria-label"] || "").filter(Boolean).join(" . ")).replace(/\s+/g, " ");
  return { bar, links, rowGames, words };
}
