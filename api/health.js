/* GET /api/health → is the app configured and can it reach the database? (no data exposed) */
import { q, settings, beirut } from "./_lib.js";
export default async function health(req, res) {
  const out = { ok: false, db: false, secret: !!(process.env.APP_SECRET && process.env.APP_SECRET.length >= 24),
    owner: !!(process.env.OWNER_KEY && process.env.OWNER_KEY.length >= 10), rpId: process.env.RP_ID || null, beirut: beirut() };
  try { await q("select 1"); out.db = true; const s = await settings(); out.hours = `${s.open}-${s.close}`; } catch (e) { out.dbError = String(e.message).slice(0, 80); }
  out.ok = out.db && out.secret && out.owner;
  res.statusCode = out.ok ? 200 : 503;
  res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(out));
}
