// The test server must close even when a browser still holds a connection that never sent a whole request.
// After a failed check a page can be left open; Node stops its own header timeouts once close() is called,
// so without closeAllConnections() the close never finishes and the job hangs until CI cancels it.
// Run: node tests/server-close.mjs
import { connect } from "node:net";
import { fileURLToPath } from "node:url";
import { startServer } from "./lib.mjs";

const srv = await startServer(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(new URL(srv.base).port);
const open = (text) => new Promise((ok) => { const s = connect(port, "127.0.0.1", () => { if (text) s.write(text); ok(s); }); s.on("error", () => {}); });
const sockets = [await open(""), await open("GET / HTTP/1.1\r\nHost: x\r\n")]; // one silent, one half-sent
await new Promise((r) => setTimeout(r, 200));
const late = setTimeout(() => { console.log("FAIL the test server did not close within 10 s while connections were open"); process.exit(1); }, 10_000);
await srv.close();
clearTimeout(late);
for (const s of sockets) s.destroy();
console.log("PASS the test server closes with open connections");
