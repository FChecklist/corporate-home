// CORP_TAMBOLA home 2.6.18 (CHG-HOME-20261228-003, 28 Dec 2026). The Moneypenny Help chat on the home site, behind ONE switch.
// HOME_CHAT below is that switch: true = on, false = off (the site is published exactly as without the chat).
// Switched ON 28 Dec 2026 (owner: "A: home first"), once the chat's help list agreed with the Terms (checked again against Moneypenny 0.5.15).
// The environment variable HOME_CHAT (1 or 0) overrides it, for the tests only.
export const HOME_CHAT = true;
export const chatOn = (env = process.env) => (env.HOME_CHAT === "1" ? true : env.HOME_CHAT === "0" ? false : HOME_CHAT);

export const CHAT_HOST = "https://moneypenny.corporatetambola.com";
export const CHAT_SRC = CHAT_HOST + "/mpc/mpc-embed.js";
export const CHAT_TAG = `<script src="${CHAT_SRC}" data-site="home" data-role="visitor" data-ask="/contact" defer></script>`;

/** the content policy without the one chat host, so the older "this site only" checks still hold for everything else */
export const withoutChatHost = (text, on = chatOn()) => (on ? text.split(" " + CHAT_HOST).join("") : text);

/** adds the one host to script-src, style-src and connect-src, and to nothing else */
export function addChatToHeaders(headers) {
  let out = headers;
  for (const name of ["script-src", "style-src", "connect-src"]) {
    const re = new RegExp("(Content-Security-Policy:[^\\n]*?\\b" + name + " [^;\\n]*)");
    if (!re.test(out)) throw new Error("_headers has no " + name);
    out = out.replace(re, "$1 " + CHAT_HOST);
  }
  return out;
}

// the sentence that stops being true once the chat loads, on /privacy and /terms 5.3
export const OLD_SENDS = "Its own code sends nothing anywhere, except one plain question";
export const NEW_SENDS = "Apart from loading the Help chat files, its own code sends nothing anywhere, except one plain question";
const OLD_PUSH = "Apart from the question to your console described below,";
const NEW_PUSH = "Apart from the question to your console and the Help chat files, both described below,";
export const CHAT_WORDS = '<p><b>Help chat.</b> This website has a Help chat, opened with the Help button. Its files load from moneypenny.corporatetambola.com when a page opens, and the company that hosts that address keeps ordinary records of requests. Words typed into the Help chat stay on the device. Nothing typed is recorded or stored. No AI is used. &ldquo;Ask a person&rdquo; leads to the <a href="/contact">contact page</a>.</p>';
// the Help button sits above the bottom bar on a phone, and under the cookie question so its two buttons stay free
export const CHAT_CSS = "\n/* Help chat button (tools/chat-flag.mjs) */\nhtml .mpc .mpc-fab{z-index:60}\n@media (max-width:899.98px) and (min-height:480.02px){html .mpc .mpc-fab{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}\n";

/** one page of the built site with the chat on */
export function addChatToHtml(html, file) {
  let s = html;
  if (file === "privacy.html" || file === "terms.html") {
    const paragraph = /<p>This website uses no advertising cookies[\s\S]*?<\/p>/;
    const found = s.match(paragraph);
    if (!found || !found[0].includes(OLD_SENDS)) throw new Error(file + ": the sentence the Help chat changes is not there");
    s = s.replace(paragraph, () => found[0].replace(OLD_SENDS, NEW_SENDS) + CHAT_WORDS).replace(OLD_PUSH, NEW_PUSH);
  }
  if (file === "offline.html") return s; // without internet there is nothing to load
  if (!s.includes("</body>")) throw new Error(file + " has no </body>");
  return s.replace("</body>", () => CHAT_TAG + "\n</body>");
}

// the site names Moneypenny only as "Moneypenny Credits"; the one exception, with the chat on, is the address its files load from
export const withoutChatName = (text, on = chatOn()) => (on ? text.split(new URL(CHAT_HOST).host).join(" ") : text);
