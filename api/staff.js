/* Staff + owner side. Staff: sell a pass, scan a coffee, find a member, re-link a lost phone.
   Owner (password = env OWNER_KEY): everything, plus staff accounts, settings, cash, full log. */
import {
  q, handler, fail, sign, verify, readQr, rid, sha, hashPin, checkPin, sameSecret, clip, cleanPhone, cleanImage,
  beirut, hhmm, settings, isOpen, DEFAULTS, PASS_DAYS, INVITE_MIN,
} from "./_lib.js";

const SESSION_H = 12;

function session(b, ownerOnly) {
  const s = verify(b.session, "s");
  if (!s) throw fail(401, "login");
  if (ownerOnly && s.role !== "owner") throw fail(403, "owner_only");
  return s;
}
async function makeInvite(passId, by, req) {
  const token = rid(18);
  await q(`update invites set expires_at = now() where pass_id = $1 and used_at is null`, [passId]);   // older links die
  await q(`insert into invites (token_hash, pass_id, expires_at, made_by) values ($1,$2, now() + ($3 || ' minutes')::interval, $4)`,
    [sha(token), passId, String(INVITE_MIN), by]);
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "");
  const proto = /^(localhost|127\.)/.test(host) ? "http" : "https";
  return { url: `${proto}://${host}/#join=${token}`, minutes: INVITE_MIN };
}
const memberRow = p => ({
  id: p.id, name: p.name, phone: p.phone, thumb: p.thumb, status: p.status,
  expires: p.expires_at, expired: new Date(p.expires_at) < new Date(), created: p.created_at,
  activated: p.activated_at, phoneLinked: !!p.linked, visits: p.visits ?? undefined, soldBy: p.sold_by, note: p.note,
});

export default handler({
  /* names for the login screen (no PINs, no roles) */
  async names() {
    const r = await q(`select name from staff where active order by name`);
    return { names: r.map(x => x.name) };
  },

  async login({ name, pin, ownerKey }, req) {
    if (ownerKey !== undefined) {
      const key = process.env.OWNER_KEY;
      if (!key || key.length < 6) throw fail(500, "OWNER_KEY is not set in Vercel");
      // Lockouts live in the database so they hold across every server instance:
      // 5 wrong tries from one device/network → 15 min; 20 wrong tries from anywhere in 1 hour → 1 hour.
      const ip = String(req.headers["x-forwarded-for"] || "x").split(",")[0].trim();
      const k = "owner:" + sha(ip).slice(0, 24);
      const lock = await q(`select
          (select count(*)::int from login_fails where k = $1 and at > now() - interval '15 minutes') as mine,
          (select count(*)::int from login_fails where k like 'owner:%' and at > now() - interval '1 hour') as all_`, [k]);
      if (lock[0].mine >= 5 || lock[0].all_ >= 20) throw fail(429, "too_many_tries");
      if (!sameSecret(ownerKey, key)) {
        await q(`insert into login_fails (k) values ($1)`, [k]);
        throw fail(401, "wrong_password");
      }
      await q(`delete from login_fails where k = $1 or at < now() - interval '1 day'`, [k]);
      return { session: sign({ t: "s", sid: 0, role: "owner", name: "Owner", exp: Date.now() + SESSION_H * 3600e3 }), role: "owner", name: "Owner" };
    }
    const r = await q(`select * from staff where name = $1 and active`, [clip(name, 40)]);
    const s = r[0];
    if (!s) throw fail(401, "wrong_pin");
    if (s.locked_until && new Date(s.locked_until) > new Date()) throw fail(429, "too_many_tries");
    if (!checkPin(String(pin || ""), s.pin_hash)) {
      await q(`update staff set locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' else locked_until end,
        fails = case when fails + 1 >= 5 then 0 else fails + 1 end where id = $1`, [s.id]);
      throw fail(401, "wrong_pin");
    }
    await q(`update staff set fails = 0, locked_until = null where id = $1`, [s.id]);
    return { session: sign({ t: "s", sid: s.id, role: s.role, name: s.name, exp: Date.now() + SESSION_H * 3600e3 }), role: s.role, name: s.name };
  },

  /* ---------- the counter ---------- */
  async sell(b, req) {
    const s = session(b);
    const name = clip(b.name, 60), phone = cleanPhone(b.phone);
    const photo = cleanImage(b.photo, 160000), thumb = cleanImage(b.thumb, 24000);
    if (name.length < 2) throw fail(400, "name");
    if (!phone) throw fail(400, "phone");
    if (!photo || !thumb) throw fail(400, "photo");
    const ex = await q(`select id, name, expires_at from passes where phone = $1`, [phone]);
    if (ex.length) throw fail(409, "phone_has_pass", { member: { id: ex[0].id, name: ex[0].name, expires: ex[0].expires_at } });
    const set = await settings(), id = rid(7);
    await q(`insert into passes (id, name, phone, photo, thumb, price, sold_by, expires_at)
      values ($1,$2,$3,$4,$5,$6,$7, now() + ($8 || ' days')::interval)`, [id, name, phone, photo, thumb, set.price, s.name, String(PASS_DAYS)]);
    await q(`insert into sales (pass_id, kind, amount, staff) values ($1,'new',$2,$3)`, [id, set.price, s.name]);
    return { id, name, invite: await makeInvite(id, s.name, req) };
  },

  async scan(b) {
    const s = session(b);
    const r = readQr(b.qr);
    const log = (ok, reason, pid) => q(`insert into scans (pass_id, staff, ok, reason) values ($1,$2,$3,$4)`, [pid || null, s.name, ok, reason]);
    const who = async pid => (await q(`select id, name, photo, status, expires_at from passes where id = $1`, [pid]))[0];
    if (r.error) {
      const p = r.passId ? await who(r.passId) : null;
      await log(false, r.error, p?.id);
      return { ok: false, reason: r.error, member: p ? { name: p.name, photo: p.photo } : null };
    }
    const p = await who(r.passId);
    if (!p) { await log(false, "no_pass"); return { ok: false, reason: "no_pass" }; }
    const m = { id: p.id, name: p.name, photo: p.photo, expires: p.expires_at };
    const refuse = async reason => { await log(false, reason, p.id); return { ok: false, reason, member: m }; };
    if (p.status === "suspended") return refuse("suspended");
    if (p.status !== "active") return refuse("not_active");
    if (new Date(p.expires_at) < new Date()) return refuse("expired");
    const set = await settings(), now = beirut();
    if (!isOpen(set, now)) return { ...(await refuse("outside_hours")), open: set.open, close: set.close };
    // each QR works once, even inside its 25 seconds
    const fresh = await q(`insert into used_qr (nonce) values ($1) on conflict do nothing returning nonce`, [p.id + "." + r.nonce]);
    if (!fresh.length) return refuse("qr_used");
    const got = await q(`insert into redemptions (pass_id, day, staff) values ($1,$2,$3) on conflict (pass_id, day) do nothing returning at`, [p.id, now.day, s.name]);
    if (!got.length) {
      const u = await q(`select at, staff from redemptions where pass_id = $1 and day = $2`, [p.id, now.day]);
      await log(false, "used_today", p.id);
      return { ok: false, reason: "used_today", usedAt: hhmm(u[0].at), usedBy: u[0].staff, member: m };
    }
    await log(true, "served", p.id);
    if (Math.random() < 0.05) await q(`delete from used_qr where at < now() - interval '1 hour'`);
    const v = await q(`select count(*)::int as n from redemptions where pass_id = $1`, [p.id]);
    return { ok: true, member: { ...m, visits: v[0].n } };
  },

  async today(b) {
    session(b);
    const now = beirut(), set = await settings();
    const r = await q(`select count(*)::int as n from redemptions where day = $1`, [now.day]);
    const last = await q(`select r.at, p.name, p.thumb, r.staff from redemptions r join passes p on p.id = r.pass_id
      where r.day = $1 order by r.at desc limit 8`, [now.day]);
    return { served: r[0].n, open: set.open, close: set.close, price: set.price, currency: set.currency, inWindow: isOpen(set, now),
      last: last.map(x => ({ at: hhmm(x.at), name: x.name, thumb: x.thumb, staff: x.staff })) };
  },

  async search(b) {
    session(b);
    const term = clip(b.q, 40), like = "%" + term.replace(/[%_]/g, "") + "%";
    const r = await q(`select p.*, exists(select 1 from credentials c where c.pass_id = p.id) as linked,
        (select count(*)::int from redemptions r where r.pass_id = p.id) as visits
      from passes p where $1 = '' or p.name ilike $2 or p.phone like $2 order by p.created_at desc limit 60`, [term, like]);
    return { members: r.map(memberRow) };
  },

  async member(b) {
    const s = session(b);
    const r = await q(`select p.*, exists(select 1 from credentials c where c.pass_id = p.id) as linked from passes p where id = $1`, [clip(b.id, 20)]);
    const p = r[0]; if (!p) throw fail(404, "no_pass");
    const visits = await q(`select day, at, staff from redemptions where pass_id = $1 order by at desc limit 400`, [p.id]);
    const scans = s.role === "owner"
      ? await q(`select at, ok, reason, staff from scans where pass_id = $1 order by at desc limit 30`, [p.id]) : [];
    const dev = await q(`select device, created_at, last_used from credentials where pass_id = $1`, [p.id]);
    return { member: { ...memberRow(p), photo: p.photo, visits: visits.length },
      visits: visits.map(v => ({ day: new Date(v.day).toISOString().slice(0, 10), at: hhmm(v.at), staff: v.staff })),
      scans: scans.map(x => ({ at: x.at, ok: x.ok, reason: x.reason, staff: x.staff })),
      device: dev[0] ? { kind: /iPhone|iPad/.test(dev[0].device) ? "iPhone" : /Android/.test(dev[0].device) ? "Android" : "Phone", since: dev[0].created_at, lastUsed: dev[0].last_used } : null };
  },

  /* new phone / lost phone / never finished activation. Staff must check the face first. */
  async relink(b, req) {
    const s = session(b);
    const r = await q(`select id, status from passes where id = $1`, [clip(b.id, 20)]);
    if (!r[0]) throw fail(404, "no_pass");
    if (r[0].status === "suspended") throw fail(403, "suspended");
    await q(`delete from credentials where pass_id = $1`, [r[0].id]);    // old phone stops working right now
    await q(`insert into scans (pass_id, staff, ok, reason) values ($1,$2,true,'relinked')`, [r[0].id, s.name]);
    return { invite: await makeInvite(r[0].id, s.name, req) };
  },

  async renew(b) {
    const s = session(b);
    const set = await settings();
    const r = await q(`update passes set expires_at = greatest(expires_at, now()) + ($2 || ' days')::interval, renewals = renewals + 1
      where id = $1 returning expires_at`, [clip(b.id, 20), String(PASS_DAYS)]);
    if (!r[0]) throw fail(404, "no_pass");
    await q(`insert into sales (pass_id, kind, amount, staff) values ($1,'renew',$2,$3)`, [b.id, set.price, s.name]);
    return { expires: r[0].expires_at };
  },

  async setStatus(b) {
    session(b, true);
    const st = b.status === "suspended" ? "suspended" : "active";
    await q(`update passes set status = $2, note = coalesce($3, note) where id = $1 and status <> 'pending'`, [clip(b.id, 20), st, b.note ? clip(b.note, 200) : null]);
    return { ok: true };
  },

  async remove(b) {
    session(b, true);
    await q(`delete from passes where id = $1`, [clip(b.id, 20)]);
    return { ok: true };
  },

  /* ---------- owner ---------- */
  async stats(b) {
    session(b, true);
    const now = beirut();
    const one = async (sql, p = []) => (await q(sql, p))[0];
    const served = await one(`select
        count(*) filter (where day = $1)::int as today,
        count(*) filter (where day > ($1::date - 7))::int as week,
        count(*) filter (where day > ($1::date - 30))::int as month,
        count(*)::int as total from redemptions`, [now.day]);
    const members = await one(`select
        count(*) filter (where status = 'active' and expires_at > now())::int as active,
        count(*) filter (where status = 'pending')::int as pending,
        count(*) filter (where status = 'suspended')::int as suspended,
        count(*) filter (where expires_at <= now())::int as expired,
        count(*) filter (where expires_at > now() and expires_at < now() + interval '30 days')::int as expiring from passes`);
    const cash = await one(`select coalesce(sum(amount),0)::float as total,
        coalesce(sum(amount) filter (where at > now() - interval '30 days'),0)::float as month,
        count(*) filter (where at > now() - interval '30 days')::int as sold_month from sales`);
    const refused = await one(`select count(*)::int as n from scans where not ok and at > now() - interval '7 days'`);
    const daily = await q(`select day, count(*)::int as n from redemptions where day > ($1::date - 14) group by day order by day`, [now.day]);
    const hours = await q(`select extract(hour from at at time zone 'Asia/Beirut')::int as h, count(*)::int as n
      from redemptions where day > ($1::date - 30) group by 1 order by 1`, [now.day]);
    const regulars = await q(`select p.id, p.name, p.thumb, count(*)::int as n from redemptions r join passes p on p.id = r.pass_id
      where r.day > ($1::date - 30) group by p.id order by n desc limit 5`, [now.day]);
    const set = await settings();
    return { served, members, cash, refusedWeek: refused.n, currency: set.currency,
      daily: daily.map(d => ({ day: new Date(d.day).toISOString().slice(0, 10), n: d.n })), hours, regulars };
  },

  async log(b) {
    session(b, true);
    const r = await q(`select s.at, s.ok, s.reason, s.staff, p.name, p.id from scans s left join passes p on p.id = s.pass_id
      order by s.at desc limit 150`);
    return { log: r.map(x => ({ at: x.at, ok: x.ok, reason: x.reason, staff: x.staff, name: x.name, id: x.id })) };
  },

  async staffList(b) {
    session(b, true);
    const r = await q(`select id, name, role, active, created_at from staff order by created_at`);
    const served = await q(`select staff, count(*)::int as n from redemptions where at > now() - interval '30 days' group by staff`);
    const sold = await q(`select staff, count(*)::int as n from sales where at > now() - interval '30 days' group by staff`);
    const m = (rows, k) => (rows.find(x => x.staff === k) || {}).n || 0;
    return { staff: r.map(x => ({ ...x, served30: m(served, x.name), sold30: m(sold, x.name) })) };
  },

  async staffSave(b) {
    session(b, true);
    const name = clip(b.name, 40), role = b.role === "owner" ? "owner" : "staff";
    if (b.id) {
      if (b.pin !== undefined && b.pin !== "") {
        if (!/^\d{6}$/.test(b.pin)) throw fail(400, "pin");
        await q(`update staff set pin_hash = $2, fails = 0, locked_until = null where id = $1`, [b.id, hashPin(b.pin)]);
      }
      await q(`update staff set active = $2, role = $3 where id = $1`, [b.id, b.active !== false, role]);
      return { ok: true };
    }
    if (name.length < 2) throw fail(400, "name");
    if (!/^\d{6}$/.test(String(b.pin))) throw fail(400, "pin");
    try { await q(`insert into staff (name, role, pin_hash) values ($1,$2,$3)`, [name, role, hashPin(b.pin)]); }
    catch (e) { if (e.code === "23505") throw fail(409, "name_taken"); throw e; }
    return { ok: true };
  },

  async getSettings(b) { session(b, true); return { settings: await settings() }; },
  async saveSettings(b) {
    session(b, true);
    const s = b.settings || {};
    const v = {
      openAt: Math.min(23.5, Math.max(0, Math.round(Number(s.open ?? DEFAULTS.openAt) * 2) / 2)),
      closeAt: Math.min(24, Math.max(0.5, Math.round(Number(s.close ?? DEFAULTS.closeAt) * 2) / 2)),
      price: Math.max(0, Math.min(1000, Number(s.price ?? DEFAULTS.price))),
      currency: clip(s.currency || DEFAULTS.currency, 6).toUpperCase(),
    };
    if (v.closeAt <= v.openAt) throw fail(400, "hours");
    await q(`insert into settings (key, value) values ('app', $1::jsonb) on conflict (key) do update set value = excluded.value`, [JSON.stringify(v)]);
    return { settings: await settings() };
  },
});
