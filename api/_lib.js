/* AURA Coffee Pass: shared helpers (files starting with "_" are not deployed as routes).
   Database: Neon Postgres (DATABASE_URL). Tables are created on first use.
   Secrets (Vercel env): APP_SECRET (signs every token), OWNER_KEY (owner password).
   Optional: RP_ID / ORIGIN to pin the passkey domain (defaults to the request host). */
import crypto from "node:crypto";

export const TZ = "Asia/Beirut";
export const PASS_DAYS = 365;
export const INVITE_MIN = 20;        // activation QR lives 20 minutes
export const UNLOCK_SEC = 180;       // Face ID unlock lasts 3 minutes
export const QR_SEC = 25;            // each coffee QR lives 25 seconds (card refreshes every ~10s)

/* ---------------- database ---------------- */
let _run, _ready;
export function setDb(fn) { _run = fn; _ready = null; }       // tests inject an in-memory Postgres
async function raw(text, params = []) {
  if (!_run) {
    if (!process.env.DATABASE_URL) throw Object.assign(new Error("DATABASE_URL is not set"), { status: 500 });
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    _run = (t, p) => sql.query(t, p);
  }
  return _run(text, params);
}
export async function q(text, params) { await ready(); return raw(text, params); }
async function ready() {
  if (!_ready) _ready = (async () => {
    const ddl = [
      `create table if not exists staff (id serial primary key, name text not null unique, role text not null default 'staff',
        pin_hash text not null, active boolean not null default true, fails int not null default 0, locked_until timestamptz,
        created_at timestamptz not null default now())`,
      `create table if not exists passes (id text primary key, name text not null, phone text not null unique,
        photo text, thumb text, status text not null default 'pending', price numeric not null default 10,
        sold_by text, note text, created_at timestamptz not null default now(), activated_at timestamptz,
        expires_at timestamptz not null, renewals int not null default 0)`,
      `create table if not exists credentials (id text primary key, pass_id text not null references passes(id) on delete cascade,
        public_key text not null, counter bigint not null default 0, transports text, device text,
        created_at timestamptz not null default now(), last_used timestamptz)`,
      `create table if not exists invites (token_hash text primary key, pass_id text not null references passes(id) on delete cascade,
        expires_at timestamptz not null, used_at timestamptz, made_by text)`,
      `create table if not exists redemptions (id bigserial primary key, pass_id text not null references passes(id) on delete cascade,
        day date not null, at timestamptz not null default now(), staff text, unique (pass_id, day))`,
      `create table if not exists scans (id bigserial primary key, at timestamptz not null default now(), pass_id text,
        staff text, ok boolean not null, reason text)`,
      `create index if not exists scans_at on scans (at)`,
      `create table if not exists used_qr (nonce text primary key, at timestamptz not null default now())`,
      `create table if not exists sales (id bigserial primary key, at timestamptz not null default now(), pass_id text,
        kind text not null, amount numeric not null, staff text)`,
      `create table if not exists settings (key text primary key, value jsonb not null)`,
      `create table if not exists login_fails (id bigserial primary key, k text not null, at timestamptz not null default now())`,
      `create index if not exists login_fails_k on login_fails (k, at)`,
    ];
    for (const s of ddl) await raw(s);
  })().catch(e => { _ready = null; throw e; });
  return _ready;
}

/* ---------------- settings ---------------- */
// Coffee window in Beirut time, as decimal hours: 8 = 8:00 AM, 23.5 = 11:30 PM (half-hour steps)
export const DEFAULTS = { openAt: 8, closeAt: 23.5, price: 10, currency: "USD" };
export async function settings() {
  const r = await q(`select value from settings where key = 'app'`);
  const s = { ...DEFAULTS, ...(r[0]?.value || {}) };
  return { ...s, open: s.openAt, close: s.closeAt };
}
// is the coffee window open right now (Beirut)?
export const nowDec = (now = beirut()) => now.hour + now.minute / 60;
export const isOpen = (s, now = beirut()) => nowDec(now) >= s.open && nowDec(now) < s.close;

/* ---------------- time (Beirut) ---------------- */
export function beirut(d = new Date()) {
  const o = {};
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(d).forEach(p => o[p.type] = p.value);
  return { day: `${o.year}-${o.month}-${o.day}`, hour: +o.hour % 24, minute: +o.minute };
}
export const hhmm = d => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(d));

/* ---------------- signing ---------------- */
function secret() {
  const s = process.env.APP_SECRET;
  if (!s || s.length < 24) throw Object.assign(new Error("APP_SECRET is not set (24+ characters)"), { status: 500 });
  return s;
}
const b64u = b => Buffer.from(b).toString("base64url");
const mac = (data, n = 32) => crypto.createHmac("sha256", secret()).update(data).digest().subarray(0, n);
export function sign(obj) { const p = b64u(JSON.stringify(obj)); return p + "." + b64u(mac(p)); }
export function verify(tok, type) {
  const [p, s] = String(tok || "").split(".");
  if (!p || !s) return null;
  const a = Buffer.from(s, "base64url"), b = mac(p);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  let o; try { o = JSON.parse(Buffer.from(p, "base64url").toString()); } catch { return null; }
  if (o.t !== type || !(o.exp > Date.now())) return null;
  return o;
}
// The coffee QR is kept tiny so it scans fast: A1.<pass>.<nonce>.<exp seconds>.<16-byte mac>
export function signQr(passId) {
  const body = `A1.${passId}.${b64u(crypto.randomBytes(6))}.${Math.floor(Date.now() / 1000) + QR_SEC}`;
  return body + "." + b64u(mac(body, 16));
}
export function readQr(str) {
  const parts = String(str || "").trim().split(".");
  if (parts.length !== 5 || parts[0] !== "A1") return { error: "not_aura" };
  const body = parts.slice(0, 4).join("."), a = Buffer.from(parts[4], "base64url"), b = mac(body, 16);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { error: "not_aura" };
  if (+parts[3] * 1000 < Date.now()) return { error: "qr_expired", passId: parts[1] };
  return { passId: parts[1], nonce: parts[2] };
}

export const rid = (n = 9) => b64u(crypto.randomBytes(n)).replace(/[-_]/g, "x");
export const sha = s => crypto.createHash("sha256").update(String(s)).digest("hex");

// PINs: scrypt with a per-PIN salt
export function hashPin(pin) {
  const salt = crypto.randomBytes(16);
  return salt.toString("hex") + ":" + crypto.scryptSync(String(pin), salt, 32).toString("hex");
}
export function checkPin(pin, stored) {
  const [salt, h] = String(stored).split(":");
  if (!salt || !h) return false;
  const x = crypto.scryptSync(String(pin), Buffer.from(salt, "hex"), 32);
  return crypto.timingSafeEqual(x, Buffer.from(h, "hex"));
}
export function sameSecret(a, b) {
  const h = s => crypto.createHash("sha256").update(String(s)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
}

/* ---------------- http ---------------- */
export function body(req) {
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  return b && typeof b === "object" ? b : {};
}
export function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(obj));
}
export const fail = (status, error, extra) => Object.assign(new Error(error), { status, extra });
export const clip = (v, n) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
export function cleanPhone(p) {
  let d = String(p || "").replace(/[^\d+]/g, "");
  if (d.startsWith("00")) d = "+" + d.slice(2);
  if (!d.startsWith("+")) { d = d.replace(/^0+/, ""); d = "+961" + d; }        // local Lebanese number
  const digits = d.slice(1).replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return "+" + digits;
}
export function cleanImage(s, max) {
  s = String(s || "");
  if (!/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(s) || s.length > max) return null;
  return s;
}

/* WebAuthn: the passkey belongs to this exact domain */
export function rp(req) {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  const rpID = process.env.RP_ID || host.replace(/:\d+$/, "");
  const local = /^(localhost|127\.0\.0\.1)$/.test(rpID);
  const origin = process.env.ORIGIN || `${local ? "http" : "https"}://${host}`;
  return { rpID, origin, rpName: "AURA Coffee Pass" };
}

export function handler(actions) {
  return async (req, res) => {
    if (req.method !== "POST") return send(res, 405, { error: "method" });
    const b = body(req);
    const fn = actions[b.action];
    if (!fn) return send(res, 400, { error: "unknown_action" });
    try { send(res, 200, await fn(b, req)); }
    catch (e) {
      if (e.status && e.status < 500) return send(res, e.status, { error: e.message, ...(e.extra || {}) });
      console.error(e);
      send(res, e.status || 500, { error: e.status ? e.message : "server" });
    }
  };
}
