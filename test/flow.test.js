/* End-to-end test: real Postgres (PGlite, in memory) + a software passkey "phone".
   Run: npm test */
import { PGlite } from "@electric-sql/pglite";
import { Encoder } from "cbor-x";
const enc = new Encoder({ useRecords: false, tagUint8Array: false, mapsAsObjects: false });
const encode = v => enc.encode(v);
import crypto from "node:crypto";
import assert from "node:assert/strict";

process.env.APP_SECRET = "test-secret-test-secret-123456";
process.env.OWNER_KEY = "test-owner-pw";
const lib = await import("../api/_lib.js");
const member = (await import("../api/member.js")).default;
const staff = (await import("../api/staff.js")).default;

const pg = new PGlite();
lib.setDb(async (t, p) => (await pg.query(t, p)).rows);

const HOST = "localhost:3000", ORIGIN = "http://localhost:3000";
async function call(h, payload) {
  const req = { method: "POST", body: payload, headers: { host: HOST, "user-agent": "Mozilla/5.0 (iPhone)" } };
  let out = {}; const res = { statusCode: 0, setHeader() {}, end(s) { out = JSON.parse(s); } };
  await h(req, res);
  return { status: res.statusCode, ...out };
}
const M = a => call(member, a), S = a => call(staff, a);

/* ---- a fake phone with a platform passkey ---- */
class Phone {
  constructor() { this.keys = new Map(); }
  rpHash() { return crypto.createHash("sha256").update("localhost").digest(); }
  clientData(type, challenge) { return Buffer.from(JSON.stringify({ type, challenge, origin: ORIGIN, crossOrigin: false })); }
  create(opts) {
    const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
    const jwk = publicKey.export({ format: "jwk" });
    const id = crypto.randomBytes(16);
    const cose = new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, "base64url")], [-3, Buffer.from(jwk.y, "base64url")]]);
    const authData = Buffer.concat([this.rpHash(), Buffer.from([0x45]), Buffer.alloc(4), Buffer.alloc(16),
      Buffer.from([0, id.length]), id, encode(cose)]);
    const att = encode(new Map([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]]));
    this.keys.set(id.toString("base64url"), { privateKey, counter: 0 });
    const cd = this.clientData("webauthn.create", opts.challenge);
    return { id: id.toString("base64url"), rawId: id.toString("base64url"), type: "public-key", clientExtensionResults: {},
      response: { clientDataJSON: cd.toString("base64url"), attestationObject: att.toString("base64url"), transports: ["internal"] } };
  }
  get(opts, which) {
    const [id, k] = which ? [which, this.keys.get(which)] : [...this.keys][0];
    k.counter++;
    const ctr = Buffer.alloc(4); ctr.writeUInt32BE(k.counter);
    const authData = Buffer.concat([this.rpHash(), Buffer.from([0x05]), ctr]);
    const cd = this.clientData("webauthn.get", opts.challenge);
    const sig = crypto.sign("sha256", Buffer.concat([authData, crypto.createHash("sha256").update(cd).digest()]), k.privateKey);
    return { id, rawId: id, type: "public-key", clientExtensionResults: {},
      response: { clientDataJSON: cd.toString("base64url"), authenticatorData: authData.toString("base64url"), signature: sig.toString("base64url") } };
  }
}
async function activate(phone, url) {
  const token = url.split("#join=")[1];
  const inv = await M({ action: "invite", token });
  assert.equal(inv.status, 200, JSON.stringify(inv));
  return M({ action: "register", token, ch: inv.ch, response: phone.create(inv.options) });
}
async function unlock(phone) {
  const o = await M({ action: "authOptions" });
  return M({ action: "unlock", ch: o.ch, response: phone.get(o.options) });
}
const IMG = "data:image/jpeg;base64," + Buffer.alloc(300).toString("base64");
let pass = 0; const ok = m => { pass++; console.log("  ✓ " + m); };

/* force the coffee window open for the test, whatever the real Beirut time is */
const openAllDay = async owner => S({ action: "saveSettings", session: owner, settings: { open: 0, close: 24, price: 10 } });

/* ================= tests ================= */
console.log("AURA Coffee Pass · flow test");

assert.equal((await S({ action: "login", ownerKey: "nope" })).status, 401); ok("owner wrong password refused");
const owner = (await S({ action: "login", ownerKey: "test-owner-pw" })).session; assert.ok(owner); ok("owner logs in");
await openAllDay(owner);

assert.equal((await S({ action: "staffSave", session: owner, name: "Rita", pin: "12" })).status, 400); ok("short PIN refused");
assert.equal((await S({ action: "staffSave", session: owner, name: "Rita", pin: "246810" })).status, 200); ok("owner adds barista Rita");
assert.deepEqual((await S({ action: "names" })).names, ["Rita"]);
assert.equal((await S({ action: "login", name: "Rita", pin: "000000" })).status, 401); ok("wrong PIN refused");
const rita = (await S({ action: "login", name: "Rita", pin: "246810" })).session; assert.ok(rita); ok("Rita logs in with PIN");
assert.equal((await S({ action: "stats", session: rita })).status, 403); ok("barista can't see owner stats");

// sell a pass
assert.equal((await S({ action: "sell", session: rita, name: "Karim Haddad", phone: "03 123 456", photo: IMG })).status, 400); ok("photo is required");
const sold = await S({ action: "sell", session: rita, name: "Karim Haddad", phone: "03 123 456", photo: IMG, thumb: IMG });
assert.equal(sold.status, 200, JSON.stringify(sold)); ok("Rita sells Karim a pass ($10 cash)");
assert.equal((await S({ action: "sell", session: rita, name: "Karim again", phone: "+961 3 123456", photo: IMG, thumb: IMG })).error, "phone_has_pass"); ok("one pass per phone number (+961 normalised)");

// activate on Karim's phone
const karim = new Phone();
const act = await activate(karim, sold.invite.url);
assert.equal(act.status, 200, JSON.stringify(act)); assert.equal(act.card.status, "active"); ok("Karim activates with Face ID (passkey verified)");
const friend = new Phone();
const reuse = await activate(friend, sold.invite.url).catch(e => e);
assert.ok(reuse.status === 410 || reuse.code, "invite reuse must fail"); ok("activation QR can't be used twice (friend's phone refused)");

// unlock + QR
const u = await unlock(karim);
assert.equal(u.status, 200, JSON.stringify(u)); assert.equal(u.card.name, "Karim Haddad"); ok("Karim unlocks his card with Face ID");
const q1 = await M({ action: "qr", unlock: u.unlock }); assert.ok(q1.qr); ok("card shows a live QR");
const fake = await M({ action: "unlock", ...(await (async () => { const o = await M({ action: "authOptions" }); const f = new Phone(); f.create({ challenge: "x" }); return { ch: o.ch, response: f.get(o.options) }; })()) });
assert.equal(fake.status, 404); ok("a phone without the passkey can't open the card");

// scan
const forged = q1.qr.slice(0, -3) + "AAA";
assert.equal((await S({ action: "scan", session: rita, qr: forged })).reason, "not_aura"); ok("forged QR refused");
const s1 = await S({ action: "scan", session: rita, qr: q1.qr });
assert.equal(s1.ok, true, JSON.stringify(s1)); assert.equal(s1.member.name, "Karim Haddad"); assert.ok(s1.member.photo); ok("scan → ✓ green with Karim's photo");
const s2 = await S({ action: "scan", session: rita, qr: q1.qr });
assert.equal(s2.ok, false); assert.equal(s2.reason, "qr_used"); ok("same QR (screenshot) refused");
const q2 = await M({ action: "qr", unlock: u.unlock });
assert.equal(q2.qr, null); assert.ok(q2.card.usedToday); ok("card switches to 'enjoyed today', no new QR");
const forcedQr = lib.signQr(u.card.id);
const s3 = await S({ action: "scan", session: rita, qr: forcedQr });
assert.equal(s3.reason, "used_today"); assert.ok(s3.usedAt); ok("second coffee same day refused, shows the time of the first");

// expired QR
const old = Date.now; Date.now = () => old() - 60000; const stale = lib.signQr(u.card.id); Date.now = old;
assert.equal((await S({ action: "scan", session: rita, qr: stale })).reason, "qr_expired"); ok("QR older than 25s refused");

// hours
await S({ action: "saveSettings", session: owner, settings: { open: 8, close: 23.5, price: 10 } });
const bt = lib.beirut(), h = bt.hour + bt.minute / 60;
const sold2 = await S({ action: "sell", session: rita, name: "Maya", phone: "71 999 888", photo: IMG, thumb: IMG });
const maya = new Phone(); await activate(maya, sold2.invite.url);
const mu = await unlock(maya);
const hs = await S({ action: "scan", session: rita, qr: lib.signQr(mu.card.id) });
if (h >= 8 && h < 23.5) assert.equal(hs.ok, true); else assert.equal(hs.reason, "outside_hours");
ok(`8:00 AM–11:30 PM Beirut rule (now ${bt.hour}:${String(bt.minute).padStart(2, "0")} → ${hs.ok ? "served" : hs.reason})`);
const st0 = (await S({ action: "getSettings", session: owner })).settings;
assert.equal(st0.open, 8); assert.equal(st0.close, 23.5); ok("settings store half hours (8 → 23.5)");
assert.equal((await M({ action: "info" })).close, 23.5); ok("public hours for the card intro");
await openAllDay(owner);

// suspend
await S({ action: "setStatus", session: owner, id: mu.card.id, status: "suspended" });
assert.equal((await S({ action: "scan", session: rita, qr: lib.signQr(mu.card.id) })).reason, "suspended"); ok("owner suspends a pass → refused");
await S({ action: "setStatus", session: owner, id: mu.card.id, status: "active" });

// lost phone → relink
const rl = await S({ action: "relink", session: rita, id: u.card.id }); assert.ok(rl.invite.url);
const oldQr = await M({ action: "qr", unlock: u.unlock }); assert.equal(oldQr.error, "card_moved"); ok("re-link: old phone stops working instantly");
const newPhone = new Phone(); const re = await activate(newPhone, rl.invite.url); assert.equal(re.status, 200);
assert.equal((await unlock(karim)).status, 404); assert.equal((await unlock(newPhone)).status, 200); ok("new phone works, old phone's passkey is dead");

// expired pass + renew
await pg.query(`update passes set expires_at = now() - interval '1 day' where id = $1`, [mu.card.id]);
assert.equal((await S({ action: "scan", session: rita, qr: lib.signQr(mu.card.id) })).reason, "expired"); ok("pass after 1 year refused");
const rn = await S({ action: "renew", session: rita, id: mu.card.id }); assert.ok(new Date(rn.expires) > new Date()); ok("renew for another year");

// owner panel
const st = await S({ action: "stats", session: owner });
assert.equal(st.cash.total, 30); assert.equal(st.members.active, 2); ok(`stats: ${st.members.active} active, $${st.cash.total} cash, ${st.served.today} served today, ${st.refusedWeek} refused`);
const lg = await S({ action: "log", session: owner }); assert.ok(lg.log.some(x => !x.ok)); ok("log keeps refused scans");
const mem = await S({ action: "member", session: owner, id: u.card.id }); assert.equal(mem.member.visits, 1); assert.equal(mem.device.kind, "iPhone"); ok("member detail: visits + linked device");
const sr = await S({ action: "search", session: rita, q: "kar" }); assert.equal(sr.members.length, 1); ok("search by name");

// PIN lockout
for (let i = 0; i < 5; i++) await S({ action: "login", name: "Rita", pin: "111111" });
assert.equal((await S({ action: "login", name: "Rita", pin: "246810" })).status, 429); ok("5 wrong PINs lock the account for 15 min");

for (let i = 0; i < 5; i++) await S({ action: "login", ownerKey: "guess" + i });
assert.equal((await S({ action: "login", ownerKey: "test-owner-pw" })).status, 429); ok("5 wrong owner passwords lock owner login for 15 min");
console.log(`\n${pass} checks passed`);
