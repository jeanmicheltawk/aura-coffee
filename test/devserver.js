/* Local preview: node test/devserver.js → http://localhost:3000 (in-memory database, coffee window open all day) */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
process.env.APP_SECRET ||= "dev-secret-dev-secret-dev-secret";
process.env.OWNER_KEY ||= "owner-pass-123";
const lib = await import("../api/_lib.js");
const pg = new PGlite(); lib.setDb(async (t, p) => (await pg.query(t, p)).rows);
await pg.query(`select 1`);
const routes = { "/api/member": (await import("../api/member.js")).default, "/api/staff": (await import("../api/staff.js")).default };
const root = path.resolve("public"), types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/manifest+json" };
http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x");
  if (routes[u.pathname]) {
    let b = ""; for await (const c of req) b += c;
    req.body = b; res.status = c => (res.statusCode = c, res);
    return routes[u.pathname](req, res);
  }
  let f = path.join(root, decodeURIComponent(u.pathname));
  if (!f.startsWith(root)) return res.end();
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end("not found"); }
  res.setHeader("Content-Type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log("AURA Coffee dev on http://localhost:" + (process.env.PORT || 3000)));
